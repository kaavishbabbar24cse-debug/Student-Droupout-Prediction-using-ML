import { getHealth, getModels } from "./api.js";
import { initNavigation } from "./navigation.js";
import { initDashboard } from "./dashboard.js";
import { initPrediction, setApiConnectionStatus, setModelAvailability } from "./prediction.js";
import { initModelPerformance } from "./model-performance.js";
import { initExplainability } from "./explainability.js";
import { initDataset } from "./dataset.js";

let toastTimer;
const expectedModelIds = [
  "logistic_regression",
  "decision_tree",
  "random_forest",
  "svm",
  "xgboost",
];

function showToast(message) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 4200);
}

function initUtilityControls() {
  window.addEventListener("checkbackend", checkBackend);
  document.querySelector("#help-button")?.addEventListener("click", () => {
    showToast("The dashboard uses live FastAPI data when available and verified notebook values for static research views.");
  });
}

async function checkBackend() {
  let health;
  let loadedCount;
  try {
    health = await getHealth();
    if (health?.status !== "ok" ||
        !Array.isArray(health.available_models) ||
        health.available_models.length !== expectedModelIds.length ||
        !health.available_models.every(item =>
          typeof item.identifier === "string" &&
          typeof item.display_name === "string" &&
          typeof item.loaded === "boolean"
        )) {
      throw new Error("Backend health response did not match the expected API shape.");
    }
    const identifiers = health.available_models.map(item => item.identifier);
    if (new Set(identifiers).size !== expectedModelIds.length ||
        expectedModelIds.some(identifier => !identifiers.includes(identifier))) {
      throw new Error("Backend health response did not list the expected five models.");
    }
    loadedCount = health.available_models.filter(item => item.loaded === true).length;
    if (!Number.isInteger(health.loaded_model_count) ||
        health.loaded_model_count !== loadedCount) {
      throw new Error("Backend health response has an inconsistent loaded_model_count.");
    }
  } catch (error) {
    setApiConnectionStatus(false, error.message);
    setModelAvailability([]);
    window.dispatchEvent(new CustomEvent("modelavailability", { detail: [] }));
    window.dispatchEvent(new CustomEvent("explainabilitybackendstatus", {
      detail: { connected: false, error: error.message, health: null, models: null, defaultModel: null, modelListError: "" },
    }));
    document.querySelectorAll(".environment-pill").forEach(pill => {
      pill.innerHTML = "<span></span> PREVIEW MODE";
    });
    const sidebarStatus = document.querySelector(".sidebar-status");
    if (sidebarStatus) {
      sidebarStatus.querySelector("strong").textContent = "Backend unavailable";
      sidebarStatus.querySelector("small").textContent = `API unavailable · ${error.message}`;
    }
    const predictionAlert = document.querySelector(".prediction-layout")?.previousElementSibling;
    if (predictionAlert?.matches(".preview-alert")) {
      predictionAlert.querySelector("strong").textContent = "Backend unavailable";
      predictionAlert.querySelector("span").textContent = error.message;
    }
    console.info(`Preview mode active: ${error.message}`);
    return;
  }

  setApiConnectionStatus(true);
  setModelAvailability(health.available_models);
  window.dispatchEvent(new CustomEvent("modelavailability", { detail: health.available_models }));
  document.querySelectorAll(".environment-pill").forEach(pill => {
    pill.innerHTML = "<span></span> API CONNECTED";
  });

  let modelListError = "";
  let modelList = null;
  try {
    modelList = await getModels();
    const listedModels = modelList?.available_models;
    if (!Array.isArray(listedModels) ||
        listedModels.length !== expectedModelIds.length ||
        modelList.default_model !== "xgboost") {
      throw new Error("Model-list response did not match the expected API shape.");
    }
    const byId = new Map(listedModels.map(item => [item.identifier, item]));
    if (expectedModelIds.some(identifier =>
      !byId.has(identifier) ||
      typeof byId.get(identifier).loaded !== "boolean" ||
      byId.get(identifier).loaded !== health.available_models.find(item => item.identifier === identifier).loaded
    )) {
      throw new Error("Health and model-list endpoints reported inconsistent model status.");
    }
  } catch (error) {
    modelListError = `Model list request failed: ${error.message}`;
  }
  window.dispatchEvent(new CustomEvent("explainabilitybackendstatus", {
    detail: {
      connected: true,
      error: "",
      health,
      models: modelList?.available_models || null,
      defaultModel: modelList?.default_model || null,
      modelListError,
    },
  }));

  const sidebarStatus = document.querySelector(".sidebar-status");
  if (sidebarStatus) {
    sidebarStatus.querySelector("strong").textContent = loadedCount === expectedModelIds.length
      ? `Models Connected – ${loadedCount}/${expectedModelIds.length}`
      : `Models Loaded – ${loadedCount}/${expectedModelIds.length}`;
    sidebarStatus.querySelector("small").textContent = modelListError || "API Connected";
  }

  const predictionAlert = document.querySelector(".prediction-layout")?.previousElementSibling;
  if (predictionAlert?.matches(".preview-alert")) {
    predictionAlert.querySelector("strong").textContent = loadedCount === expectedModelIds.length
      ? `API Connected · Models Connected – ${loadedCount}/${expectedModelIds.length}`
      : `API Connected · ${loadedCount}/${expectedModelIds.length} models loaded`;
    const failures = health.available_models
      .filter(item => item.loaded !== true)
      .map(item => `${item.display_name}: ${item.error || "artifact unavailable"}`);
    if (modelListError) failures.push(modelListError);
    predictionAlert.querySelector("span").textContent = failures.length
      ? `${health.loaded_model_count} of ${expectedModelIds.length} models reported loaded. ${failures.join(" ")}`
      : "Health and model-list endpoints confirmed all five loaded models.";
  }

  const explanationAlert = document.querySelector(".info-alert");
  if (explanationAlert) {
    explanationAlert.querySelector("strong").textContent = modelListError
      ? "Model catalog API error"
      : "Model-specific explanation status";
    explanationAlert.querySelector("span").textContent = modelListError
      ? `Health confirmed model status, but GET /api/models failed: ${modelListError}`
      : "Feature importance and SHAP are reported separately for the selected loaded model.";
  }
}

initNavigation();
initDashboard();
initPrediction();
initModelPerformance();
initDataset();
initExplainability();
initUtilityControls();

if (window.lucide) window.lucide.createIcons();
checkBackend();
