const titles = {
  overview: "Overview",
  prediction: "Student prediction",
  performance: "Model performance",
  explainability: "Explainable AI",
  dataset: "Dataset insights",
  about: "About project",
};

export function navigateTo(page) {
  if (!titles[page]) return;
  if (location.hash !== `#${page}`) location.hash = page;
  renderPage(page);
}

function renderPage(page) {
  const selected = titles[page] ? page : "overview";
  window.scrollTo({ top: 0, behavior: "auto" });
  document.querySelectorAll(".page-section").forEach(section => {
    section.classList.toggle("active", section.id === `page-${selected}`);
  });
  document.querySelectorAll(".nav-link").forEach(link => {
    const active = link.dataset.page === selected;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const breadcrumb = document.querySelector("#breadcrumb-current");
  if (breadcrumb) breadcrumb.textContent = titles[selected];
  document.querySelector("#sidebar")?.classList.remove("open");
  window.dispatchEvent(new CustomEvent("pagechange", { detail: { page: selected } }));
}

export function initNavigation() {
  document.addEventListener("click", event => {
    const target = event.target.closest("[data-page], [data-navigate]");
    if (target) {
      event.preventDefault();
      navigateTo(target.dataset.page || target.dataset.navigate);
    }
  });
  window.addEventListener("hashchange", () => renderPage(location.hash.slice(1)));
  document.querySelector("#menu-toggle")?.addEventListener("click", () => {
    document.querySelector("#sidebar")?.classList.toggle("open");
  });
  document.addEventListener("click", event => {
    const sidebar = document.querySelector("#sidebar");
    if (sidebar?.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !event.target.closest("#menu-toggle")) sidebar.classList.remove("open");
  });
  renderPage(location.hash.slice(1) || "overview");
}
