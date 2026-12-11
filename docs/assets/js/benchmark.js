import { DIMENSIONS } from "./data.js";
import { escapeHtml, formatScore, humanize, icon, scoreBar, statusBadge } from "./ui.js";

const FILTERS = new Set(["all", "passed", "failed", "missed"]);

function displayDate(value) {
  const source = String(value ?? "");
  return source.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? source;
}

function readableText(value) {
  return String(value ?? "")
    .replaceAll("_", " ")
    .replaceAll(">=", "≥")
    .replace(/\bPASS\b/g, "Pass")
    .replace(/\bFAIL\b/g, "Fail");
}

function caseTitle(caseId) {
  const match = String(caseId ?? "").match(/^case_([A-Z])_(.+)$/);
  return match ? `Case ${match[1]} · ${humanize(match[2])}` : humanize(caseId);
}

function conditionTitle(value) {
  return !value || value === "none" ? "No injected change" : humanize(value);
}

function comparisonBlock(label, run, activeMode, mode) {
  const summary = run.summary;
  const pass = summary.pass_level;
  const accuracy = summary.dimension_confusion;
  const ranges = summary.expected_range_agreement;
  const date = run.source_date ? ` · ${displayDate(run.source_date)}` : "";
  return `<button type="button" class="benchmark-run-summary ${activeMode === mode ? "is-active" : ""}" data-bench-mode="${mode}" aria-pressed="${activeMode === mode}">
    <span class="run-summary-top"><span>${escapeHtml(label)}${escapeHtml(date)}</span><span>${activeMode === mode ? "Selected" : "View this run"} ${icon("arrow", "icon icon-sm")}</span></span>
    <span class="run-summary-grid"><span><small>Dimension accuracy</small><strong>${formatScore(accuracy.accuracy)}</strong></span><span><small>Case agreement</small><strong>${pass.correct_verdicts}<i>/${pass.total}</i></strong></span><span><small>Score ranges</small><strong>${ranges.matches}<i>/${ranges.total}</i></strong></span></span>
    <span class="run-summary-note">${mode === "current" ? "Current deterministic run" : "Preserved historical output"}</span>
  </button>`;
}

function dimensionFlagSummary(item) {
  const flagged = (item.dimension_results ?? []).filter((dimension) => dimension.detected).map((dimension) => humanize(dimension.dimension));
  if (!flagged.length) return `<span class="case-no-flags">None</span>`;
  return `<span class="case-dimension-flags">${flagged.map((label) => `<i>${escapeHtml(label)}</i>`).join("")}</span>`;
}

function caseRows(items, selectedCaseId) {
  return items.map((item) => {
    const accepted = item.expected_pass === false && item.evaluator_pass === true;
    const matched = item.verdict_correct ?? (item.expected_pass === item.evaluator_pass);
    return `<tr class="benchmark-case-row ${item.case_id === selectedCaseId ? "is-selected" : ""} ${accepted ? "is-accepted-failure" : ""}" aria-selected="${item.case_id === selectedCaseId}">
      <th scope="row"><button class="case-open-button" type="button" data-case-id="${escapeHtml(item.case_id)}" aria-pressed="${item.case_id === selectedCaseId}"><span>${escapeHtml(caseTitle(item.case_id))}</span><small><code>${escapeHtml(item.case_id)}</code></small></button></th>
      <td class="case-condition-cell" data-label="Injected condition">${escapeHtml(conditionTitle(item.injected_error))}${accepted ? `<span class="accepted-failure-marker">Expected fail · evaluator passed</span>` : ""}</td>
      <td data-label="Expected">${statusBadge(item.expected_pass ? "pass" : "fail", item.expected_pass ? "Pass" : "Fail")}</td>
      <td data-label="Evaluator">${statusBadge(item.evaluator_pass ? "pass" : "fail", item.evaluator_pass ? "Pass" : "Fail")}</td>
      <td class="case-overall-cell" data-label="Overall / agreement"><strong>${formatScore(item.evaluator_overall_score)}</strong><small>${statusBadge(matched ? "verified" : "unsupported", matched ? "Match" : "Mismatch")}</small></td>
      <td data-label="Dimensions flagged">${dimensionFlagSummary(item)}</td>
    </tr>`;
  }).join("");
}

