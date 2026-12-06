from fastapi import APIRouter, Request

from app.schemas.prediction import PredictionRequest
from app.schemas.response import PredictionResponse

router = APIRouter(prefix="/api/predict", tags=["predictions"])


@router.post("", response_model=PredictionResponse)
def predict(request: Request, payload: PredictionRequest):
    result = request.app.state.prediction_service.predict(
        payload.student.to_feature_dict(),
        payload.model_name,
    )
    return result
