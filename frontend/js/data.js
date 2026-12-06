export const outcomes = [
  { name: "Graduate", count: 2209, color: "#9b88df" },
  { name: "Dropout", count: 1421, color: "#6987e2" },
  { name: "Enrolled", count: 794, color: "#43ad9b" },
];

export const models = {
  logistic_regression: {
    name: "Logistic Regression",
    accuracy: 0.6225988700564972,
    macro: { precision: 0.52, recall: 0.51, f1: 0.51 },
    classes: {
      Dropout: { precision: 0.66, recall: 0.59, f1: 0.62, support: 284 },
      Enrolled: { precision: 0.26, recall: 0.12, f1: 0.16, support: 159 },
      Graduate: { precision: 0.65, recall: 0.82, f1: 0.73, support: 442 },
    },
  },
  decision_tree: {
    name: "Decision Tree",
    accuracy: 0.559322033898305,
    macro: { precision: 0.50, recall: 0.50, f1: 0.50 },
    classes: {
      Dropout: { precision: 0.56, recall: 0.55, f1: 0.56, support: 284 },
      Enrolled: { precision: 0.27, recall: 0.28, f1: 0.27, support: 159 },
      Graduate: { precision: 0.67, recall: 0.67, f1: 0.67, support: 442 },
    },
  },
  random_forest: {
    name: "Random Forest",
    accuracy: 0.632768361581921,
    macro: { precision: 0.55, recall: 0.51, f1: 0.50 },
    classes: {
      Dropout: { precision: 0.64, recall: 0.61, f1: 0.62, support: 284 },
      Enrolled: { precision: 0.35, recall: 0.09, f1: 0.14, support: 159 },
      Graduate: { precision: 0.65, recall: 0.84, f1: 0.73, support: 442 },
    },
  },
  svm: {
    name: "SVM",
    accuracy: 0.6350282485875707,
    macro: { precision: 0.58, recall: 0.51, f1: 0.48 },
    classes: {
      Dropout: { precision: 0.64, recall: 0.59, f1: 0.62, support: 284 },
      Enrolled: { precision: 0.45, recall: 0.06, f1: 0.10, support: 159 },
      Graduate: { precision: 0.64, recall: 0.87, f1: 0.74, support: 442 },
    },
  },
  xgboost: {
    name: "XGBoost",
    accuracy: 0.6384180790960452,
    macro: { precision: 0.55, recall: 0.52, f1: 0.51 },
    exactMacroF1: 0.5146087376716245,
    classes: {
      Dropout: { precision: 0.65, recall: 0.62, f1: 0.63, support: 284 },
      Enrolled: { precision: 0.34, recall: 0.11, f1: 0.17, support: 159 },
      Graduate: { precision: 0.66, recall: 0.84, f1: 0.74, support: 442 },
    },
  },
};

export const featureGroups = [
  {
    title: "Admission information",
    id: "admission-fields",
    fields: [
      ["Marital status", "categorical"],
      ["Application mode", "categorical"],
      ["Application order", "categorical"],
      ["Course", "categorical"],
      ["Daytime/evening attendance", "numerical"],
      ["Previous qualification", "categorical"],
      ["Previous qualification (grade)", "numerical"],
      ["Nacionality", "categorical"],
      ["Mother's qualification", "categorical"],
      ["Father's qualification", "categorical"],
      ["Mother's occupation", "categorical"],
      ["Father's occupation", "categorical"],
      ["Admission grade", "numerical"],
    ],
  },
  {
    title: "Student context",
    id: "student-fields",
    fields: [
      ["Displaced", "categorical"],
      ["Educational special needs", "categorical"],
      ["Debtor", "categorical"],
      ["Tuition fees up to date", "categorical"],
      ["Gender", "categorical"],
      ["Scholarship holder", "categorical"],
      ["Age at enrollment", "numerical"],
      ["International", "categorical"],
    ],
  },
  {
    title: "Economic indicators",
    id: "economic-fields",
    fields: [
      ["Unemployment rate", "numerical"],
      ["Inflation rate", "numerical"],
      ["GDP", "numerical"],
    ],
  },
];

export const categoricalFeatures = new Set([
  "Marital status", "Application mode", "Application order", "Course",
  "Previous qualification", "Nacionality", "Mother's qualification",
  "Father's qualification", "Mother's occupation", "Father's occupation",
  "Displaced", "Educational special needs", "Debtor",
  "Tuition fees up to date", "Gender", "Scholarship holder", "International",
]);
