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
function fixture(t, { workerStatus = "done", runs = null } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "wtc-close-pane-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  const [registry, receipts, taskA, taskB, workA, workB, herdr] = ["registry", "receipts", "任務 A", "任務 B", "workA", "workB", "herdr"].map((name) => path.join(root, name));
  for (const dir of [registry, path.join(receipts, "spawned"), taskA, taskB, workA, workB, herdr]) fs.mkdirSync(dir, { recursive: true });
  const env = { ...process.env, COMMANDER_REGISTRY_DIR: registry, COMMANDER_RECEIPTS_DIR: receipts, HERDR_ENV: "1", HERDR_PANE_ID: "w1:p1", HERDR_SOCKET_PATH: "/fixture/herdr.sock", HERDR_SESSION: "fixture", CLAUDE_CODE_SESSION_ID: "self", WORKTREE_CONSOLE_HOME: path.join(root, "console"), WORKTREE_CONSOLE_LOG_DIR: path.join(root, "log"), CLAUDE_PROJECTS_DIR: path.join(root, "projects"), HERDR_BIN: fakeHerdr, FAKE_HERDR_DIR: herdr };
  const register = (name, task, handle, session_id) => fs.writeFileSync(path.join(registry, `${name}.json`), JSON.stringify({ host: "herdr", handle, session_id, task, scope: { socket_path: env.HERDR_SOCKET_PATH, session: "fixture" }, at: "2026-10-07T00:00:00Z" }));
  register("a", taskA, "w1:p1", "self");
  register("b", taskB, "w2:p1", "other");
  fs.writeFileSync(path.join(receipts, "spawned", "a.receipt"), `handoff-receipt handle=w1:p2 worktree=${JSON.stringify(workA)} doc=${JSON.stringify(path.join(taskA, "lines", "code", "handoff.md"))} host=herdr mode=worker gen=1\n`);
  if (runs) fs.writeFileSync(path.join(taskA, "task-state.json"), JSON.stringify({ runs }));
  const specs = [["w1:p1", root, "self", "done"], ["w1:p2", workA, "worker-a", workerStatus], ["w2:p1", workB, "other", "done"]];
  fs.writeFileSync(path.join(herdr, "state.json"), JSON.stringify({
    panes: specs.map(([pane_id, cwd]) => ({ pane_id, cwd, foreground_cwd: cwd, workspace_id: pane_id.split(":")[0] })),
    agents: specs.map(([pane_id, cwd, value, agent_status]) => ({ pane_id, cwd, agent: "claude", agent_status, agent_session: { kind: "id", value } })),
  }));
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
