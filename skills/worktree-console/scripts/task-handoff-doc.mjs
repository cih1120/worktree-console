import fs from "node:fs";
import path from "node:path";
import { age, pendingForHannah, questionCard } from "./question-card.mjs";
import { activeRun } from "./task-runs.mjs";
import { namedItem, queuePreview } from "./task-fork-lines.mjs";
import { expandCodes } from "./task-names.mjs";

// The parts of a handoff and of a report to Hannah that the task state already knows, printed by the tool so no commander
// rewrites them: open questions as cards, the policy's 「不做」 lines, runs in flight (handoff-doc); what moved since a point,
// what runs, what waits on her (brief, 範本 C). The model only adds what the state does not hold.

// policy.md sections a successor must not loosen, copied word for word.
const POLICY_HEADINGS = /^##\s*(不做|不要做|每次都要她當下點頭)/;

/** The policy sections copied verbatim, or a line saying there is none. */
export function policyLines(notes) {
  let text;
  try { text = fs.readFileSync(path.join(notes, "policy.md"), "utf8"); } catch { return ["（筆記資料夾沒有 policy.md）"]; }
  const out = [];
  let keep = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^#{1,2}\s/.test(line)) keep = POLICY_HEADINGS.test(line);
    if (keep) out.push(line.replace(/^##\s*/, "### "));
  }
  while (out.at(-1) === "") out.pop();
  return out.length ? out : ["（policy.md 沒有「不做」或「每次都要她當下點頭」段）"];
}

/** Each open question's whole card, numbered, the same text 「狀況」 prints. */
export function openQuestionLines(state, { say = (text) => text } = {}) {
  const open = (state.questions ?? []).filter((question) => question.status === "open");
  if (!open.length) return ["（沒有）"];
  return open.flatMap((question, i) => {
    const [head, ...rest] = questionCard(question, { say });
    return [`${i + 1}. ${head}`, ...rest.map((line) => `   ${line}`)];
  });
}

const runState = (run) => run.status === "unknown" ? "查不到" : "中斷";

export function unconfirmedLines(runs, { items, named, say, tag = () => "" }) {
  const warnings = runs.filter((run) => run.status === "unknown" || run.status === "interrupted");
  if (!warnings.length) return [];
  return ["", `**外派未確認（${warnings.length}）**`, ...warnings.map((run) => {
    const item = items.get(run.itemId);
    const name = item ? named(item) : say(run.labelFull ?? run.label ?? "執行者不明");
    return `- ${name}｜${runState(run)}｜下一步：${say(run.nextAction) || "核對外派結果"}${tag(run.id)}`;
  })];
}

function runLines(state, now, say) {
  const items = new Map((state.items ?? []).map((item) => [item.id, item]));
  const runs = (state.runs ?? []).filter(activeRun);
  if (!runs.length) return ["（沒有）"];
  return runs.map((run) => {
    const item = items.get(run.itemId);
    const name = say(item?.titleFull ?? item?.title ?? run.labelFull ?? run.label ?? "");
    return `- ${name}｜${run.executor ? `${run.executor.host}:${run.executor.id}` : "執行者不明"}｜${run.status === "running" ? `已跑 ${age(run.startedAt, now)}` : runState(run)}${run.nextAction ? `｜下一步：${say(run.nextAction)}` : ""}${run.resultFile ? `｜結果檔 ${run.resultFile}` : ""}｜run ${run.id}`;
  });
}

function queueLines(state, now, say) {
  const { glance } = pendingForHannah(state, { now, say });
  const { queued, parked, note } = queuePreview(state, { now, glance });
  const items = new Map((state.items ?? []).map((item) => [item.id, item]));
  const lines = new Map((state.lines ?? []).map((line) => [line.id, line]));
  const preview = queued.slice(0, 5).map((item) => namedItem(state, item, { items, lines, say }));
  return [
    `排隊 ${queued.length} 項${queued.length > preview.length ? `（只列前 ${preview.length} 項）` : ""}｜暫放 ${parked.length} 項｜版次 ${state.revision}，接手時重讀 task status`,
    ...[note, preview.join("、")].filter(Boolean),
  ];
}

/** `task handoff-doc`: the sections a handoff copies from state, verbatim, in Chinese. */
export function handoffDoc(state, { notes, now = Date.now(), names = new Map() }) {
  const say = (text) => expandCodes(text ?? "", names);
  return [
    `<!-- task handoff-doc：任務 revision ${state.revision}；以下三段由腳本照抄，交接文件原樣貼，不改寫、不翻譯 -->`,
    "## 待 Hannah（照抄任務狀態的題目卡）",
    "",
    ...openQuestionLines(state, { say }),
    "",
    "## 不要做（照抄 policy.md）",
    "",
    ...policyLines(notes),
    "",
    "## 在途（外派紀錄）",
    "",
    ...runLines(state, now, say),
    "",
    ...queueLines(state, now, say),
  ].join("\n");
}

const DONE_COMMANDS = new Set(["report accept", "item close", "report submit"]);
/**
 * 範本 C: what moved since `since` (ms), what runs, what waits on Hannah. The first line's sentence is the model's; the rest
 * is the state. 「要你」 is always the second line, so two lines tell her whether to read on.
 */
export function briefView(state, { since, now = Date.now(), names = new Map() }) {
  const say = (text) => expandCodes(text ?? "", names);
  const items = new Map((state.items ?? []).map((item) => [item.id, item]));
  const reports = new Map((state.reports ?? []).map((report) => [report.id, report]));
  const title = (item) => say(item.titleFull ?? item.title ?? "");
  const done = [];
  const seen = new Set();
  for (const event of state.events ?? []) {
    if (!DONE_COMMANDS.has(event.command) || Date.parse(event.occurredAt) < since) continue;
    const report = reports.get(event.result?.id);
    const item = items.get(report?.itemId ?? event.result?.id);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    const result = say(report?.summaryFull ?? report?.summary ?? "");
    const verdict = event.command === "report submit" ? "交件，等驗收" : "完成";
    done.push(`- ${title(item)}｜${verdict}${result ? `：${result}` : ""}${report?.evidence?.[0] ? `｜看 ${report.evidence[0]}` : ""}`);
  }
  const active = (state.runs ?? []).filter(activeRun);
  const running = active.filter((run) => run.status === "running").map((run) => {
    const item = items.get(run.itemId);
    return `- ${item ? title(item) : say(run.labelFull ?? run.label ?? "")}｜${run.executor?.id ?? "?"}｜已跑 ${age(run.startedAt, now)}`;
  });
  const doing = (state.items ?? []).filter((item) => item.kind === "leaf" && item.status === "doing" && !active.some((run) => run.itemId === item.id))
    .map((item) => `- ${title(item)}｜總指揮自己做`);
  const { answer, accept, glance } = pendingForHannah(state, { now, say });
  const mine = [...answer, ...accept, ...glance];
  return [
    "# ✅ 回報｜<一句話：這輪做完什麼>",
    `要你：${mine.length ? `${mine.length} 件，見下` : "沒有"}`,
    "",
    `**做完（${done.length}）**`,
    ...(done.length ? done.slice(0, 5) : ["沒有。"]),
    ...(done.length > 5 ? [`- 還有 ${done.length - 5} 項`] : []),
    "",
    `**在跑（${running.length + doing.length}）**`,
    ...(running.length + doing.length ? [...running, ...doing] : ["沒有。"]),
    ...unconfirmedLines(active, { items, named: title, say }),
    ...(mine.length ? ["", `**要你（${mine.length}）**`, ...mine.flatMap((entry) => entry.kind === "question" ? entry.card.map((line, i) => (i ? `   ${line}` : `- ${line}`)) : [`- ${entry.row}`])] : []),
  ].join("\n");
}
