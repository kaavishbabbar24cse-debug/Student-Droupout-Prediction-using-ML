from fastapi import APIRouter, Request

from app.core.config import DEFAULT_MODEL

router = APIRouter(prefix="/api/models", tags=["models"])


@router.get("")
def list_models(request: Request):
    return {
        "available_models": request.app.state.model_service.status(),
        "default_model": DEFAULT_MODEL,
    }


@router.get("/{model_name}")
def model_info(model_name: str, request: Request):
    identifier, model = request.app.state.model_service.get_model(model_name)
    display_name = next(
        item["display_name"] for item in request.app.state.model_service.status()
        if item["identifier"] == identifier
    )
    return {
        "identifier": identifier,
        "display_name": display_name,
        "loaded": True,
        "default": identifier == DEFAULT_MODEL,
        "model_type": type(model).__name__,
    }
