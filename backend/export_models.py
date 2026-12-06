"""Export notebook-trained sklearn/xgboost pipelines without retraining.

Run this from the notebook after the five variables are trained:

    joblib.dump({
        "lr_model": lr_model,
        "dt_model": dt_model,
        "rf_model": rf_model,
        "svm_model": svm_model,
        "xgb_model": xgb_model,
    }, "notebook_models.joblib")

Then run:
    python export_models.py --source notebook_models.joblib
"""

import argparse
import joblib
from pathlib import Path


MAPPING = {
    "lr_model": "logistic_regression.joblib",
    "dt_model": "decision_tree.joblib",
    "rf_model": "random_forest.joblib",
    "svm_model": "svm.joblib",
    "xgb_model": "xgboost.joblib",
}


def export_models(source: Path, destination: Path) -> None:
    bundle = joblib.load(source)
    if not isinstance(bundle, dict):
        raise ValueError("Source must be a dictionary of already-trained notebook model variables.")

    destination.mkdir(parents=True, exist_ok=True)
    missing = [name for name in MAPPING if name not in bundle]
    if missing:
        raise ValueError(f"Missing trained model variables: {', '.join(missing)}")

    for variable_name, filename in MAPPING.items():
        joblib.dump(bundle[variable_name], destination / filename)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--destination", type=Path, default=Path(__file__).resolve().parents[1] / "models")
    args = parser.parse_args()
    export_models(args.source, args.destination)
