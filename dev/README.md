# 開發筆記

這個儲存庫的根目錄就是遊戲本體；`tools/` 和 `dev/` 是從工作資料夾 `/home/claude/volley` 複製過來的，裡面的程式多半寫死了那個路徑。
要在新的環境繼續做：

```bash
git clone https://github.com/Gajuioredvmn/zero-second-spike /home/claude/zero-second-spike
mkdir -p /home/claude/volley && cd /home/claude/volley
ln -s /home/claude/zero-second-spike game      # 遊戲本體
ln -s /home/claude/zero-second-spike/tools tools
ln -s /home/claude/zero-second-spike/dev dev
npm i three@0.170 playwright                    # 測試用
node dev/server.mjs /home/claude/volley 8123    # 然後開 http://localhost:8123/game/index.html?dev=1
```

`dev/hand/` 和 `dev/extra/` 裡的程式當初分別放在 `/tmp/hand/` 和 `/tmp/` 執行，彼此用這兩個路徑互相引用。要用之前先複製過去：

```bash
mkdir -p /tmp/hand /tmp/mv && cp dev/hand/* /tmp/hand/ && cp dev/extra/* /tmp/ && cp dev/extra/sticks.py dev/extra/firsts.py /tmp/mv/
```

動作的工具（`tools/mbake.py`、`tools/motion.py`、`tools/mview.py`）不依賴上面的路徑，在儲存庫裡直接跑就可以：`python3 tools/motion.py` 會讀 `meshy/swift/*.bvh`、寫出 `assets/motion.json`（需要 numpy；`mview.py` 另外需要 opencv-python）。

## 生涯、加點與回看

在遊戲根目錄執行。下方的瀏覽器測試使用本機伺服器，網址路徑為 `/game/index.html`，PORT 預設 8123。

```bash
node dev/roster-cuts.mjs
node dev/match-attributes.mjs
node dev/trial.mjs iron W
node dev/tryout.mjs iron W
SAME=1 node dev/tryout.mjs iron W
N=75 node dev/pointbook.mjs
node dev/endings.mjs iron W
HOLD=1 TOUCH=1 SHOTS=1 node dev/play.mjs dev/extra/trial.js 390 844
HOLD=1 TOUCH=1 CANCEL=1 SHOTS=1 node dev/play.mjs dev/extra/tryout.js 320 568
HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/story-replay.js 320 568
```

`trial.mjs` 測七項能力的點數、落點、硬地、沙地及存檔隔離。`tryout.mjs` 檢查同一套骨架的兩段動作，`SAME=1` 保持能力相同，排除隨機姿勢造成的假差異。`pointbook.mjs` 以相同種子比較啟用、關閉記錄時的比分和落點。動作試算和賽後回看都不能寫進生涯存檔。

## 在手機上檢查動作

從本機伺服器或 GitHub Pages 開啟 [4 號發球站姿對照](stance.html) 或 [逐格查看動作](kit.html?shot=stand&player=ace&lines=1)。拖曳可繞著選手看，雙指可縮放。開啟碰撞線看角度及球面間距，量法見[關節與動作幅度](joint-limits.md)。

* [網前回合](kit.html?shot=stuff&lines=1)用固定的比賽輸入讓引擎重新演算。以 `shot=stuff`、`touch`、`side`、`low`、`miss` 切換攔下、擦手、打手側彈、低球與漏過。面板可定位扣球、離手及落地。漏過時改追後排，按「撲救」可核對 4 號前臂或手掌與球面的距離。實際玩到的不同回合不一定會得到相同結果。
* [球員動作](kit.html?shot=dive&player=lefty&lines=1)用固定練習情境單獨檢視每位球員。以 `player` 指定球員代號，`shot` 可填 `stand`、`serve`、`receive`、`dive`、`set`、`spike`、`tip` 或 [`block`](kit.html?shot=block&player=quick&wide=1)。個人攔網使用依身高和起跳高度安排的練習球，不影響比賽中的自由球員限制。切換動作後可直接分享網址。
* [失誤反應與回合](react.html?shot=loss&player=ace&n=7)支援 77 位固定球員與自創球員。選角色、原因和動作編號後可拖時間軸。三個球路來自同場模擬的錄影，依序選 `shot=rush`、`clash` 或 `help`。
  * `node dev/transitions.mjs` 測雙方爭球、單方沒跳、六人制和三人制銜接。`N=60 FPS=60` 可加長。
  * `node dev/mistakes.mjs` 測失分歸因、隊友、跨場抽取及動作差異。`HZ=30 node dev/loss-motion.mjs` 量混合後的實際關節和手腕軌跡。
  * `node dev/react-view.mjs http://localhost:8281/game/` 與 `node dev/loss-album.mjs http://localhost:8281/game/` 測直式動作室及遊戲內圖鑑。
