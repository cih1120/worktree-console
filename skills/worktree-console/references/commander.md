# 綁定任務的總指揮

其他動作用到才讀（都在 `<base>/references/`）：

| 時機 | 讀哪份 |
| --- | --- |
| 把話送進 worker／子 session（`send`、`resolve`）之前 | `send.md` |
| 寫 worker 的 brief、看不懂 `[收件匣]` 或 `notify` 的輸出 | `notify.md` |
| 關 worktree（`close`） | `close.md` |
| herdr 開分頁、搬工作區、讀畫面、狀態錯了、⚠️ 狀態、自動交棒怎麼帶任務；開下一任總指揮（`commander-open`）；身分核對失敗或動作被「session 身分已變更」拒絕 | `herdr.md` |
| 對話出現 `/focus-show` 的輸出，或 `after-send` 印出 `等 <代號> 回應中…` | `focus.md` |
| 子 session 開著選單或授權；使用者要看整張看板、詳情、代按選單、回待回覆的題、照建議、丟票，或封存、清理 branch、報表、問 repo | `ticket-console.md`（該節與〈用到才讀〉） |

## 狀況

「狀況」「現在狀況」→ 跑 `task status` 原樣貼出（不放 code block，連結才能點）；「<線> 狀況」→ `task status --line <線名或 id>` 原樣貼出；之後最多五行放在「補充」底下。範本由指令印，不自己改寫段落。

## 總指揮一次接手

在新總指揮的 Herdr pane 執行 `node <base>/scripts/console.mjs takeover --dir <任務正本資料夾> [--notes <筆記資料夾>] [--name <名稱>]`：核對並綁定任務、鎖內分配代數、替獨占分頁改名、更新格式相符的筆記 README，最後列出 watcher、Claude 名稱與任務現況的逐步收據。前任分頁只列出保留，絕不關閉。同一 session 與 pane 重跑沿用代數；尚未有 session 身分時不判定為同一次接手。

腳本不會自行啟動背景 watcher，也無法替已啟動的 Claude 改對話名稱；照收據執行 `watch.mjs --takeover` 與 `/rename`。收據另有「面板」一列：最近有面板輪詢才算 ok（只代表面板在要資料，不代表畫面已畫出）。最後一行的 `status=complete` 才算接手完成；`incomplete` 表示還有「要你做」的項目，做完重跑 takeover 確認（同一 session 重跑沿用代數）；`failed` 時結束碼為 1。不知道任務資料夾時先跑 `console.mjs takeover --locate`：從總指揮登記與交接回條找出 README 第 1 行 `home:` 指向目前目錄的筆記資料夾，列出正本、最新交接與接手指令，只列不選。Hannah 在尚未啟動 Claude 的普通 Herdr shell pane 可加 `--launch`：只完成綁定並算出代數，不寫收據、不改分頁、不動筆記，以前景 `claude -n <分頁名>` 啟動接手指令；新 session 自己跑 takeover 時會拿到同一個代數並完成其餘步驟，不必手打 `/rename`。