function renderCaseDetail(item, mode, sourceDate = "") {
  const dimensions = item.dimension_results ?? [];
  const accepted = item.expected_pass === false && item.evaluator_pass === true;
  const condition = item.injected_error ? conditionTitle(item.injected_error) : mode === "historical" ? "Archived benchmark result" : "Condition not recorded";
  const hasProvenance = Boolean(item.trace_validation || item.dataset_verification || item.evidence_support || item.calculation_verification);
  const provenance = hasProvenance ? `<div class="case-verification-strip">${[["Trace validation", item.trace_validation], ["Dataset verification", item.dataset_verification], ["Claim support", item.evidence_support], ["Calculation", item.calculation_verification]].map(([label, value]) => `<div><span>${label}</span>${statusBadge(value?.status ?? "unverifiable")}</div>`).join("")}</div>` : `<p class="case-archive-note">This historical result predates separate trace, dataset, claim-support, and calculation fields.</p>`;
  const verdictMatches = item.verdict_correct ?? (item.expected_pass === item.evaluator_pass);

  return `<div class="case-report-heading"><div><span class="case-report-mode">${mode === "current" ? "Current run" : `Historical baseline · ${escapeHtml(displayDate(sourceDate))}`}</span><h2>${escapeHtml(caseTitle(item.case_id))}</h2><p>${escapeHtml(condition)}</p><code>${escapeHtml(item.case_id)}</code></div><div class="case-report-verdicts">${statusBadge(item.expected_pass ? "pass" : "fail", `Expected: ${item.expected_pass ? "Pass" : "Fail"}`)}${statusBadge(item.evaluator_pass ? "pass" : "fail", `Evaluator: ${item.evaluator_pass ? "Pass" : "Fail"}`)}</div></div>
    <div class="case-report-body">
      ${accepted ? `<div class="case-accepted-callout">${icon("alert")}<p>This case was labeled as a failure but passed the current policy. The policy and benchmark label are unchanged.</p></div>` : ""}
      <div class="case-question-line"><span>Question</span><p>${escapeHtml(item.question ?? "No question was saved for this case.")}</p></div>
      ${item.description ? `<details class="case-source-description"><summary>Original benchmark description</summary><p>${escapeHtml(readableText(item.description))}</p></details>` : ""}
      ${provenance}
      <div class="table-scroll"><table class="dimension-table case-dimension-table"><thead><tr><th>Dimension</th><th>Expected label</th><th>Score</th><th>Flagged</th><th>Expected range</th></tr></thead><tbody>${dimensions.map((dimension) => `<tr><td>${escapeHtml(humanize(dimension.dimension))}</td><td>${statusBadge(dimension.label === "correct" ? "pass" : "fail", humanize(dimension.label))}</td><td>${formatScore(dimension.score)}</td><td>${dimension.detected ? "Yes" : "No"}</td><td>${escapeHtml(dimension.expected_range?.join("–") ?? "—")}</td></tr>`).join("")}</tbody></table></div>
      <div class="case-summary-tape"><div><span>Overall score</span><strong>${formatScore(item.evaluator_overall_score)}</strong></div><div><span>Verdict agreement</span>${statusBadge(verdictMatches ? "verified" : "unsupported", verdictMatches ? "Match" : "Mismatch")}</div><div><span>LLM judge</span><strong>${item.llm_judge_used ? "Used" : "Not used"}</strong></div></div>
      <p class="case-verdict-explanation">${escapeHtml(readableText(item.verdict_explanation ?? "No separate decision explanation was saved for this case."))}</p>
      ${item.benchmark_review ? `<div class="case-construction-note"><strong>How this case was made</strong><p>${escapeHtml(item.benchmark_review)}</p></div>` : ""}
      ${item.issues?.length ? `<details class="trace-accordion"><summary>Reported issues (${item.issues.length})</summary><div class="trace-accordion-content"><ul class="issue-list">${item.issues.map((issue) => `<li class="issue-item">${icon("alert")}<span>${escapeHtml(readableText(issue.message ?? issue))}</span></li>`).join("")}</ul></div></details>` : ""}
    </div>`;
}

