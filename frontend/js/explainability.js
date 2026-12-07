import { categoricalOptions, featureLabels } from "./data.js";
import { getFeatureImportance, getModel, getShapExplanation } from "./api.js";
import { getLatestPrediction } from "./prediction.js";

const modelDisplayNames = {
  logistic_regression: "Logistic Regression",
  decision_tree: "Decision Tree",
  random_forest: "Random Forest",
  svm: "Support Vector Machine (SVM)",
  xgboost: "XGBoost",
};

let importanceChart;
let shapChart;
let healthStatuses = new Map();
let modelCatalog = [];
let apiConnected = false;
let selectedModelRequest = 0;
let importanceRequest = 0;
let shapRequest = 0;

function panel(selector) {
  return document.querySelector(selector);
}

function setBadge(selector, text, state) {
  const badge = panel(selector)?.querySelector(".panel-heading .source-tag");
  if (!badge) return;
  badge.textContent = text;
  badge.classList.remove("state-ready", "state-pending", "state-error", "state-unsupported");
  badge.classList.add(`state-${state}`);
}

function replaceEmptyState(selector, title, description, icon = "info") {
  const container = panel(selector)?.querySelector(".explanation-state, .explanation-chart-state, .empty-state");
  if (!container) return;
  container.className = "empty-state explanation-state";
  const iconWrap = document.createElement("span");
  iconWrap.className = "empty-state-icon";
  if (icon === "sparkles") iconWrap.classList.add("purple-empty");
  const iconElement = document.createElement("i");
  iconElement.setAttribute("data-lucide", icon);
  iconWrap.append(iconElement);
  const heading = document.createElement("strong");
  heading.textContent = title;
  const detail = document.createElement("p");
  detail.textContent = description;
  container.replaceChildren(iconWrap, heading, detail);
  if (window.lucide) window.lucide.createIcons();
}

function clearChart(chart) {
  if (chart) chart.destroy();
}

function drawBarChart(selector, canvasId, items, signed = false) {
  const container = panel(selector)?.querySelector(".explanation-state, .explanation-chart-state, .empty-state");
  if (!container) return null;
  if (!window.Chart) throw new Error("Chart.js is unavailable in this browser.");
  container.className = "explanation-chart-state";
  const chartWrap = document.createElement("div");
  chartWrap.className = "explanation-chart-wrap";
  const canvas = document.createElement("canvas");
  canvas.id = canvasId;
  canvas.setAttribute("aria-label", signed ? "SHAP feature contributions" : "Global feature importance");
  chartWrap.append(canvas);
  container.replaceChildren(chartWrap);

  const values = items.map(item => item.value);
  const minimum = signed ? Math.min(0, ...values) : 0;
  const maximum = signed ? Math.max(0, ...values) : undefined;
  return new Chart(canvas, {
    type: "bar",
    data: {
      labels: items.map(item => item.label),
      datasets: [{
        data: values,
        backgroundColor: signed
          ? values.map(value => value >= 0 ? "#43ad9b" : "#d57983")
          : "#6d89df",
        borderRadius: 4,
        maxBarThickness: 22,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: item => signed
              ? ` SHAP contribution: ${item.raw >= 0 ? "+" : ""}${item.raw.toPrecision(4)}`
              : ` Importance score: ${item.raw.toPrecision(4)}`,
          },
        },
      },
      scales: {
        x: {
          min: minimum,
          ...(maximum === undefined ? {} : { max: maximum }),
          grid: {
            color: context => signed && context.tick.value === 0 ? "#8793a7" : "#edf0f5",
            lineWidth: context => signed && context.tick.value === 0 ? 1.5 : 1,
          },
          border: { display: false },
          title: {
            display: true,
            text: signed ? "Contribution to selected class" : "Model importance score",
            color: "#7c889a",
            font: { size: 10 },
          },
          ticks: { color: "#7c889a", font: { size: 9 } },
        },
        y: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: "#59677d", font: { size: 10 } },
        },
      },
    },
  });
}

function normalizedCode(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? String(numeric) : String(value);
}

function optionLabel(feature, value) {
  const options = categoricalOptions[feature];
  if (!options) return "";
  const selected = options.find(([code]) => normalizedCode(code) === normalizedCode(value));
  return selected?.[1] || "";
}

