# Changelog

## 1.13.5

- 綁定任務的專注帶只剩一行摘要（2026-12-11 Hannah 選）：「🔴 回答 N · 🟠 驗收 N（最久 N 天）· 🟡 看一眼 N · ⚪ 在跑 N」，數字與 `task status` 同一個計數；點一下印整份「狀況」，右邊只留「開面板 0」，拿掉看問題／先放後面、佇列與 1–7 熱鍵。未綁任務或 Markdown 任務維持舊帶。
- 任務面板的總指揮列下面多「整理文件」「清舊線」兩顆（2026-12-11 Hannah 選）：按下等於對總指揮說「派偵察兵對齊總指揮文件與面板」／「關掉舊線、關閒置 worker、刪掉過時的截圖文件腳本」，投遞規則同狀況／繼續；任務面板最小高度多一列。

## 1.13.4

- worker 自動交棒失敗修正（2026-12-11，盤查 10 筆失敗）：接手指令以「貼上內容」送達時不再誤判「新 session 沒收到接手指令」；送達檢查漏掉的接手，下次交棒被擋或 takeover 時以接手者的對話紀錄自動確認。跑過 task-bind 的 worker 不再被當成總指揮、卡在總指揮未確認的交棒；只寫文件接力的 worker 照回條認出工作線；沒綁任務、也對不上任何工作線的 worker 改成在同一個資料夾自己交棒，不再拒絕；送達檢查漏掉的接手者自己交棒時先確認上一代。每次交棒失敗都追加記錄到 `handoff-failures.jsonl`，不再每個 session 只留最後一筆。

## 1.13.3

- 工作線自動交棒失敗不再貼給 Hannah（2026-12-11）：watcher 的 `[票號] 自動交棒失敗：…` 由中控台自己處理（舊 session 在原分頁做完，或手動接力），不原樣貼出。
- 未確認的總指揮交棒不再問 Hannah（2026-12-11 Hannah「以後不要問我這個」）：接手收據的「未確認交棒」列與交棒被擋的訊息改印作廢指令（`authorization record --scope <claim id>` 再 `claim reconcile --void`），由總指揮自己作廢，不登記 `claim-<id>` 待決題；沒作廢前照舊擋下一次交棒，剛送出 30 分鐘內的不作廢。工作線的交棒照舊登記待決題。
- 綁定任務的總指揮只照接手卡啟動：主說明開頭直接說它不走〈硬需求與啟動〉，刪掉該段裡為它寫的例外；接手卡「狀況」的補充改成最多三行。

## 1.13.2

- 拿掉總指揮列的「開下一任」按鈕與 `commander-next` 指令（2026-12-10 Hannah「把面板上的「開下一任」移除」）：總指揮列剩寫交接文件、狀況、繼續、照推薦。`commander-open` 保留：額度接力自動開下一任與 takeover 都還用它；狀態列照舊寫自動開的下一任開啟中／已開／失敗。
- 總指揮自己關收尾的分頁（2026-12-10）：新增 `console.mjs close-pane --pane <id>`，只關本任務已停下（idle／done，或只剩 shell 提示字元）的分身或前任分頁，不碰 worktree；呼叫者須是任務最新一代總指揮，工作中、開著選單或授權、總指揮登記的分頁、還有執行中 run 的分頁都拒絕。
- takeover 改由面板 mod 在這輪結束時自動改 session 名稱，不再請 Hannah 打 `/rename`；本分頁沒有面板輪詢時才照舊請她打。
- 狀況的「要你驗收」改說在對話說「驗收 <名稱>」由總指揮記下，不再叫她去面板按。
- `--source-ref` 一律先讀即時對話紀錄，watcher 的封存副本只在即時檔不在時用（封存較大但落後，曾引用到舊話）。
- 之前直接在部署分支上的修正併回：`task batch` 一次寫多筆紀錄（同一輪重用開過的大項、等忙碌的鎖、batch 的 run 檔延到快照後）、`--source-ref` 引用 Hannah 的原話、滾動交接不把排隊的任務通知當成她最後一句、herdr 接手者開在舊分頁的資料夾、takeover 印總指揮卡、離座時 watcher 合併 worker 回報。

## 1.13.1

