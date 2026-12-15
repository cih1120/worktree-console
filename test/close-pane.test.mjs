import "./fixtures/isolate-env.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { spawnSync } from "node:child_process";

const consoleScript = path.resolve("skills/worktree-console/scripts/console.mjs");
const fakeHerdr = path.resolve("test/fixtures/worktree-console/fake-herdr.mjs");

// The commander (w1:p1) is bound to task A; w1:p2 is task A's worker on line "code"; w2:p1 belongs to task B.
function fixture(t, { workerStatus = "done", workerAgent = "claude", runs = null, takeovers = null, caller = null, extraPanes = [], screens = {} } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "wtc-close-pane-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  const [registry, receipts, taskA, taskB, workA, workB, herdr] = ["registry", "receipts", "任務 A", "任務 B", "workA", "workB", "herdr"].map((name) => path.join(root, name));
  for (const dir of [registry, path.join(receipts, "spawned"), taskA, taskB, workA, workB, herdr]) fs.mkdirSync(dir, { recursive: true });
  const env = { ...process.env, COMMANDER_REGISTRY_DIR: registry, COMMANDER_RECEIPTS_DIR: receipts, HERDR_ENV: "1", HERDR_PANE_ID: "w1:p1", HERDR_SOCKET_PATH: "/fixture/herdr.sock", HERDR_SESSION: "fixture", CLAUDE_CODE_SESSION_ID: "self", WORKTREE_CONSOLE_HOME: path.join(root, "console"), WORKTREE_CONSOLE_LOG_DIR: path.join(root, "log"), CLAUDE_PROJECTS_DIR: path.join(root, "projects"), HERDR_BIN: fakeHerdr, FAKE_HERDR_DIR: herdr };
  const register = (name, task, handle, session_id) => fs.writeFileSync(path.join(registry, `${name}.json`), JSON.stringify({ host: "herdr", handle, session_id, task, scope: { socket_path: env.HERDR_SOCKET_PATH, session: "fixture" }, at: "2026-10-07T00:00:00Z" }));
  register("a", taskA, "w1:p1", "self");
  register("b", taskB, "w2:p1", "other");
  register("a-worker", taskA, "w1:p2", "worker-a");
  fs.mkdirSync(path.join(taskA, ".console"), { recursive: true });
  fs.writeFileSync(path.join(taskA, ".console", "takeovers.json"), JSON.stringify(takeovers ?? [{ gen: 1, session: "self", pane: "w1:p1", socket: env.HERDR_SOCKET_PATH, scope: "fixture" }]));
  if (caller) Object.assign(env, caller);
  fs.writeFileSync(path.join(receipts, "spawned", "a.receipt"), `handoff-receipt handle=w1:p2 worktree=${JSON.stringify(workA)} doc=${JSON.stringify(path.join(taskA, "lines", "code", "handoff.md"))} host=herdr mode=worker gen=1\n`);
  if (runs) fs.writeFileSync(path.join(taskA, "task-state.json"), JSON.stringify({ runs }));
  const specs = [["w1:p1", root, "self", "done", "claude"], ["w1:p2", workA, "worker-a", workerStatus, workerAgent], ["w2:p1", workB, "other", "done", "claude"], ...extraPanes.map(([pane, dir, status]) => [pane, { workA, workB }[dir], null, status, "claude"])];
  fs.writeFileSync(path.join(herdr, "state.json"), JSON.stringify({
    panes: specs.map(([pane_id, cwd]) => ({ pane_id, cwd, foreground_cwd: cwd, workspace_id: pane_id.split(":")[0] })),
    agents: specs.filter(([, , , , agent]) => agent).map(([pane_id, cwd, value, agent_status, agent]) => ({ pane_id, cwd, agent, agent_status, agent_session: value ? { kind: "id", value } : { kind: "none" } })),
  }));
  for (const [pane, text] of Object.entries(screens)) fs.writeFileSync(path.join(herdr, `screen-${pane.replace(/:/g, "_")}.txt`), text);
  const closes = () => {
    const log = path.join(herdr, "calls.log");
    return fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n").map((line) => JSON.parse(line)).filter((call) => call.join?.(" ").includes("pane close") || JSON.stringify(call).includes('"close"')) : [];
  };
  const close = (pane) => spawnSync(process.execPath, [consoleScript, "close-pane", "--pane", pane], { encoding: "utf8", env, cwd: root });
  return { close, closes, workA };
}

test("a stopped worker pane of the bound task closes without asking; its worktree stays", (t) => {
  const f = fixture(t);
  const result = f.close("w1:p2");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /\[w1:p2\] 已關分頁（worktree 不動）/);
  assert.equal(f.closes().length, 1);
  assert.ok(fs.existsSync(f.workA));
});

