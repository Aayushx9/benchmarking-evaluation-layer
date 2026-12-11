import { allExamples, resolvePointer } from "./data.js";
import { escapeHtml, humanize, icon, statusBadge } from "./ui.js";

function pointerFor(parts) {
  return parts.length ? `/${parts.map((part) => String(part).replace(/~/g, "~0").replace(/\//g, "~1")).join("/")}` : "";
}

function scalarHtml(value) {
  if (typeof value === "string") return `<span class="json-string">&quot;${escapeHtml(value)}&quot;</span>`;
  if (typeof value === "number") return `<span class="json-number">${escapeHtml(value)}</span>`;
  if (typeof value === "boolean") return `<span class="json-boolean">${value}</span>`;
  return `<span class="json-null">null</span>`;
}

function treeHtml(value, parts = [], depth = 0) {
  const pointer = pointerFor(parts);
  if (value && typeof value === "object") {
    const entries = Array.isArray(value) ? value.map((item, index) => [String(index), item]) : Object.entries(value);
    if (!entries.length) return `<div class="json-leaf"><span class="json-key">${Array.isArray(value) ? "[]" : "{}"}</span></div>`;
    const children = entries.map(([key, child]) => treeHtml(child, [...parts, key], depth + 1)).join("");
    const typeLabel = Array.isArray(value) ? `Array(${entries.length})` : `Object(${entries.length})`;
    return `<details class="json-node" ${depth < 1 ? "open" : ""}>
      <summary><span class="json-key">${escapeHtml(parts.at(-1) ?? "execution_result")}</span><span class="json-type">${typeLabel}</span><button class="json-path-button" type="button" data-select-pointer="${escapeHtml(pointer)}" aria-label="Resolve JSON Pointer ${escapeHtml(pointer || "root")}" title="Inspect this value">${icon("pointer")}</button></summary>
      <div class="json-children">${children}</div>
    </details>`;
  }
  const key = parts.length ? parts.at(-1) : "execution_result";
  return `<div class="json-leaf"><span class="json-key">${escapeHtml(key)}:</span>${scalarHtml(value)}<button class="json-path-button" type="button" data-select-pointer="${escapeHtml(pointer)}" aria-label="Resolve JSON Pointer ${escapeHtml(pointer || "root")}" title="Inspect this value">${icon("pointer")}</button></div>`;
}

function pretty(value) {
  return JSON.stringify(value, null, 2);
}

function verificationRows(evaluation) {
  const entries = [
    ["Trace structure", evaluation.trace_validation],
    ["Dataset identity", evaluation.dataset_verification],
    ["Claim support", evaluation.evidence_support],
    ["Calculation", evaluation.calculation_verification],
  ];
  return entries.map(([label, item]) => `<div class="trace-verification-row"><span>${label}</span>${statusBadge(item?.status ?? "unverifiable")}</div>`).join("");
}

function schemaMarkup(trace) {
  const schema = trace.dataset_schema ?? trace.inspection ?? {};
  const entries = Object.entries(schema).filter(([key]) => ["n_rows", "n_cols", "columns", "dtypes", "null_counts"].includes(key));
  if (!entries.length) return `<p class="empty-inline">No schema details were saved in this trace.</p>`;
  return `<dl class="trace-schema-list">${entries.map(([key, value]) => {
    const display = Array.isArray(value) ? value.join(", ") : typeof value === "object" && value !== null ? JSON.stringify(value) : value;
    return `<div><dt>${escapeHtml(humanize(key))}</dt><dd>${escapeHtml(display)}</dd></div>`;
  }).join("")}</dl>`;
}

function claimMarkup(example) {
  const claims = example.trace.claims ?? [];
  const statuses = new Map((example.evaluation.evidence_support?.claims ?? []).map((item) => [item.claim_id, item]));
  if (!claims.length) return `<div class="trace-legacy-claims"><strong>Legacy trace</strong><p>This archived trace has no structured claims. Its original evidence is shown below, but claim-to-result support cannot be checked.</p></div>`;
  return `<div class="trace-claim-ledger">${claims.map((claim, index) => {
    const assessment = statuses.get(claim.claim_id);
    return `<details class="trace-claim-row">
      <summary><span class="trace-claim-number">${escapeHtml(claim.claim_id ?? `Claim ${index + 1}`)}</span><span class="trace-claim-title"><strong>${escapeHtml(humanize(claim.claim_type))}${claim.metric ? ` · ${escapeHtml(humanize(claim.metric))}` : ""}</strong><small>${escapeHtml(claim.entity ? `${claim.entity.column} = ${claim.entity.value}` : "No group was recorded")}</small></span><span class="trace-claim-value">${escapeHtml(JSON.stringify(claim.value))}</span>${statusBadge(assessment?.status ?? "unverifiable")}</summary>
      <div class="trace-claim-detail"><div class="trace-claim-fields"><div><span>Unit</span><strong>${escapeHtml(claim.unit ?? "Not stated")}</strong></div><div><span>Operation</span><strong>${escapeHtml(claim.operation?.name ?? "Not stated")}</strong></div></div><p>${escapeHtml(assessment?.reason ?? "No evaluator assessment was saved.")}</p><div class="reference-list">${(claim.evidence_refs ?? []).map((reference) => `<button class="pointer-button" type="button" data-select-pointer="${escapeHtml(reference)}">${icon("pointer", "icon icon-sm")} <code>${escapeHtml(reference)}</code></button>`).join("") || `<span class="support-unavailable">No result path was recorded.</span>`}</div></div>
    </details>`;
  }).join("")}</div>`;
}