- 總指揮自己標蒸餾（2026-12-04）：`console.mjs distilled --all` 一次標到最新一份封存的對話紀錄（不受 20 份限制）；原本的 `distilled` 照舊一次 20 份。提醒與流程紀錄改寫成蒸餾完由總指揮跑這個指令。
- 還在改的東西不叫她驗（2026-12-04）：等 Hannah 驗收的小項若還有外派在跑（running、unknown、interrupted），不列進「要你驗收」。新增 `task report withdraw --id <報告> --reason <理由>`：撤回目前待驗收的報告，小項回到進行中、下一步寫「新版完成後再交驗收」。`task report accept --via merge --authorization <授權>`（單份與 `--round`）把她核准的合併記成驗收，授權必須存在且未撤銷；`--via merge` 不能用在退回，`--authorization` 不能單獨用。
- 分身自己交棒不再被任務範圍擋（2026-12-02）：沒登記的工作線分身站在只屬於一個任務的 worktree 裡，交棒給自己的分頁（同一個 session、接手者同一個工作目錄）時不再回「屬於其他已登記任務」。已登記別的任務的 session、沒有分頁身分、session 對不上、歸屬資料讀不到、或快取交棒沒有中控台的交棒紀錄授權時，照舊拒絕；跨任務操作不變。

## 1.13.0

- 工作線分頁拿掉「進行中」與「會話」兩區，只留待決框與「外派」（2026-12-01 Hannah「拿掉兩區，外派標停了多久」）：面板只放要她處理的事與外派的事實；閒置、完成、工作中的 session 不再有卡片，選中卡也沒有「查看問題」「取消封存」那一列（9 照舊印出待決）。圖例同步只列這兩個分頁畫得出的 13 個符號。
- 外派中的卡標出分頁停了多久（「分頁停了 30 分」，一分鐘內「分頁剛停」；密集模式接在名稱後「 · 停了 30 分」）：只有能由收據（含分身交棒後的接手者）證明哪個分頁是分身、且分頁停下沒開選單時才標，證明不了就只寫外派中；分頁自己的背景工作還沒做完的也還不算停，停下的外派進度條也不再滑動。
- 讀不出狀態的異常分頁改成待決框的一列「要看一眼｜名稱｜讀不到分頁在做什麼」（或「分頁停住了，讀不出在等什麼」），靜止紅色 !，不搶第一個問題的 ◊／⋄ 動畫；看問題 9 與先放後面 8 照一般 session 列。

## 1.12.2

- 收舊線不再誤擋（2026-12-01）：開線收據放在 TMPDIR，重開機就清空，`close --path` 因此拒絕所有重開機前的線。現在只有關閉這條路徑，在收據說不出歸屬時改讀任務筆記的 `lines/<線>/handoff-v<N>.md` 或任務登記的工作線；別的任務也記著、記錄讀不到、或路徑已重建成新 worktree 都照樣拒絕。送文字、開新分頁與看板顯示沒有放寬。
- 中控台說明拆正本（2026-12-01）：綁定任務的總指揮接手只要讀 `SKILL.md`、`references/commander.md` 與 `prompt.md`（約 43 KB 降到 11 KB）；丟票開工的中控台讀 `ticket-console.md`，`send.md`、`notify.md`、`nickname.md` 用到才讀。新增一條測試：說明點名的檔案與章節都存在。

## 1.12.1

- 額度接力修正（2026-11-29，「記得沒額度時你們都要在下次有額度的時間再次打開繼續做」）：總指揮撞額度後被背景通知叫醒、用寬限額度回了一輪，不再被當成已自己接上；只有重置之後的回話才算，重置後照常開下一任（11-28 v82、11-29 v83 都是這樣被漏掉）。
- 總指揮動作鎖不再留下空檔，舊版留下的空鎖滿 1 分鐘回收；報工那把 11-05 的空鎖讓面板的總指揮按鈕與額度接力從那天起都回「送出中…」。
- 只有任務最新一代接手（session、分頁、herdr socket／scope）會在額度重置後開下一任，被接走的前任不會多開一個；接手紀錄讀不懂時誰都不開。
- 搭配 claude-personal 5aa44bd 的快取保護：只認最新一代接手；本分頁面板沒在輪詢時，額度重置的自動續跑直接放行，不會擋了又沒人接。

## 1.12.0

