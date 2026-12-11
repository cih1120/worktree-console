# 總指揮一次接手：`console.mjs takeover`

在新總指揮的 Herdr pane 執行 `node <base>/scripts/console.mjs takeover --dir <任務正本資料夾> [--notes <筆記資料夾>] [--name <名稱>]`：核對並綁定任務、鎖內分配代數、替獨占分頁改名、更新格式相符的筆記 README，最後列出 watcher、Claude 名稱與任務現況的逐步收據，再印接手卡（`commander.md`，路徑已代入）。takeover 本身不關前任分頁。同一 session 與 pane 重跑沿用代數；尚未有 session 身分時不判定為同一次接手。

腳本不會自行啟動背景 watcher；照收據執行 `watch.mjs --takeover`。對話名稱不符時，本分頁的面板 mod 有在輪詢就由腳本寫 `<console home>/renames/<session>.json`，這輪結束時 mod 自己跑 `/rename`（收據寫 ok，並附「沒改成就打 /rename <名稱>」，直到真實分頁驗證過）；只有 mod 沒在輪詢時才列給 Hannah 手打 `/rename`。收據另有「面板」一列：最近有面板輪詢才算 ok（只代表面板在要資料，不代表畫面已畫出）。最後一行的 `status=complete` 才算接手完成；`incomplete` 表示還有「要你做」的項目，做完重跑 takeover 確認（同一 session 重跑沿用代數）；`failed` 時結束碼為 1。不知道任務資料夾時先跑 `console.mjs takeover --locate`：從總指揮登記與交接回條找出 README 第 1 行 `home:` 指向目前目錄的筆記資料夾，列出正本、最新交接與接手指令，只列不選。Hannah 在尚未啟動 Claude 的普通 Herdr shell pane 可加 `--launch`：只完成綁定並算出代數，不寫收據、不改分頁、不動筆記，以前景 `claude -n <分頁名>` 啟動接手指令；新 session 自己跑 takeover 時會拿到同一個代數並完成其餘步驟，不必手打 `/rename`。
