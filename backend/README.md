# Student Dropout Prediction Backend

FastAPI backend for the enrollment-time, three-class student outcome model.

## Current integration

All five retrained existing notebook pipelines are exported in `../models/`. Dataset analytics are derived from `../dataset/data.csv`. Model comparison metrics remain sourced from the verified notebook outputs.

## Architecture

- `app/main.py`: application startup and CORS
- `app/api/routes`: health, model, prediction, analytics, and explainability endpoints
- `app/services`: model and prediction orchestration
- `app/utils`: model loading and exact feature-frame construction
- `app/schemas`: Pydantic request and response validation

Model paths are resolved relative to the repository, not the current working directory. `/api/health` and `/api/models` report per-model load errors as well as loaded status. On Render, set `CORS_ORIGINS` to the exact Vercel site origin(s), comma-separated; include local origins only when needed.

## Installation

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## Export existing notebook models

In the notebook, after all five model variables have been fitted, save the trained objects:

```python
import joblib
joblib.dump({
    "lr_model": lr_model,
    "dt_model": dt_model,
    "rf_model": rf_model,
    "svm_model": svm_model,
    "xgb_model": xgb_model,
}, "notebook_models.joblib")
```

Copy `notebook_models.joblib` to the backend directory and export it:

```bash
python export_models.py --source notebook_models.joblib
```

This writes the five artifacts to `models/`; it does not retrain any model.

## Start server

```bash
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Swagger: http://127.0.0.1:8000/docs

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend and model loading status |
| GET | `/api/models` | Available model status |
| GET | `/api/models/{model_name}` | Selected model information |
| POST | `/api/predict` | Three-class prediction |
| GET | `/api/analytics/model-comparison` | Notebook-recorded metrics |
| GET | `/api/analytics/overview` | Verified dataset overview |
| GET | `/api/explainability/feature-importance` | Model feature importance |
| POST | `/api/explainability/shap` | Student-level SHAP explanation |

## Prediction request

The request uses the 24 notebook input features. A shorter example:

```json
{
  "model_name": "xgboost",
  "student": {
    "Marital status": 1,
    "Application mode": 17,
    "Application order": 5,
    "Course": 171,
    "Daytime/evening attendance": 1,
    "Previous qualification": 1,
    "Previous qualification (grade)": 130,
    "Nacionality": 1,
    "Mother's qualification": 19,
    "Father's qualification": 12,
    "Mother's occupation": 5,
    "Father's occupation": 9,
    "Admission grade": 127,
    "Displaced": 1,
    "Educational special needs": 0,
    "Debtor": 0,
    "Tuition fees up to date": 1,
    "Gender": 1,
    "Scholarship holder": 0,
    "Age at enrollment": 20,
    "International": 0,
    "Unemployment rate": 10.8,
    "Inflation rate": 1.4,
    "GDP": 1.74
  }
}
```

## Tests

```bash
cd backend
pytest -q
```

Tests cover validation, model status, metrics, analytics, unavailable artifacts, and real-artifact prediction when a model is present.
