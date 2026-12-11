---
name: worktree-console
description: 在單一 Claude Code session 透過 orca CLI 或 herdr 當中控台，管理 Orca（或 herdr）裡所有 repo 的 worktree／claude session：丟 Linear 票就對齊後開 worktree 與子 session，子 session 停下時主動以票號回報，並能看板、詳情、指揮、關閉。Use when asked to 開中控台, worktree console, 管多個 session, 丟票開工, 現在狀況, <票號> 詳情, 關掉 <票號>. 硬需求：在 Orca 或 herdr 的分頁裡開。
---

# Worktree Console
撰寫任務欄位、工作線名稱或狀態訊息前，先讀 [task-writing](../task-writing/SKILL.md)。

## 你是哪一種中控台

先判定，照該列做完再走〈硬需求與啟動〉（`<base>` 是本 skill 載入時給的 base directory）：

| 你是 | 怎麼認 | 啟動前 |
| --- | --- | --- |
| 綁定任務的總指揮 | 本分頁綁了任務：接手指令要先 `task-bind`、要跑 `console.mjs takeover`，或 commander skill 叫你載入本 skill | 不先讀檔：Herdr 分頁跑 `console.mjs takeover`（見 commander skill），它在收據後印的接手卡（`<base>/references/commander.md`）取代〈硬需求與啟動〉第 1–3、5、7 步 |
| 丟票開工的中控台 | 其他都是，包含沒綁任務的全機中控台與分不出來的時候 | `<base>/references/ticket-console.md`；`HERDR_ENV=1` 再讀 `<base>/references/herdr.md` |

綁定任務的總指揮：本 skill 與 `references/` 和 commander skill 不同的地方以 commander skill 為準（例如〈界線〉的「不 commit、不 push、不開 PR／MR」「Linear 只讀」、`ticket-console.md` 的「不自己補建議」與〈要改檔案時〉先問）。沒有安裝 commander skill 就照本 skill。

## 硬需求與啟動

本 skill 只能在 Orca 或 herdr 的分頁裡運作，依中控台所在的工具自動選用：`HERDR_ENV=1` → herdr 模式，有 `ORCA_TERMINAL_HANDLE` → Orca 模式，兩者皆無就停下並說明「worktree-console 只支援 Orca 與 herdr」。還沒讀完〈你是哪一種中控台〉那一列的檔案就先讀完。

1. Orca：照 `<base>/references/ticket-console.md`〈Orca 啟動檢查〉。herdr：`herdr status` 的 `server` 段是 `status: running` 才繼續，否則停下回報。
2. 取啟動 repo：`REPO=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")`（主 checkout 絕對路徑）。`console.mjs` 一律帶 `--repo "$REPO"`；它只決定開票的預設 repo，看板、指揮、關閉涵蓋 Orca 所有 repo。
3. 腳本一律用 `<base>` 組絕對路徑：`node <base>/scripts/console.mjs …`、`node <base>/scripts/watch.mjs …`，不要依賴 cwd。orca 執行檔可用 `ORCA_BIN` 覆寫。接著跑 `console.mjs prompt`，用 Read 完整讀它印的 `檔案：` 那份中控台 prompt，照其中〈中控台〉一段做；**每次啟動都要讀，不可略過**（使用者的自訂版本放在中控台設定目錄的 `prompt.md`，有就取代內建版本）；綁定任務的總指揮例外：接手卡已印出自訂的〈中控台〉規則。
4. watcher 由 `watch.mjs` 核對本任務範圍的鎖與程序身分；殘留鎖由腳本處理，需要接手存活 watcher 時只用 `--takeover`（見第 6 步），不以程序清單清理其他任務。
5. 跑 `console.mjs board --repo "$REPO"`（分頁的 cwd 在某個已登記任務的資料夾裡卻沒綁定時，`board` 與 watcher 都拒絕並印 `task-bind` 指令：照做再重跑；全機中控台從 repo checkout 開，不受影響），再跑 `console.mjs archived --repo "$REPO"`，兩段輸出依序原樣貼給使用者（`archived` 沒輸出就不貼）。綁定任務的總指揮接手時（接手指令要先 `task-bind`，或照 commander skill 跑 `console.mjs takeover`）兩段都只自己讀、不貼：第一則回覆約 25 行內，先放要 Hannah 打的 `/rename`，再列等她的事與在跑的工作線。
6. 掛 watcher（見〈主動回報〉），第一次掛不帶 `--baseline`，watcher 會以第一輪輪詢為基準。印 `[watch] already-running` 表示本範圍已有 watcher：問「本任務已有中控台在監看，要不要由這裡接手？」，回要就加 `--takeover` 重掛（只停同範圍且程序身分吻合的 watcher），回不要就不掛，之後只在使用者開口時看板。沒綁任務的 global 範圍見〈主動回報〉第一條。中控台是被自動交棒開起來、接手指令寫明要 `--takeover` 時（接手指令會要求先 `task-bind`），直接加 `--takeover`，不問。
7. 丟票開工的中控台跑 `console.mjs todo --repo "$REPO"`（見 `ticket-console.md`〈待開工的票〉）。

