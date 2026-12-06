from pathlib import Path
from typing import Dict, Optional

import joblib


def find_model_file(models_dir: Path, candidates: list[str]) -> Optional[Path]:
    for candidate in candidates:
        path = models_dir / candidate
        if path.is_file():
            return path
    return None


def load_joblib(path: Path):
    return joblib.load(path)


def load_available_models(models_dir: Path, model_files: Dict[str, tuple]) -> Dict[str, object]:
    loaded = {}
    for identifier, (_, candidates) in model_files.items():
        path = find_model_file(models_dir, candidates)
        if path:
            try:
                loaded[identifier] = load_joblib(path)
            except Exception:
                continue
    return loaded
