from fastapi import APIRouter, Request

from app.core.config import API_VERSION

router = APIRouter(prefix="/api/health", tags=["health"])


@router.get("")
def health(request: Request):
    model_service = request.app.state.model_service
    statuses = model_service.status()
    loaded_count = sum(item["loaded"] for item in statuses)
    return {
        "status": "ok",
        "api_version": API_VERSION,
        "model_loading_status": "ready" if loaded_count else "no models loaded",
        "loaded_model_count": loaded_count,
        "available_models": statuses,
    }