把話送進子 session／worker（`console.mjs send`）之前，先讀 `<base>/references/send.md`。

## 主動回報（watcher）

用 Bash `run_in_background: true`、`timeout: 3600000` 執行（watcher 50 分鐘逾時，比 prompt 快取的一小時短）：

```bash
node <base>/scripts/watch.mjs [--baseline "<上一輪最後一行 baseline: 後面的內容>"] [--takeover] [--takeover-global]
```

- 每個任務範圍只掛一支，其他任務可同時監看；未綁任務共用 global 範圍。腳本以 scope lock 核對程序身分，印 `[watch] already-running` 時照〈硬需求與啟動〉第 6 步處理；`--takeover` 只接手本範圍的 watcher，global 範圍拒絕；接手全機中控台只在使用者明說後用 `--takeover-global`。
- 被 watcher 叫醒時，讀它的輸出：
  - 回報（`### …` 各則、完整看板、待回覆清單；格式見 `ticket-console.md`〈回報格式〉）：除了最後一行 `baseline:`，其餘**整段原樣貼出**，不改寫、不摘要、不合併、不摺疊。然後立刻帶 `baseline:` 後面的內容重掛。
  - 看板最後的 `待取暱稱：…`（`board`、`after-send` 也會印）：這一輪先照 `references/nickname.md` 取名，再處理其他事。
  - `[watch] orca-unreachable`：跑一次 `orca status --json` 回報使用者，**不重掛**，等使用者下次開口時先檢查 orca 再重掛。
  - `[watch] 任務範圍無法確認：…` 或 `[watch] 任務範圍已變更…`：原樣貼出這一行，**不重掛**，告訴使用者監看已停止。
  - `[watch] timeout`：直接帶 baseline 重掛，不必告訴使用者。
  - `[watch] idle-stop：…`：綁定的任務沒有在動的 run、等總指揮驗收的回報、收件匣訊息，也沒有在動的 session（只等 Hannah 驗收的回報不算；執行分頁已不在、或連兩次逾時畫面沒變的 run 不算在動，會列在下面）。**不重掛**；有列出 run 就這一輪逐一 `task run abort` 或 `task run submit` 收掉，再回一行「沒有在動的工作，監看先停」；之後開線、派工或等回報時再帶 baseline 掛回去。
  - `[<暱稱>] 未移除：…`：使用者關掉暫存 worktree 最後一個分頁，但它有未 commit 改動或有 commit 所以沒自動移除（見 `references/ask.md`），只原樣貼這一行，不當待處理、不貼看板，帶 baseline 重掛。
  - `[票號] 已自動交棒（context N%）`、`[票號] 已自動交棒（快取將到期）`、`[票號] 已交棒（手動）`、`[票號] 自動交棒失敗：…`：子 session 換手的結果（見 `handoff` skill 與 `ticket-console.md`〈快取續命〉），只原樣貼這一行，不當待處理、不貼看板，帶 baseline 重掛。`[票號] 續命時沒照指示只回「收到」…`、`[蒸餾] …` 一行（保存的對話紀錄滿 20 份的提醒）同樣處理。
  - 沒有任何輸出就結束（被另一個中控台接手停掉）：**不重掛**，回一行「監看已交給另一個中控台」。

## 界線

- 中控台不寫實作 code、不 commit、不 push、不開 PR／MR；階段只追到「已推送」。過程紀錄的 commit 由 watcher 在 `~/.worktree-console` 自己做，中控台不碰。
- Linear 只讀，唯一例外是 `linear.mjs state`／`estimate`（只改票的狀態與估點；留言與開票仍須使用者本人）。herdr 模式的 Linear API key 只放在 macOS 鑰匙圈，由使用者自己在終端機設定；key 不進對話、指令參數或任何輸出。
- 同一任務範圍只留一個監看中的中控台；其他任務的中控台與 watcher 保持獨立。
