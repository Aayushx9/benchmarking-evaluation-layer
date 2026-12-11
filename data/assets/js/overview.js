import { DIMENSIONS } from "./data.js";
import { escapeHtml, formatScore, humanize, icon, statusBadge } from "./ui.js";

const DIMENSION_NOTES = {
  numerical_correctness: "Do the numbers in the answer match the recorded result?",
  data_grounding: "Are claims tied to columns and values in the dataset?",
  method_correctness: "Does the analysis method fit the question?",
  completeness: "Does the answer cover what the question asked for?",
  hallucination_free: "Does the answer avoid unsupported claims?",
};

function caseTitle(caseId) {
  const match = String(caseId ?? "").match(/^case_([A-Z])_(.+)$/);
  return match ? `Case ${match[1]}: ${humanize(match[2])}` : humanize(caseId);
}

export function renderOverview(root, bundle) {
  const run = bundle.benchmark.current_run;
  const summary = run.summary;
  const confusion = summary.dimension_confusion;
  const passLevel = summary.pass_level;
  const ranges = summary.expected_range_agreement;
  const acceptedFailures = run.cases.filter((item) => item.expected_pass === false && item.evaluator_pass === true);
  const example = bundle.demo_examples.find((item) => item.id === "correct-highest-accuracy") ?? bundle.demo_examples[0];
  const gates = Object.entries(example?.evaluation.pass_decision?.gates ?? {});
  const gateText = gates.length
    ? gates.map(([name, gate]) => `${humanize(name)} ≥ ${formatScore(gate.threshold)}`).join(" · ")
    : "Thresholds are not recorded in this bundle.";

  const metrics = [
    ["Dimension accuracy", formatScore(confusion.accuracy), `${summary.n_dimension_comparisons} case–dimension checks. TP ${confusion.tp}, FP ${confusion.fp}, TN ${confusion.tn}, FN ${confusion.fn}.`],
    ["Case-level agreement", `${passLevel.correct_verdicts}/${passLevel.total}`, `${Math.round(passLevel.accuracy * 100)}% of overall pass/fail decisions matched the expected labels.`],
    ["Expected score ranges", `${ranges.matches}/${ranges.total}`, `${Math.round(ranges.rate * 100)}% of dimension scores fell within the authored ranges.`],
    ["Benchmark cases", String(summary.n_cases), "Constructed examples evaluated from saved traces."],
  ].map(([label, value, note]) => `<div class="overview-metric">
    <h3>${escapeHtml(label)}</h3><strong>${escapeHtml(value)}</strong><p>${escapeHtml(note)}</p>
  </div>`).join("");

  const pipeline = [
    ["CSV and question", "A caller supplies the file and asks for an analysis.", "database", "#/architecture"],
    ["Inspect and plan", "The agent inspects columns and chooses an analysis.", "search", "#/agent"],
    ["Run the analysis", "Generated pandas code produces a stored result.", "terminal", "#/traces"],
    ["Record claims", "The trace links answer claims to result paths.", "pointer", "#/traces"],
    ["Evaluate", "Five scores and separate verification checks are saved.", "check", "#/evaluation"],
  ].map(([title, note, symbol, href]) => `<li><a href="${href}"><span class="pipeline-icon">${icon(symbol)}</span><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(note)}</p></div></a></li>`).join("");

  const dimensions = DIMENSIONS.map(([key, label]) => `<li><strong>${escapeHtml(label)}</strong><p>${escapeHtml(DIMENSION_NOTES[key])}</p></li>`).join("");

  const failureRows = acceptedFailures.map((item) => {
    const flagged = (item.dimension_results ?? []).filter((dimension) => dimension.detected).map((dimension) => humanize(dimension.dimension));
    return `<a class="overview-failure-row" href="#/benchmarks?case=${encodeURIComponent(item.case_id)}&filter=missed">
      <span class="failure-case-title">${escapeHtml(caseTitle(item.case_id))}</span>
      <span class="failure-case-description">${escapeHtml(item.injected_error ? humanize(item.injected_error) : item.description ?? "Expected failure")}</span>
      <span class="failure-case-dimensions">${flagged.length ? flagged.map((label) => `<i>${escapeHtml(label)}</i>`).join("") : "No dimension was flagged"}</span>
      <span class="failure-case-score">Score ${formatScore(item.evaluator_overall_score)}</span>
      <span class="failure-case-decision">${statusBadge("pass", "Evaluator passed")} ${icon("arrow", "icon icon-sm")}</span>
    </a>`;
  }).join("");

  root.innerHTML = `<div class="page-stack overview-page">
    <section class="overview-hero" aria-labelledby="overview-title">
      <div class="overview-intro-grid">
        <div class="overview-intro-copy">
          <p class="eyebrow">An engineering project</p>
          <h1 id="overview-title">Evaluating data-analysis agents with evidence.</h1>
          <p class="overview-lead">EVAL//LAB pairs an experimental CSV analysis agent with an evaluation framework. It scores numerical correctness, data grounding, method correctness, completeness, and hallucination-free answers.</p>
          <p class="overview-supporting">Explore precomputed experiments, inspect execution traces, and compare evaluation results.</p>
          <div class="overview-actions"><a class="button button-primary" href="./data-analysis-agent/">Data Analysis Agent ${icon("arrow", "icon icon-sm")}</a><a class="text-link" href="#/agent">View saved experiments</a><a class="text-link" href="#/architecture">How the system works</a></div>
        </div>
        <aside class="overview-static-note"><strong>Static demonstration</strong><p>This site displays saved results. It does not run Python or answer new questions.</p><dl><div><dt>Dataset</dt><dd>${escapeHtml(bundle.dataset.filename)}</dd></div><div><dt>Rows and columns</dt><dd>${bundle.dataset.row_count} rows · ${bundle.dataset.columns.length} columns</dd></div><div><dt>Bundle version</dt><dd>${escapeHtml(bundle.bundle_schema_version)}</dd></div></dl></aside>
      </div>
    </section>

    <section class="overview-metrics-section" aria-labelledby="benchmark-snapshot-title">
      <div class="section-heading"><div><p class="eyebrow">Current benchmark</p><h2 id="benchmark-snapshot-title">A small, constructed test set</h2><p>Dimension accuracy, case-level agreement, and score-range agreement measure different things.</p></div><a class="text-link" href="#/benchmarks">See all benchmark results ${icon("arrow", "icon icon-sm")}</a></div>
      <div class="overview-metrics">${metrics}</div>
    </section>

    <section class="overview-pipeline-section" aria-labelledby="pipeline-title">
      <div class="section-heading"><div><p class="eyebrow">The workflow</p><h2 id="pipeline-title">From a CSV question to an evaluation</h2><p>The browser presents saved output from each step.</p></div></div>
      <ol class="overview-pipeline">${pipeline}</ol>
    </section>

    <section class="overview-dimensions-section" aria-labelledby="dimensions-title">
      <div class="section-heading"><div><p class="eyebrow">What the evaluator scores</p><h2 id="dimensions-title">Five evaluation dimensions</h2></div><a class="text-link" href="#/evaluation">Open an evaluation ${icon("arrow", "icon icon-sm")}</a></div>
      <ul class="overview-dimensions">${dimensions}</ul>
    </section>

    <section class="overview-findings-section" aria-labelledby="findings-title">
      <div class="section-heading"><div><p class="eyebrow">Known benchmark result</p><h2 id="findings-title">Some expected failures still pass</h2><p>${acceptedFailures.length} of the ${summary.n_cases} cases were labeled as failures but passed the current policy.</p></div><a class="text-link" href="#/benchmarks?filter=missed">Review these cases ${icon("arrow", "icon icon-sm")}</a></div>
      <div class="overview-failure-list">${failureRows || `<p class="empty-inline">No expected failures passed in this run.</p>`}</div>
      <p class="overview-pass-rule"><strong>Recorded pass thresholds</strong> ${escapeHtml(gateText)}</p>
    </section>

    <section class="overview-limitations-section" aria-labelledby="limitations-title">
      <div><p class="eyebrow">Limitations</p><h2 id="limitations-title">What these results do not show</h2><p>The benchmark measures a handful of constructed cases. It is not an estimate of reliability on unseen agents, datasets, or questions.</p></div>
      <ul>${bundle.limitations.map((limitation) => `<li>${icon("info", "icon icon-sm")}<span>${escapeHtml(limitation.replace(/\bPASS\b/g, "Pass").replace(/\bFAIL\b/g, "Fail"))}</span></li>`).join("")}</ul>
    </section>
  </div>`;
}
