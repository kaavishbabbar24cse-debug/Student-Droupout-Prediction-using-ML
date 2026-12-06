import os
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent
_models_dir_value = os.getenv("MODELS_DIR")
if _models_dir_value:
    _models_path = Path(_models_dir_value).expanduser()
    MODELS_DIR = (_models_path if _models_path.is_absolute() else (BACKEND_DIR / _models_path).resolve())
else:
    MODELS_DIR = (PROJECT_ROOT / "models").resolve()

API_VERSION = "1.0.0"
DEFAULT_MODEL = "xgboost"

MODEL_FILES = {
    "logistic_regression": ("Logistic Regression", ["logistic_regression.joblib", "lr_model.joblib"]),
    "decision_tree": ("Decision Tree", ["decision_tree.joblib", "dt_model.joblib"]),
    "random_forest": ("Random Forest", ["random_forest.joblib", "rf_model.joblib"]),
    "svm": ("SVM", ["svm.joblib", "svm_model.joblib"]),
    "xgboost": ("XGBoost", ["xgboost.joblib", "xgb_model.joblib"]),
}

CLASS_NAMES = ["Dropout", "Enrolled", "Graduate"]

