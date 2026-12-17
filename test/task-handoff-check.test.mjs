import "./fixtures/isolate-env.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { STATE, NOW } from "./fixtures/task-status/state.mjs";
import * as handoff from "../skills/worktree-console/scripts/task-handoff-doc.mjs";

function fixture(t) {
  const notes = fs.mkdtempSync(path.join(os.tmpdir(), "handoff-check-"));
  t.after(() => fs.rmSync(notes, { recursive: true, force: true }));
  fs.writeFileSync(path.join(notes, "policy.md"), "## 不做\n- 不發布");
  const state = structuredClone({ ...STATE, taskId: "task-a" });
  const options = { notes, now: NOW };
  const document = handoff.handoffDoc(state, options);
  const check = (text) => handoff.checkHandoffDoc(state, { ...options, document: text }).join("\n");
  return { state, notes, document, check };
}

test("接手只認一份完整的同任務交接，明示過期、超前與無法核對", (t) => {
  const { state, document, check } = fixture(t);
  assert.match(check(`# 接手\n${document}\n附註`), /一致/);
  for (const text of [undefined, "<!-- task handoff-doc：任務 revision 42 -->", document.slice(0, -10), document + "\n" + document, document.replace("不發布", "可發布")]) {
    assert.match(check(text), /無法核對/);
  }
  state.revision++;
  assert.match(check(document), /過期.*42.*43/);
  state.revision -= 2;
  assert.match(check(document), /超前.*42.*41/);
  state.taskId = "task-b";
  assert.match(check(document), /任務不符/);
});

test("重播插單、撤回和斷線，只列目前的限制和排序，不重問或重派", (t) => {
  const { state, notes, document, check } = fixture(t);
  fs.writeFileSync(path.join(notes, "policy.md"), "## 不做\n- 暫停外派");
  state.items.find((item) => item.id === "queued-item-0").status = "cancelled";
  state.items.push({ kind: "leaf", id: "urgent", title: "先修表單", parentId: "g1", order: 0, status: "queued" });
  state.revision++;
  state.questions[0].status = "answered";
  state.runs[0].status = "interrupted";
  const before = structuredClone(state);
  const result = check(document);
  assert.match(result, /限制已變動[\s\S]*暫停外派/);
  assert.match(result, /順序已變動[\s\S]*先修表單.*排隊第 2 項/);
  assert.doesNotMatch(result, /不發布|作廢還是先查|排隊第 1 項/);
  assert.equal(check(document), result);
  assert.deepEqual(state, before);
  assert.deepEqual(fs.readdirSync(notes), ["policy.md"]);
  assert.equal(fs.readFileSync(path.join(notes, "policy.md"), "utf8"), "## 不做\n- 暫停外派");
});

test("版次相同也核對限制、授權效期與預覽外的排隊變化", (t) => {
  const { state, notes, check } = fixture(t);
  state.authorizations = [{ id: "auth", status: "active", expiresAt: new Date(NOW).toISOString() }];
  const document = handoff.handoffDoc(state, { notes, now: NOW - 1 });
  state.decisions = [{ id: "decision", text: "先不開放下載" }];
  state.items.find((item) => item.id === "queued-item-5").status = "cancelled";
  fs.unlinkSync(path.join(notes, "policy.md"));
  const result = check(document);
  assert.match(result, /限制無法核對/);
  assert.match(result, /決策已變動.*先不開放下載/);
  assert.match(result, /授權已變動/);
  assert.match(result, /順序已變動/);
});

test("標明被插單移後的工作與清單位置，陣列倒序不算變動", (t) => {
  const { state, document, check } = fixture(t);
  state.items.reverse();
  assert.doesNotMatch(check(document), /順序已變動/);
  state.items.push({ kind: "leaf", id: "urgent", title: "先修表單", parentId: "g1", order: 0, status: "queued" });
  assert.match(check(document), /排隊第 1 項.*由第 1 項移至第 2 項/);
});

test("舊格式只提示版次落後，不推定任務身分", (t) => {
  const { check } = fixture(t);
  assert.match(check("<!-- task handoff-doc：任務 revision 40；以下三段由腳本照抄 -->"), /無法核對.*40.*42.*過期/);
});

test("同版已回覆、外派中斷、待驗換報告都會告警，不因時間或輸入順序誤報", (t) => {
  const { state, notes, check } = fixture(t);
  state.questions.push({ ...state.questions[0], id: "other", text: "選哪一版？" });
  state.runs.push({ ...state.runs[0], id: "other-run", itemId: "self-doing-001" });
  const document = handoff.handoffDoc(state, { notes, now: NOW - 3600000 });
  for (const rows of [state.items, state.questions, state.runs, state.reports]) rows.reverse();
  assert.doesNotMatch(check(document), /變動|無法核對/);
  state.questions[0].status = "answered";
  state.runs[0].status = "interrupted";
  state.items.find((item) => item.review?.reviewer === "Hannah").review.reportId = "new";
  state.reports.find((report) => report.id === "rep-00000001").id = "new";
  const result = check(document);
  assert.match(result, /待答已變動/);
  assert.match(result, /外派已變動.*中斷/);
  assert.match(result, /待驗已變動/);
  delete state.reports;
  assert.match(check(document), /待驗無法核對/);
});

test("已排順序只預覽三項，缺工作資料時提示無法核對", (t) => {
  const { state, notes, check } = fixture(t);
  state.decisions = [{ id: "plan", sequence: state.items.filter((item) => item.status === "queued").map(({ id }) => ({ id })) }];
  const document = handoff.handoffDoc(state, { notes, now: NOW });
  assert.match(document, /只列前 3 項/);
  assert.doesNotMatch(document, /排隊第 4 項/);
  delete state.items;
  assert.match(check(document), /無法核對/);
});
