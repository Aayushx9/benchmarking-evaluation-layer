const ROUTES = new Set(["overview", "agent", "traces", "evaluation", "benchmarks", "architecture"]);

export function parseRoute(hash) {
  const [rawPath, rawQuery = ""] = String(hash || "#/overview").replace(/^#/, "").split("?");
  const path = rawPath.replace(/^\/+|\/+$/g, "") || "overview";
  const params = new URLSearchParams(rawQuery);
  if (path === "trace") return { page: "traces", selectedId: params.get("id") ?? "", pointer: params.get("pointer") ?? "" };
  return {
    page: ROUTES.has(path) ? path : "overview",
    selectedId: params.get("id") ?? "",
    pointer: params.get("pointer") ?? "",
    caseId: params.get("case") ?? "",
    filter: params.get("filter") ?? "all",
    mode: params.get("mode") ?? "current",
  };
}

export function routeTitle(page) {
  return ({
    overview: "Overview",
    agent: "Agent experiments",
    traces: "Execution traces",
    evaluation: "Evaluation",
    benchmarks: "Benchmarks",
    architecture: "Architecture",
  })[page] ?? "Overview";
}

export function setActiveNavigation(page) {
  document.querySelectorAll("[data-route]").forEach((link) => {
    const active = link.dataset.route === page;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const title = document.getElementById("current-section");
  if (title) title.textContent = routeTitle(page);
}

export function initializeNavigation(onRoute) {
  const shell = document.getElementById("app-shell");
  const menu = document.getElementById("mobile-menu");
  const scrim = document.getElementById("sidebar-scrim");
  const collapse = document.getElementById("sidebar-collapse");

  const closeMobile = () => {
    shell.classList.remove("mobile-nav-open");
    menu?.setAttribute("aria-expanded", "false");
    scrim?.setAttribute("hidden", "");
  };
  const render = () => {
    const route = parseRoute(location.hash);
    setActiveNavigation(route.page);
    closeMobile();
    onRoute(route);
  };

  menu?.addEventListener("click", () => {
    const open = !shell.classList.contains("mobile-nav-open");
    shell.classList.toggle("mobile-nav-open", open);
    menu.setAttribute("aria-expanded", String(open));
    if (open) scrim?.removeAttribute("hidden");
    else scrim?.setAttribute("hidden", "");
  });
  document.querySelectorAll(".nav-link").forEach((link) => link.addEventListener("click", closeMobile));
  scrim?.addEventListener("click", closeMobile);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMobile();
  });
  collapse?.addEventListener("click", () => {
    const collapsed = shell.classList.toggle("sidebar-collapsed");
    collapse.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    collapse.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
  });
  window.addEventListener("hashchange", render);
  render();
}
