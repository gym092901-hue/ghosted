/**
 * GHOSTED — persistence. The house remembers, even when you close the tab.
 */

const KEY = "ghosted.v1";

export function newState() {
  return {
    version: 1,
    startedAt: Date.now(),
    tasks: [],
    souls: 0,
    burials: 0,
    winds: 0,
    muted: false,
  };
}

function isTask(value) {
  return (
    value &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    value.text.trim().length > 0 &&
    Number.isFinite(value.createdAt) &&
    Number.isFinite(value.lastTouchedAt)
  );
}

function sanitize(raw) {
  const base = newState();
  if (!raw || typeof raw !== "object") return base;

  const tasks = Array.isArray(raw.tasks) ? raw.tasks.filter(isTask).map((t) => ({
    id: t.id,
    text: String(t.text).slice(0, 140),
    createdAt: t.createdAt,
    lastTouchedAt: t.lastTouchedAt,
    winds: Number.isFinite(t.winds) ? Math.max(0, Math.floor(t.winds)) : 0,
  })) : [];

  return {
    version: 1,
    startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : base.startedAt,
    tasks,
    souls: Number.isFinite(raw.souls) ? Math.max(0, Math.floor(raw.souls)) : 0,
    burials: Number.isFinite(raw.burials) ? Math.max(0, Math.floor(raw.burials)) : 0,
    winds: Number.isFinite(raw.winds) ? Math.max(0, Math.floor(raw.winds)) : 0,
    muted: raw.muted === true,
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return newState();
    return sanitize(JSON.parse(raw));
  } catch {
    return newState();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode, full disk — the house will have to hold it in memory */
  }
}

export function clear() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
