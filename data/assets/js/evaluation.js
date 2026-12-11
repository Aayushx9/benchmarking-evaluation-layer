import { allExamples, DIMENSIONS } from "./data.js";
import { escapeHtml, formatScore, humanize, icon, scoreBar, statusBadge } from "./ui.js";

function readableText(value) {
  return String(value ?? "")
    .replaceAll("_", " ")
    .replaceAll(">=", "≥")
    .replace(/\bPASS\b/g, "Pass")
    .replace(/\bFAIL\b/g, "Fail");
}

function dimensionRows(example) {
  const evaluation = example.evaluation;
  return DIMENSIONS.map(([key, label]) => {
    const score = evaluation.scores[key];
    const detail = evaluation.detail?.[key] ?? {};
    const issues = detail.issues ?? [];
    return `<article class="evaluation-dimension-row">
      <div class="evaluation-dimension-copy"><h3>${escapeHtml(label)}</h3><p>${escapeHtml(readableText(detail.explanation ?? evaluation.explanations?.[key] ?? "No explanation was saved."))}</p>
        ${issues.length ? `<ul class="evaluation-issue-list">${issues.map((issue) => `<li>${icon("alert")}<span>${escapeHtml(readableText(issue))}</span></li>`).join("")}</ul>` : `<span class="evaluation-no-issues">${icon("check", "icon icon-sm")} No issues were recorded for this dimension</span>`}
      </div>
      <div class="evaluation-dimension-measure"><strong>${formatScore(score)}</strong>${scoreBar(score, label)}</div>
    </article>`;
  }).join("");
}

function gateRows(decision) {
  const entries = Object.entries(decision?.gates ?? {});
  if (!entries.length) return `<p class="empty-inline">No separate gate details were saved for this evaluation.</p>`;
  return entries.map(([name, gate]) => `<div class="evaluation-gate-row">
    <span class="gate-name">${escapeHtml(humanize(name))}</span>
    <span class="gate-values">${formatScore(gate.observed)} <i>/</i> ≥ ${formatScore(gate.threshold)}</span>
    <span class="gate-result ${gate.passed ? "" : "failed"}">${icon(gate.passed ? "check" : "alert", "icon icon-sm")} ${gate.passed ? "Met" : "Missed"}</span>
  </div>`).join("");
}

function claimRows(example) {
  const claims = example.trace.claims ?? [];
  const support = new Map((example.evaluation.evidence_support?.claims ?? []).map((claim) => [claim.claim_id, claim]));
  if (!claims.length) return `<div class="evaluation-legacy-claims"><strong>Archived trace</strong><p>This versionless trace has no structured claims, so claim-level support is unavailable.</p></div>`;
  return `<div class="evaluation-claim-register">${claims.map((claim, index) => {
    const assessment = support.get(claim.claim_id);
    return `<div class="evaluation-claim-row">
      <span class="claim-index">${escapeHtml(claim.claim_id ?? `Claim ${index + 1}`)}</span><div class="claim-ident"><strong>${escapeHtml(humanize(claim.claim_type))}${claim.metric ? ` · ${escapeHtml(humanize(claim.metric))}` : ""}</strong><small>${escapeHtml(claim.entity ? `${claim.entity.column} = ${claim.entity.value}` : "No group was recorded")}</small></div>
      <strong class="claim-stored-value">${escapeHtml(JSON.stringify(claim.value))}${claim.unit ? ` <small>${escapeHtml(claim.unit)}</small>` : ""}</strong>${statusBadge(assessment?.status ?? "unverifiable")}
      <p>${escapeHtml(readableText(assessment?.reason ?? "No claim assessment was saved."))}</p>
    </div>`;
  }).join("")}</div>`;
}

function decisionCopy(status) {
  if (status === "pass") return "The saved scores meet the evaluator’s recorded pass thresholds.";
  if (status === "fail") return "The saved scores miss one or more of the evaluator’s recorded pass thresholds.";
  return "The evaluator did not record a pass/fail decision for this trace.";
}

