import { escapeHtml, formatScore, humanize, icon, statusBadge } from "./ui.js";

function repositoryLinks() {
  const host = location.hostname.toLowerCase();
  if (!host.endsWith(".github.io")) return null;
  const owner = host.slice(0, -".github.io".length);
  const segments = location.pathname.split("/").filter(Boolean);
  const repo = segments[0] || `${owner}.github.io`;
  const base = `https://github.com/${owner}/${repo}`;
  return [
    ["Repository", base],
    ["README", `${base}/blob/HEAD/README.md`],
    ["Bundle contract", `${base}/blob/HEAD/scripts/SITE_DATA_BUNDLE.md`],
    ["Benchmark cases", `${base}/blob/HEAD/benchmark/cases.json`],
    ["Evaluator source", `${base}/blob/HEAD/src/evaluator/evaluator.py`],
  ];
}

export function renderArchitecture(root, bundle) {
  const links = repositoryLinks();
  const relationship = bundle.demo_examples.find((item) => item.id === "relationship-grounding-false-positive");
  const currentRun = bundle.benchmark.current_run;
  const gateEntry = currentRun.cases.find((item) => Object.keys(item.pass_decision?.gates ?? {}).length > 0);
  const passRule = Object.entries(gateEntry?.pass_decision?.gates ?? {})
    .map(([name, gate]) => `${humanize(name)} ≥ ${formatScore(gate.threshold)}`)
    .join(" · ");
  const stages = [
    ["CSV and question", "Inputs", "A caller-supplied CSV and a natural-language question."],
    ["Inspect schema", "src/inspector.py", "Read column names, types, null counts, and categorical values."],
    ["Choose a reasoning path", "src/llm_backend.py · src/reasoner.py", "Use the optional LLM path when configured, or the deterministic offline reasoner."],
    ["Build the analysis", "src/codegen.py", "Generate a pandas operation and store its result."],
    ["Validate and execute", "src/executor.py", "Apply AST checks and restricted built-ins. This is not a hardened sandbox."],
    ["Create the answer and trace", "src/agent.py · src/trace.py", "Format an answer from the result and save evidence, claims, and compatibility fields."],
    ["Evaluate the trace", "src/evaluator/", "Validate the record, check available evidence, calculate five scores, and apply the existing pass thresholds."],
  ];
  const checks = [
    ["Trace structure", "Are required fields and references usable?"],
    ["Dataset identity", "Do the supplied CSV bytes match the trace manifest? A file path alone is not trusted."],
    ["Claim support", "Does each structured claim match its result path and entity?"],
    ["Calculation verification", "Can a supported operation be recomputed from the verified CSV?"],
    ["Five scores and pass decision", "Numerical correctness, data grounding, method, completeness, and hallucination-free scores use the existing policy."],
  ];

  root.innerHTML = `<div class="page-stack architecture-page">
    <header class="page-intro architecture-page-heading"><div><p class="eyebrow">Architecture</p><h1>How the system works</h1><p class="page-description">The Python project creates the agent traces and evaluation results. This site reads the saved bundle; it does not run the analysis.</p></div></header>

    <section class="architecture-pipeline-report" aria-labelledby="pipeline-report-title">
      <div class="section-heading"><div><h2 id="pipeline-report-title">From CSV to evaluation</h2><p>The flow follows the project modules. LLM planning is optional; deterministic reasoning is the offline path.</p></div></div>
      <div class="architecture-input-row"><div class="architecture-input-node"><strong>CSV file</strong><small>Caller-supplied data</small></div><span class="architecture-input-plus">+</span><div class="architecture-input-node"><strong>Question</strong><small>Requested analysis</small></div><span class="architecture-input-arrow">${icon("arrow")}</span><div class="architecture-flow-target"><strong>Answer, trace, and evaluation</strong></div></div>
      <ol class="architecture-module-flow">${stages.map(([title, module, description], index) => `<li class="architecture-module-stage">
        <span class="module-stage-number">${index + 1}</span><div class="module-stage-body"><h3>${escapeHtml(title)}</h3><code>${escapeHtml(module)}</code><p>${escapeHtml(description)}</p>${index === 2 ? `<div class="architecture-branch-note"><span>Reasoning options</span><b>Optional LLM</b><span>or</span><b class="offline-fallback">Offline reasoner</b></div>` : ""}</div>
      </li>`).join("")}</ol>
      <div class="architecture-bundle-output"><div><strong>Saved results</strong><p><code>docs/data/demo-bundle.v1.json</code> contains traces, evaluations, current benchmark output, and a separate historical baseline. The browser reads these values only.</p></div><span>Version ${escapeHtml(bundle.bundle_schema_version)}</span></div>
    </section>

    <section class="architecture-evaluation-map" aria-labelledby="evaluation-map-title">
      <div class="section-heading"><div><h2 id="evaluation-map-title">What the evaluator checks</h2><p>Trace validation, provenance, evidence support, calculations, dimension scores, and the pass decision are separate results.</p></div><a class="text-link" href="#/evaluation">View a saved evaluation ${icon("arrow", "icon icon-sm")}</a></div>
      <ul class="architecture-evaluation-layers">${checks.map(([title, description]) => `<li><strong>${escapeHtml(title)}</strong><p>${escapeHtml(description)}</p></li>`).join("")}</ul>
      <div class="architecture-policy-band"><strong>Pass thresholds</strong><p>${escapeHtml(passRule || "Thresholds are not available in this bundle.")}</p></div>
    </section>

    <section class="architecture-limitations" aria-labelledby="limitations-title">
      <div class="section-heading"><div><h2 id="limitations-title">Limitations</h2><p>These boundaries are part of the result.</p></div></div>
      <ul class="architecture-limitation-list">${bundle.limitations.map((limitation) => `<li>${icon("info", "icon icon-sm")}<span>${escapeHtml(limitation.replace(/\bPASS\b/g, "Pass").replace(/\bFAIL\b/g, "Fail"))}</span></li>`).join("")}</ul>
    </section>

    <section class="architecture-observation" aria-labelledby="observation-title">
      <div class="section-heading"><div><p class="eyebrow">Example behavior</p><h2 id="observation-title">Calculation verified; grounding score is low</h2><p>This saved relationship trace shows why a verified calculation does not guarantee that every score is correct.</p></div></div>
      ${relationship ? `<div class="architecture-observation-grid"><blockquote class="observation-answer"><strong>Agent answer</strong><p>${escapeHtml(relationship.trace.final_answer)}</p><a href="#/traces?id=${encodeURIComponent(relationship.id)}">Inspect the trace ${icon("arrow", "icon icon-sm")}</a></blockquote><div class="observation-readout">${Object.entries(relationship.evaluation.scores).map(([key, value]) => `<div><span>${escapeHtml(humanize(key))}</span><strong>${formatScore(value)}</strong></div>`).join("")}<div class="observation-calculation"><span>Calculation verification</span>${statusBadge(relationship.evaluation.calculation_verification.status)}</div></div><div class="observation-explanation"><strong>Evaluator explanation</strong><p>${escapeHtml(relationship.evaluation.detail?.data_grounding?.explanation ?? relationship.evaluation.explanations?.data_grounding ?? "No explanation was saved.")}</p><a href="#/evaluation?id=${encodeURIComponent(relationship.id)}">View its evaluation ${icon("arrow", "icon icon-sm")}</a></div></div>` : `<p class="empty-inline">The relationship example is not available in this bundle.</p>`}
    </section>

    <footer class="architecture-references"><div><h2>Project source</h2><p>Repository links are available on GitHub Pages. In a local preview, source locations are listed below.</p></div>${links ? `<nav class="architecture-reference-links" aria-label="Project source references">${links.map(([label, href]) => `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ${icon("external", "icon icon-sm")}</a>`).join("")}</nav>` : `<div class="architecture-local-reference"><code>src/agent.py · src/evaluator/ · scripts/build_site_data.py · docs/data/</code><p>The static data contract is documented in <code>scripts/SITE_DATA_BUNDLE.md</code>.</p></div>`}</footer>
  </div>`;
}
