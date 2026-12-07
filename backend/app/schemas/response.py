from typing import Dict, List, Optional

from pydantic import BaseModel


class PredictionResponse(BaseModel):
    success: bool
    model: str
    predicted_class: str
    predicted_probability: Optional[float]
    probabilities: Optional[Dict[str, float]]
    dropout_risk_probability: Optional[float]
    model_name: str
    disclaimer: str


class ModelStatus(BaseModel):
    identifier: str
    display_name: str
    loaded: bool
    default: bool
    error: Optional[str] = None

