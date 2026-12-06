from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

VALID_STUDENT = {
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
    "GDP": 1.74,
}


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["api_version"] == "1.0.0"


def test_model_list_and_default():
    response = client.get("/api/models")
    assert response.status_code == 200
    body = response.json()
    assert body["default_model"] == "xgboost"
    assert len(body["available_models"]) == 5


def test_model_unavailable_error():
    response = client.get("/api/models/decision_tree")
    assert response.status_code in (200, 503)
    if response.status_code == 503:
        assert "not available" in response.text


def test_missing_feature_is_invalid():
    incomplete = dict(VALID_STUDENT)
    incomplete.pop("GDP")
    response = client.post("/api/predict", json={"student": incomplete})
    assert response.status_code == 422


def test_unknown_feature_is_invalid():
    extra = dict(VALID_STUDENT)
    extra["Secret"] = 1
    response = client.post("/api/predict", json={"student": extra})
    assert response.status_code == 422


def test_analytics_endpoints():
    comparison = client.get("/api/analytics/model-comparison")
    overview = client.get("/api/analytics/overview")
    assert comparison.status_code == 200
    assert comparison.json()["models"]["xgboost"]["accuracy"] == 0.6384180790960452
    assert overview.status_code == 200
    assert overview.json()["total_student_records"] == 4424


def test_real_prediction_or_unavailable_error():
    response = client.post(
        "/api/predict",
        json={"student": VALID_STUDENT, "model_name": "xgboost"},
    )
    assert response.status_code in (200, 503)


def test_feature_importance_or_unavailable():
    response = client.get("/api/explainability/feature-importance?model_name=xgboost")
    assert response.status_code in (200, 503)


def test_shap_or_unavailable():
    response = client.post(
        "/api/explainability/shap",
        json={"student": VALID_STUDENT, "model_name": "xgboost"},
    )
    assert response.status_code in (200, 503)
