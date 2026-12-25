import { STORAGE_KEY, LEGACY_STORAGE_KEYS, MAX_NOTE_LEN } from "./config.js";
import {
  isWorkshopReady,
  sanitizeWorkshopAnswers,
  workshopAnsweredSteps,
  workshopTotalSteps,
} from "./data/workshop-shared.js";
import { clamp, sumArr, uid } from "./utils.js";

export const emptyState = () => ({
  answers: {},
  pos: {},
  results: [],
  notes: {},
  seenUpdates: [],
  seenFeatures: [],
  theme: "system",
  autoAdvance: true,
});

export function isQuestionKind(test) {
  return Boolean(test && ["binary", "choice", "pairs"].includes(test.kind));
}

export function getTestInput(state, meta) {
  if (meta.kind === "reflection") {
    return { text: (state.notes && state.notes[meta.id]) || "" };
  }
  return (state.answers && state.answers[meta.id]) || {};
}

export function totalSteps(meta) {
  if (typeof meta.totalSteps === "number") return meta.totalSteps;
  if (meta.kind === "tournament") return (meta.motives?.length || 16) - 1;
  if (meta.kind === "workshop") return workshopTotalSteps(meta.workshop);
  if (meta.kind === "points") return meta.sections?.length || 7;
  if (meta.kind === "swipe") return meta.items?.length || 20;
  if (isQuestionKind(meta)) return meta.questions?.length || 0;
  return 1;
}

export function answeredCount(meta, input = {}) {
  const e = input || {};
  if (meta.kind === "tournament") return Array.isArray(e.picks) ? e.picks.length : 0;
  if (meta.kind === "matrix") return e.object && e.activity ? 1 : 0;
  if (meta.kind === "reflection") return (e.text || "").trim() ? 1 : 0;
  if (meta.kind === "workshop") return workshopAnsweredSteps(meta.workshop, e);
  if (meta.kind === "points") {
    const count = meta.sections?.length || meta.totalSteps || 7;
    const target = meta.pointsPer || 10;
    let done = 0;
    for (let i = 0; i < count; i++) {
      if (sumArr(e[i]) === target) done++;
    }
    return done;
  }
  return Object.values(e).filter((v) => v != null).length;
}

export function isComplete(meta, state) {
  const input = getTestInput(state, meta);
  if (meta.kind === "workshop") {
    return Boolean(input.done && isWorkshopReady(meta.workshop, input));
  }
  return answeredCount(meta, input) >= totalSteps(meta);
}

export function sanitizeTestAnswers(test, raw) {
  const e = raw && typeof raw === "object" ? raw : {};
  const out = {};
  switch (test.kind) {
    case "binary":
      (test.questions || []).forEach((_, idx) => {
        if (e[idx] === "yes" || e[idx] === "no") out[idx] = e[idx];
      });
      return out;
    case "choice":
      (test.questions || []).forEach((q, idx) => {
        const n = Number(e[idx]);
        if (
          e[idx] !== null &&
          e[idx] !== undefined &&
          e[idx] !== "" &&
          Number.isInteger(n) &&
          n >= 0 &&
          n < q.options.length
        ) {
          out[idx] = n;
        }
      });
      return out;
    case "pairs":
      (test.questions || []).forEach((_, idx) => {
        if (e[idx] === "a" || e[idx] === "b") out[idx] = e[idx];
      });
      return out;
    case "points":
      (test.sections || []).forEach((_, idx) => {
        const row = e[idx];
        if (!Array.isArray(row) || row.length !== 8) return;
        const clean = row.map((v) => {
          const n = Number(v);
          return Number.isInteger(n) ? clamp(n, 0, test.pointsPer) : 0;
        });
        if (sumArr(clean) <= test.pointsPer) out[idx] = clean;
      });
      return out;
    case "matrix":
      if (test.objects?.includes(e.object)) out.object = e.object;
      if (test.activities?.includes(e.activity)) out.activity = e.activity;
      return out;
    case "tournament": {
      const picks = [];
      const size = test.motives?.length || 16;
      if (Array.isArray(e.picks)) {
        for (const pick of e.picks) {
          const st = tournamentProgress(picks, size);
          if (st.done || !st.current.includes(pick)) break;
          picks.push(pick);
        }
      }
      return { picks };
    }
    case "reflection":
      return {
        text: typeof e.text === "string" ? e.text.trim().slice(0, MAX_NOTE_LEN) : "",
      };
    case "workshop":
      return sanitizeWorkshopAnswers(test.workshop, e);
    case "swipe":
      (test.items || []).forEach((_, idx) => {
        if (e[idx] === "no" || e[idx] === "maybe" || e[idx] === "ok") out[idx] = e[idx];
      });
      return out;
    default:
      return out;
  }
}

