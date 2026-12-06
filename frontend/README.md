# Student Insight Frontend

Responsive, framework-free dashboard for the Student Dropout Prediction research project. It includes six navigable views: Overview, Student Prediction, Model Performance, Explainable AI, Dataset Insights, and About Project.

## Run locally

Open a terminal in the repository root and serve the frontend directory over HTTP (ES modules require an HTTP origin):

```powershell
py -m http.server 5500 --directory frontend
```

Open <http://127.0.0.1:5500>.

The UI starts in an availability-aware mode. When FastAPI is running and artifacts are loaded, the dashboard switches to live API status and notebook-verified static research metrics remain only for views with no live endpoint data. No prediction probabilities or SHAP values are fabricated.

## FastAPI integration

The API client is centralized in `js/api.js`, with a default base URL of `http://127.0.0.1:8000`. Configure another local API base before the module loads:

```html
<script>
  window.STUDENT_API_BASE_URL = "http://127.0.0.1:8000";
</script>
<script type="module" src="./js/app.js"></script>
```

The frontend uses these endpoints:

- `GET /api/health`
- `GET /api/models`
- `GET /api/models/{model_name}`
- `POST /api/predict`
- `GET /api/analytics/model-comparison`
- `GET /api/analytics/overview`
- `GET /api/explainability/feature-importance`
- `POST /api/explainability/shap`

Prediction requests use `{ "student": { ...24 notebook feature columns... }, "model_name": "xgboost" }`. The prediction page sends numeric feature values, validates the response classes and probability shapes, and displays only real API responses. The XGBoost model is selected by default.

For browser API access, allow the frontend's origin in FastAPI CORS settings (for example `http://127.0.0.1:5500`). Live prediction and SHAP calls require the actual trained pipeline artifacts to be exported and available to the backend.

## Research data and charts

The static outcome distribution and evaluation figures in `js/data.js` come from the checked-in notebook outputs. Confusion matrices and SHAP values were not available as verified static results, so those views display pending states until the backend returns actual data. Chart.js is loaded from jsDelivr and icons from Lucide's CDN.