* [鐵壁 8 號扣球收勢](kit.html?shot=spike&player=i_cannon&after=20&side=-90)停在擊球後第 20 幀。`after` 以每秒 60 幀計算，負數代表觸球前。`side` 是相對軀幹正面的初始角度，從右手側看用 `-90`，從左手側看用 `90`。逐幀時鏡頭跟隨位置，角度由玩家控制。暫停後換球員會保留相對幀數。
  * 用 `FULL=1 node dev/kit-view.mjs` 測所有聯賽球員的觸球與收勢。第 18 至 22 幀從左右側與慣用手斜側檢查近、遠景下緣曲線。用 `node dev/armholes.mjs` 檢查袖口與拼接處，用 `node dev/kit-link.mjs http://localhost:8123/game/` 測直式逐幀連結及換人。

* [扣球全身慢放](kit.html?shot=spike&player=i_cannon&wide=1&play=1)與[左手輕吊](kit.html?shot=tip&player=lefty&wide=1&play=1)從助跑播到回穩。點選起跳、觸球、落地、緩衝、下沉、回彈或回穩即可暫停定位。緩衝取落地後骨盆最低的一幀，下沉與回彈取球衣相對軀幹的最低點和隨後的高點。兩種最低點有時會在同一幀。暫停時可分享網址，例如[馬若晨落地](kit.html?shot=spike&player=i_cannon&wide=1&after=41)。換球員會保留相對幀數，換動作回到觸球幀。
  * 全隊逐幀測試同時檢查球是否穿地、手肘和手腕是否跳動，以及緩衝後是否重複下蹲。用 `node dev/attack-steps.mjs --all` 檢查助跑與空中換球銜接。

* [跳躍與落地對照](support.html)可逐幀檢查球衣。[雙臂上舉](support.html?frame=54&angle=45)會從斜側顯示第 54 幀。可加 `player` 切換球員。橫滑球員改變視角。切換支撐或尺寸會保留同一幀，點「下沉」或「回彈」會重新定位到該設定的轉折點。數值來自同一個布面頂點，扣除了骨架平移與轉動。
  * 用 `node dev/jersey-response.mjs` 測單次減速、持續上下移動和接觸回復。兩段參考動作的週期約為 0.56 秒與 0.455 秒，依肩頸和前片的格紋追蹤估計相對位移的延遲。測試用正弦輸入檢查時序，振幅採遊戲內設定。
  * 用 `FULL=1 node dev/kit-support.mjs` 檢查各模型的三段尺寸與支撐，包含落地後的第一、二次回彈和收斂。用 `node dev/landing-check.mjs http://localhost:8123/game/dev/support.html` 檢查直式頁面與回放。

## 生涯與造型

純數值測試可以直接在專案根目錄跑。觸控測試請先開本機伺服器，使用 `PORT` 指定連接埠，並讓 `/game/` 指向專案根目錄。截圖會寫入系統暫存目錄。

