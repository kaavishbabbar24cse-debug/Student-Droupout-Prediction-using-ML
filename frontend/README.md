# Student Insight Frontend

Responsive, framework-free dashboard for the Student Dropout Prediction research project. It includes six navigable views: Overview, Student Prediction, Model Performance, Explainable AI, Dataset Insights, and About Project.

## Run locally

Open a terminal in the repository root and serve the frontend directory over HTTP (ES modules require an HTTP origin):

```powershell
py -m http.server 5500 --directory frontend
```

Open <http://127.0.0.1:5500>.

The UI starts in an availability-aware mode. On localhost it uses `http://127.0.0.1:8000` by default; elsewhere it does not fall back to a user's own localhost. When FastAPI is running and artifacts are loaded, the dashboard switches to live API status and notebook-verified static research metrics remain only for views with no live endpoint data. No prediction probabilities or SHAP values are fabricated.

## FastAPI integration

The API client is centralized in `js/api.js`. Configure the deployed Render API root in the `api-base-url` meta tag in `index.html`, or set `window.STUDENT_API_BASE_URL` before the module loads:

```html
<meta name="api-base-url" content="https://student-dropout-api-cr0a.onrender.com">
<script>
  window.STUDENT_API_BASE_URL = "https://student-dropout-api-cr0a.onrender.com";
</script>
<script type="module" src="./js/app.js"></script>
```

This is a static frontend: Vercel does not expose a dashboard environment variable to browser JavaScript automatically, and `.env.example` is documentation only. The production meta tag is configured for the supplied Render API root. Localhost uses the local FastAPI API by default; `window.STUDENT_API_BASE_URL` can override either base. On Render, set `CORS_ORIGINS` to a comma-separated list containing the exact deployed Vercel origin(s) as well as any local development origins. Do not use a wildcard for credentialed CORS.

The frontend uses these endpoints:

- `GET /api/health`
- `GET /api/models`
- `GET /api/models/{model_name}`
- `POST /api/predict`
- `GET /api/analytics/model-comparison`
- `GET /api/analytics/overview`
- `GET /api/explainability/feature-importance`
- `POST /api/explainability/shap`

Prediction requests use `{ "student": { ...24 notebook feature columns... }, "model_name": "xgboost" }`. The prediction page presents dataset-defined categorical values as readable dropdown labels and submits their original numeric codes; numerical grades and indicators remain number inputs. It validates response classes and probability values and displays only real API responses. SVM probabilities are omitted because the trained SVM has `probability=False`. XGBoost is selected by default.

`GET /api/health` reports each artifact's loaded state and a diagnostic when an artifact is missing or fails to load. Live prediction and SHAP calls require the trained pipeline artifacts to be available to the backend.

## Explainability behavior

The Explainable AI page uses the health response and model catalog to populate its selector, then verifies the selected model with `GET /api/models/{model_name}`. Global feature importance and individual SHAP support are displayed independently using the selected model's API responses. SHAP is requested only for the latest successful prediction when its model matches the selected model; the RBF SVM remains explicitly unsupported. Encoded one-hot feature names are translated with the dataset category labels where available.

## Research data and charts

The static outcome distribution and evaluation figures in `js/data.js` come from the checked-in notebook outputs. Confusion matrices and SHAP values were not available as verified static results, so those views display pending states until the backend returns actual data. Chart.js is loaded from jsDelivr and icons from Lucide's CDN.