function readableFeatureName(name) {
  const isCategorical = name.startsWith("cat__");
  const feature = name.replace(/^(cat|num)__/, "");
  const category = isCategorical ? feature.match(/^(.*)_(-?\d+(?:\.\d+)?)$/) : null;
  if (category) {
    const [, featureName, value] = category;
    const label = featureLabels[featureName] || featureName;
    return `${label}: ${optionLabel(featureName, value) || `category ${value}`}`;
  }
  return featureLabels[feature] || feature;
}

function modelDisplayName(modelName) {
  return modelDisplayNames[modelName] || modelName;
}

function setModelStatus(message, state) {
  const status = panel(".explain-model-status");
  const dot = status?.querySelector(".status-dot");
  const text = status?.querySelector("span:last-child");
  if (text) text.textContent = message;
  if (dot) {
    dot.classList.toggle("loaded-dot", state === "ready");
    dot.classList.toggle("error-dot", state === "error");
    dot.classList.toggle("amber-dot", state === "pending");
  }
}

function formatStudentContext(student) {
  const age = student["Age at enrollment"];
  const gender = optionLabel("Gender", student.Gender);
  const course = optionLabel("Course", student.Course);
  return [
    Number.isFinite(age) ? `Age ${age}` : "",
    gender ? `Gender: ${gender}` : "",
    course ? `Course: ${course}` : "",
  ].filter(Boolean).join(" · ");
}

function renderPredictionContext(prediction, explanationStatus = "") {
  const container = panel(".individual-empty");
  if (!container) return;
  const iconWrap = document.createElement("div");
  iconWrap.className = "individual-empty-icon";
  const icon = document.createElement("i");
  icon.setAttribute("data-lucide", prediction ? "badge-check" : "scan-line");
  iconWrap.append(icon);
  const copy = document.createElement("div");
  const heading = document.createElement("strong");
  const detail = document.createElement("span");
  const badge = document.createElement("span");

  if (prediction) {
    heading.textContent = `${modelDisplayName(prediction.modelName)} · ${prediction.result.predicted_class}`;
    const context = formatStudentContext(prediction.student);
    detail.textContent = [
      `Latest real prediction${context ? ` · ${context}` : ""}`,
      explanationStatus,
    ].filter(Boolean).join(" · ");
    badge.className = "pending-pill success-pill";
    badge.textContent = "REAL PREDICTION";
  } else {
    heading.textContent = "No student prediction selected";
    detail.textContent = "Run a real prediction to request a model-specific SHAP explanation. No student data or result is generated here.";
    badge.className = "pending-pill";
    badge.textContent = "PENDING";
  }

  copy.append(heading, detail);
  container.replaceChildren(iconWrap, copy, badge);
  if (window.lucide) window.lucide.createIcons();
}

function clearImportance(message, description, badge, state = "pending") {
  clearChart(importanceChart);
  importanceChart = null;
  setBadge(".explain-chart-panel:first-child", badge, state);
  replaceEmptyState(".explain-chart-panel:first-child", message, description, state === "error" ? "cloud-off" : "chart-no-axes-column-increasing");
}

function clearShap(message, description, badge, state = "pending") {
  clearChart(shapChart);
  shapChart = null;
  setBadge(".explain-chart-panel:nth-child(2)", badge, state);
  replaceEmptyState(".explain-chart-panel:nth-child(2)", message, description, state === "error" ? "cloud-off" : "sparkles");
}

function populateModelSelector(statuses, defaultModel) {
  const select = panel("#explain-model-select");
  if (!select) return "";
  const current = select.value;
  select.replaceChildren();

  for (const model of statuses) {
    const option = document.createElement("option");
    option.value = model.identifier;
    option.textContent = `${model.display_name}${model.loaded ? "" : " — unavailable"}`;
    option.disabled = model.loaded !== true;
    select.append(option);
  }

  const firstAvailable = statuses.find(model => model.loaded === true)?.identifier || "";
  const preferred = [current, defaultModel, firstAvailable].find(value =>
    value && statuses.some(model => model.identifier === value && model.loaded === true)
  );
  select.disabled = !firstAvailable;
  select.value = preferred || "";
  return select.value;
}