export function renderBenchmarks(root, bundle, routeState = {}) {
  const current = bundle.benchmark.current_run;
  const historical = bundle.benchmark.historical_checked_in_baseline;
  let mode = routeState.mode === "historical" ? "historical" : "current";
  let filter = FILTERS.has(routeState.filter) ? routeState.filter : "all";
  let query = "";
  let selectedCaseId = routeState.caseId ?? "";

  const paint = () => {
    const run = mode === "current" ? current : historical;
    const summary = run.summary;
    const allCases = run.cases;
    const visible = allCases.filter((item) => {
      if (filter === "passed" && !item.evaluator_pass) return false;
      if (filter === "failed" && item.evaluator_pass) return false;
      if (filter === "missed" && !(item.expected_pass === false && item.evaluator_pass === true)) return false;
      const text = `${item.case_id} ${item.description ?? ""} ${item.injected_error ?? ""}`.toLowerCase();
      return text.includes(query.toLowerCase());
    });
    if (!visible.some((item) => item.case_id === selectedCaseId)) selectedCaseId = visible[0]?.case_id ?? "";
    const selected = allCases.find((item) => item.case_id === selectedCaseId);
    const confusion = summary.dimension_confusion;
    const passLevel = summary.pass_level;
    const ranges = summary.expected_range_agreement;
    const acceptedCount = allCases.filter((item) => item.expected_pass === false && item.evaluator_pass === true).length;
    const selectedLabel = mode === "current" ? "Current run" : `Historical baseline · ${displayDate(historical.source_date)}`;

    root.innerHTML = `<div class="page-stack benchmark-page">
      <header class="page-intro benchmark-page-heading"><div><p class="eyebrow">Benchmarks</p><h1>Benchmark results</h1><p class="page-description">This small, constructed test set measures dimension-level error detection and agreement with expected pass/fail labels. Current and historical results are shown separately.</p></div><p class="benchmark-scope-stamp">${summary.n_cases} cases in this run</p></header>

      <section class="benchmark-run-register" aria-label="Current and historical run summaries"><div class="section-heading"><div><h2>Compare runs</h2><p>Choose a run to review its cases and metrics.</p></div></div><div class="benchmark-run-summaries">${comparisonBlock("Current run", current, mode, "current")}${comparisonBlock("Historical baseline", historical, mode, "historical")}</div></section>

      <section class="benchmark-active-readout" aria-label="Selected run measurements"><div class="section-heading"><div><h2>${escapeHtml(selectedLabel)}</h2><p>Results in this section belong to this run only.</p></div>${statusBadge("current", mode === "current" ? "Current" : "Historical")}</div>
        <div class="active-readout-metrics">
          <div><span>Dimension accuracy</span><strong>${formatScore(confusion.accuracy)}</strong><small>TP ${confusion.tp} · FP ${confusion.fp} · TN ${confusion.tn} · FN ${confusion.fn}</small></div>
          <div class="readout-critical"><span>Case-level agreement</span><strong>${passLevel.correct_verdicts}<i> / ${passLevel.total}</i></strong><small>Expected overall labels matched</small></div>
          <div><span>Expected score ranges</span><strong>${ranges.matches}<i> / ${ranges.total}</i></strong><small>${Math.round(ranges.rate * 100)}% within the authored ranges</small></div>
          <div><span>Expected failures passed</span><strong class="readout-red">${acceptedCount}</strong><small>Expected fail; evaluator returned pass</small></div>
        </div>
      </section>

      <section class="benchmark-dimension-report"><div class="benchmark-section-heading"><div><p class="eyebrow">Dimension results</p><h2>Which errors were detected?</h2><p>Each case contributes one result per dimension. A positive result means the evaluator marked an expected error.</p></div><span class="comparison-count">${summary.n_dimension_comparisons} comparisons</span></div>
        <div class="table-scroll"><table class="benchmark-dimension-table"><thead><tr><th>Dimension</th><th>TP</th><th>FP</th><th>TN</th><th>FN</th><th>Accuracy</th><th>Precision</th><th>Recall</th></tr></thead><tbody>${DIMENSIONS.map(([key, label]) => {
          const metric = summary.per_dimension[key];
          return `<tr><th scope="row">${escapeHtml(label)}</th><td>${metric.tp}</td><td>${metric.fp}</td><td>${metric.tn}</td><td>${metric.fn}</td><td><strong>${formatScore(metric.accuracy)}</strong>${scoreBar(metric.accuracy, `${label} accuracy`)}</td><td>${formatScore(metric.precision)}</td><td>${formatScore(metric.recall)}</td></tr>`;
        }).join("")}</tbody></table></div>
      </section>

      <section class="benchmark-case-report" aria-labelledby="case-report-title">
        <div class="benchmark-section-heading case-report-toolbar"><div><p class="eyebrow">Case-by-case results</p><h2 id="case-report-title">Expected label and evaluator decision</h2><p>Dimension flag threshold: score &lt; ${formatScore(run.detect_threshold)}. Select a case for its stored details.</p></div><label class="benchmark-search"><span class="field-label">Search cases</span><input class="control" id="benchmark-search" type="search" value="${escapeHtml(query)}" placeholder="Case name or condition" autocomplete="off"></label></div>
        <div class="benchmark-control-row"><div class="filter-tabs benchmark-filters" role="group" aria-label="Filter benchmark cases">${[["all", "All cases"], ["passed", "Evaluator passed"], ["failed", "Evaluator failed"], ["missed", "Expected failures passed"]].map(([id, label]) => `<button class="filter-tab ${filter === id ? "active" : ""}" type="button" data-bench-filter="${id}" aria-pressed="${filter === id}">${label}</button>`).join("")}</div><span class="benchmark-visible-count">Showing ${visible.length} of ${allCases.length}</span></div>
        <div class="benchmark-ledger-scroll"><table class="benchmark-case-table"><thead><tr><th scope="col">Case</th><th scope="col">Injected condition</th><th scope="col">Expected</th><th scope="col">Evaluator</th><th scope="col">Overall score / agreement</th><th scope="col">Dimensions flagged</th></tr></thead><tbody>${visible.length ? caseRows(visible, selectedCaseId) : `<tr><td colspan="6"><p class="empty-inline">No cases match this filter.</p></td></tr>`}</tbody></table></div>
      </section>

      <section class="benchmark-case-inspection" id="benchmark-case-detail">${selected ? renderCaseDetail(selected, mode, historical.source_date) : `<p class="empty-inline">Select a case to see its saved evaluation.</p>`}</section>
      <p class="benchmark-integrity-note">Dimension accuracy counts case–dimension decisions. Case-level agreement compares the overall result with <code>expected_pass</code>. Neither estimates performance on unseen data.</p>
    </div>`;

    root.querySelectorAll("[data-bench-mode]").forEach((button) => button.addEventListener("click", () => {
      mode = button.dataset.benchMode;
      selectedCaseId = "";
      paint();
    }));
    root.querySelectorAll("[data-bench-filter]").forEach((button) => button.addEventListener("click", () => {
      filter = button.dataset.benchFilter;
      paint();
    }));
    root.querySelectorAll("[data-case-id]").forEach((button) => button.addEventListener("click", () => {
      selectedCaseId = button.dataset.caseId;
      paint();
    }));
    root.querySelector("#benchmark-search")?.addEventListener("input", (event) => {
      query = event.target.value;
      const cursor = query.length;
      paint();
      const input = root.querySelector("#benchmark-search");
      input?.focus();
      input?.setSelectionRange(cursor, cursor);
    });
  };

  paint();
}
