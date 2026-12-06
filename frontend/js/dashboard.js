import { outcomes, models } from "./data.js";
import { getDatasetOverview, getModelComparison } from "./api.js";

const palette = {
  ink: "#7c889a",
  grid: "#edf0f5",
  blue: "#6686e3",
};

function renderLegend() {
  const total = outcomes.reduce((sum, item) => sum + item.count, 0);
  const legend = document.querySelector("#outcome-legend");
  if (!legend) return;
  legend.innerHTML = outcomes.map(item => {
    const percent = (item.count / total * 100).toFixed(1);
    return `<div class="legend-row"><span class="legend-color" style="background:${item.color}"></span><span class="legend-row-copy"><strong>${item.name}</strong><small>${percent}% of records</small></span><span class="legend-value">${item.count.toLocaleString()}</span></div>`;
  }).join("");
}

function chartFallback(canvas, message) {
  if (!canvas) return;
  const note = document.createElement("p");
  note.className = "chart-caption chart-fallback";
  note.textContent = message;
  canvas.replaceWith(note);
}

export function initDashboard() {
  renderLegend();
  if (!window.Chart) {
    chartFallback(document.querySelector("#outcome-chart"), "Chart library unavailable. Verified counts are shown beside this chart.");
    chartFallback(document.querySelector("#model-chart"), "Chart library unavailable. See recorded metrics on Model Performance.");
    return;
  }

  const outcomeCanvas = document.querySelector("#outcome-chart");
  if (outcomeCanvas) new Chart(outcomeCanvas, {
    type: "doughnut",
    data: {
      labels: outcomes.map(item => item.name),
      datasets: [{ data: outcomes.map(item => item.count), backgroundColor: outcomes.map(item => item.color), borderWidth: 0, hoverOffset: 4 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "76%",
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => ` ${item.label}: ${item.raw.toLocaleString()} students` } } },
    },
  });

  const modelCanvas = document.querySelector("#model-chart");
  if (modelCanvas) new Chart(modelCanvas, {
    type: "bar",
    data: {
      labels: Object.values(models).map(model => model.name),
      datasets: [{ data: Object.values(models).map(model => model.accuracy * 100), backgroundColor: Object.keys(models).map(key => key === "xgboost" ? "#4c70d0" : "#c8d5f4"), borderRadius: 4, maxBarThickness: 25 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => ` ${item.raw.toFixed(2)}% test accuracy` } } },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: palette.ink, font: { size: 8 }, maxRotation: 0, minRotation: 0 } },
        y: { min: 0, max: 100, grid: { color: palette.grid }, border: { display: false }, ticks: { color: palette.ink, font: { size: 8 }, stepSize: 25, callback: value => `${value}%` } },
      },
    },
  });
  connectLiveOverview();
}

async function connectLiveOverview() {
  try {
    const [overview, comparison] = await Promise.all([
      getDatasetOverview(),
      getModelComparison(),
    ]);
    const records = document.querySelector(".kpi-card .kpi-value");
    if (records && Number.isFinite(Number(overview.total_student_records))) {
      records.textContent = Number(overview.total_student_records).toLocaleString();
    }
    const featureBadge = document.querySelector(".feature-preview-panel .neutral-badge");
    if (featureBadge && Number.isFinite(Number(overview.feature_count))) {
      featureBadge.textContent = `${overview.feature_count} features`;
    }
    if (overview.target_distribution) {
      const counts = ["Graduate", "Dropout", "Enrolled"].map(label => Number(overview.target_distribution[label]));
      if (counts.every(Number.isFinite)) {
        const outcomeCanvas = document.querySelector("#outcome-chart");
        if (outcomeCanvas) {
          const chart = Chart.getChart(outcomeCanvas);
          if (chart) {
            chart.data.datasets[0].data = [counts[0], counts[1], counts[2]];
            chart.update();
          }
        }
        if (comparison?.models) {
          const names = ["Logistic Regression", "Decision Tree", "Random Forest", "SVM", "XGBoost"];
          const identifiers = ["logistic_regression", "decision_tree", "random_forest", "svm", "xgboost"];
          const liveValues = identifiers.map(identifier => {
            const value = comparison.models?.[identifier]?.accuracy;
            return Number.isFinite(Number(value)) ? Number(value) * 100 : null;
          });
          if (liveValues.every(value => value !== null)) {
            const modelCanvas = document.querySelector("#model-chart");
            if (modelCanvas) {
              const chart = Chart.getChart(modelCanvas);
              if (chart) {
                chart.data.labels = names;
                chart.data.datasets[0].data = liveValues;
                chart.update();
              }
            }
          }
        }
      }
    }
  } catch (error) {
    console.info(`Overview remains on verified preview data: ${error.message}`);
  }
}