- 離座與回座（2026-11-29 Hannah「外出時就不要問我問題，也先不用給我狀況，直到我回來為止」）：在任何 Claude 分頁打「離座」／「回座」（或 `away`／`back`），或按面板最下面那列的「離座」／「回座」鈕，一個開關管所有任務。只有她打的整則訊息與面板按鈕會切，通知、worker 訊息與 hook 文字不會，`console.mjs send` 也拒送這兩個字。
- 離座時工作照跑：自動交棒照常開接班對話，續命與快取交棒照常（取代 1.x 離線開關「不開接班對話、不續命」的行為）；選單照舊全擋；每則訊息附一行離座規則（不主動報狀況、題目登記成卡並寫建議、照建議做、對外動作仍等她）；接手收據的第一則只貼接手那段。
- 回座時綁定任務的總指揮只貼 `task status` 範本，題目等她說「問我」；在總指揮面板按「回座」也會對總指揮說「回座」（`commander-say --text back`）。
- `console.mjs hannah away|back|status [--json]`，`offline`／`online` 保留為舊名；要停接班對話另加 `--no-handoff`。舊的 `presence.json`（`offline: true`）讀成離座。digest 的 `[離線]` 改 `[離座]`。

## 1.11.0

- 題目卡：`task question ask` 要寫齊對象、現況、每個選項的後果、不回答的話才收，含內部編號也不收；題目全文不再截成 28 格。選單同一套：缺 header 或選項沒寫後果就不開。新增 `question withdraw`。
- 給 Hannah 看的地方不印內部編號：狀況、面板待決、`pending-hannah.md` 都印整張題目卡，手寫文字裡的編號也拿掉；`task status --ids` 給總指揮看編號。
- 面板待決分成「要回答／要驗收／要看一眼」，標頭分組計數，按 9 印出全部卡；停著的分頁和「等我」「等別人」這種大項名不再算待決。要驗收同一大項或同一份證據只一列，新版報告取代舊版。
- 狀況第二行一句總結；面板「狀況」鈕與打「狀況」時由 hook 先印好範本。新增 `task handoff-doc`（交接照抄題目卡、policy 的不做、在途外派）與 `task brief`（主動回報範本）；接手收據多印「給 Hannah 的第一則」；滾動交接附待決題目卡。`task sweep` 列出不完整、放太久、已失效的題目。
- 交接不重複開：同一個 session 手動交接過就不再自動交棒；5 小時額度 85% 以上時自動交棒只寫說明不開新分頁。大項名稱帶日期、總指揮版號或「交辦」就拒收。
- `claim reconcile --confirm` 認得以貼上內容送達的接手指令（v79→v80 那次）。
- `commander-open` 開別的任務時，開在那個任務總指揮的工作區，代數接筆記 README 第 1 行。

## 1.10.0

- 交棒不再默默卡住：上一筆未確認的交棒，目的分頁已不在就自動作廢；自己就是接手者就直接確認；其他情況登記待決題。接手收據多一列「未確認交棒：N 筆」。
- 滾動交接：綁定任務的總指揮每次停下由 hook 寫 `handoff-rolling.md`，不經模型。
- 面板總指揮列多「開下一任」按鈕；現任總指揮撞到 5 小時額度、重置後 3 分鐘到 2 小時內沒有再回話，面板自動開下一任（失敗隔 5 分鐘再試，最多 3 次）。
- 5 小時額度達 85%：面板一行提示，開工、開分頁、外派啟動、開分身先擋。
- `task status`（含 `--line`）印固定的狀況範本；`task archive` 把已關的題目與舊事件移到 history/。
- 清理：舊輪次留 3 輪、沒狀態檔的任務 30 天沒動也清、垃圾桶批次 14 天後永久刪除（另需 `--approve --prune`）。

## 1.9.0

- 面板事實只看欄位、不從文字猜：新一輪讓位（`task item supersede`、`--continues`）把舊一輪等驗收的小項併入、記「已併入（未驗收）」，絕不算 Hannah 驗收；外派狀態只看 run 欄位與分頁是否還在（外派中／無分頁／查不到），`run launch` 拒絕沒帶 runner 的外派；過時判斷拿掉解析文字的類別，改「回頭日已過」；標題、工作線名照收全文，代號依筆記 README「## 名稱對照」顯示成「名稱（代號）」。
- 面板驗收：總指揮面板的待辦分頁選中大項時，Hannah 可按「驗收」「退回」或「整輪驗收 N 項」（一筆交易、記 `via: panel`）；新 hook `hooks/panel-only.mjs` 擋下模型自己代按。`task item close` 讓完成條件都由總指揮驗的小項一道指令結案。
- 外派自動記錄：新 hook `hooks/dispatch-record.mjs`（預設關，`enable` 打開）在總指揮下 `TASK_ITEM=<小項> dispatch.sh … --result <檔>` 時記外派開始；讀任務時看到結果檔寫好且 `taskItem` 相符就自動交件給總指揮核對。需搭配寫入 `taskItem` 的 claude-personal dispatch。

