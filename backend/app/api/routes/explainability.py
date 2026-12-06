from fastapi import APIRouter, Query, Request

from app.schemas.prediction import PredictionRequest

router = APIRouter(prefix="/api/explainability", tags=["explainability"])


@router.get("/feature-importance")
def feature_importance(request: Request, model_name: str | None = Query(None)):
    return request.app.state.explainability_service.feature_importance(model_name)


@router.post("/shap")
def shap_explanation(payload: PredictionRequest, request: Request):
    return request.app.state.explainability_service.shap(
        payload.student.to_feature_dict(),
        payload.model_name,
    )
