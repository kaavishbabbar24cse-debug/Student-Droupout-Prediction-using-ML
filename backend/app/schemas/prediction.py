from typing import Dict, Optional

from pydantic import BaseModel, ConfigDict, Field


FEATURE_NAMES = [
    "Marital status",
    "Application mode",
    "Application order",
    "Course",
    "Daytime/evening attendance\t",
    "Previous qualification",
    "Previous qualification (grade)",
    "Nacionality",
    "Mother's qualification",
    "Father's qualification",
    "Mother's occupation",
    "Father's occupation",
    "Admission grade",
    "Displaced",
    "Educational special needs",
    "Debtor",
    "Tuition fees up to date",
    "Gender",
    "Scholarship holder",
    "Age at enrollment",
    "International",
    "Unemployment rate",
    "Inflation rate",
    "GDP",
]

CATEGORICAL_FEATURES = {
    "Marital status",
    "Application mode",
    "Application order",
    "Course",
    "Previous qualification",
    "Nacionality",
    "Mother's qualification",
    "Father's qualification",
    "Mother's occupation",
    "Father's occupation",
    "Displaced",
    "Educational special needs",
    "Debtor",
    "Tuition fees up to date",
    "Gender",
    "Scholarship holder",
    "International",
}


class StudentFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")

    marital_status: float = Field(..., alias="Marital status")
    application_mode: float = Field(..., alias="Application mode")
    application_order: float = Field(..., alias="Application order")
    course: float = Field(..., alias="Course")
    attendance: float = Field(..., alias="Daytime/evening attendance")
    previous_qualification: float = Field(..., alias="Previous qualification")
    previous_qualification_grade: float = Field(..., alias="Previous qualification (grade)")
    nacionality: float = Field(..., alias="Nacionality")
    mothers_qualification: float = Field(..., alias="Mother's qualification")
    fathers_qualification: float = Field(..., alias="Father's qualification")
    mothers_occupation: float = Field(..., alias="Mother's occupation")
    fathers_occupation: float = Field(..., alias="Father's occupation")
    admission_grade: float = Field(..., alias="Admission grade")
    displaced: float = Field(..., alias="Displaced")
    educational_special_needs: float = Field(..., alias="Educational special needs")
    debtor: float = Field(..., alias="Debtor")
    tuition_fees_up_to_date: float = Field(..., alias="Tuition fees up to date")
    gender: float = Field(..., alias="Gender")
    scholarship_holder: float = Field(..., alias="Scholarship holder")
    age_at_enrollment: float = Field(..., alias="Age at enrollment")
    international: float = Field(..., alias="International")
    unemployment_rate: float = Field(..., alias="Unemployment rate")
    inflation_rate: float = Field(..., alias="Inflation rate")
    gdp: float = Field(..., alias="GDP")

    def to_feature_dict(self) -> Dict[str, float]:
        result = {}
        for field_name, field_info in type(self).model_fields.items():
            result[field_info.alias] = getattr(self, field_name)
        return result


class PredictionRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    student: StudentFeatures
    model_name: Optional[str] = None