## 1.8.3

- 綁定任務的總指揮接手（自動交棒、`commander-open` 開的分頁）不再把整張看板與封存清單貼給 Hannah：只自己讀，第一則回覆約 25 行內，先放要她打的 `/rename`，再列等她的事與在跑的工作線。沒綁任務的中控台照舊原樣貼看板。

## 1.8.2

- 小項一定掛在大項底下：`task item add`／`run start --new-item` 沒帶 `--parent` 或 `--group-title`、或把小項移到根層，會被 `GROUP_REQUIRED` 拒絕並列出未結案大項與 `--group-title` 寫法；回答題目建立的小項放進該題所屬大項，否則放進唯一的「未分組」大項。新指令 `task item regroup` 一次性把舊的根層小項依工作線、開頭【…】標籤、未分組歸位（預設預覽，`--yes` 才寫）。
- 自動交棒門檻改為 `min(比例 × 視窗, 250k tokens)`；用量提示與交棒說明寫出門檻 tokens。
- worktree-console 的 watcher（`watch.mjs`）不再算背景工作、不延後交棒；預設逾時改為 50 分鐘。

## 1.8.1

- `console.mjs notify` 只把 worker 的回報存進任務收件匣，不再打字進總指揮分頁（總指揮開著選單時，回報曾落進選單的自由文字欄、蓋掉答案）；印出目前判定的總指揮，以及這個任務有沒有 watcher 在跑。
- 交棒後的 run 異常通知（執行中斷／執行狀態未確認）同樣改寫進任務收件匣，不再打進接手分頁。
- watcher 只在總指揮分頁停下（done／idle）時以 `[收件匣]` 轉交；總指揮在工作、開著選單或等授權時先留著，下一輪再看，不丟、照順序。

## 1.8.0

- 跑過 `console.mjs takeover` 的總指揮不必再載入 worktree-console skill：takeover 身分核對通過後把本分頁登記成中控台，面板自動出現（只認最新一代接手紀錄；worker 分頁、前任 resume 回舊分頁、Orca 不會拿到）。收據把只有 Hannah 能做的列（`/rename`、`/reload-plugins`）另列「請 Hannah 做」，最後一行改為 `ok=N/M hannah=K status=…`。
- `task item add` 沒帶 `--criterion` 也沒帶 `--group` 會被 `CRITERION_REQUIRED` 拒絕；新選項 `--group-title <大項>` 一個指令開大項＋第一個小項（`run start --new-item` 也可用）。沒掛大項時照樣新增，但提醒並列出未結案大項。
- 過時判斷集中在一套規則（空大項、待驗收已過期、寫著在等、自己做卻停著、下一步日期已過、排隊太久）：digest 只印一行 `[過時] … → task sweep`；新指令 `task sweep [--class]` 唯讀、逐項列出可照打的處置指令；接手收據多一列「過時項目」（排隊太久不算）。
- watcher 逾時時，執行分頁已不在或 agent 狀態連兩次逾時沒變的 run 不算在跑，列在 `[watch] idle-stop` 要求 abort／submit；只等 Hannah 驗收的回報不再讓 watcher 一直重掛。
- worker 交棒認領沒人接手滿 6 小時、或工作線已關時，讀取任務時自動作廢，不需授權；已記下接手者的認領與總指揮鏈不變。

## 1.7.1

- `console.mjs task-clean --dir <狀態資料夾>` 會自動反查對應的筆記資料夾並在預覽寫出掃了哪個；找不到或有多個時明說並列候選，不再默默印「沒有需要清理」。
- 工作線資料夾對不上登記線（id、label、worktree 資料夾名）時，改看資料夾內最新檔案的修改時間，滿 14 天視為閒置；瀏覽器 profile 看自己的閒置天數。已登記的線仍須已結案滿 14 天，`closedAt` 處理不變；多條登記線共用同一資料夾名時，只要有一條沒結案就不掃。
- 路徑任一段（含工作線資料夾本身）名字含 `keep` 的檔案或資料夾一律保護（例如 `v9-keep`）；檔名被報告提到的保護照舊。
- 預覽把略過的工作線依原因彙總（個數、最多 10 行例子，`--json` 保留全部）；引用比對改用單一正規形式，真實筆記資料夾的預覽約快 3 倍。
- 清理仍然預設只預覽，`--approve` 之前 watcher 不會實際清任何東西。

