import { getHealth } from "./api.js";
import { initNavigation } from "./navigation.js";
import { initDashboard } from "./dashboard.js";
import { initPrediction, setModelAvailability } from "./prediction.js";
import { initModelPerformance } from "./model-performance.js";
import { initExplainability } from "./explainability.js";
import { initDataset } from "./dataset.js";

let toastTimer;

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
  try {
    const response = await getHealth();
    if (!response || !Array.isArray(response.available_models)) {
      throw new Error("Backend health response did not match the expected API shape.");
    }
    setModelAvailability(response.available_models);
    window.dispatchEvent(new CustomEvent("modelavailability", { detail: response.available_models }));
    document.querySelectorAll(".environment-pill").forEach(pill => {
      pill.innerHTML = "<span></span> LIVE API";
    });
    const sidebarStatus = document.querySelector(".sidebar-status");
    if (sidebarStatus) {
      sidebarStatus.querySelector("strong").textContent = "Backend connected";
      sidebarStatus.querySelector("small").textContent = `${response.loaded_model_count ?? response.available_models.filter(item => item.loaded).length} models loaded`;
    }
    const predictionAlert = document.querySelector(".prediction-layout")?.previousElementSibling;
    if (predictionAlert?.matches(".preview-alert")) {
      predictionAlert.querySelector("strong").textContent = "Live API connected";
      predictionAlert.querySelector("span").textContent = "Predictions and supported explanations are returned by the connected FastAPI backend.";
    }
    const explanationAlert = document.querySelector(".info-alert");
    if (explanationAlert) {
      explanationAlert.querySelector("strong").textContent = "Live model explanations available";
      explanationAlert.querySelector("span").textContent = "Feature importance and supported SHAP endpoints are connected to the exported model artifacts.";
    }
  } catch (error) {
    setModelAvailability([]);
    window.dispatchEvent(new CustomEvent("modelavailability", { detail: [] }));
    console.info(`Preview mode active: ${error.message}`);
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