| 指令 | 用途 |
|---|---|
| `node dev/appearance.mjs` | 匯入外觀種子、五官組合與舊版存檔 |
| `node dev/shorts.mjs` | 檢查腰帶、褲口、左右受力與不同幀率下的落地回彈 |
| `node dev/fashion.mjs` | 上下身款式、收藏和穿搭存取、外出與上場切換 |
| `node dev/season.mjs gale S 211` | 從第一輪跑過季末頒獎、轉隊、續約和重新讀檔 |
| `HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/atelier.js 390 844` | 直式創角、簽約、保存與復原 |
| `HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/wardrobe.js 390 844` | 試穿、轉身、跑跳、暫停與摘帽 |
| `node dev/street-load.mjs` | 街景分幀載入、優先順序、重複進入、失敗重試和離場清理 |
| `node dev/gait.mjs` | 量測起步、擺臂、前傾、跑動、停下、鞋底接地，檢查單人移動與集合。加 `ALL=1` 跑完整名單 |
| `STREET_ARMS=1 node dev/gait.mjs` | 逐人檢查城鎮擺臂、手掌與手指對衣褲的接觸，輪流套用 32 種版型 |
| `HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/street.js 390 844` | 直式街景、單人探索、轉身及停步膝角 |
| `HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/reunion.js 390 844` | 進城、劇情集合、約戰換人與取消後驗證場上人數和隊伍名單 |
| `HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/footways.js 390 844` | 路人會車、四區路障開關、車輛與街具的鏡頭遮擋、路面高度、六種更新頻率下的 210 段導引 |
| `HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/city-map.js 390 844` | 各章城鎮地圖的點按、導引與目的地 |
| `HOLD=1 TOUCH=1 node dev/play.mjs dev/extra/career-season.js 390 844` | 職業賽載入重試、替補上場、結算與採訪 |

## 常用檢查

| 指令 | 用途 |
|---|---|
| `node dev/idle.mjs` | 檢查全隊等待發球的姿勢，以及舉球員左右回位、轉身時雙肘和手腕的速度（30、60 幀） |
| `FULL=1 node dev/serve-stance.mjs` | 59 位球員分別從兩邊走到發球線，檢查收步、站定屈膝、踩地、換人和按下發球的第一步 |
| `FULL=1 node dev/service-habits.mjs` | 檢查四人的轉球握法、兩側拍球和跳發、飄球中斷拍球時的球速、手腕與球掌間距 |
| `node dev/block-flight.mjs` | 攻擊和攔網同幀時保留兩次接觸，從 15 到 240 Hz 檢查球離手後的接軌與倒帶 |
| `node dev/block-contact.mjs` | 檢查攔網高度、橫向可及範圍、雙人攔網間隙、擦手和漏過後的接球 |
| `WRISTS=1 JOINTS=1 EIGHT=1 ALL=1 BLOCKS=1 CHARGE=auto MAX_GAP_MM=2 FPS=30 N=7 node dev/contacts.mjs` | 對戰七支球隊，逐幀量腕角和觸球距離。加入 `BENCH=1` 可檢查替補上場 |
| `FULL=1 node dev/kit-view.mjs` | 檢查手機動作頁全部球員的逐格播放、碰撞線和四種網前回合 |
| `node dev/smoke.mjs` | 整場比賽跑過一遍，看有沒有錯誤 |
| `node dev/play.mjs <腳本.js> 412 915` | 用無頭瀏覽器開遊戲、停住時鐘，跑一段腳本拍照 |
| `node dev/play.mjs dev/extra/titlehand.js 412 915` | 標題畫面每個鏡頭＋手部特寫 |
| `node dev/hand/pen.mjs 0.8` | 37 種手型在真實網格上量手指、拇指、手掌有沒有互相穿過（單位 mm） |
| `bash dev/extra/run_h.sh dev/extra/fingercheck.js` | 383 張手勢卡：手指對頭、身體、腿、另一隻手臂、另一隻手有沒有穿過（只算持續 0.1 秒以上的） |
| `bash dev/extra/run_h.sh dev/extra/jerseycheck.js` | 同一批手勢卡：手有沒有陷進實際的球衣網格 |
| `bash dev/extra/run_h.sh dev/extra/armcross.js` | 同一批手勢卡：前臂有沒有互相穿過 |
| `bash dev/extra/run_h.sh dev/extra/flips.js` | 同一批手勢卡：手腕、手肘有沒有顫動 |
| `LIST="球員|卡片|時間" bash dev/extra/run_h.sh dev/extra/cardshot2.js` | 把某張手勢卡停在某個時間，從四個方向拍手 |
| `node dev/hand/clasp2.mjs 23 3 warm` | 重新解救球的握法（結果用 `dev/hand/clasp_emit.mjs` 寫進 `js/signs.js`） |
| `python3 tools/mview.py assets/motion.json - spike@0.1` | 把一段動作畫成火柴人看 |
| `node dev/hand/solve2.mjs fist,rock` | 重新解會碰在一起的手型 |
| `python3 tools/motion.py` | 把動作來源檔烘成 `assets/motion.json` |

