const ICONS = {
  check: "<path d='m5 12 4 4L19 6'/>",
  close: "<path d='m6 6 12 12M18 6 6 18'/>",
  info: "<circle cx='12' cy='12' r='9'/><path d='M12 11v5M12 8h.01'/>",
  copy: "<rect x='8' y='8' width='12' height='12' rx='2'/><path d='M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3'/>",
  arrow: "<path d='M5 12h14M13 6l6 6-6 6'/>",
  chevron: "<path d='m9 18 6-6-6-6'/>",
  pointer: "<path d='M5 3v17l5-5 3 6 3-1.5-3-5.5 7-.5L5 3Z'/>",
  alert: "<path d='m10.3 4.2-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-2.8l-8-14a2 2 0 0 0-3.4 0Z'/><path d='M12 9v4M12 17h.01'/>",
  code: "<path d='m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14'/>",
  database: "<ellipse cx='12' cy='5' rx='8' ry='3'/><path d='M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'/>",
  external: "<path d='M14 4h6v6M20 4l-9 9'/><path d='M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5'/>",
  filter: "<path d='M4 6h16M7 12h10M10 18h4'/>",
  chevronDown: "<path d='m6 9 6 6 6-6'/>",
};

export function icon(name, className = "icon") {
  const path = ICONS[name] ?? ICONS.info;
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

export function humanize(value) {
  if (value === null || value === undefined || value === "") return "Not provided";
  const text = String(value).replaceAll("_", " ").replace(/\s+/g, " ").trim();
  return text ? `${text[0].toUpperCase()}${text.slice(1)}` : "Not provided";
}

export function statusTone(status) {
  const value = String(status ?? "").toLowerCase();
  if (["verified", "valid", "directly_supported", "pass", "assessed"].includes(value)) return "green";
  if (["unsupported", "invalid", "mismatch", "fail"].includes(value)) return "red";
  if (["partial", "partially_supported", "unverifiable", "unverified", "not_provided", "unavailable", "invalid_manifest", "unsupported"].includes(value)) return "amber";
  return "neutral";
}

export function statusBadge(status, label = humanize(status)) {
  return `<span class="tag tag-${statusTone(status)}"><span class="tag-dot"></span>${escapeHtml(label)}</span>`;
}

export function scoreClass(score) {
  if (typeof score !== "number") return "score-mid";
  if (score < 0.5) return "score-low";
  if (score < 0.9) return "score-mid";
  return "score-high";
}

export function scoreBar(score, label = "Score") {
  if (typeof score !== "number") return `<div class="score-track" role="img" aria-label="${escapeHtml(label)} unavailable"><span class="score-fill score-mid" style="width:0%"></span></div>`;
  const clamped = Math.min(1, Math.max(0, score));
  return `<div class="score-track" role="img" aria-label="${escapeHtml(label)} ${Math.round(clamped * 100)} percent"><span class="score-fill ${scoreClass(score)}" style="width:${clamped * 100}%"></span></div>`;
}

export function pretty(value) {
  return JSON.stringify(value, null, 2);
}

export async function copyText(value, announce) {
  try {
    await navigator.clipboard.writeText(String(value));
    announce("Copied.");
  } catch {
    announce("Clipboard access is unavailable here.");
  }
}

export function attachCopyButtons(root, announce) {
  root.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => copyText(button.dataset.copy, announce));
  });
}

export function showToast(message) {
  const region = document.getElementById("toast-region");
  if (!region) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  region.append(toast);
  window.setTimeout(() => toast.remove(), 2600);
}

export function formatScore(value, digits = 2) {
  return typeof value === "number" ? value.toFixed(digits) : "—";
}
