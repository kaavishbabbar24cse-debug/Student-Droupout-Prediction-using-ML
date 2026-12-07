import logging
from pathlib import Path
from typing import Dict, Optional

import joblib

logger = logging.getLogger(__name__)


def find_model_file(models_dir: Path, candidates: list[str]) -> Optional[Path]:
    for candidate in candidates:
        path = models_dir / candidate
        if path.is_file():
            return path
    return None


def load_joblib(path: Path):
    return joblib.load(path)


def load_available_models(
    models_dir: Path,
    model_files: Dict[str, tuple],
    errors: Optional[Dict[str, str]] = None,
) -> Dict[str, object]:
    loaded = {}
    for identifier, (_, candidates) in model_files.items():
        path = find_model_file(models_dir, candidates)
        if path is None:
            message = f"Model artifact missing; expected one of: {', '.join(candidates)}."
            logger.error("%s: %s", identifier, message)
            if errors is not None:
                errors[identifier] = message
            continue
        try:
            loaded[identifier] = load_joblib(path)
        except Exception as exc:
            message = (
                f"Could not load {path.name} ({type(exc).__name__}). "
                "Check the artifact and installed package versions."
            )
            logger.exception("Failed to load model artifact for %s", identifier)
            if errors is not None:
                errors[identifier] = message
    return loaded