function applyBackendStatus(status) {
  apiConnected = status?.connected === true;
  if (!apiConnected) {
    selectedModelRequest += 1;
    importanceRequest += 1;
    shapRequest += 1;
    healthStatuses = new Map();
    modelCatalog = [];
    const select = panel("#explain-model-select");
    if (select) {
      select.replaceChildren(new Option("API unavailable", ""));
      select.disabled = true;
    }
    const message = status?.error || "The backend health check failed.";
    setModelStatus(`API error · ${message}`, "error");
    clearImportance("API error", message, "API ERROR", "error");
    clearShap("API error", message, "API ERROR", "error");
    renderPredictionContext(getLatestPrediction(), "Explanation service unavailable");
    return;
  }

  const healthModels = Array.isArray(status.health?.available_models)
    ? status.health.available_models
    : [];
  healthStatuses = new Map(healthModels.map(model => [model.identifier, model]));
  const catalogModels = Array.isArray(status.models) ? status.models : healthModels;
  modelCatalog = catalogModels.map(model => {
    const healthModel = healthStatuses.get(model.identifier);
    return {
      ...model,
      loaded: healthModel?.loaded === true && model.loaded === true,
      error: model.error || healthModel?.error || "",
      display_name: model.display_name || healthModel?.display_name || modelDisplayName(model.identifier),
    };
  });

  if (!modelCatalog.length) {
    const message = status.modelListError || "The backend returned no available models.";
    setModelStatus(`Model list unavailable · ${message}`, "error");
    clearImportance("Model list unavailable", message, "API ERROR", "error");
    clearShap("Model list unavailable", message, "API ERROR", "error");
    return;
  }

  const defaultModel = status.defaultModel ||
    modelCatalog.find(model => model.default)?.identifier ||
    "xgboost";
  const selected = populateModelSelector(modelCatalog, defaultModel);
  if (!selected) {
    const message = "The backend lists models, but none are currently loaded.";
    setModelStatus(message, "error");
    clearImportance("No loaded model available", message, "MODEL UNAVAILABLE", "error");
    clearShap("No loaded model available", message, "MODEL UNAVAILABLE", "error");
    return;
  }
  if (status.modelListError) {
    const alert = panel(".info-alert");
    if (alert) {
      alert.querySelector("strong").textContent = "Model catalog request failed";
      alert.querySelector("span").textContent = `Health confirmed model status, but GET /api/models failed: ${status.modelListError}`;
    }
  }
  if (selected) void verifySelectedModel();
}

async function loadImportance(modelName, modelRequestId) {
  const requestId = ++importanceRequest;
  clearChart(importanceChart);
  importanceChart = null;
  const title = panel(".explain-chart-panel:first-child .panel-heading h2");
  const subtitle = panel(".explain-chart-panel:first-child .panel-heading p");
  if (title) title.textContent = `Global feature importance · ${modelDisplayName(modelName)}`;
  if (subtitle) subtitle.textContent = "Loading model-specific importance from the backend.";
  setBadge(".explain-chart-panel:first-child", "LOADING", "pending");
  replaceEmptyState(".explain-chart-panel:first-child", "Loading feature importance…", "Fetching values for the selected loaded model.", "loader-circle");

  try {
    const response = await getFeatureImportance(modelName);
    if (requestId !== importanceRequest || modelRequestId !== selectedModelRequest) return;
    if (response.model_name !== modelName) {
      throw new Error("Feature-importance response did not match the selected model.");
    }
    if (!response.supported) {
      clearImportance(
        "Explanation unavailable for this model",
        response.message || "The backend does not provide global feature importance for this model.",
        "UNSUPPORTED",
        "unsupported",
      );
      return;
    }
    const values = Array.isArray(response.feature_importance)
      ? response.feature_importance
        .filter(item => typeof item.feature === "string" && Number.isFinite(item.importance))
        .sort((left, right) => right.importance - left.importance)
        .slice(0, 12)
      : [];
    if (!values.length) {
      clearImportance("No importance values returned", "The backend reported support but returned no valid feature values.", "UNAVAILABLE", "error");
      return;
    }
    clearChart(importanceChart);
    importanceChart = drawBarChart(
      ".explain-chart-panel:first-child",
      "importance-chart",
      values.map(item => ({ label: readableFeatureName(item.feature), value: item.importance })),
    );
    if (subtitle) subtitle.textContent = "Top 12 transformed-feature scores returned by this model's API endpoint.";
    setBadge(".explain-chart-panel:first-child", "IMPORTANCE AVAILABLE", "ready");
  } catch (error) {
    if (requestId !== importanceRequest || modelRequestId !== selectedModelRequest) return;
    clearImportance("Feature importance unavailable", error.message, "API ERROR", "error");
  }
}

