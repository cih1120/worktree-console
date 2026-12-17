// The one format for everything Hannah reads about what waits on her: the question card (範本 B) and the 待決 row.
// The panel, 「狀況」, pending-hannah.md, the menus and the handoff all print through here; `task question ask` refuses a
// question this file calls incomplete, and the tests reject a row it calls broken. Ids stay out of her view.
import { activeRun } from "./task-runs.mjs";
import { currentReport } from "./task-completion.mjs";
import { namedItem, waitsOnHannah } from "./task-fork-lines.mjs";

/** What a question must carry so it reads alone, after any number of commander handoffs (2026-11-28 Hannah). */
export const CARD_FIELDS = Object.freeze([
  ["subject", "--subject", "對象：票名或事情名（例：修改報工紀錄）"],
  ["situation", "--situation", "現況：現在是什麼情形，寫出日期、數字或票名"],
  ["consequences", "--consequence", "每個選項選了會怎樣，照選項順序各一個"],
  ["ifUnanswered", "--if-unanswered", "不回答的話：總指揮會怎麼做"],
]);
// A menu is answered on the spot, so it states its own situation and has no 不回答 branch; it still names its subject and consequences.
const MENU_OPTIONAL = new Set(["situation", "ifUnanswered"]);

// Ids only an agent can look up: uuids, hash or id prefixes (7+ hex with a digit and a letter), menu and claim question ids.
// Ticket and MR numbers are names she can search, and the name table turns them into words.
const INTERNAL_ID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|(?<![0-9A-Za-z])(?=[0-9a-f]*[0-9])(?=[0-9a-f]*[a-f])[0-9a-f]{7,}(?![0-9A-Za-z])|\bclaim-[0-9a-f]{12}\b|\bauq-toolu_[0-9A-Za-z_-]+/;
export const internalId = (text) => (typeof text === "string" ? INTERNAL_ID.exec(text)?.[0] ?? null : null);
/**
 * Free text a commander wrote (a next step, a waiting note, a report summary) with its internal ids taken out, for the
 * views Hannah reads: 「補項（3a5ce6f5，報告 ad812f69 待看）」 → 「補項（報告待看）」. Questions are refused with ids instead.
 */
export function withoutIds(text) {
  if (typeof text !== "string" || !internalId(text)) return text;
  return text.replace(new RegExp(` ?(?:${INTERNAL_ID.source})`, "g"), "")
    .replace(/([（(])[\s，,、；;]+/g, "$1").replace(/[\s，,、；;]+([）)])/g, "$1").replace(/[（(]\s*[）)]/g, "")
    .replace(/\s*([，,、；;])(?:\s*[，,、；;])+/g, "$1").replace(/ {2,}/g, " ").trim();
}

const filled = (value) => typeof value === "string" && value.trim() !== "";
const oneLine = (value) => String(value ?? "").replace(/\s*[\r\n]+\s*/g, " ").trim();

/** The card's parts, read from a question as stored; older questions fall back to their full text and options. */
export function cardOf(question) {
  const labels = question.optionsFull ?? question.options ?? [];
  const consequences = Array.isArray(question.consequences) ? question.consequences : [];
  return {
    subject: question.subject ?? "",
    text: question.textFull ?? question.text ?? "",
    situation: question.situation ?? "",
    ifUnanswered: question.ifUnanswered ?? "",
    via: question.via ?? null,
    options: labels.map((label, i) => ({ label, consequence: consequences[i] ?? "", recommended: label === question.recommendation || question.options?.[i] === question.recommendation })),
  };
}

/** The card fields a question still lacks, as `[field, flag, hint]`; empty when it reads alone. */
export function missingCardFields(question) {
  const card = cardOf(question);
  return CARD_FIELDS.filter(([field]) => {
    if (card.via === "menu" && MENU_OPTIONAL.has(field)) return false;
    if (field === "consequences") return card.options.some((option) => !filled(option.consequence));
    return !filled(card[field]);
  });
}

