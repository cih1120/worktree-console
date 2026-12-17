# Fork-only text policy

Apply these additional constraints to fork work lines and commander/runner
records; use the shared skill for task creation, reporting and acceptance.
On a width error, rewrite the short field; keep the full fact in evidence.
Use generated panel and handoff snapshots unchanged.

These limits count terminal display cells, not characters or bytes.
CJK/fullwidth characters occupy 2 cells; ordinary ASCII occupies 1.
Use the schema's width calculation; emoji and combining sequences need its rules.
A field is one logical line. Expanded details may wrap.

## Fields

| Field | Max cells | Required content |
|---|---:|---|
| title | 30 | Task/group: concrete scope; leaf: verb + object. |
| line label | 12 | Stable subject; no progress, executor, or generation. |
| nextAction | 26 | One executable verb + object; the next step only. |
| waitingOn | 26 | Named person/role/system + missing action or condition. |
| report summary | 22 | One observed result; preserve any acceptance limit. |
| decision text | 60 | One chosen rule and its essential boundary. |
| question text | none | The whole question; see Question cards below. The panel row cuts it, the card shows all of it. |
| option | 24 each | Concrete action or consequence, not “A” or “recommended”. |
| handoff reason | 28 | Why work is being handed off now; not its history. |

Keep full evidence, paths, identities, dates, and authorization scope in their
structured fields or linked records. Shortening must not broaden permission.
A done/cancelled item has no next action; omit nextAction.
An item without an external wait has no waitingOn; omit it.

## Question cards and 待決 rows

One format for everything Hannah reads about what waits on her (2026-11-28; code: `scripts/question-card.mjs`, which the
panel, 「狀況」, `pending-hannah.md`, menus and `task handoff-doc` all print through).

- `task question ask` refuses (`QUESTION_INCOMPLETE`) a question without all four: `--subject` (the ticket or thing by
  name), `--situation` (what is true now: dates, numbers, ticket names), one `--consequence` per `--option` (what choosing
  it does, same order), `--if-unanswered` (what you will do if she does not answer). Internal ids (uuid, hash or id
  prefixes, `auq-`／`claim-` ids) in any of them are refused: write the name. A menu (AskUserQuestion) is the same card:
  header = subject, each option's description = its consequence; the hook sends back a menu missing either.
- Write the card once, when asking; every later commander, panel and handoff prints it as stored. Never retell a question
  in your own words: re-ask under the same `--id` to change it.
- A 待決 row is 「<動作>｜<對象>[｜<補充>]」, one line, no internal ids. 動作 is 要選 or 要回答 (a question), 要驗收 (a leaf
  waiting for Hannah's acceptance), 要看一眼 (a pane showing her a menu or a permission prompt, or a leaf whose waiting
  text names her). Group names, idle panes and another task's sessions are never rows. `rowProblems()` is the check.
- 要驗收 lists one row per thing: leaves of one group, or reports on the same evidence (file or page), are one row; a newer
  report on the same evidence replaces the older pending one. Put the page or file she should look at in `--evidence`,
  not only in `--next`, so the rows merge. Steps you verify yourself (scouts, cleanups) are `--reviewer commander`.
- Compare a saved handoff with `task status --handoff <file>`. Preserve the full `task handoff-doc` block including both HTML comments. Check marked changes against current records and live evidence before acting. An unreadable or older copy cannot justify a dispatch, approval or repeated question.
- Record one confirmed queue with `task decision record --sequence <first-id> --sequence <second-id> --text <reason> --source-ref last`. In a batch, use an array for `sequence`. Include all remaining steps in order on a change, naming the previous decision with `--supersedes`. Supersede without a sequence to withdraw it. The order is for display only. Verify dependencies and permissions separately.
- `task status --expand` lists the full queue and retained answers for open work. Link questions with `--item`. Compare meaning, target and scope before asking. On `QUESTION_ANSWERED` or `DUPLICATE_REPORT`, inspect the returned record instead of retrying. For new work state what changed in the question or report summary. Recheck old records and external evidence manually.
- `task status` shows no ids; `--ids` adds them for you. `task sweep` lists questions that are incomplete, old, or moot
  (a settled claim), with `question ask --id …` and `question withdraw --id <q> --reason <…>` to settle them.

## Names and identity

