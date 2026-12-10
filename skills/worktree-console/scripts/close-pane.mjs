import { checkMutation, readCommanderScope } from "./commander-scope.mjs";
import { workerSessionFinder } from "./task-run-worker.mjs";
import { readTask } from "./task-store.mjs";

const STOPPED = new Set(["idle", "done"]);
export const GONE = "分頁已經不在";

/**
 * Why the commander may not close this pane on its own, or null when it may: a finished or superseded pane of its own task.
 * The pane must be stopped (idle or done, no menu or permission prompt), not the caller's own, owned by the bound task, and no
 * running run of that task may be on it, proven or unprovable. Never touches a worktree.
 */
export function closeRefusal(manager, handle, { env = process.env, readState = readTask } = {}) {
  if (!handle) return "缺少 --pane";
  const scope = readCommanderScope({ env });
  if (scope.reason) return scope.reason;
  if (!scope.task) return "這個 session 沒有綁定任務；先 task-bind";
  if (handle === manager.selfHandle() || handle === scope.identity?.selfHandle) return "不能關自己的分頁";
  let snap;
  try { snap = manager.snapshot(); } catch (error) { return `讀不到分頁狀態（${error.message}）`; }
  const terminal = snap.terminals.find((t) => t.handle === handle);
  if (!terminal) return GONE;
  const agent = manager.agentOf?.(handle) ?? snap.ps.flatMap((w) => w.agents ?? []).find((a) => a.paneKey === `${terminal.tabId}:${terminal.leafId}`);
  if (!agent && terminal.agentAlive) return "讀不到分頁上 Claude 的狀態";
  if (agent && !STOPPED.has(agent.state)) return `分頁還沒停下（${agent.state}${agent.toolName ? `：${agent.toolName}` : ""}）`;
  const owned = checkMutation(manager, { handle }, agent?.sessionId ? { sessionId: agent.sessionId } : null);
  if (!owned.ok) return owned.reason;
  let state;
  try { state = readState(scope.task, () => ({ ok: true })); } catch (error) {
    if (error.code !== "ENOENT") return `讀不到任務狀態（${error.message}）`;
    state = {};
  }
  const running = (state.runs ?? []).filter((run) => run?.status === "running");
  if (!running.length) return null;
  const session = { handle, cwd: terminal.cwd, agent: { sessionId: agent?.sessionId ?? terminal.sessionId } };
  const workerOf = workerSessionFinder({ state, folder: { dir: scope.task, receipts: scope.receipts }, identity: scope.identity, sessions: [session], liveHandles: new Set([handle]) });
  const onPane = running.find((run) => workerOf(run)
    || scope.receipts.some((r) => r.line === run.executor?.id && r.handle === handle)
    || (state.claims ?? []).some((c) => c?.role === `worker:${run.executor?.id}` && c.hostIds?.successorPane === handle));
  return onPane ? `分頁上還有執行中的工作（${onPane.label ?? onPane.id}）；先 run submit 或 run abort` : null;
}

export function closePane(manager, handle, options = {}) {
  const why = closeRefusal(manager, handle, options);
  if (why === GONE) return { ok: true, line: `[${handle}] ${GONE}` };
  if (why) return { ok: false, line: `[${handle}] 未關：${why}` };
  const closed = manager.closeTab(handle);
  if (!closed.ok) return { ok: false, line: `[${handle}] 未關：關分頁失敗（${closed.code}）` };
  return { ok: true, line: `[${handle}] 已關分頁（worktree 不動）` };
}