## 1.7.0

- 面板按鈕改白話：專注帶是「看問題 9」「先放後面 8」「開面板 0」（字在前、數字在後，熱鍵不變），待決區同樣改名；佇列晶片不畫數字，寬度 80 欄以上的 1–7 熱鍵仍可按。
- 總指揮列移除 Pin 與 Ping 按鈕（`commander-pin`／`commander-ping` 指令與 watcher 邏輯照舊），改為「寫交接文件」「狀況」「繼續」「照推薦」：狀況與繼續只送這兩個固定字，不套用 Ping 的快取過期拒絕；照推薦只在第一個待決題帶有建議選項時出現，答案取自該題的建議。
- 移除 `v 操作` 模式：選中卡片的詳情直接帶「查看問題」與（封存的）「取消封存」，點擊執行；鍵盤 ↑↓ 只換項目。
- 新指令 `console.mjs task-clean`：預設只預覽，只處理已結案滿 14 天的工作線底下的截圖、`*.log` 與瀏覽器 profile，README、policy、decision-notes、handoff、history、`keep*`、被任務狀態或報告引用的檔案與未結案工作線一律不動；`--yes` 搬進垃圾桶並寫清單，`--restore <編號>` 還原，`--own` 清自己的 transcripts 與過大的 audit log。
- watcher 每天預覽一次並印一行「清理預覽」；只有執行 `console.mjs task-clean --approve` 後才每 7 天實際清一次（包含綁定的所有任務，沒有排除設定）。

## 1.6.0

- `console.mjs notify`：收件人改成「現任總指揮」——存活成員中最新一次 takeover 的分頁（之後沒有別的中控台再綁定），沒有 takeover 時才看唯一跑中控台的分頁；綁了任務的 worker、寄件人自己的分頁、前任都不再被當成總指揮（前任登記保留不刪）。範圍拒絕「不在本任務內」時說明怎麼修綁定、繞過要先問 Hannah。
- 送訊前檢查快取：`console.mjs send` 與 `notify` 先看對方最後一次回覆時間（`CLAUDE_CACHE_IDLE_MINUTES`，預設 55 分，與收件端的快取保護相同），超過就不送：send 回非零並要總指揮改開新 session、brief 帶這則訊息；notify 留在收件匣由 watcher 轉交並說明原因。讀不到紀錄時照舊送。
- notify 分三段狀態：herdr 收下只算「已送進」，要在對方對話紀錄看到這句（或排隊中）才算「已送達」；同 `--id` 重跑只補確認、不重送，沒確認的由 watcher 轉交。
- watcher 的收件匣先印出、再標已送達；印到一半當掉的訊息下次重印，不會消失。對方已收下的「已送進」訊息直接結案、不重印。
- watcher 逾時時，綁定的任務若沒有進行中的 run、待驗收的回報、收件匣訊息，也沒有在動的 session，改印 `[watch] idle-stop` 並不再重掛；只靠安靜時間不會停。
- 續命不再叫醒已交出 run／report（之後沒再動）或已交接的 session；Hannah 離線時連第一次續命也不送。一般完成的 session 照舊續命。
- takeover 收據新增「面板」一列（最近有面板輪詢才算 ok），Claude 名稱以本 session 的紀錄判定，最後一行加 `status=complete|incomplete|failed`；`takeover --locate` 列出 home 指向目前目錄的任務筆記候選（只列不選）。
- `task question ask` 與選單：題目或選項回指對話（上面、上一則、表格、第 N 題、見 report）或箭頭後沒內容時提醒（照樣登記，不拒收）。
- `console.mjs task --help` 不必綁任務就能看指令表；交易鎖被確認存活的程序持有時自動等待重試（最多試 3 次），其他鎖定照舊立即失敗。

## 1.5.1

- 專注面板：大任務建看板資料改成線性時間（時間線只掃一遍、項目／報告／工作線改用索引），報工任務（745 項、5694 事件）從 171 秒降到約 0.2 秒，`console.mjs focus` 不再超過 mod 的 60 秒上限；看板資料不再附原始時間線，Focus 輸出從 3.3 MB 降到約 0.5 MB。
- 綁定任務的面板輪詢失敗或逾時時保留畫面並計數，標頭時間、任務按鍵列、控制列與專注帶顯示「更新失敗」，滿一分鐘改「~ 資料 N 分前」，成功一次即消失；未綁任務維持第 3 次失敗才清空。