- Put the plain name first; show an identifier only as a suffix: 名稱（ID）.
- A title says what the work is; versions, dates and tab codes belong in the report, not the title. A group title with a date, a commander generation (v85) or 交辦／新要求 is refused (`GROUP_TITLE_DATED`); product versions such as v0.7.0 pass. Every ticket/MR id you write gets a row in the notes README's 「## 名稱對照」; the panel then shows it as 名稱（ID）.
- A dispatch that does an item's work is called as `TASK_ITEM=<item id> dispatch.sh <role> <brief> --result </absolute/file>`; its start and hand-in are recorded for you, and the hand-in waits in review for 總指揮. Close it with `report accept --by commander` when you verify it; when Hannah must verify, submit the real report with `report submit --reviewer Hannah` (it replaces the dispatch's).
- A new round of the same work starts with `item add --group-title <新一輪> --continues <舊大項>`; the old round's pending reviews fold into it.
- Store names and identifiers separately. Parentheses count when rendered.
- Reuse the line label in board rows, tabs, sessions, and dispatch labels.
- Tab/session: 線名｜角色 vN. Generation belongs to the session, not the line.
- Dispatch: 線名｜動作; run identity stays separate.
- Keep taskId, lineId, itemId, paths, and run identities unchanged on rename.
- Use lines/<stable-line-key>/report-<n>.md and handoff-v<N>.md.
- Increment report number per new report; session generation only per successor.
- Never derive identity, ownership, completion, or authorization from a name.

## Status and handoff messages

Use one changed fact per line; send at most 3 human-facing lines:
名稱｜結果
下一步：動作 OR 等待：誰＋條件
證據：報告入口
Omit unused lines. Keep detailed worker evidence in the report.
State “回報完成，待驗收” when only the worker has claimed completion.
Name unknowns directly: “執行狀態未確認”; never promise a dead run will reply.
Handoff reason supplements the generated snapshot; it does not replace
in-flight run identities, survival mode, result paths, or ownership checks.
Use concrete facts; omit AI self-reference, ceremony, and repeated context.

## Examples: unsuitable field input → focused field

These are historical task excerpts, not live status.
Some inputs are valid evidence prose but unsuitable for a short field.
Rewrites retain one field's meaning; move remaining facts to their own fields.

### title
- “fork 面板 v2 收尾” → “驗收控台面板”
- “模組 5 待辦線圖” → “建立待辦線圖”
- “重複接棒防重” → “阻止重複接手”

### line label
- “worktree-console fork（試用回饋：focus 帶重做、模組 5 待辦、面板 v2）” → “控台改版”
- “工作看板定稿（Codex 外派）” → “舊看板定稿”
- “任務狀態重構 M0→M1（lines/wtc-state-m0/、m1/）” → “任務狀態”

### nextAction
- “試用 worktree-console 後決定丟棄或沿用” → “試用控台”
- “fix5 → 總指揮自跑兩套 → review” → “修正輸出格式”
- “真 session 寫 handoff 文件往返驗證” → “驗證交接文件往返”

### waitingOn
- “模組 1–4 完成，等 Hannah 試用” → “Hannah 試用控台”
- “Retro…retro 要等我本人在” → “Hannah 在場複盤”
- “Upstream PR…only after she checks the UI and says 發” → “Hannah 檢查後授權發 PR”

### report summary
`--outcome` is only `success`, `partial` or `failed`; the observation goes in
`--summary`, e.g. `task run submit --id <run> --executor codex:w1 --outcome partial
--summary 全套測試仍有一項失敗 --evidence <report> --reviewer commander`.
- “Status: done — 模組 1–4 完成，等 Hannah 試用” → “開發完成，待試用”
- “完整 suite：368 tests，367 通過、1 failure、0 errors” → “全套測試仍有一項失敗”
- “實跑：隔離 console task add→start→submit→review→accept，父子 done” → “驗收後父子項皆完成”

### decision text
- “不做一次性清理…只把 flow 改好” → “只清理本次測試產物”
- “先在 fork 魔改，Hannah 看了喜歡才挑部分發 PR” → “先試用，再選上游提案”
- “原地 handoff＝在本 session 留下 handoff 文件…不 relay、不換 context” → “原地交接只留文件”

### question text
- “前端早於後端一天怎麼辦” → subject 「修改報工紀錄」, text 「前端比後端早一天到期，先用墊片上線還是前端延後？」, situation 「前端 Due 12-14；後端兩張 Due 12-15」
- “未確認的交棒：作廢還是先查？” → subject 「總指揮第 12 代的交棒」, situation 「11-28 13:21 請求交棒，接手者有沒有啟動不明」

### option
- “A commit” → “提交規則與設定”
- “B not yet” → “暫不提交”
- “A ignore via ~/.zshrc (recommended)” → “設定終端忽略殘碼”

### handoff reason
- “觸發 281k” → “上下文用量 281k”
- “觸發 287k” → “上下文用量 287k”
- “手動（doc mode, work exhausted）” → “無可續做事項，先留文件”

## Related skills
- `worktree-console`: inspect task state and submit supported commands.
- `handoff`: execute the requested handoff mode; this skill only governs text.