/** Every Hannah-facing field of a question that carries an internal id, as `[label, id]`. */
export function cardInternalIds(question) {
  const card = cardOf(question);
  const fields = [["對象", card.subject], ["題目", card.text], ["現況", card.situation], ["不回答的話", card.ifUnanswered],
    ...card.options.flatMap((option, i) => [[`選項 ${i + 1}`, option.label], [`選項 ${i + 1} 的後果`, option.consequence]])];
  return fields.flatMap(([label, value]) => { const id = internalId(value); return id ? [[label, id]] : []; });
}

/** The refusal for a question that would not read alone: what is missing and how a complete one is written. */
export function cardRefusal(question) {
  const missing = missingCardFields(question);
  const ids = cardInternalIds(question);
  if (!missing.length && !ids.length) return null;
  return [
    "題目要寫完整才能登記，這次沒有寫入。",
    ...missing.map(([, flag, hint]) => `缺 ${flag}：${hint}`),
    ...ids.map(([label, id]) => `${label}有內部編號「${id}」：她查不到，改寫成名稱`),
    "範例：task question ask --subject '修改報工紀錄' --text '前端比後端早一天到期，先用墊片上線還是前端延後？' --situation '前端 Due 12-14；後端兩張 Due 12-15' --option '先用墊片上線' --consequence '12-14 照上，後端好了再拆墊片' --option '前端延到 12-15' --consequence '不用墊片，晚一天上' --recommend '先用墊片上線' --if-unanswered '照建議做，12-13 開始寫墊片'",
  ].join("\n");
}

const letter = (i) => String.fromCharCode(97 + i);
const UNKNOWN = "（沒寫，待總指揮補）";

/** 範本 B: the full card, the same lines in every view. `say` names the codes from the notes' name table. */
export function questionCard(question, { say = (text) => text } = {}) {
  const card = cardOf(question);
  const head = `${card.options.length ? "【要你決定】" : "【要你回答】"}${card.subject ? `${say(oneLine(card.subject))}：` : ""}${say(oneLine(card.text))}`;
  const lines = [head];
  if (card.situation || card.via !== "menu") lines.push(`現況：${card.situation ? say(oneLine(card.situation)) : UNKNOWN}`);
  if (card.options.length) {
    lines.push("要選：");
    card.options.forEach((option, i) => lines.push(`  ${letter(i)}. ${say(oneLine(option.label))}${option.recommended ? "（建議）" : ""} — ${option.consequence ? say(oneLine(option.consequence)) : UNKNOWN}`));
  }
  if (card.ifUnanswered || card.via !== "menu") lines.push(`不回答的話：${card.ifUnanswered ? say(oneLine(card.ifUnanswered)) : UNKNOWN}`);
  return lines;
}

// The 待決 rows, in the order the panel and 「狀況」 list them.
export const PENDING_GROUPS = Object.freeze([["answer", "要回答"], ["accept", "要驗收"], ["glance", "要看一眼"]]);
// The first cell of a row: what Hannah does. 要選 and 要回答 both sit in 要回答.
export const ROW_ACTIONS = Object.freeze({ 要選: "answer", 要回答: "answer", 要驗收: "accept", 要看一眼: "glance" });

/** 「<動作>｜<對象>[｜<補充>…]」: one line, the thing named in the second cell, no internal ids. */
export function pendingRow(action, object, ...extra) {
  return [action, oneLine(object), ...extra.map(oneLine).filter(Boolean)].join("｜");
}

/** A question's 待決 row: 要選｜<對象>：<題目>｜建議 <選項>. */
export function questionRow(question, { say = (text) => text } = {}) {
  const card = cardOf(question);
  const recommended = card.options.find((option) => option.recommended);
  const object = `${card.subject ? `${say(card.subject)}：` : ""}${say(card.text)}`;
  return pendingRow(card.options.length ? "要選" : "要回答", object, recommended ? `建議 ${say(recommended.label)}` : "");
}