## 1.5.0

- 任務 CLI：題目、選項、下一步、等待與摘要超寬不再退件，面板存截短版、原文存 `*Full`；重問同 id 改寫同一題；`task read` 接 pipe 超過 64KB 不再被截斷。
- 任務 CLI：`item wait／park／resume`（還原原狀態）、`--blocked-by`、`line close`（預設預覽）、`report ack --settled --preview`；項目有未收回的 run 時 wait／park 回 `RUN_ACTIVE` 拒絕。
- `question answer --item … --next／--resume／--wait-on`、`--decision`：答案與項目變更同一交易；同答案同變更為 replay，變更不同回 `QUESTION_CLOSED` 拒絕。
- `task snapshot`（純讀）、`task reconcile --notes`（只列差異）、`task notes-sync --notes`（只寫 `panel-status.md`）；digest 第一段新增 `alerts` 分類。
- ask-panel：Stop 只認本 session 本回合真的寫進面板的題目；沒完成的選單在提醒標「選單沒有完成」。
- 離線開關 `console.mjs hannah offline [--no-handoff]／online／status`（預設在線，行為不變）：離線時自動交棒只寫說明、watcher 暫停快取交棒、所有 session 擋選單；離線不是授權。
- 一鍵接手 `console.mjs takeover --dir [--notes] [--name] [--launch]` 與 `console.mjs identity [--sync]`：綁定、代數鎖、分頁改名、筆記 README、前任只列不關；身分拒絕訊息附三個值。
- `console.mjs notify`：worker 回報先存進任務收件匣再送現任總指揮，送不到由 watcher 轉交；watcher 排除自己的分頁；已交出 run／report 的 worker 不自動換人。
- 完成條件 `verifier: git-merged`；`hooks/outward-check.mjs`（預設關）：push／merge 後須 `task outward settle` 才放行 Stop。

## 1.4.0

- 任務 CLI：`run submit` 的 `--outcome` 只收 `success|partial|failed`，觀察改寫進 `--summary`；葉子項目必須帶 `--next`；同名的未完成項目拒絕重建；`run start --new-item`。
- 驗收雜訊：拒絕也能 ack、`report ack --settled`、reviewer 角色；只計目前的 pending。
- `task claim reconcile`：`--confirm` 以接手者 transcript 為證，`--void` 須指名授權；void 為終態，被取代的 session 不再計入。

## 1.3.2

- `linear.mjs` 新增 `state <票號> <狀態名>` 與 `estimate <票號> <數字>`，直接用鑰匙圈的 API key 改票的狀態與估點（不經 MCP；留言與開票仍須使用者）。

## 1.3.1

- 自動交棒的手動觸發只認本 plugin 的 `worktree-console:handoff` skill；使用者自訂的 `handoff` 或其他 plugin 的 `*:handoff` 不再被當成交棒要求（總指揮載入它開 worker 時不會誤交棒自己）；輸入指令也一樣，只有 `/worktree-console:handoff` 算，單打 `/handoff`（個人 skill 的只寫文件）不再觸發交棒。

## 1.3.0

