import { taskStateView } from "./task-core-generated.mjs";
import { activeRun } from "./task-runs.mjs";
import { cardInternalIds, missingCardFields } from "./question-card.mjs";

const DAY = 86_400_000;
export const STALE_LIMITS = Object.freeze({ queuedDays: 14, doingDays: 3, emptyGroupHours: 1, questionDays: 3 });
// Order is priority: an item gets the first class it matches.
export const STALE_CLASSES = Object.freeze({
  "empty-group": "空大項",
  "review-overdue": "待驗收已過期",
  "revisit-passed": "回頭日已過",
  "self-started-idle": "自己做卻停著",
  "queued-long": "排隊太久",
  "question-moot": "題目已失效",
  "question-incomplete": "題目不完整",
  "question-old": "題目放太久",
});
const CLOSED = ["done", "cancelled"];
const QUEUED = ["queued", "todo"];

/**
 * When each item was last touched, read from the committed events: its own events and its current reports' events (an
 * ack is reading, not moving it), and for a group also its children's. Never touched means the task's creation time.
 * `reports` carry `historical` as taskStateView marks them.
 */
export function itemTouchedAt({ items, reports, events, createdAt }) {
  const itemById = new Map(items.map((item) => [item.id, item]));
  const reportById = new Map(reports.map((report) => [report.id, report]));
  const lastOwn = new Map();
  const lastChild = new Map();
  events.forEach((event, index) => {
    if (event.command === "report ack") return;
    const report = reportById.get(event.result?.id);
    if (report?.historical) return;
    const affected = itemById.get(report?.itemId ?? event.result?.id ?? event.entity?.id);
    if (!affected) return;
    lastOwn.set(affected.id, index);
    lastChild.set(affected.parentId, index);
  });
  return (item) => {
    const index = Math.max(lastOwn.get(item.id) ?? -1, item.kind === "group" ? lastChild.get(item.id) ?? -1 : -1);
    return Date.parse(events[index]?.occurredAt ?? createdAt);
  };
}

function commands(cls, item, report) {
  const id = item.id;
  switch (cls) {
    case "empty-group": return [`item add --parent ${id} --title <小項> --criterion <完成條件> --next <下一步>`, `item cancel --id ${id} --reason <為什麼不做>`];
    case "review-overdue": return item.review?.reviewer === "總指揮" && report
      ? [`report accept --id ${report.id} --by 總指揮`, `report reject --id ${report.id} --reason <未達的條件>`]
      : [`item update --id ${id} --next <在等 Hannah 驗收什麼>`, `（她在狀況的「要你驗收」看得到這項，不另開題目；她在對話說「驗收 <名稱或編號>」時你跑 report accept --by Hannah，別叫她去面板按）`];
    case "revisit-passed": return item.status === "waiting"
      ? [`item resume --id ${id} --next <下一步>`, `item wait --id ${id} --on <在等誰> --until <ISO 時間>`]
      : [`item park --id ${id} --reason <為什麼先放> --until <新的回頭時間>`, `item cancel --id ${id} --reason <為什麼不做>`];
    case "self-started-idle": return [`item start --id ${id} --undo`, `item update --id ${id} --next <下一步>`];
    case "queued-long": return [`item park --id ${id} --until <ISO 時間>`, `item cancel --id ${id} --reason <為什麼不做>`];
    default: return [];
  }
}

/**
 * Open items nobody is moving, one class each, with the commands that dispose of them. Every class reads fields only (status,
 * revisitAt, review, runs, questions, event times); written text never decides. Parked items and items an open question names
 * are left out. Read-only: deciding is the commander's.
 */
