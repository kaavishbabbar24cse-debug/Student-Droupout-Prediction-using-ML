from fastapi import APIRouter

from app.schemas.prediction import FEATURE_NAMES
from app.services.analytics_service import load_dataset_overview, MODEL_COMPARISON

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/model-comparison")
def model_comparison():
    return {"source": "Student_Dropout_ML_Research.ipynb", "models": MODEL_COMPARISON}


@router.get("/overview")
def dataset_overview():
    overview = load_dataset_overview()
    return {
        **overview,
        "available_features": FEATURE_NAMES,
        "target_classes": ["Dropout", "Enrolled", "Graduate"],
    }