- 任務交棒先判來源角色：工作線的 worker 依自己線的回條與交棒鏈交棒，不再被總指揮未確認的 claim 擋下，接手者也不會被綁任務或帶總指揮參數；總指揮角色要求本 pane、session、herdr 範圍與任務的精確登記。總指揮自己的交棒被未決 claim 擋住時，訊息會列出 claim ID、第幾代、原 session、來源與目的 pane 及下一步。
- 中控台問的題自動進面板「待回答」（預設關，`node hooks/ask-panel.mjs enable` 開啟；只對已登記且綁任務的中控台）：AskUserQuestion 選單每題自動登記（題目取標題＋最後一句裁到 28 格，全文放來源；建議選項去掉 (Recommended) 當建議），選完自動記成已答，已手動登記的同題不重複；每則訊息附上目前未答題與 `question answer` 指令；回覆結尾在聊天裡發問卻沒登記時，Stop 擋一次請中控台白話登記（不算連結裡的 `?`、「要繼續嗎？」、等待句與已註明面板上有的題）。
- 魔改版外觀：標頭的 repo 徽章文字改用各配色的文字色（Light 用亮底色），Light 不再字色與底色相同而看不見；面板底部「d 密集 · l 圖例 · v 操作」改用配色的灰色，隨 theme 換色。
- 自動交棒新增選填設定 `effortFromNote`（或環境變數 `AUTO_HANDOFF_EFFORT_FROM_NOTE`）：接手的新 session 依交棒說明裡的 `Effort:` 行決定 effort，沒寫時用設定的預設值；綁定任務的總指揮仍固定用 high。不設定時行為不變。
- 面板太矮時的提示改為「視窗太矮：再多 N 列才顯示清單」（放不下時「太矮，少 N 列」）；有本視窗按鈕但讀不到任務資料夾時，session 清單放不下一張卡也顯示同一提示，只留分頁與按鈕，不再讓方向鍵移動看不見的選取。
- 任務面板：第一列往上不再先落在看不見的兩個停靠點（t／g 熱鍵按鈕）；它們移到面板最後，t／g 照常可用。
- 任務面板：選中最後一張卡後用滾輪往上捲，下一次輪詢不再把窗口拉回底部；滾輪捲動後輪詢不移動窗口，選取再移動才重新跟隨。
- 未綁任務的面板遇到 `console.mjs focus` 單次失敗不再整個清空：保留最後一次的面板並在底部操作列提示「~ 資料 N 分前」（不滿 1 分鐘寫「更新失敗，保留上次資料」），連續失敗 3 次才清空，任何一次成功即歸零。
- 魔改版（`fork`）外觀現在遵守 `config.json` 的 `motion: false`：所有動畫（待授權呼吸、待回答交替、新到閃爍、進度滑動、handoff 撰寫中）一併停止；README 與 FORK.md 的說明及外觀範例同步（範例改為預設的 `fork`）。
- 本 session 還有外派（dispatch.sh）在跑時，自動交棒（手動、context、快取三種觸發；Orca 與 herdr）與訪談轉執行都不啟動接手 session：不認領、不開新分頁、不關舊分頁，印出逐筆外派清單，外派結束後同一個觸發再停一次即照常交棒。查詢結果無法確認也擋下；不因 `waitForBackground` 的延後次數或時間放行。watcher 的快取交棒遇到外派先暫緩並每輪重查，外派結束才送出一次。需設定 `dispatchRuntime`（或環境變數 `AUTO_HANDOFF_DISPATCH_RUNTIME`），或預設路徑 `~/Documents/GitHub/claude-personal/scripts/lib/dispatch_runtime.py` 存在；都沒有時行為與以前完全相同。
- 正本任務的初次與復原交棒改在來源保護程序真正關 pane 前查外派；仍存活或無法確認時保留來源及交接旗標。訪談轉執行先核對宿主目前 session 與歷史身分，不一致即拒絕；宿主不回報身分（Orca）時改用歷史記錄，歷史也沒有才拒絕。外派完成通知造成停止時間改變時，watcher 保留同 session 的暫緩交棒，清空後只送一次；使用者回覆或 session 更換才清除。既有不明啟動保留旗標並提示核對；可證明尚未呼叫建立的失敗才移除旗標並明說未啟動。
- Orca 已呼叫宿主建立但未取得 handle 時，明確回報啟動結果不明並保留交接旗標；只有建立前即被拒絕才移除旗標。補驗宿主 session 身分缺失時不查外派、不建旗標，以及含單引號路徑的復原指令可直接執行。
- Focus 輪詢共用同次終端快照；階段資料在設定目錄快取最多 30 秒，HEAD 或工作樹自身的 index 時間變更立即失效。未追蹤、未暫存檔案及遠端追蹤 ref 的變化（例如 push）最晚於快取到期後更新。
- 同步唯讀 git 與 herdr 呼叫加入 10 秒逾時；worktree 建立／移除與 branch 刪除統一使用 120 秒，避免套用讀取期限。投遞前仍重新核實 session 與操作權限。
- 階段快取要求 rev-list 與 status 成功；缺少 upstream、origin/HEAD 或本機 base 的正常探測結果仍可快取。任何 git 逾時或訊號中止都不保存，下次輪詢重新計算。

## 1.2.0