async function loadStudentShap(modelName) {
  const requestId = ++shapRequest;
  clearChart(shapChart);
  shapChart = null;
  const prediction = getLatestPrediction();
  renderPredictionContext(prediction);

  if (!prediction) {
    clearShap("No prediction to explain", "Run a successful real prediction first. This panel never generates sample student values.", "AWAITING PREDICTION");
    return;
  }
  if (prediction.modelName !== modelName) {
    clearShap(
      "Explanation unavailable for the selected prediction",
      `The latest prediction used ${modelDisplayName(prediction.modelName)}. Select that model or run a new prediction with ${modelDisplayName(modelName)}.`,
      "MODEL MISMATCH",
    );
    renderPredictionContext(prediction, `SHAP requires a prediction from ${modelDisplayName(modelName)}.`);
    return;
  }

  const title = panel(".explain-chart-panel:nth-child(2) .panel-heading h2");
  const subtitle = panel(".explain-chart-panel:nth-child(2) .panel-heading p");
  if (title) title.textContent = `SHAP contributions · ${modelDisplayName(modelName)}`;
  if (subtitle) subtitle.textContent = `Explaining the latest ${prediction.result.predicted_class} prediction.`;
  setBadge(".explain-chart-panel:nth-child(2)", "LOADING", "pending");
  replaceEmptyState(".explain-chart-panel:nth-child(2)", "Loading SHAP explanation…", "Requesting contributions for this exact student input and model.", "loader-circle");
  renderPredictionContext(prediction, "SHAP explanation loading");

  try {
    const response = await getShapExplanation(prediction.student, prediction.modelName);
    if (requestId !== shapRequest) return;
    if (response.model_name !== prediction.modelName) {
      throw new Error("SHAP response did not match the model used for the prediction.");
    }
    if (!response.supported) {
      clearShap(
        "Explanation unavailable for this model",
        response.message || "The selected model does not support the configured SHAP method.",
        "UNSUPPORTED",
        "unsupported",
      );
      renderPredictionContext(prediction, "Explanation unavailable for this model");
      return;
    }
    const contributions = Array.isArray(response.contributions)
      ? response.contributions
        .filter(item => typeof item.feature === "string" && Number.isFinite(item.contribution))
        .sort((left, right) => Math.abs(right.contribution) - Math.abs(left.contribution))
        .slice(0, 12)
        .reverse()
      : [];
    if (!contributions.length) {
      clearShap("No SHAP values returned", "The backend reported support but returned no valid contributions.", "UNAVAILABLE", "error");
      renderPredictionContext(prediction, "No contribution values returned");
      return;
    }
    clearChart(shapChart);
    shapChart = drawBarChart(
      ".explain-chart-panel:nth-child(2)",
      "shap-chart",
      contributions.map(item => ({ label: readableFeatureName(item.feature), value: item.contribution })),
      true,
    );
    if (subtitle) {
      subtitle.textContent = `Positive (teal) supports ${prediction.result.predicted_class}; negative (rose) opposes it.`;
    }
    setBadge(".explain-chart-panel:nth-child(2)", "SHAP AVAILABLE", "ready");
    renderPredictionContext(prediction, "SHAP explanation available for this prediction");
  } catch (error) {
    if (requestId !== shapRequest) return;
    clearShap("SHAP explanation unavailable", error.message, "API ERROR", "error");
    renderPredictionContext(prediction, `SHAP request failed: ${error.message}`);
  }
}

