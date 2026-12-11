import { loadBundle } from "./data.js";
import { renderOverview } from "./overview.js";
import { renderAgentDemo } from "./agent-demo.js";
import { renderTraceExplorer } from "./trace-explorer.js";
import { renderEvaluation } from "./evaluation.js";
import { renderBenchmarks } from "./benchmark.js";
import { renderArchitecture } from "./architecture.js";
import { initializeNavigation } from "./navigation.js";
import { attachCopyButtons, escapeHtml, showToast } from "./ui.js";

const main = document.getElementById("main-content");

function renderPage(bundle, route) {
  main.dataset.page = route.page;
  if (route.page === "overview") renderOverview(main, bundle);
  else if (route.page === "agent") renderAgentDemo(main, bundle, route.selectedId);
  else if (route.page === "traces") renderTraceExplorer(main, bundle, route.selectedId, route.pointer);
  else if (route.page === "evaluation") renderEvaluation(main, bundle, route.selectedId);
  else if (route.page === "benchmarks") renderBenchmarks(main, bundle, { caseId: route.caseId, filter: route.filter, mode: route.mode });
  else if (route.page === "architecture") renderArchitecture(main, bundle);

  attachCopyButtons(main, showToast);
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

async function start() {
  try {
    const bundle = await loadBundle();
    document.getElementById("bundle-version").textContent = bundle.bundle_schema_version;
    initializeNavigation((route) => renderPage(bundle, route));
  } catch (error) {
    main.innerHTML = `<section class="error-state"><div class="error-panel"><span class="tag tag-red">Data unavailable</span><h1>Saved examples could not be loaded</h1><p>${escapeHtml(error?.message ?? error)}</p><p>Build <code>docs/data/demo-bundle.v1.json</code> with the project exporter, then preview the site over HTTP.</p></div></section>`;
  }
}

start();
