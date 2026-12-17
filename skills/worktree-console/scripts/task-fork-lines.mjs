import { TERMINAL_RUN_STATUSES } from "./task-schema.mjs";

/** Undefined inherits the nearest ancestor's line; null stops inheritance. */
export function effectiveLineId(state, item, byId) {
  const seen = new Set();
  let current = item;
  while (current && !seen.has(current.id)) {
    if (current.lineId !== undefined) return current.lineId;
    seen.add(current.id);
    current = byId ? byId.get(current.parentId) : state.items.find((entry) => entry.id === current.parentId);
  }
  return undefined;
}

export function namedItem(state, item, { items, lines, say }) {
  const line = lines.get(effectiveLineId(state, item, items));
  const parent = items.get(item.parentId);
  const group = line ? say(line.labelFull ?? line.label) : parent && say(parent.titleFull ?? parent.title);
  const name = say(item.titleFull ?? item.title);
  return group && group !== name ? `${group}：${name}` : name;
}

export function ordered(byId, items) {
  const parent = (item) => byId.get(item.parentId) ?? item;
  const compare = (a, b) => a.order - b.order || String(a.id).localeCompare(String(b.id));
  return [...items].sort((a, b) => compare(parent(a), parent(b)) || compare(a, b));
}

export function queueView(state, leaves = state.items) {
  const byId = new Map((state.items ?? []).map((item) => [item.id, item]));
  const rows = ordered(byId, leaves.filter((item) => item.kind === "leaf" && ["queued", "parked"].includes(item.status)));
  return { queued: rows.filter((item) => item.status === "queued"), parked: rows.filter((item) => item.status === "parked") };
}

export function queuePreview(state, { now, glance, leaves = state.items }) {
  const excluded = new Set(glance.map((entry) => entry.id));
  for (const run of Array.isArray(state.runs) ? state.runs : []) {
    if (run && !TERMINAL_RUN_STATUSES.includes(run.status)) excluded.add(run.itemId);
  }
  const rows = queueView(state, leaves ?? []);
  const queued = rows.queued.filter((item) => !excluded.has(item.id) && !(Date.parse(item.dueAt) <= now));
  const groups = new Set(queued.map((item) => item.parentId ?? item.id));
  return { queued, parked: rows.parked, note: groups.size > 1 ? "分組清單，跨組先後未確認" : "" };
}

/** One row per line: bound leaves done/total and the next action of its current leaf (a doing one first). */
export function lineRows(state) {
  const byId = new Map(state.items.map((item) => [item.id, item]));
  const leafLines = state.items.filter((item) => item.kind === "leaf" && item.status !== "cancelled").map((item) => [item, effectiveLineId(state, item, byId)]);
  return state.lines.filter((line) => line.status !== "closed").map((line) => {
    const leaves = ordered(byId, leafLines.filter(([, lineId]) => lineId === line.id).map(([item]) => item));
    const current = leaves.find((item) => item.status === "doing") ?? leaves.find((item) => !["done", "parked"].includes(item.status));
    return { id: line.id, label: line.label, worktree: line.worktree, done: leaves.filter((item) => item.status === "done").length, total: leaves.length, nextAction: current?.nextAction };
  });
}
