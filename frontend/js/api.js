const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const isLocalDevelopment = localHosts.has(window.location.hostname);
const productionApiBaseUrl = "https://student-dropout-api-cr0a.onrender.com";
const configuredBase = (
  window.STUDENT_API_BASE_URL ||
  (isLocalDevelopment ? "http://127.0.0.1:8000" : document.querySelector('meta[name="api-base-url"]')?.content) ||
  productionApiBaseUrl
).trim();
export const API_BASE_URL = configuredBase.replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(
      "The deployed API URL is not configured. Set the api-base-url meta value to the Render API root."
    );
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    const message = error?.name === "TimeoutError"
      ? "The backend request timed out."
      : `Backend unavailable at ${API_BASE_URL}. Preview mode remains active.`;
    throw new ApiError(message);
  }

  let body;
  try {
    body = await response.json();
  } catch {
    throw new ApiError("The backend returned a response that was not valid JSON.", response.status);
  }
  if (!response.ok) {
    const detail = typeof body?.detail === "string" ? body.detail : `Request failed (${response.status}).`;
    throw new ApiError(detail, response.status);
  }
  return body;
}

export function getHealth() {
  return request("/api/health");
}

export function getModels() {
  return request("/api/models");
}

export function getModel(modelName) {
  return request(`/api/models/${encodeURIComponent(modelName)}`);
}

export function getModelComparison() {
  return request("/api/analytics/model-comparison");
}

export function getDatasetOverview() {
  return request("/api/analytics/overview");
}

export function getFeatureImportance(modelName) {
  return request(`/api/explainability/feature-importance?model_name=${encodeURIComponent(modelName)}`);
}

export function getShapExplanation(student, modelName) {
  return request("/api/explainability/shap", {
    method: "POST",
    body: JSON.stringify({ student, model_name: modelName }),
  });
}

export function predictStudent(student, modelName) {
  return request("/api/predict", {
    method: "POST",
    body: JSON.stringify({ student, model_name: modelName }),
  }).then(validatePrediction);
}

function validatePrediction(body) {
  const classes = ["Dropout", "Enrolled", "Graduate"];
  if (!body || !classes.includes(body.predicted_class) || typeof body.model_name !== "string") {
    throw new ApiError("Prediction response is missing a valid class or model identifier.");
  }
  if (body.predicted_probability !== null && body.predicted_probability !== undefined &&
      !isValidProbability(body.predicted_probability)) {
    throw new ApiError("Prediction response contains an invalid class probability.");
  }
  if (body.probabilities !== null && body.probabilities !== undefined) {
    if (typeof body.probabilities !== "object" || Array.isArray(body.probabilities)) {
      throw new ApiError("Prediction response contains an invalid probability map.");
    }
    for (const [label, value] of Object.entries(body.probabilities)) {
      if (!classes.includes(label) || typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
        throw new ApiError("Prediction response contains an invalid class probability.");
      }
    }
    if (classes.some(label => typeof body.probabilities[label] !== "number") ||
        Math.abs(Object.values(body.probabilities).reduce((total, value) => total + value, 0) - 1) > 0.01) {
      throw new ApiError("Prediction response does not contain a complete, normalized class probability map.");
    }
  }
  if (body.dropout_risk_probability !== null && body.dropout_risk_probability !== undefined &&
      !isValidProbability(body.dropout_risk_probability)) {
    throw new ApiError("Prediction response contains an invalid dropout risk probability.");
  }
  return body;
}

function isValidProbability(value) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1;
}