test("its own pane, another task's pane and a pane still working are refused and stay open", (t) => {
  const f = fixture(t, { workerStatus: "working" });
  for (const [pane, reason] of [["w1:p1", /不能關自己的分頁/], ["w2:p1", /其他已登記任務/], ["w1:p2", /還沒停下/]]) {
    const result = f.close(pane);
    assert.equal(result.status, 1, pane);
    assert.match(result.stdout, reason, pane);
  }
  assert.equal(f.closes().length, 0);
});

test("a pane whose line still has a running run is refused until the run is submitted or aborted", (t) => {
  const f = fixture(t, { runs: [{ id: "run-1", status: "running", label: "寫程式", executor: { host: "herdr", id: "code" } }] });
  const result = f.close("w1:p2");
  assert.equal(result.status, 1);
  assert.match(result.stdout, /執行中的工作（寫程式）/);
  const done = fixture(t, { runs: [{ id: "run-1", status: "submitted", executor: { host: "herdr", id: "code" } }] });
  assert.equal(done.close("w1:p2").status, 0);
});

test("a pane that is already gone counts as closed", (t) => {
  const f = fixture(t);
  const result = f.close("w9:p9");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /分頁已經不在/);
});

test("a working or blocked pane is refused whatever agent runs in it", (t) => {
  for (const [workerAgent, workerStatus] of [["codex", "working"], ["claude", "blocked"], ["agy", "blocked"], ["agy", "working"]]) {
    const f = fixture(t, { workerAgent, workerStatus });
    const result = f.close("w1:p2");
    assert.equal(result.status, 1, `${workerAgent} ${workerStatus}`);
    assert.match(result.stdout, /還沒停下/);
    assert.equal(f.closes().length, 0);
  }
});

test("an agy pane with a running agy executor run is refused until submitted", (t) => {
  const f = fixture(t, { workerAgent: "agy", workerStatus: "done", runs: [{ id: "run-agy-1", status: "running", label: "agy實作", executor: { host: "agy", id: "code" } }] });
  const refused = f.close("w1:p2");
  assert.equal(refused.status, 1, refused.stdout);
  assert.match(refused.stdout, /執行中的工作（agy實作）/);
  const done = fixture(t, { workerAgent: "agy", workerStatus: "done", runs: [{ id: "run-agy-1", status: "submitted", executor: { host: "agy", id: "code" } }] });
  assert.equal(done.close("w1:p2").status, 0);
});

test("a pane with no agent closes only when it shows a shell prompt", (t) => {
  const busy = fixture(t, { workerAgent: null, screens: { "w1:p2": "> next dev\n  ready on http://localhost:3000\n" } });
  const refused = busy.close("w1:p2");
  assert.equal(refused.status, 1);
  assert.match(refused.stdout, /分頁上沒有 agent/);
  const idle = fixture(t, { workerAgent: null, screens: { "w1:p2": "hannah@mac workA % \n" } });
  const closed = idle.close("w1:p2");
  assert.equal(closed.status, 0, closed.stdout);
});

test("only the task's current commander may close, and never the commander's pane", (t) => {
  const worker = fixture(t, { caller: { HERDR_PANE_ID: "w1:p2", CLAUDE_CODE_SESSION_ID: "worker-a" } });
  const byWorker = worker.close("w1:p1");
  assert.equal(byWorker.status, 1);
  assert.match(byWorker.stdout, /只有這個任務現任的總指揮/);
  const later = [{ gen: 1, session: "self", pane: "w1:p1", socket: "/fixture/herdr.sock", scope: "fixture" }, { gen: 2, session: "worker-a", pane: "w1:p2", socket: "/fixture/herdr.sock", scope: "fixture" }];
  const predecessor = fixture(t, { takeovers: later });
  assert.match(predecessor.close("w1:p2").stdout, /只有這個任務現任的總指揮/);
  const successor = fixture(t, { takeovers: later, caller: { HERDR_PANE_ID: "w1:p2", CLAUDE_CODE_SESSION_ID: "worker-a" } });
  assert.match(successor.close("w1:p2").stdout, /不能關自己的分頁/);
  assert.equal(worker.closes().length + predecessor.closes().length + successor.closes().length, 0);
});

test("a running run that cannot be placed on any live pane blocks every close", (t) => {
  const f = fixture(t, { runs: [{ id: "run-2", status: "running", label: "外派", executor: { host: "codex", id: "elsewhere" } }] });
  const result = f.close("w1:p2");
  assert.equal(result.status, 1);
  assert.match(result.stdout, /有執行中的 run 找不到分頁（外派）/);
});

test("an unregistered pane in another task's worktree is refused", (t) => {
  const f = fixture(t, { extraPanes: [["w2:p2", "workB", "done"]] });
  const result = f.close("w2:p2");
  assert.equal(result.status, 1, result.stdout);
  assert.equal(f.closes().length, 0);
});