- Switching tabs right after `0` opens the side panel no longer leaves the highlight on a card number; it lands on the selected card's name.
- Removed the `狀態` command: typing it now goes to the conversation like any other text, and the side panel opens only from the band's `0`. On Claude Code 2.1.295 and later a dropped prompt stays in the input box, which kept the panel from taking the keys.
- Removed the reply-habit memory: the reply list no longer has a 你通常會回 column, nothing asks to remember a habit any more, and `memory.mjs` with its replay, remember and decline commands is gone. The scripts no longer read or write `~/.worktree-console/memory.md`; an existing file is left as it is.
- `0` opens the side panel at any terminal width; it no longer waits undrawn below 144 columns.
- `config.json` is read only in the console's own tab, so another tab never toasts about it, and a file that is not valid JSON now toasts once instead of silently falling back to the defaults.
- ✨ on a queued name now counts as two columns when the band lays out its keys.
- `neutral-light`, `gruvbox` and `light` borders now reach at least 3:1 contrast against their panel backgrounds; gruvbox's selected frame uses `#fbf1c7` so it differs from its secondary text.
- Added optional `neutral-light`, `dracula`, `gruvbox`, and `light` themes through `config.json`; the classic appearance ignores the theme.
- Named themes now paint their own side-panel backgrounds, including card spacing and unused rows; neutral and classic continue to follow Claude Code. Dracula borders use `#9aa1c2` to remain visible on `#282a36`. Ink border cells and Claude Code's own frame retain the host background.
- The refined focus-band reply count uses the theme's dim text color, while its trailing rule retains the border color; neutral colors remain unchanged.
- The focus panel now defaults to a refined appearance with compact status icons, terminal-native neutral colors, responsive stage labels, and optional animation. Configure `appearance`, `theme: neutral`, and `motion` in `config.json`; choose `appearance: classic` to keep the original look and shortcuts.
- Fixed refined focus-band hidden queue counts and question-height budgeting; narrow card headers no longer reserve unused trailing spaces.
- Corrected narrow-card header regression fixtures and drawn-tree lookup so both normal and archived cards are checked for complete names and full-row width at 46 and 36 columns.
- Only the primary question alternates ◆/◇ every 900ms. Every visible authorization ◆ breathes together (1.2 seconds blocked, 0.6 seconds dim), while its label and focus-band rail retain the blocked color. Rendering updates only when the visible animation frame changes; working sessions and errors remain static.
- Refined cards show the stage as a grey tag at the right of the header from 46 columns up, and first in the bottom row below that; 未開工 is omitted. Every status has its own colour: 已回覆 gets bright cyan, 待授權 moves to bright magenta for contrast, 異常 to bright red. Hierarchy by subtraction: the focus band's session name is the one bold lead; status labels, repo rules, counts and the footer stay regular or grey, and only a leading count in a summary (`1 未核對`) lifts to the foreground. The band's name is plain text now; `9: 顯示問題` prints the question. Classic keeps its look, but switching tabs and choosing cards change in both appearances: a tab key (pressed again too) puts the selection and keyboard focus on that tab's first card, ↓ then moves one card from there, and `0` reopens the panel on 待回覆 with the band's question selected.
- 修正 refined 窄版分頁列：不足 46 欄時僅縮短未選分頁為快捷鍵與計數，所選分頁保留完整名稱與計數，底線同步對齊；維持單行以防計數覆畫首卡標頭。46 欄以上維持完整標籤；classic 沒有這條分頁底線，分頁列照舊。回歸測試直接檢查隔離 tmux 中的真實終端畫面，不再以元件樹模擬裁切。

## 1.1.0

- Focus pane cards keep only one line for the question: grey, never bold even when chosen, cut with `…` when too long, and no options. The repo / ticket line at the bottom is a darker grey.
- A pushed session that stops and waits on you stays in 待回覆 instead of dropping off the band, the pane and the board list. The stage 已 push is renamed 已推送.
- `console.mjs prune` lists merged branches and worktrees, and deletes them only with `--apply`.
- Handoff: a session is told its context usage once each time it crosses 30/50/70% (off until `context-notice.mjs enable`).

## 1.0.0

- First standalone release. worktree-console, the handoff skill, the auto-handoff, console-log and focus band hooks, and the focus-show mod moved here from agent-skills.
- The console reads a prompt file when it loads: the near-empty built-in `references/prompt.md`, or your own `~/.config/worktree-console/prompt.md`. Its `## 中控台` section holds extra console rules.
- Kickoff interview: when your prompt has a `## 需求訪談` section, every ticket starts with an interview (goal, acceptance criteria, non-goals) before any coding, then the goal goes to a fresh session. No other plugin is needed. `templates/prompt.md` is a ready-to-copy example; the README lists the format the console relies on.
- herdr: new tabs go to the workspace named after the repo (lowest number when several share the name), or a new one; `console.mjs move` moves a stopped session to another workspace and keeps its conversation and ticket.
- Branch naming rules now ship inside the plugin (`references/branch-naming.md`).
