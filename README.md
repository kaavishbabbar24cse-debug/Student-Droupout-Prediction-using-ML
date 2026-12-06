# Student Dropout Prediction using ML

Explainable ML-based early-warning dashboard for predicting `Dropout`, `Enrolled`, or `Graduate` using 24 admission-time and enrollment-time features.

## Repository

- `frontend/` — responsive HTML/CSS/JavaScript dashboard
- `backend/` — FastAPI API and ML services
- `models/` — exported Joblib model pipelines and XGBoost LabelEncoder
- `dataset/data.csv` — UCI-style semicolon-separated research dataset
- `notebooks/` — original research notebook

## Run locally

Start the backend:

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Start the frontend:

```powershell
cd frontend
python -m http.server 5500 --directory .
```

Open:

- Dashboard: http://127.0.0.1:5500
- Swagger: http://127.0.0.1:8000/docs

## API endpoints

- `GET /api/health`
- `GET /api/models`
- `GET /api/models/{model_name}`
- `POST /api/predict`
- `GET /api/analytics/model-comparison`
- `GET /api/analytics/overview`
- `GET /api/explainability/feature-importance`
- `POST /api/explainability/shap`

## Testing

```powershell
cd backend
python -m pytest -q
```

The current SVM artifact was trained with `probability=False`; it returns a class only and does not return fake probabilities. SHAP is implemented for Logistic Regression, Decision Tree, Random Forest, and XGBoost. RBF SVM SHAP is explicitly reported unsupported.