export function tournamentProgress(picks = [], size = 16) {
  let active = Array.from({ length: size }, (_, i) => i);
  let offset = 0;
  let round = 1;
  const totalRounds = Math.log2(size);
  while (active.length > 1) {
    const pairs = [];
    for (let i = 0; i < active.length; i += 2) {
      pairs.push([active[i], active[i + 1]]);
    }
    const idx = picks.length - offset;
    if (idx < pairs.length) {
      return {
        done: false,
        round,
        totalRounds,
        pairs,
        current: pairs[idx],
        index: idx,
      };
    }
    active = pairs.map((_, k) => picks[offset + k]);
    offset += pairs.length;
    round++;
  }
  return { done: true, winner: active[0] };
}

function sanitizeLeadSummary(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const name = typeof raw.name === "string" ? raw.name.slice(0, 300) : "";
  if (!name) return null;
  return {
    name,
    value: typeof raw.value === "number" ? raw.value : null,
    level: typeof raw.level === "string" ? raw.level.slice(0, 120) : "",
  };
}

export function validateState(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return emptyState();
  }
  const state = emptyState();
  if (["light", "dark", "system"].includes(input.theme)) {
    state.theme = input.theme;
  }
  if (typeof input.autoAdvance === "boolean") {
    state.autoAdvance = input.autoAdvance;
  }
  if (input.answers && typeof input.answers === "object" && !Array.isArray(input.answers)) {
    for (const [id, val] of Object.entries(input.answers)) {
      if (val && typeof val === "object" && !Array.isArray(val)) {
        state.answers[id] = val;
      }
    }
  }
  if (input.pos && typeof input.pos === "object" && !Array.isArray(input.pos)) {
    for (const [id, val] of Object.entries(input.pos)) {
      if (Number.isInteger(val) && val >= 0) state.pos[id] = val;
    }
  }
  if (input.notes && typeof input.notes === "object" && !Array.isArray(input.notes)) {
    for (const [id, val] of Object.entries(input.notes)) {
      if (typeof val === "string") state.notes[id] = val.slice(0, MAX_NOTE_LEN);
    }
  }
  if (Array.isArray(input.seenUpdates)) {
    state.seenUpdates = [
      ...new Set(
        input.seenUpdates
          .filter((x) => typeof x === "string" && /^[\w-]{1,80}$/.test(x))
          .slice(0, 100),
      ),
    ];
  }
  if (Array.isArray(input.seenFeatures)) {
    state.seenFeatures = [
      ...new Set(
        input.seenFeatures
          .filter((x) => typeof x === "string" && /^[\w-]{1,80}$/.test(x))
          .slice(0, 100),
      ),
    ];
  }
  if (Array.isArray(input.results)) {
    const seen = new Set();
    for (const item of input.results.slice(0, 500)) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const id =
        typeof item.id === "string" && /^[\w-]{1,40}$/.test(item.id)
          ? item.id
          : uid();
      if (seen.has(id)) continue;
      seen.add(id);
      const date = new Date(item.date);
      let answers =
        item.answers && typeof item.answers === "object" ? item.answers : {};
      if (
        item.testId === "calling" &&
        typeof answers.text !== "string" &&
        item.extra &&
        typeof item.extra.text === "string"
      ) {
        answers = { text: item.extra.text };
      }
      const record = {
        id,
        testId: typeof item.testId === "string" ? item.testId : "",
        date: Number.isNaN(date.getTime())
          ? new Date().toISOString()
          : date.toISOString(),
        answers,
      };
      const leadSummary = sanitizeLeadSummary(item.leadSummary);
      if (leadSummary) record.leadSummary = leadSummary;
      state.results.push(record);
    }
  }
  return state;
}

export function loadState(storage = localStorage) {
  try {
    let raw = storage.getItem(STORAGE_KEY);
    if (raw == null) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const candidate = storage.getItem(legacyKey);
        if (candidate != null) {
          raw = candidate;
          break;
        }
      }
    }
    return raw ? validateState(JSON.parse(raw)) : emptyState();
  } catch {
    return emptyState();
  }
}

export function saveState(state, storage = localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(validateState(state)));
}

export function exportState(state) {
  return JSON.stringify(
    {
      app: "proforient",
      version: 3,
      exported: new Date().toISOString(),
      ...validateState(state),
    },
    null,
    2,
  );
}

export function probeStorage(storage = localStorage) {
  try {
    storage.setItem("proforient.probe", "1");
    storage.removeItem("proforient.probe");
    return true;
  } catch {
    return false;
  }
}
