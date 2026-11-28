// Fork-only: two reasons an automatic handoff must not open a successor (Fable review 2026-11-28, fix 5). A session that
// already relayed by hand (spawn-handoff.sh relay) has its successor; a second one opened two v98 commanders. A tight
// 5-hour quota leaves the successor nothing to work with; v98 stopped on its first turn. Upstream auto-handoff only calls these.
import fs from "node:fs";
import path from "node:path";
import { scopePaths } from "../skills/worktree-console/scripts/commander-scope.mjs";
import { tightQuota } from "../skills/worktree-console/scripts/quota.mjs";

const RELAY = /spawn-handoff\.sh["']?\s+relay\b/;
const RECEIPT = /handoff-receipt mode=relay\b/;
const resultText = (part) => (typeof part?.content === "string" ? part.content : Array.isArray(part?.content) ? part.content.map((c) => c?.text ?? "").join("") : "");

// A `<session>.handed-off` marker counts only for a relay: a `doc` handoff (「只要文件」) writes one too, and keeps working.
function relayMarker(session, env) {
  if (!session) return false;
  try { return !/\bmode=doc\b/.test(fs.readFileSync(path.join(scopePaths(env).receipts, `${session}.handed-off`), "utf8")); } catch { return false; }
}
/** True once this session handed off by hand: its relay printed a receipt, or the host marked it handed off by a relay. */
export function relayedByHand(entries, session, env = process.env) {
  if (relayMarker(session, env)) return true;
  const relays = new Set();
  for (const entry of entries) {
    const parts = Array.isArray(entry?.message?.content) ? entry.message.content : [];
    for (const part of parts) {
      if (entry.type === "assistant" && part.type === "tool_use" && part.name === "Bash" && RELAY.test(String(part.input?.command ?? ""))) relays.add(part.id);
      if (entry.type === "user" && part.type === "tool_result" && relays.has(part.tool_use_id) && !part.is_error && RECEIPT.test(resultText(part))) return true;
    }
  }
  return false;
}

export const relayedNotice = "本 session 已手動交接（spawn-handoff relay 印出收據），接手者已開，不再自動交棒。";

/** The quota reading that holds an automatic handoff to its note, or null. */
export const quotaHold = (env = process.env, now = Date.now()) => tightQuota(env, now);
export const quotaHeldNotice = (q, note) => `5 小時額度已用 ${q.fiveHour}%：交棒說明已寫好 ${note}，先不開接班對話（接手者沒有額度做事）。額度回落後下一次停下會自動開；要現在開就用 /worktree-console:handoff 手動交棒。`;
