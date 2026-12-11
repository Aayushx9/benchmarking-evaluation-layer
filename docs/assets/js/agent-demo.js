import { DIMENSIONS } from "./data.js";
import { escapeHtml, formatScore, humanize, icon, scoreBar, statusBadge } from "./ui.js";

function readableText(value) {
  return String(value ?? "").replaceAll("_", " ").replaceAll(">=", "≥");
}

function claimRows(example) {
  const claims = example.trace.claims ?? [];
  const support = new Map((example.evaluation.evidence_support?.claims ?? []).map((item) => [item.claim_id, item]));
  if (!claims.length) return `<p class="empty-inline">This archived trace has no structured claims. Claim support cannot be checked for it.</p>`;
  return `<div class="agent-claim-ledger">${claims.map((claim, index) => {
    const assessment = support.get(claim.claim_id);
    const refs = (claim.evidence_refs ?? []).map((reference) => `<a class="pointer-button" href="#/traces?id=${encodeURIComponent(example.id)}&pointer=${encodeURIComponent(reference)}">${icon("pointer", "icon icon-sm")} <code>${escapeHtml(reference)}</code></a>`).join("");
    return `<details class="agent-claim-row">
      <summary><span class="agent-claim-index">${escapeHtml(claim.claim_id ?? `Claim ${index + 1}`)}</span><span class="agent-claim-main"><strong>${escapeHtml(humanize(claim.claim_type))}${claim.metric ? ` · ${escapeHtml(humanize(claim.metric))}` : ""}</strong><small>${escapeHtml(claim.entity ? `${claim.entity.column} = ${claim.entity.value}` : "No group was recorded")}</small></span><span class="agent-claim-value">${escapeHtml(JSON.stringify(claim.value))}${claim.unit ? ` <small>${escapeHtml(claim.unit)}</small>` : ""}</span>${statusBadge(assessment?.status ?? "unverifiable")}</summary>
      <div class="agent-claim-expanded"><p>${escapeHtml(readableText(assessment?.reason ?? "No evaluator support assessment is available."))}</p><div class="reference-list">${refs || `<span class="support-unavailable">No result path was recorded.</span>`}</div></div>
    </details>`;
  }).join("")}</div>`;
}

