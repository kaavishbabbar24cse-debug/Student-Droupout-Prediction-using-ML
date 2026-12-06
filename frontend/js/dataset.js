import { categoricalFeatures, outcomes, featureGroups } from "./data.js";
import { getDatasetOverview } from "./api.js";

let datasetChart;
let allFeatures = featureGroups.flatMap(group => group.fields.map(([name]) => name));

function renderOutcomeSummary() {
  const total = outcomes.reduce((sum, item) => sum + item.count, 0);
  const container = document.querySelector("#dataset-outcomes");
  if (!container) return;
  container.innerHTML = outcomes.map(item => {
    const percent = (item.count / total * 100).toFixed(1);
    const modifier = item.name.toLowerCase();
    return `<div class="outcome-chip ${modifier}-chip"><span>${item.name}</span><strong>${item.count.toLocaleString()}</strong><small>${percent}% of records</small></div>`;
  }).join("");
}

function renderFeatureCatalog(query = "") {
  const container = document.querySelector("#feature-catalog");
  const count = document.querySelector("#feature-count");
  if (!container) return;
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = allFeatures.filter(name => name.toLowerCase().includes(normalizedQuery));
  container.innerHTML = filtered.length
    ? filtered.map(name => `<div class="catalog-feature"><i class="catalog-dot ${categoricalFeatures.has(name) ? "cat-dot" : "num-dot"}"></i><span>${name}</span></div>`).join("")
    : '<div class="catalog-empty">No matching feature names.</div>';
  if (count) count.textContent = `${filtered.length} of 24 features`;
}

export function initDataset() {
  renderOutcomeSummary();
  renderFeatureCatalog();
  document.querySelector("#feature-search")?.addEventListener("input", event => renderFeatureCatalog(event.target.value));
  const canvas = document.querySelector("#dataset-chart");
  if (!window.Chart) {
    if (canvas) {
      const message = document.createElement("p");
      message.className = "chart-caption chart-fallback";
      message.textContent = "Chart library unavailable. Verified counts are listed above.";
      canvas.replaceWith(message);
    }
    return;
  }
  datasetChart = new Chart(canvas, {
    type: "bar",
    data: {
      labels: outcomes.map(item => item.name),
      datasets: [{ data: outcomes.map(item => item.count), backgroundColor: outcomes.map(item => item.color), borderRadius: 4, maxBarThickness: 52 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => ` ${item.raw.toLocaleString()} students` } } },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: "#7c889a", font: { size: 9 } } },
        y: { beginAtZero: true, max: 2500, grid: { color: "#edf0f5" }, border: { display: false }, ticks: { color: "#7c889a", font: { size: 8 }, stepSize: 500 } },
      },
    },
  });
  connectLiveDataset();
}

async function connectLiveDataset() {
  try {
    const overview = await getDatasetOverview();
    if (!Number.isFinite(Number(overview.total_student_records))) return;
    const recordCard = document.querySelector(".dataset-stat strong");
    if (recordCard) recordCard.textContent = Number(overview.total_student_records).toLocaleString();
    const featureCard = document.querySelectorAll(".dataset-stat strong")[1];
    if (featureCard) featureCard.textContent = String(overview.feature_count);
    const distribution = overview.target_distribution;
    if (distribution) {
      const liveOutcomes = [
        { name: "Graduate", count: Number(distribution.Graduate), color: "#9b88df" },
        { name: "Dropout", count: Number(distribution.Dropout), color: "#6987e2" },
        { name: "Enrolled", count: Number(distribution.Enrolled), color: "#43ad9b" },
      ];
      if (liveOutcomes.every(item => Number.isFinite(item.count))) {
        Object.assign(outcomes, liveOutcomes);
        renderOutcomeSummary();
        if (datasetChart) {
          datasetChart.data.labels = liveOutcomes.map(item => item.name);
          datasetChart.data.datasets[0].data = liveOutcomes.map(item => item.count);
          datasetChart.update();
        }
      }
    }
  } catch (error) {
    console.info(`Dataset insights remain on verified preview data: ${error.message}`);
  }
}
