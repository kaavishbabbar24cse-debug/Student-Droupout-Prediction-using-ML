import numpy as np

from app.core.config import CLASS_NAMES
from app.core.exceptions import PredictionError
from app.services.model_service import ModelService
from app.utils.preprocessing import build_feature_frame


class PredictionService:
    def __init__(self, model_service: ModelService):
        self.model_service = model_service

    def predict(self, feature_values: dict, model_name: str | None = None):
        try:
            frame = build_feature_frame(feature_values)
            identifier, model = self.model_service.get_model(model_name)
        except ValueError as exc:
            raise PredictionError(str(exc))

        try:
            raw_prediction = model.predict(frame)
            prediction = raw_prediction[0]
            if identifier == "xgboost":
                string_prediction = str(prediction)
                if string_prediction in CLASS_NAMES:
                    predicted_class = string_prediction
                else:
                    encoded = int(prediction)
                    if self.model_service.label_encoder is not None:
                        predicted_class = str(self.model_service.label_encoder.inverse_transform([encoded])[0])
                    else:
                        predicted_class = CLASS_NAMES[encoded]
            elif isinstance(prediction, (np.integer, int)):
                predicted_class = CLASS_NAMES[int(prediction)]
            else:
                predicted_class = str(prediction)
        except Exception as exc:
            raise PredictionError(f"Prediction failed: {exc}")

        probabilities = None
        dropout_risk = None
        predicted_probability = None

        if hasattr(model, "predict_proba"):
            try:
                raw_probabilities = model.predict_proba(frame)[0]
                if identifier == "xgboost":
                    class_names = CLASS_NAMES
                else:
                    classes = getattr(model, "classes_", None)
                    if classes is None and hasattr(model, "named_steps"):
                        classes = getattr(model.named_steps["classifier"], "classes_", None)
                    class_names = [str(value) for value in classes] if classes is not None else CLASS_NAMES

                probabilities = {
                    name: float(raw_probabilities[index])
                    for index, name in enumerate(class_names)
                }

                if predicted_class in probabilities:
                    predicted_probability = probabilities[predicted_class]
                dropout_risk = probabilities.get("Dropout")
            except Exception:
                probabilities = None

        return {
            "success": True,
            "model": identifier,
            "predicted_class": predicted_class,
            "predicted_probability": predicted_probability,
            "probabilities": probabilities,
            "dropout_risk_probability": dropout_risk,
            "model_name": identifier,
            "disclaimer": "Prediction supports early-warning screening and must not replace professional academic judgment.",
        }