## 手機上的幀率

網址加 `?fps=1`，開賽後可在暫停鍵下方查看滾動平均。暫停選單會保留按下前最多三秒的平均幀率和超過 25 毫秒的次數，繼續時重新取樣。數值來自瀏覽器的 `requestAnimationFrame` 回呼間隔，包含繪製變慢時的等待時間。它無法保證每一格都已送到顯示面板。用開發模式逐格匯出影片也無法量出手機的實際效能。

連續掉幀才逐步減輕負擔，先降低觀眾席的取樣，再降整體繪圖解析度。變更時避開待按的擊球提示，恢復畫質會等到畫面穩定且球已落地。執行 `node dev/frame-pace.mjs` 可測量取樣視窗、間歇卡頓、暫停及畫質恢復。別用調快比賽、減少動作更新或跳過按鍵判定來補回幀率。

## 各種模式在哪個檔案

| 檔案 | 內容 |
|---|---|
| `js/squad.js` | `Squad`（誰先發、誰輪轉到哪、當天狀態）、`Board`（戰術板，先發頁和暫停頁共用）、`card()`（球員小卡） |
| `js/huddle.js` | 暫停：圍過去 → 教練說話 → 換人 → 手疊手 → 回場上 |
| `js/league.js` | 賽程 `PLAN`、積分、疲勞、冠軍戰、聯賽頁 |
| `js/stories.js`、`js/comic.js` | 四格漫畫的內容、怎麼畫 |
| `js/snap.js` | 把擺好姿勢的人物拍成一張圖（漫畫、海報、練習場、冠軍合照都用它） |
| `js/drill.js` | 三個練習：出球、計分、獎牌 |
| `js/album.js` | 貼紙、球員頁、自動照片、漫畫重看、獎盃 |
| `js/faces.js`、`assets/faces.webp` | 31 張小頭像（`python3 tools/faces.py` 重做） |

存檔在 `localStorage` 的 `zerospike`，照片在 `zerospike.ph`（最多 24 張，放不下就丟掉最舊的）。

## 骨架

0 hips、1 spine、2 chest、3 upper、4 neck、5 head、6–12 左鎖骨到左手（9 手掌、10/11 手指收合、12 拇指根）、13–19 右邊、20–27 雙腿、28 起頭髮、48/49 前臂中段。
左邊是本地 +x。我方在 z>0，球網在 z=0。

## 手不穿模

`js/figure.js` 每一格做三件事（都在 `clearArms()` 裡）：

1. 手臂和指尖推到頭、球衣、大腿的外面（`clearHead()`、`outOf()`，用 `swing()` 轉肩或轉肘）。
2. `handsApart()`：把每隻手看成 20 段圓柱（每根手指三段、拇指三段、手掌四段、手腕一段），算出兩隻手各要移多少，才不會互相穿過、不會穿進另一隻手臂、球衣或自己的腿；交叉的前臂一前一後，不互穿；已經貼著身體的那隻手不再讓，由另一隻手讓。交叉或交握的手指先整隻手一起找一個方向讓開，再一對一對處理。
3. 算出來的位移「讓開快、回來慢」地套用，再用 `shift()`（兩節手臂的反向運動）把手腕移過去，手掌朝向不變。

救球時兩手是刻意交握的（`joined > 0.3`），這時跳過第 2、3 步，握法由 `js/anim.js` 的 `clasp()` 直接擺好。

## 手

`js/hand.js`：手在靜止姿勢下定義（掌心朝下、手指朝 +x、拇指朝 +z），右手是鏡像。每根手指三個關節在頂點著色器裡彎，`js/signs.js` 的 `HANDS` 是每個手型的角度（度）。
