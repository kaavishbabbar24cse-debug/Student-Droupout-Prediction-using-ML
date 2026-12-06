import pandas as pd

from app.schemas.prediction import FEATURE_NAMES


def build_feature_frame(feature_values: dict) -> pd.DataFrame:
    normalized = dict(feature_values)
    if "Daytime/evening attendance" in normalized:
        normalized["Daytime/evening attendance\t"] = normalized.pop("Daytime/evening attendance")

    missing = [name for name in FEATURE_NAMES if name not in normalized]
    if missing:
        raise ValueError(f"Missing required features: {', '.join(missing)}")

    # Extra keys are rejected at the Pydantic boundary. Keep notebook feature order.
    for name in normalized:
        if name not in FEATURE_NAMES:
            raise ValueError(f"Unknown feature: {name}")
    return pd.DataFrame([[normalized[name] for name in FEATURE_NAMES]], columns=FEATURE_NAMES)
