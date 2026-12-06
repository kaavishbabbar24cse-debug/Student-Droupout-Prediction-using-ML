import { featureGroups } from "./data.js";
import { predictStudent } from "./api.js";

let probabilityChart;
let modelAvailability = {};
let latestPrediction = null;

function inputId(name) {
  return `feature-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

function renderInputs() {
  for (const group of featureGroups) {
    const container = document.getElementById(group.id);
    if (!container) continue;
    container.innerHTML = group.fields.map(([name, type]) => {
      const id = inputId(name);
      const step = type === "categorical" ? "1" : "any";
      return `<div class="field"><label for="${id}">${name} <span>*</span></label><input id="${id}" name="${name}" type="number" step="${step}" inputmode="decimal" required autocomplete="off" aria-label="${name}" placeholder="${type === "categorical" ? "Enter category code" : "Enter value"}"></div>`;
    }).join("");
  }
}

function setFormError(message) {
  const box = document.querySelector("#form-error");
  if (!box) return;
  box.textContent = message || "";
  box.classList.toggle("show", Boolean(message));
}

function updateSelectedModel() {
  const select = document.querySelector("#model-select");
  const state = document.querySelector("#model-state");
  if (!select || !state) return;
  const status = modelAvailability[select.value];
  state.textContent = status === true ? "Model artifact loaded" : status === false ? "Model artifact not connected" : "API status not confirmed";
  const dot = state.previousElementSibling;
  if (dot) {
    dot.classList.toggle("loaded-dot", status === true);
    dot.classList.toggle("amber-dot", status !== true);
  }
}

function showResult(result) {
  const container = document.querySelector("#prediction-result");
  if (!container) return;
  const risk = typeof result.dropout_risk_probability === "number"
    ? `${(result.dropout_risk_probability * 100).toFixed(1)}%`
    : "Not provided by model";
  const classProbability = typeof result.predicted_probability === "number"
    ? `${(result.predicted_probability * 100).toFixed(1)}%`
    : "Not provided by model";
  const probabilities = result.probabilities;
  container.innerHTML = `<div class="result-real"><div class="result-success-top"><span class="result-empty-icon success-result-icon"><i data-lucide="badge-check"></i></span><span class="real-result-tag"><i data-lucide="radio"></i> LIVE API RESULT</span></div><h2>Prediction result</h2><p>Returned by the connected backend using the trained ${result.model_name} artifact.</p><div class="outcome-result ${result.predicted_class.toLowerCase()}"><span>Predicted academic outcome</span><strong>${result.predicted_class}</strong><small>Class probability: ${classProbability}</small></div><div class="risk-result"><span>Dropout-risk probability</span><strong>${risk}</strong></div>${probabilities ? '<div class="probability-chart-wrap"><strong>Class probabilities</strong><div class="probability-chart"><canvas id="probability-chart" aria-label="Prediction class probabilities"></canvas></div></div>' : '<div class="probability-unavailable"><i data-lucide="info"></i> This model does not return probability estimates. No probabilities are inferred.</div>'}<p class="result-disclaimer"><i data-lucide="triangle-alert"></i> ${result.disclaimer || "For research and decision support; not a substitute for professional judgment."}</p></div>`;
  if (window.lucide) window.lucide.createIcons();
  if (probabilityChart) probabilityChart.destroy();
  if (probabilities && window.Chart) {
    const labels = ["Dropout", "Enrolled", "Graduate"].filter(label => typeof probabilities[label] === "number");
    probabilityChart = new Chart(document.querySelector("#probability-chart"), {
      type: "bar",
      data: { labels, datasets: [{ data: labels.map(label => probabilities[label] * 100), backgroundColor: ["#6b88e0", "#4aaf9c", "#9d88dd"], borderRadius: 4, maxBarThickness: 22 }] },
      options: {
        indexAxis: "y", responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => ` ${item.raw.toFixed(1)}%` } } },
        scales: {
          x: { min: 0, max: 100, grid: { color: "#edf0f5" }, border: { display: false }, ticks: { color: "#8995a8", font: { size: 8 }, callback: value => `${value}%` } },
          y: { grid: { display: false }, border: { display: false }, ticks: { color: "#748198", font: { size: 9 } } },
        },
      },
    });
  }
}

function showPredictionError(message) {
  const container = document.querySelector("#prediction-result");
  if (!container) return;
  if (window.lucide) window.lucide.createIcons();
  container.innerHTML = `<div class="result-error"><span class="error-icon"><i data-lucide="cloud-off"></i></span><h2>Real prediction unavailable</h2><p>${message}</p><div class="preview-explanation"><i data-lucide="flask-conical"></i><span>Preview mode does not generate illustrative predictions. Your submitted values are not stored.</span></div><button class="text-button" id="retry-prediction"><i data-lucide="refresh-cw"></i> Try again</button></div>`;
  if (window.lucide) window.lucide.createIcons();
  document.querySelector("#retry-prediction")?.addEventListener("click", () => document.querySelector("#prediction-form")?.requestSubmit());
}

async function submitPrediction(event) {
  event.preventDefault();
  setFormError("");
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const values = {};
  for (const group of featureGroups) {
    for (const [name] of group.fields) {
      const field = form.elements.namedItem(name);
      const value = Number(field.value);
      if (!Number.isFinite(value)) {
        setFormError(`${name} must be a valid number.`);
        field.focus();
        return;
      }
      values[name] = value;
    }
  }

  const button = document.querySelector("#predict-button");
  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = '<i data-lucide="loader-circle" class="spin"></i><span>Checking model…</span>';
  try {
    const modelName = document.querySelector("#model-select").value;
    const result = await predictStudent(values, modelName);
    latestPrediction = { student: values, modelName, result };
    showResult(result);
    window.dispatchEvent(new CustomEvent("predictioncomplete", { detail: latestPrediction }));
  } catch (error) {
    latestPrediction = null;
    showPredictionError(error.message);
    setFormError(error.message);
  } finally {
    button.disabled = false;
    button.innerHTML = original;
    if (window.lucide) window.lucide.createIcons();
  }
}

export function getLatestPrediction() {
  return latestPrediction;
}

export function setModelAvailability(statuses) {
  modelAvailability = Object.fromEntries((statuses || []).map(item => [item.identifier, Boolean(item.loaded)]));
  updateSelectedModel();
}

export function initPrediction() {
  renderInputs();
  document.querySelector("#prediction-form")?.addEventListener("submit", submitPrediction);
  document.querySelector("#model-select")?.addEventListener("change", event => {
    updateSelectedModel();
    window.dispatchEvent(new CustomEvent("predictionmodelchange", { detail: { modelName: event.target.value } }));
  });
  document.querySelector(".alert-close")?.addEventListener("click", event => {
    event.currentTarget.closest(".preview-alert")?.remove();
  });
  window.addEventListener("modelavailability", event => setModelAvailability(event.detail));
  updateSelectedModel();
}