export function renderAgentDemo(root, bundle, selectedId = "") {
  const examples = bundle.demo_examples;
  const example = examples.find((item) => item.id === selectedId) ?? examples[0];
  if (!example) {
    root.innerHTML = `<section class="empty-state"><h1>No saved experiments</h1><p>Build the static bundle with the project exporter.</p></section>`;
    return;
  }

  const trace = example.trace;
  const evaluation = example.evaluation;
  const mutation = example.source_type === "controlled_mutation";
  const schema = trace.dataset_schema ?? trace.inspection ?? {};
  const plan = trace.analysis_plan ?? trace.plan ?? {};
  const code = trace.generated_code ?? trace.code_used ?? "";
  const executionResult = trace.execution_result ?? trace.result ?? null;
  const hasErrors = Boolean(trace.error || (Array.isArray(trace.errors) ? trace.errors.length : trace.errors));
  const columns = Array.isArray(schema.columns) ? schema.columns : [];
  const answer = trace.final_answer ?? trace.answer ?? "No answer was recorded.";
  const scoreRows = DIMENSIONS.map(([key, label]) => `<div class="agent-score-row">
    <span>${escapeHtml(label)}</span><strong>${formatScore(evaluation.scores[key])}</strong>${scoreBar(evaluation.scores[key], label)}
  </div>`).join("");

  root.innerHTML = `<div class="page-stack agent-page">
    <header class="page-intro agent-page-heading">
      <div><p class="eyebrow">Agent experiments</p><h1>Saved agent experiments</h1><p class="page-description">Choose an example to review the question, answer, recorded result, evidence, and evaluation. The browser does not run the agent.</p></div>
      <label class="agent-run-picker"><span class="field-label">Choose an experiment</span><select class="control" id="agent-example-select" aria-label="Choose a saved agent experiment">${examples.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === example.id ? "selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}</select></label>
    </header>

    <div class="agent-origin-line ${mutation ? "is-mutation" : "is-generated"}"><strong>${mutation ? "Controlled mutation" : "Agent-generated trace"}</strong><p>${escapeHtml(example.mutation?.description ?? "Saved output from the offline DataAnalysisAgent.")}</p></div>

    <div class="agent-workbench">
      <section class="agent-control-rail" aria-labelledby="agent-question-title">
        <h2 id="agent-question-title">Question</h2>
        <blockquote class="agent-prompt">${escapeHtml(example.question)}</blockquote>
        <dl class="agent-rail-facts"><div><dt>Dataset</dt><dd>${escapeHtml(trace.dataset?.filename ?? trace.csv_path ?? "Not recorded")}</dd></div><div><dt>Analysis type</dt><dd>${escapeHtml(humanize(plan.intent ?? plan.analysis_type ?? "Not recorded"))}</dd></div><div><dt>Trace format</dt><dd>${escapeHtml(trace.trace_schema_version ? `v${trace.trace_schema_version}` : "Legacy aliases")}</dd></div><div><dt>Planner</dt><dd>${trace.llm_used ? "Optional language model" : "Offline reasoner"}</dd></div></dl>
        <div class="agent-rail-columns"><h3>Dataset columns</h3><div class="column-chip-list">${columns.map((column) => `<code class="mono-chip">${escapeHtml(column)}</code>`).join("") || `<span class="support-unavailable">No column list was stored.</span>`}</div></div>
        <a class="agent-rail-link" href="#/traces?id=${encodeURIComponent(example.id)}">Open this execution trace ${icon("arrow", "icon icon-sm")}</a>
      </section>

      <section class="agent-output-column" aria-labelledby="agent-answer-title">
        <div class="agent-section-heading"><div><p class="eyebrow">Recorded response</p><h2 id="agent-answer-title">Agent answer</h2></div>${statusBadge(hasErrors ? "fail" : "verified", hasErrors ? "Error recorded" : "Completed")}</div>
        <div class="agent-answer-stage"><p>${escapeHtml(answer)}</p></div>
        <div class="agent-result-strip"><div><span>Dataset size</span><strong>${schema.n_rows ?? "—"} rows · ${schema.n_cols ?? columns.length} columns</strong></div><div><span>Analysis type</span><strong>${escapeHtml(humanize(plan.analysis_type ?? plan.intent ?? "Not recorded"))}</strong></div><div><span>Generated code</span><a href="#/traces?id=${encodeURIComponent(example.id)}">View in trace ${icon("arrow", "icon icon-sm")}</a></div></div>

        <details class="agent-execution-detail"><summary>Recorded execution result</summary><pre class="json-block">${escapeHtml(JSON.stringify(executionResult, null, 2))}</pre></details>
        <details class="agent-execution-detail agent-code-detail"><summary>Generated pandas code</summary><div class="agent-code-head"><code>generated_code</code><button class="icon-button" type="button" data-copy="${escapeHtml(code)}" aria-label="Copy generated code" title="Copy generated code">${icon("copy")}</button></div><pre class="code-block">${escapeHtml(code || "No generated code was recorded.")}</pre></details>

        <section class="agent-score-section" aria-labelledby="agent-score-title"><div class="agent-section-heading"><div><p class="eyebrow">Evaluation</p><h2 id="agent-score-title">${statusBadge(evaluation.pass ? "pass" : "fail", evaluation.pass ? "Pass" : "Fail")} <span class="agent-overall-score">${formatScore(evaluation.overall_score)} overall</span></h2></div><a class="text-link" href="#/evaluation?id=${encodeURIComponent(example.id)}">View evaluation</a></div><div class="agent-scoreline">${scoreRows}</div></section>
      </section>
    </div>

    <div class="agent-evidence-layout">
      <section class="agent-evidence-section"><div class="agent-section-heading"><div><p class="eyebrow">Claims and evidence</p><h2>What supports the answer?</h2><p>Expand a claim to see its evaluator assessment and the result path it references.</p></div><span class="agent-count">${(trace.claims ?? []).length} claims</span></div>${claimRows(example)}</section>
      <aside class="agent-legacy-evidence"><div class="agent-section-heading"><div><p class="eyebrow">Recorded payload</p><h2>Numerical evidence</h2></div><button class="icon-button" type="button" data-copy="${escapeHtml(JSON.stringify(trace.numerical_evidence ?? trace.evidence ?? null, null, 2))}" aria-label="Copy numerical evidence" title="Copy numerical evidence">${icon("copy")}</button></div><pre class="json-block">${escapeHtml(JSON.stringify(trace.numerical_evidence ?? trace.evidence ?? null, null, 2))}</pre><p>This is the evidence saved by the agent. The evaluator separately checks claim references and supported calculations.</p><a class="agent-rail-link" href="#/evaluation?id=${encodeURIComponent(example.id)}">See all five scores ${icon("arrow", "icon icon-sm")}</a></aside>
    </div>
  </div>`;

  root.querySelector("#agent-example-select")?.addEventListener("change", (event) => {
    location.hash = `#/agent?id=${encodeURIComponent(event.target.value)}`;
  });
}
