export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const escapeHTML = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const pct = (value, max) =>
  max <= 0 ? 0 : clamp(Math.round((value / max) * 100), 0, 100);

export const trimStr = (value) => (typeof value === "string" ? value.trim() : "");

export const sumArr = (arr) =>
  Array.isArray(arr) ? arr.reduce((sum, n) => sum + (Number(n) || 0), 0) : 0;

export const topScales = (scales) =>
  scales.length ? scales.filter((s) => s.value === scales[0].value) : [];

export const plural = (n, one, two, many) => {
  const abs = Math.abs(Number(n) || 0);
  const a = abs % 10;
  const b = abs % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return two;
  return many;
};

export const pluralPoints = (n) => plural(n, "балл", "балла", "баллов");

export const pluralMethods = (n) =>
  `${n} ${plural(n, "методика", "методики", "методик")}`;

export const formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const icon = (name, cls = "") =>
  `<svg class="ico${cls ? " " + cls : ""}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;

export const assetUrl = (path) => {
  const clean = String(path || "").replace(/^\/+/, "");
  if (typeof location !== "undefined" && /^https?:$/.test(location.protocol)) {
    return "/" + clean;
  }
  return clean;
};

export const collapseBtn = (cls, attrs, label, icoName) =>
  `<button class="btn ${cls} btn-sm btn-collapse" ${attrs} aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}"><span class="btn-label">${escapeHTML(label)}</span>${icon(icoName)}</button>`;