export function renderTraceExplorer(root, bundle, selectedId = "", requestedPointer = "") {
  const examples = allExamples(bundle);
  const example = examples.find((item) => item.id === selectedId) ?? examples[0];
  if (!example) {
    root.innerHTML = `<section class="empty-state"><h1>No traces available</h1><p>Build the saved examples with the project exporter.</p></section>`;
    return;
  }

  const trace = example.trace;
  const evaluation = example.evaluation;
  const result = trace.execution_result ?? trace.result ?? null;
  const schema = trace.dataset_schema ?? trace.inspection ?? {};
  const legacy = example.trace_format === "legacy";
  const manifest = trace.dataset ?? null;
  const references = (trace.claims ?? []).flatMap((claim) => claim.evidence_refs ?? []);
  const initialPointer = requestedPointer || references[0] || "";
  const traceId = evaluation.trace_id ?? example.id;
  const version = trace.trace_schema_version ? `v${trace.trace_schema_version}` : "Versionless legacy";
  const sourceLabel = example.source_type === "controlled_mutation" ? "Controlled mutation" : legacy ? "Archived legacy trace" : "Agent-generated trace";
  const answer = trace.final_answer ?? trace.answer ?? "No answer was saved.";
  const generatedCode = trace.generated_code ?? trace.code_used ?? "";
  const decision = evaluation.pass ? "Pass" : "Fail";

  root.innerHTML = `<div class="page-stack trace-page">
    <header class="page-intro trace-page-heading">
      <div><p class="eyebrow">Trace browser</p><h1>Execution trace</h1><p class="page-description">Inspect the selected record’s dataset, result, answer, and claims. JSON Pointer resolves saved values; it does not run code or recompute results.</p></div>
      <label class="trace-run-picker"><span class="field-label">Choose a trace</span><select class="control" id="trace-example-select" aria-label="Choose a saved trace">${examples.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === example.id ? "selected" : ""}>${escapeHtml(item.title)} · ${item.trace_format === "legacy" ? "legacy" : "v2"}</option>`).join("")}</select></label>
    </header>

    <section class="trace-identity-band" aria-label="Selected trace details">
      <div class="trace-identity-id"><span>Trace ID</span><code>${escapeHtml(traceId)}</code></div>
      <div class="trace-identity-detail"><span>Example</span><strong>${escapeHtml(example.title)}</strong><small>${escapeHtml(example.description ?? "")}</small></div>
      <div class="trace-identity-version"><span>Format</span><strong>${escapeHtml(version)}</strong></div>
      <div class="trace-identity-source"><span>Source</span><strong>${escapeHtml(sourceLabel)}</strong></div>
      <div class="trace-identity-decision"><span>Evaluation</span>${statusBadge(evaluation.pass ? "pass" : "fail", decision)}</div>
      <button class="button trace-copy-button" type="button" data-copy="${escapeHtml(pretty(trace))}">${icon("copy", "icon icon-sm")} Copy trace</button>
    </section>

    ${example.mutation?.type && example.mutation.type !== "none" ? `<div class="trace-mutation-strip"><strong>Controlled mutation · ${escapeHtml(humanize(example.mutation.type))}</strong><p>${escapeHtml(example.mutation.description)}</p></div>` : ""}
    <p class="trace-readonly-line">${legacy ? "This is an archived, versionless trace. Its file path does not verify dataset identity." : "This page displays saved trace fields. It does not execute the code shown below."}</p>

    <div class="trace-workspace">
      <aside class="trace-metadata-rail" aria-label="Trace metadata and verification">
        <section class="trace-rail-section"><h2>Verification checks</h2><div class="trace-verification-list">${verificationRows(evaluation)}</div></section>
        <section class="trace-rail-section"><h2>Dataset manifest</h2>
          ${manifest ? `<div class="trace-manifest-state">${statusBadge(evaluation.dataset_verification.status)}</div><dl class="trace-manifest-list"><div><dt>File</dt><dd>${escapeHtml(manifest.filename)}</dd></div><div><dt>Format and size</dt><dd>${escapeHtml(manifest.format)} · ${Number(manifest.size_bytes).toLocaleString()} bytes</dd></div><div class="trace-digest"><dt>SHA-256</dt><dd><code>${escapeHtml(manifest.sha256)}</code></dd></div></dl><p class="trace-rail-note">The Python evaluator compares this manifest with the caller-supplied CSV.</p>` : `<div class="trace-legacy-manifest">${statusBadge(evaluation.dataset_verification.status)}<p>This trace has no v2 manifest. Its file path (<code>${escapeHtml(trace.csv_path ?? "Not recorded")}</code>) is not used to verify the CSV.</p></div>`}
        </section>
        <section class="trace-rail-section"><h2>Schema recorded by the agent</h2><p class="trace-rail-note">Inspection metadata is separate from evaluator checks.</p><div class="trace-schema-summary"><span>${schema.n_rows ?? "—"} rows</span><span>${schema.n_cols ?? "—"} columns</span></div><details class="trace-schema-disclosure"><summary>View schema fields</summary>${schemaMarkup(trace)}</details></section>
      </aside>

      <section class="trace-inspection-column" aria-label="Execution result and pointer inspection">
        <section class="trace-result-workspace">
          <div class="trace-workspace-header"><div><p class="eyebrow">Execution result</p><h2>Recorded output</h2><p>Select a value to inspect its JSON Pointer.</p></div><span class="trace-workspace-format">JSON</span></div>
          <div class="json-tree" id="execution-result-tree">${treeHtml(result)}</div>
          <form class="pointer-form trace-pointer-console" id="pointer-form"><label class="field"><span class="field-label">JSON Pointer</span><input class="control mono" id="pointer-input" value="${escapeHtml(initialPointer)}" placeholder="/result/0/value" autocomplete="off" aria-describedby="pointer-help"></label><button class="button button-primary" type="submit">Resolve reference ${icon("arrow", "icon icon-sm")}</button></form>
          <p class="trace-pointer-help" id="pointer-help">An empty reference selects the root value. Saved results are not recalculated.</p>
          <div id="pointer-result" class="pointer-result hidden" aria-live="polite"></div>
        </section>
        <section class="trace-answer-band"><div><h2>Recorded answer</h2><p>${escapeHtml(answer)}</p></div><a href="#/evaluation?id=${encodeURIComponent(example.id)}">View its evaluation ${icon("arrow", "icon icon-sm")}</a></section>
      </section>
    </div>

    <section class="trace-claims-workspace"><div class="trace-claims-heading"><div><p class="eyebrow">Claims and evidence</p><h2>How claims connect to results</h2><p>Expand a claim to read its saved support assessment. Select a result path to resolve it above.</p></div>${statusBadge(evaluation.evidence_support?.status ?? "unverifiable")}</div>
      ${claimMarkup(example)}
      ${legacy ? `<div class="trace-legacy-evidence"><div><h3>Original evidence</h3><p>This legacy field is retained, but it has no structured claim-to-result links.</p></div><pre class="json-block">${escapeHtml(pretty(trace.numerical_evidence ?? trace.evidence ?? null))}</pre></div>` : ""}
    </section>

    <section class="trace-source-workspace"><div class="trace-source-heading"><p class="eyebrow">Saved trace fields</p><h2>Plan, code, and raw JSON</h2><p>These fields are shown for inspection only. The browser never runs the saved code.</p></div>
      <div class="trace-source-accordions">
        <details class="trace-accordion"><summary>Analysis plan</summary><div class="trace-accordion-content"><pre class="json-block">${escapeHtml(pretty(trace.analysis_plan ?? trace.plan ?? {}))}</pre></div></details>
        <details class="trace-accordion"><summary>Generated code</summary><div class="trace-accordion-content"><pre class="code-block">${escapeHtml(generatedCode)}</pre></div></details>
        <details class="trace-accordion"><summary>Complete trace JSON</summary><div class="trace-accordion-content"><pre class="json-block">${escapeHtml(pretty(trace))}</pre></div></details>
      </div>
    </section>
  </div>`;

  root.querySelector("#trace-example-select")?.addEventListener("change", (event) => {
    location.hash = `#/traces?id=${encodeURIComponent(event.target.value)}`;
  });
  const pointerInput = root.querySelector("#pointer-input");
  const pointerResult = root.querySelector("#pointer-result");
  const resolveAndShow = (pointer) => {
    if (!pointerResult || !pointerInput) return;
    pointerInput.value = pointer;
    const resolved = resolvePointer(result, pointer);
    pointerResult.classList.toggle("is-error", !resolved.ok);
    pointerResult.classList.remove("hidden");
    pointerResult.innerHTML = `<div class="pointer-result-title">${resolved.ok ? `Resolved ${escapeHtml(pointer || "(root)")}` : "Reference not resolved"}</div><pre>${escapeHtml(resolved.ok ? pretty(resolved.value) : resolved.error)}</pre>`;
  };
  root.querySelector("#pointer-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    resolveAndShow(pointerInput.value.trim());
  });
  root.querySelectorAll("[data-select-pointer]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    resolveAndShow(button.dataset.selectPointer ?? "");
    pointerResult?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }));
  if (initialPointer) resolveAndShow(initialPointer);
}
