# 四隊球員的 Blender 模型

遊戲沿用頭部、髮型、手部骨架與動作資料。31 人的身體、球衣及裝備共用基礎拓撲，每人有自己的一組頂點資料。Blender 的集合依球隊和球衣號碼排列，每人三個獨立物件。頭部、手掌、印字和動作由遊戲組合。

在儲存庫根目錄執行以下指令，可由基礎網格和各人裁片設定重新生成工作檔。這一步也會重寫 `assets/court-kit.json` 中的體型資料。要保留既有的手動雕刻請改用下方的烘焙指令。

```sh
node dev/roster.mjs > /tmp/roster.json
blender -b -t 2 -P dev/league.py -- /tmp/roster.json /tmp/League.blend
```

編輯工作檔時保留頂點數量、順序與物件名稱。編輯完成後存檔，使用以下指令將工作檔的頂點差值寫回遊戲。每軸以 0.25 毫米為單位，超出有號 8 位元的範圍會停止匯出。

```sh
blender -b /tmp/League.blend -t 2 -P dev/league.py -- /tmp/roster.json /tmp/League.blend bake
```

`export07.py` 僅用於從原始方小羽工作檔重建基礎網格。執行後要再生成或烘焙全隊資料才能啟動遊戲。

## 測試

- `node dev/kit.mjs` 檢查球衣分層、細節層次和回放資料。
- `node dev/roster-test.mjs` 檢查球員體型、個人動作、四隊防守站位、兩種整理衣物動作與發球時的中斷，並測量緊急救球。
- `node dev/ink7.mjs` 在同一場模擬比賽檢查七號的低手接球、舉球、扣球與魚躍。
- `N=6 FPS=120 node dev/contacts.mjs` 分開量測判定球心和畫面觸球位置。測量使用碰撞體，仍須另外檢查衣料與手的實際外觀。
- `node dev/portraits.mjs` 檢查出場、拍貼與得分演出。手勢卡的逐格檢查指令見 GAPS.md 第三節。
- 啟動開發伺服器後執行 `FILM=/tmp/league node dev/court-league.mjs iron:904 bolt:4 crown:3 iron:304`，以鍵盤事件操作原遊戲並存下觸球和死球畫面。可用 `COURT_URL` 指定帶有 `?dev=1` 的測試網址。

## 肩線與袖窿

本版調整了上臂、腋下及領側的網格，須使用新版基礎網格生成的工作檔。球衣和腋下按距離逐漸跟隨同側肩關節，領口中央仍跟著胸廓。球場模型的第 40、41 號矩陣保留胸廓方向，只跟隨肩關節位移。不要把袖窿權重直接綁在上臂上，否則扣球時布料會跟著上臂扭轉。抬肩修正只在繪製時套用，到手肘處減為零。

執行 `node dev/athlete.mjs` 檢查 31 人抬臂時的肩、肘、腕接點與 7 號短髮的擺幅。`node dev/kit.mjs` 另檢查高低細節模型的衣片、綁定和回放。
