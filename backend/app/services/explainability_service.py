import numpy as np

from app.core.exceptions import PredictionError
from app.services.model_service import ModelService
from app.utils.preprocessing import build_feature_frame


class ExplainabilityService:
    def __init__(self, model_service: ModelService):
        self.model_service = model_service

    def feature_importance(self, model_name: str | None = None):
        identifier, model = self.model_service.get_model(model_name)
        classifier = model.named_steps.get("classifier") if hasattr(model, "named_steps") else model

        if hasattr(classifier, "feature_importances_"):
            values = classifier.feature_importances_
        elif hasattr(classifier, "coef_"):
            coef = np.asarray(classifier.coef_)
            values = np.mean(np.abs(coef), axis=0) if coef.ndim > 1 else np.abs(coef)
        else:
            return {
                "model_name": identifier,
                "supported": False,
                "feature_importance": [],
                "message": "Global feature importance is not supported by this model type.",
            }

        preprocessor = model.named_steps.get("preprocessor") if hasattr(model, "named_steps") else None
        if preprocessor is not None and hasattr(preprocessor, "get_feature_names_out"):
            names = list(preprocessor.get_feature_names_out())
        else:
            names = [f"feature_{index}" for index in range(len(values))]

        items = [
            {"feature": name, "importance": float(value)}
            for name, value in sorted(zip(names, values), key=lambda item: item[1], reverse=True)
        ]
        return {"model_name": identifier, "supported": True, "feature_importance": items}

    def shap(self, feature_values: dict, model_name: str | None = None):
        identifier, model = self.model_service.get_model(model_name)
        frame = build_feature_frame(feature_values)

        if identifier == "svm":
            return {
                "model_name": identifier,
                "supported": False,
                "contributions": [],
                "message": "SHAP is not available for the notebook's RBF SVM configuration.",
            }

        try:
            import shap
        except ImportError:
            return {
                "model_name": identifier,
                "supported": False,
                "contributions": [],
                "message": "SHAP is not installed in this backend environment.",
            }

        try:
            classifier = model.named_steps["classifier"]
            preprocessor = model.named_steps["preprocessor"]
            transformed = preprocessor.transform(frame)
            if hasattr(transformed, "toarray"):
                transformed = transformed.toarray()
            transformed = np.asarray(transformed, dtype=float)

            if hasattr(preprocessor, "get_feature_names_out"):
                names = list(preprocessor.get_feature_names_out())
            else:
                names = [f"feature_{index}" for index in range(transformed.shape[1])]

            if identifier in {"decision_tree", "random_forest", "xgboost"}:
                explainer = shap.TreeExplainer(classifier)
            elif identifier == "logistic_regression":
                explainer = shap.LinearExplainer(classifier, transformed)
            else:
                return {
                    "model_name": identifier,
                    "supported": False,
                    "contributions": [],
                    "message": "SHAP is not supported for this model configuration.",
                }

            shap_values = explainer(transformed)
            values = np.asarray(shap_values.values)

            if hasattr(classifier, "predict"):
                predicted = classifier.predict(transformed)[0]
            else:
                predicted = 0

            if identifier == "xgboost":
                class_index = int(predicted)
            else:
                classes = list(getattr(classifier, "classes_", ["Dropout", "Enrolled", "Graduate"]))
                try:
                    class_index = classes.index(predicted)
                except ValueError:
                    class_index = 0

            if values.ndim == 3:
                if values.shape[0] == 1:
                    candidate = values[0]
                    if candidate.ndim == 2:
                        if candidate.shape[1] > class_index:
                            contributions = candidate[:, class_index]
                        else:
                            contributions = candidate[:, 0]
                elif values.shape[2] > class_index:
                    contributions = values[0, :, class_index]
                else:
                    contributions = values[class_index, 0]
            elif values.ndim == 2:
                contributions = values[0]
            else:
                contributions = values.reshape(-1)

            items = [
                {"feature": name, "contribution": float(value), "direction": "positive" if value >= 0 else "negative"}
                for name, value in sorted(zip(names, contributions), key=lambda item: abs(item[1]), reverse=True)
            ]
            return {
                "model_name": identifier,
                "supported": True,
                "contributions": items,
                "message": "SHAP contributions are shown for the selected predicted class.",
            }
        except Exception as exc:
            raise PredictionError(f"SHAP explanation failed: {exc}")
