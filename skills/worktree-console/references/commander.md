# 綁定任務的總指揮（接手卡）

`console.mjs takeover` 每次在收據後印這張卡。綁定任務的總指揮接手只照收據與這張卡：不跑〈硬需求與啟動〉第 1–3、5、7 步（herdr status、REPO、`console.mjs prompt`、board／archived、todo），也不先讀其他 reference。

- watcher：收據的 watcher 列要你做時，照 SKILL.md〈主動回報（watcher）〉在背景跑 `node <base>/scripts/watch.mjs --takeover`。
- 「狀況」「現在狀況」→ `node <base>/scripts/console.mjs task status --dir <任務>` 原樣貼出（不放 code block，連結才能點）；「<線> 狀況」加 `--line <線名或 id>`；之後最多五行放在「補充」底下。範本由指令印，不自己改寫段落。

用到才讀（都在 `<base>/references/`）：

| 時機 | 讀哪份 |
| --- | --- |
| 把話送進 worker／子 session（`send`、`resolve`）之前 | `send.md` |
| 寫 worker 的 brief、看不懂 `[收件匣]`、`[離座彙整]` 或 `notify` 的輸出 | `notify.md` |
| 關 worktree（`close`）；關已結束或已被取代的分頁（`close-pane`，不問 Hannah） | `close.md` |
| herdr 開分頁、搬工作區、讀畫面、狀態錯了、⚠️ 狀態、自動交棒怎麼帶任務；開下一任總指揮（`commander-open`）；身分核對失敗或動作被「session 身分已變更」拒絕 | `herdr.md` |
| takeover 收據看不懂、`--locate`、`--launch` | `takeover.md` |
| 對話出現 `/focus-show` 的輸出，或 `after-send` 印出 `等 <代號> 回應中…` | `focus.md` |
| 子 session 開著選單或授權；使用者要看整張看板、詳情、代按選單、回待回覆的題、照建議、丟票，或封存、清理 branch、報表、問 repo | `ticket-console.md`（該節與〈用到才讀〉） |