/** Why a 待決 row breaks the rule; empty when it keeps it. */
export function rowProblems(row) {
  const problems = [];
  if (typeof row !== "string" || !row.trim()) return ["空白列"];
  if (/[\r\n\t]/.test(row)) problems.push("列裡有換行或 tab");
  const [action, object = ""] = row.split("｜");
  if (!Object.hasOwn(ROW_ACTIONS, action)) problems.push(`第一格要是 ${Object.keys(ROW_ACTIONS).join("／")}，不是「${action}」`);
  if (!object.trim()) problems.push("第二格要寫出對象（票名或事情名）");
  const id = internalId(row);
  if (id) problems.push(`有內部編號「${id}」`);
  return problems;
}

const CLOSED = new Set(["done", "cancelled"]);
// A leaf whose waiting text names Hannah; parked leaves were put aside on purpose and are not pending.
export const age = (stamp, now) => {
  const then = Date.parse(stamp);
  if (!Number.isFinite(then)) return "";
  const minutes = Math.max(0, Math.floor((now - then) / 60000));
  return minutes < 60 ? `${minutes} 分` : minutes < 2880 ? `${Math.floor(minutes / 60)} 小時` : `${Math.floor(minutes / 1440)} 天`;
};

const requested = (item) => String(item.review?.requestedAt ?? "");
/**
 * Leaves waiting for Hannah's acceptance, one row per thing (2026-11-28 Hannah「你要我驗收的項目 很多事重複的」): leaves under
 * the same group, or whose reports point at the same evidence (page or file), are one row. The newest report stands for the
 * row; an older pending report on the same evidence is an earlier version it replaces. Commander-reviewed steps never get here.
 */
function acceptRows(waiting, { items, reports, title, named, say, now }) {
  const parent = new Map();
  const find = (key) => { while (parent.get(key) !== key) key = parent.get(key); return key; };
  const join = (a, b) => { parent.set(find(a), find(b)); };
  const evidenceOf = (item) => reports.get(item.review?.reportId)?.evidence ?? [];
  for (const item of waiting) {
    parent.set(item.id, item.id);
    for (const key of [item.parentId && `group:${item.parentId}`, ...evidenceOf(item).map((file) => `file:${file}`)].filter(Boolean)) {
      if (!parent.has(key)) parent.set(key, key);
      join(item.id, key);
    }
  }
  const bundles = new Map();
  for (const item of waiting) {
    const root = find(item.id);
    if (!bundles.has(root)) bundles.set(root, []);
    bundles.get(root).push(item);
  }
  const previous = new Map();
  const seenCurrent = new Set();
  for (const report of reports.values()) {
    const item = items.get(report.itemId);
    if (!item?.review || seenCurrent.has(item.id)) continue;
    if (item.review.reportId === report.id) seenCurrent.add(item.id);
    else if (currentReport(item, report) && report.outcome === "success" && report.acceptance?.status !== "withdrawn")
      previous.set(item.id, report);
  }
  return [...bundles.values()].map((members) => {
    members.sort((a, b) => requested(a).localeCompare(requested(b)));
    const newest = members.at(-1);
    const report = reports.get(newest.review?.reportId) ?? {};
    const evidence = report.evidence?.[0] ?? null;
    const shared = new Set(evidenceOf(newest));
    const replaced = members.filter((item) => item !== newest && evidenceOf(item).some((file) => shared.has(file)));
    const together = members.filter((item) => !replaced.includes(item));
    const group = together.every((item) => item.parentId && item.parentId === newest.parentId) && together.length > 1 ? items.get(newest.parentId) : null;
    const name = group ? title(group) : named(newest);
    const summary = say(report.summaryFull ?? report.summary ?? "");
    const prior = previous.get(newest.id);
    const comparison = prior ? `上次：${say(prior.summaryFull ?? prior.summary ?? "未附摘要")}｜本次：${summary || "差異待核對"}` : "";
    const waited = age(members[0].review?.requestedAt, now);
    const extra = [together.length > 1 && `${together.length} 項一起驗`, replaced.length && `新版取代舊版 ${replaced.length} 份`].filter(Boolean).join("、");
    return { key: `accept:${newest.id}`, kind: "accept", id: newest.id, item: newest, items: together, replaced, report, evidence, comparison,
      row: pendingRow("要驗收", name, comparison || summary, extra, waited ? `等了 ${waited}` : ""),
      card: [`【要你驗收】${name}`, ...(comparison ? [comparison] : summary ? [`結果：${summary}`] : []), evidence ? `看：${evidence}` : "看：（沒有登記報告）",
        ...(together.length > 1 ? [`一起驗：${together.map((item) => `${title(item)}${evidenceOf(item)[0] && evidenceOf(item)[0] !== evidence ? `（看 ${evidenceOf(item)[0]}）` : ""}`).join("、")}`] : []), ...(replaced.length ? [`舊版（已被這份取代）：${replaced.length} 份`] : []), ...(waited ? [`等了 ${waited}`] : [])] };
  }).sort((a, b) => requested(a.items[0]).localeCompare(requested(b.items[0])));
}