async function verifySelectedModel() {
  const select = panel("#explain-model-select");
  const modelName = select?.value;
  if (!modelName) return;
  const requestId = ++selectedModelRequest;
  importanceRequest += 1;
  shapRequest += 1;
  const catalogEntry = modelCatalog.find(model => model.identifier === modelName);
  const healthEntry = healthStatuses.get(modelName);

  clearImportance("Checking selected model…", "Verifying model availability before requesting importance.", "CHECKING MODEL");
  clearShap("Checking selected model…", "Verifying model availability before requesting SHAP.", "CHECKING MODEL");
  if (!apiConnected) {
    setModelStatus("API status not confirmed", "error");
    return;
  }
  if (!catalogEntry || !healthEntry) {
    setModelStatus("Model status not returned by the backend", "error");
    clearImportance("Model status unavailable", "The health and model-list endpoints did not confirm this model.", "UNAVAILABLE", "error");
    clearShap("Model status unavailable", "The health and model-list endpoints did not confirm this model.", "UNAVAILABLE", "error");
    return;
  }
  if (healthEntry.loaded !== true || catalogEntry.loaded !== true) {
    const message = catalogEntry.error || healthEntry.error || "The backend reports this model is not loaded.";
    setModelStatus(`Model unavailable · ${message}`, "error");
    clearImportance("Model unavailable", message, "MODEL UNAVAILABLE", "error");
    clearShap("Model unavailable", message, "MODEL UNAVAILABLE", "error");
    return;
  }

  setModelStatus(`Verifying ${catalogEntry.display_name}…`, "pending");
  setBadge(".explain-chart-panel:first-child", "CHECKING MODEL", "pending");
  try {
    const detail = await getModel(modelName);
    if (requestId !== selectedModelRequest) return;
    if (detail.identifier !== modelName || detail.loaded !== true) {
      throw new Error("The model-detail endpoint did not confirm this model as loaded.");
    }
    setModelStatus(`Model connected · ${detail.display_name}`, "ready");
    await loadImportance(modelName, requestId);
    if (requestId === selectedModelRequest) await loadStudentShap(modelName);
  } catch (error) {
    if (requestId !== selectedModelRequest) return;
    setModelStatus(`Model check failed · ${error.message}`, "error");
    clearImportance("Model check failed", error.message, "API ERROR", "error");
    clearShap("Model check failed", error.message, "API ERROR", "error");
  }
}

function onBackendStatus(event) {
  applyBackendStatus(event.detail);
}

export function initExplainability() {
  const select = panel("#explain-model-select");
  const refresh = panel("#explain-refresh");
  const latestPrediction = getLatestPrediction();
  renderPredictionContext(latestPrediction);
  setModelStatus("Checking health and model list…", "pending");
  clearImportance("Checking model availability…", "Waiting for the backend health and model-list responses.", "CHECKING");
  clearShap("Waiting for a real prediction", "A model-specific explanation is requested only after a successful prediction.", "AWAITING PREDICTION");

  window.addEventListener("explainabilitybackendstatus", onBackendStatus);
  select?.addEventListener("change", () => void verifySelectedModel());
  window.addEventListener("predictionmodelchange", event => {
    if (select && modelCatalog.some(model => model.identifier === event.detail.modelName && model.loaded)) {
      select.value = event.detail.modelName;
      void verifySelectedModel();
    }
  });
  window.addEventListener("predictioncomplete", event => {
    shapRequest += 1;
    renderPredictionContext(event.detail);
    if (select?.value === event.detail.modelName) void loadStudentShap(event.detail.modelName);
    else {
      clearShap(
        "Explanation unavailable for the selected model",
        `The latest prediction used ${modelDisplayName(event.detail.modelName)}. Select that model or run a prediction with the selected model.`,
        "MODEL MISMATCH",
      );
      renderPredictionContext(event.detail, `Select ${modelDisplayName(event.detail.modelName)} to view its SHAP explanation.`);
    }
  });
  window.addEventListener("predictionreset", () => {
    shapRequest += 1;
    renderPredictionContext(null);
    clearShap("No prediction to explain", "Run a successful real prediction first. This panel never generates sample student values.", "AWAITING PREDICTION");
  });

  refresh?.addEventListener("click", async () => {
    refresh.disabled = true;
    const old = refresh.innerHTML;
    refresh.innerHTML = '<i data-lucide="loader-circle" class="spin"></i> Checking…';
    await verifySelectedModel();
    refresh.disabled = false;
    refresh.innerHTML = old;
    if (window.lucide) window.lucide.createIcons();
  });
}
