import logging
from typing import Dict

from app.core.config import DEFAULT_MODEL, MODEL_FILES, MODELS_DIR
from app.core.exceptions import ModelUnavailableError
from app.utils.model_loader import load_available_models

logger = logging.getLogger(__name__)


class ModelService:
    def __init__(self, models_dir=MODELS_DIR):
        self.models_dir = models_dir
        self.model_errors: Dict[str, str] = {}
        self.models: Dict[str, object] = load_available_models(
            models_dir,
            MODEL_FILES,
            self.model_errors,
        )
        label_encoder_path = models_dir / "xgb_label_encoder.joblib"
        self.label_encoder = None
        if label_encoder_path.is_file():
            try:
                import joblib
                self.label_encoder = joblib.load(label_encoder_path)
            except Exception:
                logger.exception("Failed to load XGBoost label encoder")
        logger.info("Loaded %d of %d model artifacts", len(self.models), len(MODEL_FILES))

    def normalize_name(self, model_name: str | None) -> str:
        if not model_name:
            return DEFAULT_MODEL
        normalized = model_name.strip().lower().replace("-", "_").replace(" ", "_")
        aliases = {
            "lr": "logistic_regression",
            "logistic": "logistic_regression",
            "dt": "decision_tree",
            "rf": "random_forest",
            "support_vector_machine": "svm",
        }
        return aliases.get(normalized, normalized)

    def get_model(self, model_name: str | None):
        identifier = self.normalize_name(model_name)
        if identifier not in MODEL_FILES:
            raise ModelUnavailableError(identifier)
        if identifier not in self.models:
            raise ModelUnavailableError(identifier)
        return identifier, self.models[identifier]

    def status(self):
        return [
            {
                "identifier": identifier,
                "display_name": display_name,
                "loaded": identifier in self.models,
                "default": identifier == DEFAULT_MODEL,
                "error": self.model_errors.get(identifier),
            }
            for identifier, (display_name, _) in MODEL_FILES.items()
        ]
