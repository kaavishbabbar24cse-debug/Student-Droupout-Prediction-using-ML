import logging
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import analytics, explainability, health, models, predictions
from app.services.explainability_service import ExplainabilityService
from app.services.model_service import ModelService
from app.services.prediction_service import PredictionService

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="Student Dropout Prediction API",
    description="Explainable early-warning backend for student academic outcomes.",
    version="1.0.0",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "https://student-droupout-prediction-using-m-five.vercel.app,http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:3000,http://localhost:3000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.state.model_service = ModelService()
app.state.prediction_service = PredictionService(app.state.model_service)
app.state.explainability_service = ExplainabilityService(app.state.model_service)

app.include_router(health.router)
app.include_router(models.router)
app.include_router(predictions.router)
app.include_router(analytics.router)
app.include_router(explainability.router)
