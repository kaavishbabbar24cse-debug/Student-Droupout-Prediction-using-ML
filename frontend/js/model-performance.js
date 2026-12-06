import { models } from "./data.js";
import { getModelComparison } from "./api.js";

const classNames = ["Dropout", "Enrolled", "Graduate"];

function percentage(value) {
  return `${(value * 100).toFixed(2)}%`;
}

function fillTable() {
  const body = document.querySelector("#performance-table tbody");
  if (!body) return;
  body.innerHTML = Object.entries(models).map(([id, model]) => {
    const best = id === "xgboost" ? " class=\"best-row\"" : "";
    return `<tr${best}><td>${model.name}</td><td>${percentage(model.accuracy)}</td><td>${model.macro.precision.toFixed(2)}</td><td>${model.macro.recall.toFixed(2)}</td><td>${model.macro.f1.toFixed(2)}</td>${classNames.map(name => `<td>${model.classes[name].f1.toFixed(2)}</td>`).join("")}</tr>`;
  }).join("");
}

function renderClassMetrics(modelId) {
  const container = document.querySelector("#class-metric-summary");
  const model = models[modelId];
  if (!container || !model) return;
  const macroLabel = model.exactMacroF1 !== undefined
    ? `${model.exactMacroF1.toFixed(4)} exact`
    : `${model.macro.f1.toFixed(2)} notebook report`;
  container.innerHTML = `<div class="selected-report-name">${model.name} <span>CLASSIFICATION REPORT</span></div><div class="summary-accuracy"><span>Test accuracy</span><strong>${percentage(model.accuracy)}</strong></div><div class="summary-accuracy"><span>Macro F1-score</span><strong>${macroLabel}</strong></div><div class="metric-note">Notebook classification report · rounded to 2 decimals</div><div class="class-bars">${classNames.map(name => {
    const metrics = model.classes[name];
    return `<div class="class-performance-block"><div class="class-performance-title"><strong>${name}</strong><span>Support ${metrics.support}</span></div><div class="class-metric-lines">${[
      ["Precision", metrics.precision],
      ["Recall", metrics.recall],
      ["F1-score", metrics.f1],
    ].map(([label, value]) => `<div class="class-bar-row"><span>${label}</span><span class="class-bar-track"><span style="width:${value * 100}%"></span></span><strong>${value.toFixed(2)}</strong></div>`).join("")}</div></div>`;
  }).join("")}</div>`;
}

export function initModelPerformance() {
  const select = document.querySelector("#performance-model-select");
  if (!select) return;
  select.innerHTML = Object.entries(models).map(([id, model]) => `<option value="${id}"${id === "xgboost" ? " selected" : ""}>${model.name}</option>`).join("");
  select.addEventListener("change", () => renderClassMetrics(select.value));
  fillTable();
  renderClassMetrics(select.value);

  const canvas = document.querySelector("#performance-chart");
  if (!window.Chart) {
    if (canvas) {
      const message = document.createElement("p");
      message.className = "chart-caption chart-fallback";
      message.textContent = "Chart library unavailable. Notebook-recorded values are listed in the table.";
      canvas.replaceWith(message);
    }
    return;
  }
  new Chart(canvas, {
    type: "bar",
    data: {
      labels: Object.values(models).map(item => item.name),
      datasets: [
        { label: "Test accuracy", data: Object.values(models).map(item => item.accuracy * 100), backgroundColor: Object.keys(models).map(id => id === "xgboost" ? "#4c70d0" : "#cbd7f4"), borderRadius: 4, maxBarThickness: 36 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => ` ${item.raw.toFixed(4)}%` } } },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: "#7c889a", font: { size: 9 } } },
        y: { min: 0, max: 100, grid: { color: "#edf0f5" }, border: { display: false }, ticks: { color: "#7c889a", font: { size: 9 }, stepSize: 20, callback: value => `${value}%` } },
      },
    },
  });
  connectLiveComparison();
}

async function connectLiveComparison() {
  try {
    const response = await getModelComparison();
    if (!response?.models) return;
    const liveModels = {};
    for (const [identifier, model] of Object.entries(response.models)) {
      if (!model?.display_name) continue;
      const report = model.classification_report || {};
      liveModels[identifier] = {
        name: model.display_name,
        accuracy: Number(model.accuracy),
        macro: {
          precision: models[identifier]?.macro?.precision ?? null,
          recall: models[identifier]?.macro?.recall ?? null,
          f1: Number(model.macro_f1),
        },
        classes: Object.fromEntries(
          ["Dropout", "Enrolled", "Graduate"].map(label => [
            label,
            {
              precision: Number(report[label]?.precision),
              recall: Number(report[label]?.recall),
              f1: Number(report[label]?.["f1-score"]),
              support: Number(report[label]?.support),
            },
          ]),
        ),
      };
    }
    const select = document.querySelector("#performance-model-select");
    if (!select || Object.keys(liveModels).length !== 5) return;
    Object.assign(models, liveModels);
    const selected = select.value;
    select.innerHTML = Object.entries(liveModels).map(([id, model]) =>
      `<option value="${id}"${id === selected ? " selected" : ""}>${model.name}</option>`
    ).join("");
    fillTable();
    renderClassMetrics(select.value);
  } catch (error) {
    console.info(`Model performance remains on notebook preview data: ${error.message}`);
  }
}
