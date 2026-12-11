const BUNDLE_URL = new URL("../../data/demo-bundle.v1.json", import.meta.url);

export const DIMENSIONS = [
  ["numerical_correctness", "Numerical correctness"],
  ["data_grounding", "Data grounding"],
  ["method_correctness", "Method correctness"],
  ["completeness", "Completeness"],
  ["hallucination_free", "Hallucination-free"],
];

export async function loadBundle() {
  const response = await fetch(BUNDLE_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error(`Demo bundle request failed (${response.status}).`);
  const bundle = await response.json();
  if (bundle.bundle_schema_version !== "1.1") {
    throw new Error(`Unsupported demo bundle version: ${bundle.bundle_schema_version ?? "missing"}.`);
  }
  if (!Array.isArray(bundle.demo_examples) || !Array.isArray(bundle.legacy_trace_examples)) {
    throw new Error("Demo bundle is missing its v2 or legacy trace examples.");
  }
  return bundle;
}

export function allExamples(bundle) {
  const v2 = bundle.demo_examples.map((item) => ({
    ...item,
    trace_format: "v2",
  }));
  const legacy = bundle.legacy_trace_examples.map((item) => ({
    ...item,
    trace_format: "legacy",
  }));
  return [...v2, ...legacy];
}

export function resolvePointer(root, pointer) {
  if (pointer === "") return { ok: true, value: root };
  if (typeof pointer !== "string" || !pointer.startsWith("/")) {
    return { ok: false, error: "A JSON Pointer must be empty or start with '/'." };
  }
  for (let i = 0; i < pointer.length; i += 1) {
    if (pointer[i] === "~" && !["0", "1"].includes(pointer[i + 1])) {
      return { ok: false, error: `Invalid JSON Pointer escape at character ${i}.` };
    }
  }

  let value = root;
  const tokens = pointer.slice(1).split("/").map((token) => token.replace(/~1/g, "/").replace(/~0/g, "~"));
  for (const token of tokens) {
    if (Array.isArray(value)) {
      if (!/^(0|[1-9]\d*)$/.test(token)) {
        return { ok: false, error: `Invalid array index '${token}'.` };
      }
      const index = Number(token);
      if (index >= value.length) return { ok: false, error: `Array index ${index} is outside the available values.` };
      value = value[index];
    } else if (value && typeof value === "object" && Object.hasOwn(value, token)) {
      value = value[token];
    } else {
      return { ok: false, error: `Path segment '${token}' was not found in execution_result.` };
    }
  }
  return { ok: true, value };
}

export function getDimensionLabel(key) {
  return DIMENSIONS.find(([id]) => id === key)?.[1] ?? key.replaceAll("_", " ");
}