export function staleItems(state, now = Date.now(), limits = {}) {
  const limit = { ...STALE_LIMITS, ...limits };
  const items = state.items ?? [];
  const reports = Array.isArray(state.reports) ? taskStateView(state).reports : [];
  const touchedAt = itemTouchedAt({ items, reports, events: state.events ?? [], createdAt: state.createdAt });
  const asked = new Set((state.questions ?? []).filter((q) => q.status === "open").flatMap((q) => q.affectedItemIds ?? []));
  const running = new Set((state.runs ?? []).filter(activeRun).map((run) => run.itemId));
  const out = [];
  for (const item of items) {
    if (CLOSED.includes(item.status)) continue;
    const at = touchedAt(item);
    const days = (now - at) / DAY;
    let cls = null;
    if (item.kind === "group") {
      if (!items.some((child) => child.parentId === item.id && !CLOSED.includes(child.status)) && now - at >= limit.emptyGroupHours * 3_600_000) cls = "empty-group";
    } else if (item.status === "review") {
      if (item.review?.revisitAt && Date.parse(item.review.revisitAt) <= now && !asked.has(item.id)) cls = "review-overdue";
    } else if (item.status !== "parked" && item.revisitAt && Date.parse(item.revisitAt) <= now && !asked.has(item.id) && !running.has(item.id)) cls = "revisit-passed";
    else if (item.status === "doing" && !running.has(item.id) && days >= limit.doingDays) cls = "self-started-idle";
    if (!cls && item.kind === "leaf" && QUEUED.includes(item.status) && days >= limit.queuedDays) cls = "queued-long";
    if (!cls) continue;
    const report = item.review?.reportId && (state.reports ?? []).find((r) => r.id === item.review.reportId);
    out.push({ id: item.id, title: item.titleFull ?? item.title, cls, label: STALE_CLASSES[cls], touchedAt: at, ageDays: Math.floor(days), commands: commands(cls, item, report) });
  }
  out.push(...staleQuestions(state, now, limit));
  const rank = Object.keys(STALE_CLASSES);
  return out.sort((a, b) => rank.indexOf(a.cls) - rank.indexOf(b.cls) || a.touchedAt - b.touchedAt);
}

// When a question was asked: the event that filed it, or null when that event is gone (archived, imported), which never
// makes a question look old by the task's own age.
function askedAt(state) {
  const at = new Map();
  for (const event of state.events ?? []) if (event.command === "question ask" && event.result?.id && !at.has(event.result.id)) at.set(event.result.id, Date.parse(event.occurredAt));
  return (question) => at.get(question.id) ?? null;
}
const CLAIM_QUESTION = /^claim-([0-9a-f]{12})$/;
/**
 * Open questions 待決 should not keep as they are, by fields only: a claim question whose claim is already settled, a question
 * the card rule (question-card.mjs) calls incomplete, one open for questionDays. Each comes with the commands that settle it.
 */
export function staleQuestions(state, now = Date.now(), limits = {}) {
  const limit = { ...STALE_LIMITS, ...limits };
  const asked = askedAt(state);
  const out = [];
  for (const question of state.questions ?? []) {
    if (question.status !== "open") continue;
    const at = asked(question);
    const days = at === null ? 0 : (now - at) / DAY;
    const claimId = CLAIM_QUESTION.exec(question.id)?.[1];
    const claim = claimId && (state.claims ?? []).find((entry) => String(entry.id).startsWith(claimId));
    const id = question.id;
    let cls = null;
    let commands = [];
    if (claim && ["confirmed", "void"].includes(claim.phase)) {
      cls = "question-moot";
      commands = [`question withdraw --id ${id} --reason '交棒已${claim.phase === "confirmed" ? "確認" : "作廢"}'`];
    } else if (missingCardFields(question).length || cardInternalIds(question).length) {
      cls = "question-incomplete";
      const missing = missingCardFields(question).map(([, flag]) => flag).join("、");
      commands = [`question ask --id ${id} --subject <票名或事情名> --text <完整題目> --situation <現況> --option <選項> --consequence <選了會怎樣>（每個選項各一組）[--recommend <選項>] --if-unanswered <不回答的話>${missing ? `（缺 ${missing}）` : "（有內部編號要改寫）"}`, `question withdraw --id ${id} --reason <為什麼不問了>`];
    } else if (at !== null && days >= limit.questionDays) {
      cls = "question-old";
      commands = [`question answer --id ${id} --answer <她的原話>（她在別處答過）`, `question withdraw --id ${id} --reason <為什麼不問了>`];
    }
    if (cls) out.push({ id, title: question.textFull ?? question.text, cls, label: STALE_CLASSES[cls], touchedAt: at ?? now, ageDays: Math.floor(days), commands, question: true });
  }
  return out;
}

/** One line per class, e.g. 「待驗收已過期 13（最久 40 天）· 排隊太久 20」; empty when nothing is stale. */
export function staleSummary(stale) {
  return Object.keys(STALE_CLASSES).map((cls) => {
    const rows = stale.filter((entry) => entry.cls === cls);
    return rows.length ? `${STALE_CLASSES[cls]} ${rows.length}（最久 ${Math.max(...rows.map((entry) => entry.ageDays))} 天）` : null;
  }).filter(Boolean).join(" · ");
}
