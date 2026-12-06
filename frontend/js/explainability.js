import { getFeatureImportance, getShapExplanation } from "./api.js";
import { getLatestPrediction } from "./prediction.js";

let importanceChart;
let shapChart;

function replaceEmptyState(selector, title, description, icon = "info") {
  const panel = document.querySelector(selector);
  if (!panel) return;
  const state = panel.querySelector(".empty-state");
  if (!state) return;
  state.innerHTML = `<span class="empty-state-icon"><i data-lucide="${icon}"></i></span><strong>${title}</strong><p>${description}</p>`;
  if (window.lucide) window.lucide.createIcons();
}

function drawBarChart(panelSelector, canvasId, labels, values, color, signed = false) {
  const panel = document.querySelector(panelSelector);
  const state = panel?.querySelector(".empty-state");
  if (!panel || !state) return null;
  state.innerHTML = `<div class="explanation-chart-wrap"><canvas id="${canvasId}" aria-label="${signed ? "SHAP contributions" : "Global feature importance"}"></canvas></div>`;
  return new Chart(document.querySelector(`#${canvasId}`), {
    type: "bar",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: signed ? values.map(value => value >= 0 ? "#43ad9b" : "#d57983") : color,
        borderRadius: 4,
        maxBarThickness: 19,
      }],
    },
    options: {
      indexAxis: "y", responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => ` ${item.raw.toPrecision(4)}` } } },
      scales: {
        x: { grid: { color: "#edf0f5" }, border: { display: false }, ticks: { color: "#7c889a", font: { size: 8 }, ...(signed ? {} : { beginAtZero: true }) } },
        y: { grid: { display: false }, border: { display: false }, ticks: { color: "#748198", font: { size: 8 } } },
      },
    },
  });
}

async function loadImportance(modelName) {
  replaceEmptyState(".explain-chart-panel:first-child", "Loading feature importance…", "Checking the selected model artifact.", "loader-circle");
  try {
    const response = await getFeatureImportance(modelName);
    if (!response.supported || !Array.isArray(response.feature_importance) || !response.feature_importance.length) {
      replaceEmptyState(".explain-chart-panel:first-child", "Feature importance unavailable", response.message || "The selected model does not expose global feature importance.", "chart-no-axes-column-increasing");
      return;
    }
    const sorted = [...response.feature_importance].filter(item => typeof item.feature === "string" && Number.isFinite(item.importance)).sort((a, b) => b.importance - a.importance).slice(0, 10);
    if (importanceChart) importanceChart.destroy();
    importanceChart = drawBarChart(".explain-chart-panel:first-child", "importance-chart", sorted.map(item => item.feature), sorted.map(item => item.importance), "#6d89df");
    const title = document.querySelector(".explain-chart-panel:first-child .panel-heading h2");
    if (title) title.textContent = `Global feature importance · ${response.model_name}`;
  } catch (error) {
    replaceEmptyState(".explain-chart-panel:first-child", "Feature importance unavailable", error.message, "chart-no-axes-column-increasing");
  }
}

async function loadStudentShap() {
  const prediction = getLatestPrediction();
  if (!prediction) {
    replaceEmptyState(".explain-chart-panel:nth-child(2)", "SHAP explanation pending", "Run a successful real prediction first. No SHAP values are generated in preview mode.", "sparkles");
    return;
  }
  replaceEmptyState(".explain-chart-panel:nth-child(2)", "Loading SHAP explanation…", "Requesting contributions for the selected student.", "loader-circle");
  try {
    const response = await getShapExplanation(prediction.student, prediction.modelName);
    if (!response.supported || !Array.isArray(response.contributions) || !response.contributions.length) {
      replaceEmptyState(".explain-chart-panel:nth-child(2)", "SHAP unavailable", response.message || "The selected model does not provide SHAP contributions.", "sparkles");
      return;
    }
    const contributions = [...response.contributions]
      .filter(item => typeof item.feature === "string" && Number.isFinite(item.contribution))
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
      .slice(0, 10)
      .reverse();
    if (shapChart) shapChart.destroy();
    shapChart = drawBarChart(".explain-chart-panel:nth-child(2)", "shap-chart", contributions.map(item => item.feature), contributions.map(item => item.contribution), "", true);
    const title = document.querySelector(".explain-chart-panel:nth-child(2) .panel-heading h2");
    if (title) title.textContent = `SHAP contributions · ${prediction.result.predicted_class}`;
    const individual = document.querySelector(".individual-empty");
    if (individual) {
      individual.innerHTML = `<div class="individual-empty-icon"><i data-lucide="badge-check"></i></div><div><strong>${prediction.result.predicted_class} · ${prediction.modelName}</strong><span>Explanation loaded from the backend for the current student profile.</span></div><span class="pending-pill success-pill">LIVE</span>`;
      if (window.lucide) window.lucide.createIcons();
    }
  } catch (error) {
    replaceEmptyState(".explain-chart-panel:nth-child(2)", "SHAP explanation unavailable", error.message, "sparkles");
  }
}

export function initExplainability() {
  const select = document.querySelector("#explain-model-select");
  const refresh = document.querySelector("#explain-refresh");
  const refreshAll = async () => {
    window.dispatchEvent(new CustomEvent("checkbackend"));
    await loadImportance(select.value);
    const prediction = getLatestPrediction();
    if (prediction && prediction.modelName === select.value) await loadStudentShap();
  };
  select?.addEventListener("change", () => {
    window.dispatchEvent(new CustomEvent("checkbackend"));
    loadImportance(select.value);
  });
  refresh?.addEventListener("click", async () => {
    refresh.disabled = true;
    const old = refresh.innerHTML;
    refresh.innerHTML = '<i data-lucide="loader-circle" class="spin"></i> Checking…';
    await refreshAll();
    refresh.disabled = false;
    refresh.innerHTML = old;
    if (window.lucide) window.lucide.createIcons();
  });
  window.addEventListener("predictioncomplete", event => {
    const latest = event.detail;
    if (select && select.value === latest.modelName) loadStudentShap();
  });
  window.addEventListener("predictionmodelchange", event => {
    if (select) {
      select.value = event.detail.modelName;
      window.dispatchEvent(new CustomEvent("checkbackend"));
      loadImportance(select.value);
    }
  });
  loadImportance(select?.value || "xgboost");
}