/**
 * What waits on Hannah in a task, in the three 待決 groups, each entry `{key, kind, row, card, ...}`: open questions (要回答),
 * leaves waiting for her acceptance (要驗收), leaves whose waiting text names her (要看一眼). 「狀況」 and the panel both list
 * these; the panel adds the sessions that show her a menu or a permission prompt to 要看一眼.
 */
// A record the board cannot read (null, not an object) is skipped here, as the board skips it.
const records = (value) => (Array.isArray(value) ? value.filter((entry) => entry && typeof entry === "object") : []);
export function pendingForHannah(source, { now = Date.now(), say: named0 = (text) => text } = {}) {
  const say = (text) => withoutIds(named0(text));
  const state = { ...source, items: records(source.items), reports: records(source.reports), questions: records(source.questions), lines: records(source.lines) };
  const items = new Map(state.items.map((item) => [item.id, item]));
  const reports = new Map(state.reports.map((report) => [report.id, report]));
  const title = (item) => say(item.titleFull ?? item.title ?? "");
  const lines = new Map(state.lines.map((line) => [line.id, line]));
  const named = (item) => namedItem(state, item, { items, lines, say });
  const next = (item) => say(item.nextActionFull ?? item.nextAction ?? "");
  const leaves = (state.items ?? []).filter((item) => item.kind === "leaf" && !CLOSED.has(item.status));
  const answer = (state.questions ?? []).filter((question) => question.status === "open")
    .map((question) => ({ key: `question:${question.id}`, kind: "question", id: question.id, row: questionRow(question, { say }), card: questionCard(question, { say }) }));
  const active = new Set(records(source.runs).filter(activeRun).map((run) => run.itemId));
  const reviewing = leaves.filter((item) => {
    if (item.status !== "review" || item.review?.reviewer !== "Hannah") return false;
    const report = reports.get(item.review.reportId);
    return report && report.itemId === item.id && !report.history && currentReport(item, report)
      && (!report.acceptance || report.acceptance.status === "pending")
      && !active.has(item.id);
  });
  const accept = acceptRows(reviewing, { items, reports, title, named, say, now });
  const glance = leaves.filter((item) => waitsOnHannah(item, next(item)))
    .map((item) => {
      const why = say(item.waitingOnFull ?? item.waitingOn ?? "") || next(item);
      return { key: `glance:${item.id}`, kind: "glance", id: item.id, item, row: pendingRow("要看一眼", named(item), why), card: [`【要你看一眼】${named(item)}`, `卡在：${why}`] };
    });
  return { answer, accept, glance };
}

/** The four numbers at the top of 「狀況」 (its second line and 在跑 heading), which the focus band shows as one line. */
export function statusCounts(source, { now = Date.now() } = {}) {
  const { answer, accept, glance } = pendingForHannah(source, { now });
  const runs = records(source.runs).filter(activeRun);
  const doing = records(source.items).filter((item) => item.kind === "leaf" && item.status === "doing" && !runs.some((run) => run.itemId === item.id));
  return { answer: answer.length, accept: accept.length, oldest: accept.length ? age(accept[0].items[0].review?.requestedAt, now) : "", glance: glance.length, running: runs.filter((run) => run.status === "running").length + doing.length };
}
