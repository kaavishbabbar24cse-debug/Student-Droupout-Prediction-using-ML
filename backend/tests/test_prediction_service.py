import numpy as np

from app.services.model_service import ModelService
from app.services.prediction_service import PredictionService


class DummyProbabilityModel:
    classes_ = np.array(["Dropout", "Enrolled", "Graduate"])

    def predict(self, frame):
        return np.array(["Graduate"])

    def predict_proba(self, frame):
        return np.array([[0.15, 0.20, 0.65]])


class DummyNoProbabilityModel:
    def predict(self, frame):
        return np.array(["Dropout"])


def valid_features():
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
    return {name: 1 for name in names}


def test_dummy_probability_contract():
    service = ModelService(models_dir=__import__("pathlib").Path("models_not_present"))
    assert all(
        status["loaded"] is False and "artifact missing" in status["error"].lower()
        for status in service.status()
    )
    service.models = {
        "logistic_regression": DummyProbabilityModel(),
        "decision_tree": DummyProbabilityModel(),
        "random_forest": DummyProbabilityModel(),
        "svm": DummyNoProbabilityModel(),
        "xgboost": DummyProbabilityModel(),
    }
    predictor = PredictionService(service)

    for model_name in service.models:
        result = predictor.predict(valid_features(), model_name)
        assert result["model_name"] == model_name
        assert result["predicted_class"] in {"Dropout", "Enrolled", "Graduate"}
        if model_name == "svm":
            assert result["probabilities"] is None
            assert result["dropout_risk_probability"] is None
        else:
            assert set(result["probabilities"]) == {"Dropout", "Enrolled", "Graduate"}
