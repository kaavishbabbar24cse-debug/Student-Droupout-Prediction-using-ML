import pandas as pd
from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)
DATASET = r"C:\Users\kaavi\OneDrive\文档\Projects\Student Dropout Prediction\dataset\data.csv"


def dataset_student():
    frame = pd.read_csv(DATASET, sep=";")
    row = frame.iloc[0]
    names = [
        "Marital status", "Application mode", "Application order", "Course",
        "Daytime/evening attendance\t", "Previous qualification",
        "Previous qualification (grade)", "Nacionality",
        "Mother's qualification", "Father's qualification",
        "Mother's occupation", "Father's occupation", "Admission grade",
        "Displaced", "Educational special needs", "Debtor",
        "Tuition fees up to date", "Gender", "Scholarship holder",
        "Age at enrollment", "International", "Unemployment rate",
        "Inflation rate", "GDP",
    ]
    student = {
        name: row[name].item() if hasattr(row[name], "item") else row[name]
        for name in names
    }
    student["Daytime/evening attendance"] = student.pop("Daytime/evening attendance\t")
    return student


def test_all_real_model_artifacts_predict_from_dataset_row():
    student = dataset_student()
    for model_name in (
        "logistic_regression",
        "decision_tree",
        "random_forest",
        "svm",
        "xgboost",
    ):
        response = client.post(
            "/api/predict",
            json={"student": student, "model_name": model_name},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        assert body["model"] == model_name
        assert body["predicted_class"] in {"Dropout", "Enrolled", "Graduate"}
        if model_name == "svm":
            assert body["probabilities"] is None
            assert body["dropout_risk_probability"] is None
        else:
            assert set(body["probabilities"]) == {"Dropout", "Enrolled", "Graduate"}


def test_xgboost_shap_and_svm_explicit_unsupported():
    student = dataset_student()

    xgboost = client.post(
        "/api/explainability/shap",
        json={"student": student, "model_name": "xgboost"},
    )
    assert xgboost.status_code == 200
    assert xgboost.json()["supported"] is True
    assert xgboost.json()["contributions"]

    svm = client.post(
        "/api/explainability/shap",
        json={"student": student, "model_name": "svm"},
    )
    assert svm.status_code == 200
    assert svm.json()["supported"] is False
    assert svm.json()["contributions"] == []
