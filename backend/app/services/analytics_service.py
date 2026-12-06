from pathlib import Path

import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATASET_PATH = PROJECT_ROOT / "dataset" / "data.csv"

SEMESTER_COLUMNS = [
    "Curricular units 1st sem (credited)",
    "Curricular units 1st sem (enrolled)",
    "Curricular units 1st sem (evaluations)",
    "Curricular units 1st sem (approved)",
    "Curricular units 1st sem (grade)",
    "Curricular units 1st sem (without evaluations)",
    "Curricular units 2nd sem (credited)",
    "Curricular units 2nd sem (enrolled)",
    "Curricular units 2nd sem (evaluations)",
    "Curricular units 2nd sem (approved)",
    "Curricular units 2nd sem (grade)",
    "Curricular units 2nd sem (without evaluations)",
]


def load_dataset_overview():
    frame = pd.read_csv(DATASET_PATH, sep=";")
    target_counts = frame["Target"].value_counts().to_dict()
    enrollment_frame = frame.drop(columns=SEMESTER_COLUMNS)
    feature_count = enrollment_frame.drop(columns=["Target"]).shape[1]
    return {
        "total_student_records": int(len(frame)),
        "target_distribution": {
            label: int(target_counts.get(label, 0))
            for label in ("Dropout", "Enrolled", "Graduate")
        },
        "feature_count": int(feature_count),
        "test_record_count": 885,
        "source": "dataset/data.csv plus verified notebook split",
        "target_classes": ["Dropout", "Enrolled", "Graduate"],
        "original_feature_count": int(frame.shape[1] - 1),
    }


MODEL_COMPARISON = {
    "logistic_regression": {
        "display_name": "Logistic Regression",
        "training_accuracy": 0.6939813506640294,
        "accuracy": 0.6225988700564972,
        "macro_f1": 0.51,
        "classification_report": {
            "Dropout": {"precision": 0.66, "recall": 0.59, "f1-score": 0.62, "support": 284},
            "Enrolled": {"precision": 0.26, "recall": 0.12, "f1-score": 0.16, "support": 159},
            "Graduate": {"precision": 0.65, "recall": 0.82, "f1-score": 0.73, "support": 442},
        },
    },
    "decision_tree": {
        "display_name": "Decision Tree",
        "training_accuracy": 1.0,
        "accuracy": 0.559322033898305,
        "macro_f1": 0.50,
        "classification_report": {
            "Dropout": {"precision": 0.56, "recall": 0.55, "f1-score": 0.56, "support": 284},
            "Enrolled": {"precision": 0.27, "recall": 0.28, "f1-score": 0.27, "support": 159},
            "Graduate": {"precision": 0.67, "recall": 0.67, "f1-score": 0.67, "support": 442},
        },
    },
    "random_forest": {
        "display_name": "Random Forest",
        "training_accuracy": 1.0,
        "accuracy": 0.632768361581921,
        "macro_f1": 0.50,
        "classification_report": {
            "Dropout": {"precision": 0.64, "recall": 0.61, "f1-score": 0.62, "support": 284},
            "Enrolled": {"precision": 0.35, "recall": 0.09, "f1-score": 0.14, "support": 159},
            "Graduate": {"precision": 0.65, "recall": 0.84, "f1-score": 0.73, "support": 442},
        },
    },
    "svm": {
        "display_name": "SVM",
        "training_accuracy": 0.7253461429782424,
        "accuracy": 0.6350282485875707,
        "macro_f1": 0.48,
        "classification_report": {
            "Dropout": {"precision": 0.64, "recall": 0.59, "f1-score": 0.62, "support": 284},
            "Enrolled": {"precision": 0.45, "recall": 0.06, "f1-score": 0.10, "support": 159},
            "Graduate": {"precision": 0.64, "recall": 0.87, "f1-score": 0.74, "support": 442},
        },
    },
    "xgboost": {
        "display_name": "XGBoost",
        "training_accuracy": 0.7355185080531224,
        "accuracy": 0.6384180790960452,
        "macro_f1": 0.51,
        "classification_report": {
            "Dropout": {"precision": 0.65, "recall": 0.62, "f1-score": 0.63, "support": 284},
            "Enrolled": {"precision": 0.34, "recall": 0.11, "f1-score": 0.17, "support": 159},
            "Graduate": {"precision": 0.66, "recall": 0.84, "f1-score": 0.74, "support": 442},
        },
    },
}