export function renderEvaluation(root, bundle, selectedId = "") {
  const examples = allExamples(bundle);
  const example = examples.find((item) => item.id === selectedId) ?? examples[0];
  if (!example) {
    root.innerHTML = `<section class="empty-state"><h1>No evaluation examples</h1><p>Build the static bundle with the project exporter.</p></section>`;
    return;
  }

  const evaluation = example.evaluation;
  const passStatus = evaluation.pass_decision?.status ?? (evaluation.pass ? "pass" : "fail");
  const statusRows = [
    ["Trace validation", evaluation.trace_validation],
    ["Dataset verification", evaluation.dataset_verification],
    ["Evidence support", evaluation.evidence_support],
    ["Calculation verification", evaluation.calculation_verification],
  ];
  const statusStrip = statusRows.map(([label, item]) => `<div class="evaluation-verification-cell">
    <strong>${escapeHtml(label)}</strong>${statusBadge(item?.status ?? "unverifiable")}
    <p>${escapeHtml(statusDescription(label, item?.status))}</p>
  </div>`).join("");
  const overallPercent = typeof evaluation.overall_score === "number" ? `${Math.round(evaluation.overall_score * 100)}%` : "—";
  const decisionLabel = passStatus === "not_evaluated" ? "Not evaluated" : humanize(passStatus);

  root.innerHTML = `<div class="page-stack evaluation-page">
    <header class="page-intro evaluation-page-heading">
      <div><p class="eyebrow">Evaluation</p><h1>Evaluation results</h1><p class="page-description">Review the five saved scores, the thresholds used for the pass decision, and the checks that ran separately. A passing score does not mean every verification was available.</p></div>
      <label class="evaluation-example-picker"><span class="field-label">Choose an evaluation</span><select class="control" id="evaluation-example-select" aria-label="Choose a saved evaluation">${examples.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === example.id ? "selected" : ""}>${escapeHtml(item.title)} · ${item.trace_format === "legacy" ? "legacy" : "v2"}</option>`).join("")}</select></label>
    </header>

    <section class="evaluation-verdict ${passStatus === "pass" ? "verdict-pass" : passStatus === "fail" ? "verdict-fail" : "verdict-unknown"}" aria-label="Evaluation outcome">
      <div class="verdict-state"><span>Overall decision</span>${statusBadge(passStatus, decisionLabel)}<h2>${typeof evaluation.overall_score === "number" ? formatScore(evaluation.overall_score) : "No overall score"}</h2><p>${escapeHtml(humanize(evaluation.evaluation_status ?? "Status unavailable"))}</p></div>
      <div class="verdict-score"><span>Overall score</span><strong>${overallPercent}</strong><small>Mean across the five scores</small></div>
      <div class="verdict-explanation"><span>What Pass means</span><p>${decisionCopy(passStatus)}</p><a href="#/traces?id=${encodeURIComponent(example.id)}">Open the source trace ${icon("arrow", "icon icon-sm")}</a></div>
    </section>

    <section class="evaluation-verification-report" aria-labelledby="verification-title">
      <div class="evaluation-section-head"><div><p class="eyebrow">Separate checks</p><h2 id="verification-title">What could be verified?</h2><p>These checks answer different questions from the five scores and pass decision.</p></div></div>
      <div class="evaluation-verification-strip">${statusStrip}</div>
      <p class="evaluation-honesty-note">A matching dataset hash confirms the file, not the analysis. Claim support checks links to stored results. Calculation verification only covers supported operations with a verified dataset.</p>
    </section>

    <div class="evaluation-report-layout">
      <section class="evaluation-dimensions-report" aria-labelledby="dimension-report-title">
        <div class="evaluation-section-head"><div><p class="eyebrow">Scores</p><h2 id="dimension-report-title">Dimension results</h2></div><span class="report-count">${DIMENSIONS.length} scores</span></div>
        <div class="evaluation-dimension-head"><span>Dimension and evaluator explanation</span><span>Score</span></div>
        <div class="evaluation-dimension-list">${dimensionRows(example)}</div>
      </section>

      <aside class="evaluation-policy-rail" aria-label="Recorded pass thresholds">
        <div class="policy-rail-heading"><p class="eyebrow">Decision policy</p><h2>Pass thresholds</h2><p>Values recorded by the evaluator. The browser does not recompute them.</p></div>
        <div class="evaluation-gates">${gateRows(evaluation.pass_decision)}</div>
        <div class="policy-trace-meta"><span>Example</span><code>${escapeHtml(example.id)}</code><span>Trace format</span><strong>${example.trace_format === "legacy" ? "Legacy" : "v2"}</strong><span>LLM judge</span><strong>${evaluation.llm_judge_used ? "Used" : "Not used"}</strong></div>
      </aside>
    </div>

    <section class="evaluation-claims-report"><div class="evaluation-section-head"><div><p class="eyebrow">Evidence support</p><h2>Claim assessments</h2><p>Each structured claim is checked against its saved result path.</p></div>${statusBadge(evaluation.evidence_support?.status ?? "unverifiable")}</div>${claimRows(example)}</section>
  </div>`;

  root.querySelector("#evaluation-example-select")?.addEventListener("change", (event) => {
    location.hash = `#/evaluation?id=${encodeURIComponent(event.target.value)}`;
  });
}

function statusDescription(label, status) {
  if (label === "Trace validation") return status === "valid" ? "The trace has the required structure." : status === "partial" ? "Some fields or references are missing." : "The trace was not validated.";
  if (label === "Dataset verification") return status === "verified" ? "The supplied CSV matches the trace manifest." : status === "not_provided" ? "This trace has no dataset manifest." : "The dataset identity was not confirmed.";
  if (label === "Evidence support") return status === "assessed" ? "Structured claims were checked against result paths." : "Claim support is unavailable or could not be verified.";
  return status === "verified" ? "The stored result matched a supported recomputation." : status === "unverifiable" ? "The dataset or operation was unavailable for recomputation." : "The calculation did not verify.";
}
