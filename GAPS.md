# 交接清單（給 GPT）

## 0. 分工（使用者 2026-12-24 決定）

| 誰 | 做什麼 |
|---|---|
| **GPT** | 只做**畫面**和**動作**的補強：第 2 節（動作）、第 3 節（手與穿模）、第 4 節（畫面） |
| **Claude** | 其他全部：聲音、規則、操作、對手 AI、存檔、選單流程、聯賽、排先發、暫停與換人、練習場、圖鑑與相簿、四格漫畫的故事、對手重扣把接球的人往後推 |

### 0-1 哪些檔案歸誰動

| 歸 GPT | 歸 Claude（請不要改） |
|---|---|
| `assets/motion.json`、`meshy/swift/`、`tools/motion.py`、`tools/mbake.py`、`tools/mview.py` | `js/main.js`、`js/sim.js`、`js/brain.js`、`js/bond.js`、`js/config.js`、`js/audio.js` |
| 人物：`js/anim.js`、`js/figure.js`、`js/hand.js`、`js/signs.js`、`js/ways.js`、`js/face.js`、`js/mimic.js`、`js/looks.js`、`js/locks.js`、`js/joy.js`、`js/own.js`、`js/team.js` | `index.html`（介面的版面和樣式都在裡面） |
| 場館：`js/arena.js`、`js/stands.js`、`js/props.js`、`js/staff.js`、`js/mascot.js`、`js/referee.js` | `assets/snd/`、`tools/audio/` |
| 鏡頭與特效：`js/camera.js`、`js/film.js`、`js/fx.js`、`js/smash.js`、`js/arts.js`、`js/drama.js`、`js/focus.js`、`js/replay.js`、`js/title.js` | 6.0 新增的：`js/squad.js`（先發名單、戰術板）、`js/huddle.js`（暫停）、`js/league.js`（聯賽）、`js/stories.js`（漫畫的故事內容；`js/comic.js` 的播放畫面、鏡頭和燈光從 6.2 起歸 GPT）、`js/drill.js`（練習場）、`js/album.js`（圖鑑與相簿）、`js/faces.js`＋`assets/faces.webp`（31 張小頭像）、`js/snap.js`（把人物拍成圖）、`js/skid.js` |

如果一定要在 Claude 的檔案裡接一行（例如在 `js/main.js` 呼叫新的特效），請單獨做成一個 commit，並在 commit 訊息寫清楚改了哪一行、為什麼。

### 0-2 兩邊同時改，怎麼不互相蓋掉

1. 開工前先 `git pull`，推之前再 `git pull --rebase` 一次。不要 `push --force`。
2. **不要重新排版，也不要跑任何格式化工具。** 這些檔案的行很長，重新排版會讓兩邊的修改無法合併。只改需要改的地方。
3. 不要改檔名、不要搬移檔案、不要把函式改名（`js/main.js` 會呼叫它們）。
   如果新增了 `js/` 檔案，跑一次 `python3 tools/mods.py .`（在儲存庫根目錄），它會把檔名加進 `index.html` 最下面的清單，載入時才會先確認那個檔案是最新的。
4. 一個 commit 只做一件事，訊息用中文寫清楚。
5. 合併進 `main` 之後，公開網址 https://gajuioredvmn.github.io/zero-second-spike/ 會自動更新，所以推上 `main` 之前一定要先通過第 7 節的檢查。

### 0-3 不能違反的規則

這些是使用者已經講定的：

1. **沒講定的不要自己決定。** 不要自己加新的系統、模式、角色或介面。要補強哪個畫面、改成什麼樣子，不確定就先問使用者。
2. **球員設定**：企業女子排球聯賽的成年球員（23–29 歲）、運動員體型、穿球衣。依球員體型呈現球衣支撐下的自然重力反應（這一項由 GPT 負責，範圍是 `js/looks.js` 的 `chestDepth` 和 `js/figure.js` 的 `updateFit()`；Claude 不做也不維護，claude.ai 的遊玩連結沒有放這一項），不做任何性暗示，鏡頭不刻意拍臀部和短褲。「青春氣息」只用活潑、健康的小動作表現。隊友之間是默契，不是和玩家的戀愛。球員、隊伍、招式都是原創，不要模仿現有作品的角色或招式名。
3. **穿模是大忌**：身體、手指、頭髮、球衣互相穿過都不行；碰到可以，穿過不行。
4. **手和手腕不能折成 90 度。**
5. **畫面裡的東西要擺得合理、像真的。**
6. **不要套版**，要活潑有趣。
7. **動作來源只能用 Meshy 的 Text to Motion「Motion Swift」**：
   - 「Motion Prime」生成的動作不能用在歐盟、英國、南韓發行的產品。
   - Meshy「動畫庫」的動作和自動綁骨，只授權給 Meshy 生成的角色；這個遊戲的球員是自己建的模型，所以不能用。
   - 這個儲存庫裡現在**沒有**上面兩種來源的資料，請不要再放進來。
8. **花 Meshy 點數前要先得到使用者同意。** 已核准並使用兩批 Motion Swift，共 40 + 27 次，每次 3 點，合計 201 點。
9. 對使用者一律用**繁體中文**說明。

## 1. 現在的狀態

### 1-000 9.0 改了什麼（2027-01-01，Claude）

**遊戲只剩故事模式。開工前先看這一段，後面和這裡不一樣的，以這裡為準。**

- **`js/career.js`**：自創球員（代號 `me`）和加入球隊。加入哪一隊，那一隊的資料就和 `gale` 對調，所以程式裡 `gale` 永遠是「我們這一隊」。每隊一份的表要用 `byTeam()` 包起來；要知道原本是哪一隊用 `was(id)`（都在 `js/config.js`）。
- **用球員代號查的表**，檔案最後要加 `kin(表名)`，自創球員和街頭球員才查得到。
- **`js/creator.js`**：創造球員和選球隊的頁面。**`js/home.js`**：開始畫面。`js/title.js` 不用了。
- **小鎮的鏡頭**在 `js/walk.js` 的 `lens()`：跟在背後，會避開牆（`Town.reach()`，牆要標成高的）。
- **小鎮的光**在 `js/ground.js`：`Sunlight` 用兩張圖算陽光和環境陰影，走遠了才重畫。材質用 `Solid.as('wall' | 'tile' | 'siding' | 'wood' | 'metal' | 'stone')`，玻璃用 `pane()`，樹葉用 `leafs()`。
- **`js/folk.js`**：路人，最多同時三個。
- **體力**：`js/sim.js` 的 `breathe()` 和 `able()`，`p.sta` 是 0 到 1；比賽外存在 `save.d.saga.sta`。
- 自創球員沒有 `chestDepth`；`js/figure.js` 只加了 `armPad`（手臂離球衣遠一點），其他沒動。

### 1-00 8.0 加了什麼（2026-12-31，Claude）

**8.0 加了故事模式：可以走動的小鎮、街頭三對三、七章主線。比賽本身的規則和操作沒有變。**

| 檔案 | 內容 |
|---|---|
| `js/town.js` | 小鎮：九個地方的建築、道路、球場、樹、招牌，碰撞（`Town.clear(p, r)`），還沒開放的地方的圍欄（`open(list)`） |
| `js/ground.js` | 小鎮用的材質（`townMat`，擋在鏡頭和主角中間的東西會變成網點）、畫出來的地面 `Ground`、招牌 `Signs`、天空和水 |
| `js/walk.js` | 走路、兩位隊友跟著走、站在路上的人、會追人的對手、對話和對話的鏡頭、頭上的記號和方向箭頭。人物、動作和手勢都是用比賽那一套 |
| `js/saga.js` | 內容：七章的對手和台詞、隊友聊天、公司的事、情報、每一隊出現的位置和目標 |
| `js/tale.js` | 流程：誰今天在哪裡、碰到人會發生什麼、獎勵、名次賽、地圖頁、隊伍手冊。進度存在 `save.d.saga` |
| `js/street.js` | 三對三的規則和七種目標，蓋在 `Match` 上（和 `js/drill.js` 一樣的做法），每隊另外三個位置是看不到的空位 |
| `js/streetarena.js` | 三對三的場地：直接用小鎮當背景 |
| `js/streetfolk.js`、`assets/faces2.webp` | 六支街頭球隊共十八個人（都是成年人），外表、球衣、招牌動作 |
| `js/main.js` | `Game` 多了 `o.street`、`o.scout`、`o.saga`；`openTown()`、`startStreet()`、`endStreet()` |
| `js/growth.js`、`js/locker.js` | 每個人最多 12 級，點數不夠全學；更衣室可以重練。舊存檔點數超過的會自動全部還回來，並且在鎮上告訴玩家 |
| `js/home.js` | 開始畫面的布條改成「小鎮故事」，聯賽移到左邊的選單 |

這些檔案都歸 Claude。`looks.js`、`figure.js` 和場館這一版都沒有改；`js/anim.js`、`js/ways.js` 只多了一個 `export`。

- 新加的介面用字要在字型裡：`assets/vb.woff2` 只有遊戲用到的字，而且 Dela Gothic One 沒有「說、腳、夠、拖」這些字，大標題請避開。
- 小鎮的檢查（瀏覽器裡 `dev.world` 是小鎮，`dev.tale` 是流程）：

| 指令 | 檢查什麼 | 通過的樣子 |
|---|---|---|
| `node dev/bot/street.mjs 12 easy st_shop` | 三對三每一種目標的難度和時間 | 輕鬆難度下，新手第一隊先得 3 分大約贏一半以上 |
| `FROM=0 CH=1 SIDE=1 node dev/play.mjs dev/extra/town-story.js 412 915` | 自己把第一章玩完（`FROM` 是從第幾章開始，0–6） | `S.ch` 加一，沒有 `ERR` |
| `node dev/play.mjs dev/extra/town-reach.js 412 915` | 每個人、每個門走不走得到，沒開放的地方進不進得去，有沒有人站在牆裡 | `bad` 是空的 |

- 9.0 已修好：走路停下來的那一瞬間，手臂往下放時偶爾會擦進球衣側邊 2–6 公分，幾格就過去（每一萬格約二十多格），小鎮的鏡頭很遠看不太出來。`js/figure.js` 的 `clearChest()` 抓不到這種情況。
- 還沒做：真的手機上沒有測過。電腦上量，小鎮每一格的計算大約是比賽的一半，三角形數差不多。

### 1-0 7.0 改了什麼（2026-12-31，Claude）

**7.0 換掉了操作和很多畫面。開工前先看這一段，後面 6.x 的說明如果和這裡不一樣，以這裡為準。**

- **操作改成一根手指點一下**：`js/onehand.js`（規則，掛在 `Match` 上）和 `js/touch.js`（按鈕和旁邊的字）。以前的紅藍金圈、`dev.press()`、節拍按法都不用了。測試改用 `dev/bot/` 的模擬玩家（`uibot.mjs`）。
- **即時出手**：球要等按下去才會出手。搆得到的時間由球落下的速度和她的起跳高度算出來（`deadline()`），過了就是失誤。
- **助跑由慢到快**：`js/sim.js` 的 `movePlayer()`，最後一步最快。
- **修好一個 7.0 開發中的錯誤**：`onehand.js` 的 `turn()` 曾經蓋掉 `Match.turn()`，讓所有人都不會轉身，現在改名 `slide()`。`onehand.js` 裡的函式名稱請不要和 `sim.js` 重複。
- **升級系統**：`js/growth.js`（經驗、三條路線、招式、搭檔、設施，存在 `save.d.rpg`）、`js/locker.js`（更衣室頁面、結算畫面的經驗條）。招式的規則在 `js/sim.js`、`js/onehand.js` 的 `command()`、`offers()`、`play2()`、`shotAt()`。
- **過場重做**：`js/cinema.js` 取代 `js/comic.js` 原本的播放畫面（`comic.js` 只剩下畫單張圖和合照）。內容在 `js/stories.js`：九篇故事加十個隊友事件。每篇標明要演哪一球（`act`），播放時用比賽引擎重演那一球。
- **比賽鏡頭**：`js/heat.js` 是得分那一球的鏡頭（正面、地板、追球）和攔網封殺的鏡頭，接在 `js/camera.js` 的 `this.heat`。只在球已經確定落地時才接手，不會擋住玩家要按的時候。
- **介面**：`ui.css` 是新的頁面樣式，`js/home.js` 是開始畫面（球網上的布條是下一場聯賽，球場六個位置是六個選單）。`index.html` 裡原本的比賽介面樣式沒有動。
- 人物和場館的檔案（`looks.js`、`figure.js`、`anim.js`、`arena.js` 等）這一版都沒有改。`js/camera.js`、`js/smash.js`、`js/title.js` 有小改動。

檔案分工加上這些：`js/onehand.js`、`js/touch.js`、`js/growth.js`、`js/locker.js`、`js/home.js`、`js/cinema.js`、`js/stories.js`、`js/heat.js`、`js/elbow.js`、`ui.css`、`dev/bot/` 歸 Claude。

檢查指令：

| 指令 | 檢查什麼 | 通過的樣子 |
|---|---|---|
| `node dev/bot/rules.mjs` | 不按就不會碰到球；每一次觸球離球多遠 | 三個難度都是「碰到球 0」「沒按卻出手 0」 |
| `node dev/bot/bal.mjs 6 iron easy,normal,hard novice,plain,mid,master` | 難度 | 輕鬆：新手也能贏；普通：中等以上贏；地獄：只有高手贏 |
| `node dev/bot/grow.mjs 8 normal iron` | 升級的影響、每一招有沒有用 | 沒有 `NaN`，學得越多分數越高 |
| `node dev/play.mjs dev/extra/season.js 412 915` | 從主選單按真的按鈕，打完一季 | 最後有「冠軍」，錯誤是 `[]` |
| `ID=open node dev/play.mjs dev/extra/films.js 412 915` | 拍一篇故事或事件（`ID` 是 `js/stories.js` 裡的代號），圖在 `/tmp/f1_*.jpg` | 用眼睛看 |

第 7 節裡用 `dev.press()` 的舊檢查（`endtest.js`、`fullrun.js`、`lgflow.js`、`nopress.js`、`nopics.js`、`comics.js`、`cineall.js`）是給 6.x 操作用的，7.0 不適用。

### 1-1 6.2 以前

- 遊戲可以完整打完一場、打完一整季聯賽（`node dev/smoke.mjs`、`dev/endtest.js`、`dev/extra/lgflow.js` 都通過）。
- 6.0 多了：聯賽（六輪＋冠軍戰）、排先發、暫停與換人、練習場三個小遊戲、九篇四格漫畫、圖鑑與相簿、三位替補球員（夏以安 `xia`、韓青 `han`、唐果 `tang`）。
- **6.2：GPT 的畫面和動作成為兩邊共用的版本。** claude.ai 的遊玩連結從這一版起也用這裡的 `assets/motion.json`、124 組拍貼演出、球衣布料和顯示球修正，不再用另一份動作檔。
- **6.2：沒有按，她就不會動。** 使用者 2026-12-25 指定：以前沒按到，球員會自己打出去；現在接球、托球、起跳、扣球、攔網、發球，每一下都要按。沒按到時的樣子見 A-2c。
- 6.1 修了比賽中的穿模：球穿過身體、球員互相穿過（結果在第 3 節），並重寫了載入畫面，下載失敗會重試、出錯會用文字說明。
- 動作檔 `assets/motion.json` 共 42 段，**全部**由 `meshy/swift/*.bvh`（Motion Swift 的輸出）經 `tools/motion.py` 烘出來。
  - 24 段比賽動作中有 9 段加入新錄製，見 A-2。
  - 18 段待機、慶祝、懊惱動作各有一份新錄製。原檔為 `meshy/swift/league_<片段>.bvh`，生成參數和工作編號見 `meshy/tasks_swift.txt`。
- 舊版遊玩連結（6.1 以前）用過的非公開動作不在本倉庫，請勿混入發行版。
- 手：救球是一手握拳、另一手包住、兩拇指併排朝前；托球是十指張開包住球；殺球是張開的手掌。手穿過另一隻手、另一隻手臂、球衣、大腿小腿，以及兩隻前臂互穿，由 `js/figure.js` 的 `handsApart()` 每一格推開（剩下的見第 3 節）。

## 2. 動作（GPT）

### A-1 球與球之間的十八段動作

下表列出遊戲要求和上一版的問題。新錄製保留各段的格數、每秒格數與循環設定。`tools/motion.py` 以原有的起跳和落地姿勢校正騰空時間，`js/anim.js` 接手拍掌、比讚、搖食指和撐膝。

| 片段 | 格數 | 每秒格數 | 長度（秒） | 循環 | 應該是什麼動作 | 遊戲取用的時間（秒） | 5.9 舊版替代品 |
|---|---|---|---|---|---|---|---|
| `idle2` | 114 | 12 | 9.5 | 是 | 放鬆站著，輕微呼吸晃動 | 整段循環（最常用的站姿） | 站姿錄製來回慢放 |
| `idle1` | 24 | 15 | 1.6 | 是 | 站著但比較專注，身體微微前傾 | 整段循環（替補席） | 另一段站姿來回慢放 |
| `breath` | 22 | 15 | 1.467 | 是 | 彎腰、雙手撐膝蓋喘氣 | 整段循環；也會從 0 播到 2.4 | 低蹲準備姿勢＋雙手垂到膝蓋 |
| `bounce` | 121 | 20 | 6.05 | 是 | 原地暖身：踮腳、甩手、伸展 | 0–2.95、0–1.6；替補席從 0–3 之間隨機開始 | 站著膝蓋微微上下 |
| `cheer2` | 39 | 30 | 1.3 | 是 | 小幅度彈跳加拍手 | 0.05–1.25 循環 | 膝蓋上下＋雙拳在胸前 |
| `cheer4` | 50 | 30 | 1.667 | 是 | **雙腳不離地**：蹲一下（約 0.2 最低），雙手往上舉（約 0.6 最高），再放下。遊戲播這段時會把腳固定在地上，所以不能跳 | 整段循環（速度 1.1 倍） | 膝蓋蹲一下＋雙手 V 字舉起放下 |
| `hop` | 58 | 30 | 1.933 | 否 | 蹲、跳、落地一次。**約 0.50 最低、0.70 離地、0.90 最高、1.15 落地，腳離地約 29 公分** | 兩人擊掌時取 0.02–1.28，擊掌瞬間對到 0.92；另外 0.12–1.85 | 攔網的跳躍（壓低到 28 公分），落地後手放下 |
| `joy` | 97 | 30 | 3.233 | 否 | 先蹲下握拳蓄力（0.5–1.6，約 0.77 最低），再小跳起來、雙手高舉（1.97 離地、2.13 最高、2.33 落地，腳離地約 13 公分） | 0.30–2.62、0.32–3.1 | 攔網的跳躍把下蹲拉長＋雙拳在胸前（跳到 43 公分，偏高） |
| `cheer1` | 125 | 20 | 6.25 | 否 | 雙手高舉，連續小跳六下（0.5–2.7，每下腳離地約 7–9 公分），之後單手高舉歡呼 | 0.25–4.6、0.25–6.1、0.3–3.4 | 雙手 V 字＋兩次跳躍 |
| `cheer3` | 186 | 20 | 9.3 | 否 | 屈膝大跳：0.47–0.97、1.27–1.73、4.37–4.87 三次最高，中間換腳小跳，手臂每次不同 | 1.6–9、1.6–5.6 | 五次跳躍接在一起（沒有屈膝） |
| `excited` | 179 | 20 | 8.95 | 否 | 興奮地原地小跳（0.4–3.7 之間七下，腳離地約 10–23 公分）。**3.42–4.50 右手直直舉高**（要球的手勢） | 要球時固定取 3.74±0.16；擊掌時上半身取 3.74 附近；0.15–4.6、0.1–8、3.35–4.7 | 握拳、一次跳躍、右手舉高、再一次跳躍 |
| `rally` | 115 | 20 | 5.75 | 否 | 站著拍手打氣，然後雙手大大張開舉高（3.84–4.85） | 3.0–5.6、1.2–5.6、2.9–4.9 | 雙拳在胸前，然後雙手 V 字 |
| `heart` | 95 | 20 | 4.75 | 否 | 往旁邊踏一步，雙手在頭上比大愛心（0.8–4.0 保持） | 0.15–4.6、0.15–3.7、0.2–3.4 | 站直，雙臂在頭上圍成一圈（兩手指尖還差約 6 公分沒碰到） |
| `muscle` | 58 | 30 | 1.933 | 否 | 雙手張開後彎起來秀二頭肌（0.64–1.44 保持） | 0.05–1.02，之後停在 1.02 附近輕微顫動 | 站著，雙臂擺成秀肌肉 |
| `thumb` | 60 | 20 | 3.0 | 否 | 往前踏一步，手伸向隊友比讚（0.5–2.25） | 0.15–2.9、0.15–2.0 | 站著，右手往前伸（手是半握的拳頭，**沒有豎拇指**） |
| `wag` | 52 | 20 | 2.6 | 否 | 身體微微前傾，手在面前搖食指（0.5–2.0） | 0.12–2.5、0.15–2.4 | 站著，右前臂舉在面前（手是張開的，**沒有搖食指**） |
| `ouch` | 53 | 15 | 3.533 | 是 | 雙手抱頭、懊惱地彎腰 | 失誤時 0.05–1.4；其他 1.9–3.1 | 站著，雙手放在頭上 |
| `sad` | 60 | 15 | 4.0 | 否 | 彎腰低頭、手撐膝蓋，最後站起來 | 0–2.9 | 站 → 低蹲雙手垂到膝蓋 → 站 |

取用時間的出處（改動作時要一起看）：

- `js/anim.js` 的 `fidget()`：球與球之間隨機做的小動作，表格 `[片段, 開始, 結束, 速度, 權重, 表情]`。
- `js/anim.js` 的 `five()`：兩位隊友跳起來擊掌，下半身用 `hop`，上半身用 `excited` 的 3.74 秒。
- `js/anim.js` 的 `choose()` 裡 `case 'hit'`：等球時舉手要球，用 `excited` 的 3.74 秒。
- `js/anim.js` 的 `cheer()`（表格 `W`）、`posing()`（表格 `K`）、`mope()`、`base()`。
- `js/joy.js` 的 `TAKE`：得分慶祝卡，`[片段, 開始, 速度, 結束, 取景]`。
- `js/staff.js`：替補席用 `cheer2`、`cheer4`、`bounce`、`hop`。
- `js/config.js` 的 `CHEER`：每位球員偏好的慶祝片段。

### A-2 九段比賽動作

每一段均有同名的 `league_` 新錄製。觸球時間與原有的球路、手部定位共用。

| 片段 | 採用方式 |
|---|---|
| `spike`、`slidehit` | 採用新助跑，避開錄製裡的空中旋轉及分腿踢。保留原揮臂和瞄準，增加後仰與擊球後收腹。 |
| `jserve`、`sserve` | 跳發混合新助跑，站發鏡像校正慣用手並向前踏步。 |
| `lunge`、`stepin` | 新錄製負責跨步，保留雙臂伸直的接球平台。 |
| `slide` | 採用新屈膝步，0.42 秒時手臂保持前伸。 |
| `dive` | 魚躍後接正向錄製的撐地起身。 |
| `over2` | 接球前屈膝，雙手舉至額前再伸展。 |

生成過、但目前沒有用到的錄製（多半效果不好，`jserve3` 堪用）也留在 `meshy/swift/`（`spike`、`spike2`、`spike3`、`spike6`、`jserve`、`jserve2`、`jserve3`、`sserve`、`sserve2`、`sserve3`、`sserve5`、`pass`、`pass2`、`dive`、`dive2`、`block`、`stepin`、`lunge`、`slide`），每一段當時用的提示詞在 `meshy/tasks_swift.txt`（欄位：名稱、秒數、工作編號、提示詞）。

### A-2b 6.0 新功能裡，用程式擺出來的動作

這些現在看得過去，只是比較簡單，優先順序排在 A-1 後面。要不要錄，請先問使用者。

| 用在哪裡 | 現在怎麼做 | 換成錄製的話，應該是什麼動作 |
|---|---|---|
| 暫停時圍著教練聽（`js/huddle.js` 的 `EAR`，8 種；身體由 `js/anim.js` 的 `case 'talk'` 播 `idle2`） | 站姿＋程式擺手 | 站著聽人說話：叉腰換重心、彎腰撐著膝蓋喘再站直、抱胸點頭、用手背擦汗。每種 5–9 秒，腳不離開原地 |
| 聽完答應（`js/huddle.js` 的 `YES`，4 種） | 站姿＋程式擺手 | 用力點頭、握拳放在胸前 |
| 換人時兩人在場邊擊掌（`js/sim.js` 的 `five()`） | `walk` 走過去，再用 `hop`＋`excited` | 面對面走近、右手擊掌、錯身走開 |
| 上場前六個人把手疊在一起（`js/team.js` 的 `stackLow`） | 站姿＋程式把手伸到圓心 | 一手往前伸、身體前傾，喊完一起往上舉 |
| 教練在暫停時講解（`js/staff.js` 的 `talk()`） | 站姿＋程式擺手 | 一邊講、一邊用手比方向 |

練習場、四格漫畫、圖鑑裡的姿勢都是手勢卡（`js/signs.js` 的寫法），不需要錄製。

### A-2c 沒按到的時候（6.2 新增，現在用現有動作代替）

`js/sim.js` 在沒按到的那一刻把時間寫進 `p.act.none`（秒，和 `t` 同一個時鐘），球改成會碰到人就彈開的散球（`loosen()`），落地就算失分。畫面上會出現「沒按到!」，表情換成 `shock`。要不要錄專用的動作，請先問使用者。

| 情況 | 現在畫面上是什麼 | 換成錄製的話，應該是什麼動作 |
|---|---|---|
| 沒按「扣」 | 停在舉手拉弓的姿勢，直接落地（`js/anim.js` 的 `swingTime()`） | 在空中發現沒打到，手慢慢放下，落地後看著球 |
| 沒按「跳」（助跑扣球、跳發） | 助跑停下來，回到準備姿勢 | 急停、抬頭看著球從面前掉下去 |
| 沒按「托」 | 球碰到手滑掉，停在托球的手勢再回到準備姿勢 | 手沒接穩，低頭看球掉在旁邊 |
| 沒按「接」（站著接） | 兩手分開，回到準備姿勢；球照原路落地，或碰到身體彈開 | 來不及反應，身體縮一下，轉頭看球 |
| 沒按「接」（撲救） | 照樣撲出去，手沒碰到球 | 可以沿用 |

### A-3 怎麼做一段新的動作

1. **生成**：用 Meshy 的 Text to Motion，模式選 Motion Swift，每次 3 點，輸出 BVH。`tools/meshy/gen_swift.sh <名稱> <秒數> "<提示詞>"` 會把結果存成 `meshy/swift/<名稱>.bvh`（需要先登入 Meshy CLI 0.4.0）。
   - 經驗：用白話描述身體怎麼動，效果比排球術語好。例如「像羽球殺球那樣過頭揮臂」「像投棒球那樣過肩丟」有用；「volleyball spike」沒用。目前 40 次裡 22 次能用；改用這種寫法後的最後 20 次裡有 15 次能用。
   - 輸出的骨架是 SOMA（78 個關節、公分、每秒 30 格），手指不會動；地板在腳尖 y=0.020、腳踝比它高 0.051（`tools/mbake.py` 的 `source()` 已經寫好）。
2. **寫進表**：在 `tools/motion.py` 加一筆。比賽動作加在 `build()`，球與球之間的動作改 `emotes()` 裡同名的那一筆。可用的積木都在 `tools/mbake.py`：
   - `S('名稱')` 讀錄製；`M(m)` 左右鏡像；`cut(m, a, b)` 取一段；`on(m, [(新時間, 錄製時間), …])` 換時鐘；
   - `join(a, b, fade)` 兩段接起來；`compose(lo, up, w)` 下半身用一段、上半身用另一段；`torso(lo, up, w)` 同上但保留上半身自己的轉體；
   - `aim(m, 'R'或'L', g, 上臂方向, 前臂方向, 掌心方向)` 把手臂擺到指定方向（方向用「左、上、前」表示，`g` 是每一格 0–1 的權重，可用 `bump(m, t0, t1, t2, t3)` 產生）；
   - 烘焙設定：`t`（取哪一段時間）、`fps`、`loop`（循環時頭尾交融的秒數）、`path`（0＝原地）、`air`＋`ah`（把跳躍高度扣掉多少公尺）、`m`（關鍵時刻）、`cu`（手指彎曲 0–1）、`fist`。
3. **烘**：`python3 tools/motion.py`（寫到 `assets/motion.json`）。每一段會印出格數和每秒格數，球與球之間那 18 段的格數必須和上表一樣。
4. **看**：`python3 tools/mview.py assets/motion.json - <片段>@0.2` 會把那一段每 0.2 秒畫成火柴人（正面、側面），存到 `/tmp/mv/b_<片段>.jpg`。要和舊檔對照就把 `-` 換成舊檔路徑。
5. **進遊戲檢查**：見第 7 節的指令。至少要跑 `node dev/smoke.mjs`、`node dev/play.mjs dev/endtest.js 412 915`、`dev/extra/flips.js`（顫動）、`dev/extra/fingercheck.js` 和 `dev/extra/jerseycheck.js`（穿模）。

### A-4 做完的標準

- 上表每一段的格數、每秒格數、循環與否不變。
- 「遊戲取用的時間」那幾個時刻的姿勢符合「應該是什麼動作」。
- `hop` 的最高點在 0.90 秒，離地和落地時刻與上表差不到 0.05 秒（兩人擊掌才對得上）。可以用 `CL=hop node dev/lab/fig.mjs dev/extra/hopt.js` 量。
- `cheer2`、`cheer4`、`muscle`、`bounce`、`breath` 播放時腳會被固定在地上，片段裡不能有跳躍或移動腳步。
- `excited` 在 3.58–3.90 秒之間右手是直直舉高的。
- 循環的片段首尾接得起來，看不到跳一下。
- 腳不滑、不陷進地板、不浮在空中。
- 沒有任何部位穿進身體、頭或另一隻手。
- 手腕沒有折成 90 度。

## 3. 手與穿模（GPT）

下表保留 `2a17f12` 的舊結果。當時 507 張慶祝／手勢卡只統計持續 0.1 秒以上的重疊。新版工具每秒檢查 60 格，單格超過距離門檻也會列出。

| 量什麼 | 指令 | 還有問題的卡 |
|---|---|---|
| 手陷進球衣（實際網格超過 3 公釐） | `node dev/rigcheck.mjs jerseycheck` | 0 張 |
| 前臂互穿或穿過上臂（超過 4 公釐） | `node dev/rigcheck.mjs armcross` | 0 張 |
| 手指對頭、腿、另一隻手臂（超過 5–10 公釐）或另一隻手（超過 3–4 公釐） | `node dev/rigcheck.mjs fingercheck` | 0 張 |

31 位球員的 124 組拍貼演出逐格重測後，上述三項超過門檻的卡片各為 0 張。球衣檢查有 18,650 格進入網格測距。可執行下列指令重測。省略 CARDS 會跑全部卡片。flips 記錄手腕與肘部轉向，需對照前後幀判斷是否抖動。

```sh
export CARDS=$(node --input-type=module -e "import {OWN} from './js/own.js'; console.log(Object.keys(OWN).filter(k=>OWN[k].portrait).join(','))")
for check in jerseycheck armcross fingercheck flips
do
  node dev/rigcheck.mjs "$check"
done
unset CARDS
```

這些檢查使用固定視角與時間步長，無法排除門檻內的接觸或其他轉場的問題。手勢卡可用 `ct.h.pinch:12` 這樣的寫法，把手腕向外移 12 公釐。冒號後最多三個數值，依序代表向外、向上、向前的公釐數。

低手接球保留雙手相對位置和拇指方向，調整肩膀及前臂迎球的位置。用 `node dev/hand/check.mjs` 檢查遊戲載入的 37 種手形與接球握法，單手與雙手重疊最大值各為 0.7 公釐。重建握法可執行 `node dev/hand/clasp_emit.mjs dev/hand/clasp4.json`，重新求解請用 `dev/hand/clasp2.mjs` 並重跑網格檢查。

球衣和身體共用骨架，分開繪製。袖口和腰間的布料位移也會寫進回放。球衣檢查讀取衣服本身的三角形，套用球員體型與布料偏移後再量測。要重測特定動作，可用 `CARDS=ace:photo0,han:chalk node dev/rigcheck.mjs jerseycheck`。

其他碰撞修正可參考 `js/figure.js`：`handsApart()`（算兩隻手各要讓多少）、`shift()`（用手肘把手腕移過去）、`offBody()`（移過去之後再確認沒進身體）、`TRUNK`（球衣的尺寸表，由 `dev/extra/fittrunk.py` 對實際球衣擬合）、`clearArms()` 最後一段（讓開要快、回來要慢，避免顫動）。

### 比賽中的穿模

`FPS=120 node dev/contacts.mjs` 會模擬三場，分開列出判定球心與顯示球心的結果。接近觸球時逐格檢查顯示球體與手指、手臂及身體碰撞體的距離。負值會讓測試失敗。判定球心維持原球路。拍貼、特寫與回放需另測，`node dev/kit.mjs` 另有回放插值與雙臂夾球的測試。

`contacts.mjs` 最後一行的手腕反向（門檻 10 公釐）只取樣三場，換一批比賽就會浮動：6.2 量到 11.0 公釐，合併前的版本用 `N=9` 跑也有 12.7 公釐。都發生在方小羽（`quick`）剛開始助跑的那一格，不在觸球的時候。要不要修由 GPT 判斷。

| 量什麼 | 指令 | 6.2 的結果（用畫面上顯示的球量） |
|---|---|---|
| **看得到的**：球在身體裡停留 7 格以上、超過 5 公分，每一次都拍成圖 | `bash dev/extra/longs.sh "7:iron 7:crown 9:bolt 21:iron"`，圖在 `/tmp/longs.jpg` | 四場共 61 球：0 次 |
| 球碰到身體的每一次（包括一兩格的） | `AWAY=iron RALLIES=20 node dev/play.mjs dev/extra/ballbody.js 412 915` | 多半是重扣打在手臂上的那一瞬間，4 格（0.04 秒）以內 |
| 救球的那一刻，球離手和身體多遠 | `node dev/play.mjs dev/extra/touchmeet.js 412 915` | 手和球重疊 1–12 公分（球本來就會壓扁） |
| 兩位球員有沒有互相穿過 | `bash dev/extra/bodstat.sh 8123 a` | 三場共 46 球：1 次，6.9 公分、0.02 秒 |

**人要真的到得了球（6.2）。** 以前隊友或對手離球還有一到四公尺，球照樣被托出去、打出去，不管動作做得多好，看起來都像沒碰到。`js/sim.js` 已經改成：來不及的人不會被叫到、趕得及的人不減速、起身或落地的時間也算進去。`node dev/reach.mjs 60` 會打 60 場，量每一次觸球時人和球的水平距離；現在 8,836 次裡有 1 次超過標準，改之前 8,675 次裡有 80 次（最遠的離球 3.9 公尺）。

這幾件事是靠下面這些做到的，改動作時請留著：

- 球的飛行路線會避開救球的人：`js/sim.js` 的 `room()`（歸 Claude）。
- 身體會讓開球，但不會讓到旁邊的隊友身上：`js/anim.js` 的 `dodge()`。讓開之後，`close()` 只用手臂去補距離，不把身體拉回來。
- 追著球往後飛撲時，身體橫過球的路線，球不會從背後穿過來：`js/anim.js` 的 `aside()`。
- 重扣把人打倒的那一瞬間，身體不會瞬間跳到別的位置：`js/anim.js` 的 `settle()`。
- 低手托球時上半身往後仰，球才能從臉的前面往上飛：`js/anim.js` 的 `case 'set'`。
- 球員之間的距離是用**畫面上身體的位置**算的，不是用腳下的點：`js/anim.js` 每一格把差距寫進 `p.ox`、`p.oz`，`js/sim.js` 的 `separate()` 會用到。跨一大步時，兩者可以差到半公尺。
- 魚躍時球一定在頭的前方，距離寫在 `js/anim.js` 的 `meet()`。

## 4. 畫面（GPT）

要補強哪些畫面由使用者指定，這份清單不替使用者加新的設計。下面是改畫面之前需要知道的事。

### 4-1 使用者對畫面講過的要求

改任何畫面時，這些都不能退步：

| 要求 | 現在做在哪裡 |
|---|---|
| 六頭身的漫畫卡通風格，畫面清澈乾淨，不要髒髒的 | `js/figure.js`（一層乾淨的陰影、細的彩色輪廓線）、`js/arena.js`（白天的明亮球館） |
| 人物不能破圖，臉上不能有線 | `js/figure.js`、`js/face.js` |
| 表情活潑、豐富 | `js/mimic.js`、`js/face.js` |
| 髮型不能俗；瀏海和馬尾要跟著動作擺盪，但不能亂甩 | `js/looks.js`、`js/locks.js`、`js/figure.js` 的頭髮彈簧 |
| 身材像女生，自然、不強調胸部 | `js/figure.js` |
| 手指修長，彎下的手指不能變短，比例要對 | `js/hand.js`、`js/signs.js` |
| 電影感的運鏡，但要流暢：不能太跳、不能頻繁切換，眼睛會花 | `js/camera.js` |
| **要看得到整場**，不能從頭到尾都是特寫 | `js/camera.js`、`js/film.js` |
| 特寫時，沒有按螢幕就不要太快轉掉 | `js/film.js`、`js/main.js` |
| 扣殺和關鍵防守要有特寫 | `js/film.js` |
| 人物快速移動要有速度線；關鍵殺球要有手掌打到模糊的魄力 | `js/fx.js`、`js/smash.js`、`js/focus.js` |
| 神速快攻、鐵壁的壓迫感、一球入魂的扣殺、捨身救球，要讓人心跳加速 | `js/drama.js`、`js/arts.js`、`js/smash.js`、`js/focus.js` |
| 每一分的慶祝動作和鏡頭都不同，一場之內不重複；每位球員有別人不會用的專屬手勢 | `js/joy.js`、`js/own.js`、`js/team.js` |
| 所有人（隊友和對手）的站姿、動作都不要一樣 | `js/ways.js`、`js/anim.js` |
| 場邊和觀眾不能陽春 | `js/stands.js`、`js/staff.js`、`js/props.js`、`js/mascot.js` |

### 4-2 做完怎麼算沒退步

- **直向 412×915** 是主要畫面，每個改動都要在這個尺寸看過；橫向 915×412 也要看一眼。
- 球在場上時鏡頭不能硬切，也不能擋住球、圈圈和按鈕。
- **一格畫面的份量**：比賽中約 130 次繪製、74 萬個三角形；慶祝時最多約 95 萬（用 `node dev/play.mjs dev/extra/budget.js 412 915` 量）。這是要在手機上跑的遊戲，改完不要明顯變高。
- 不用外部網址的資源：圖、模型、字型都放在儲存庫裡，而且要有可以商用的授權，並把授權寫進 `licenses/`。

## 5. Claude 做了什麼（請不要動）

**已完成（6.0）**：排先發、暫停與換人、聯賽、練習場、圖鑑與相簿。使用者同意過的項目都做完了，目前沒有正在動的新系統；之後要動工，會先更新這一節。

為了這些功能，Claude 在歸 GPT 的檔案裡**加**過下面的東西（現有球員沒有改）。改這些檔案時請留著：

| 檔案 | 加了什麼 |
|---|---|
| `js/looks.js`、`js/ways.js`、`js/own.js`、`js/joy.js`、`js/arts.js`、`js/anim.js` 的 `NATURE` | 夏以安、韓青、唐果的外表、站姿、專屬手勢和必殺球特效 |
| `assets/hair_halfbun.json`、`hair_braidtail.json`、`hair_sidetail.json`、`hairshade2.png` | 這三位的頭髮 |
| `js/anim.js` 的 `case 'talk'` | 暫停時站著聽教練說話 |
| `js/staff.js` | 場邊的替補換成真的三位球員；暫停時教練和替補的反應 |
| `js/stands.js` 的 `ppl` | 練習場裡沒有觀眾 |
| `js/film.js` 的 `g.shoot`、`g.book.saw` | 得分時自動拍照、記下看過的手勢（給圖鑑和相簿用） |

改了人物的外表之後，小頭像（`assets/faces.webp`）要重做：`python3 tools/faces.py`。

## 6. 還沒做的檢查

- **沒有在真的手機上測過。** 所有檢查都是在電腦上用無頭瀏覽器跑的。使用者用手機玩（iPhone 和 Android 都有），主要直向（約 412×915）。6.0 的新畫面只在 412×915 和 915×412 看過。
- **聲音沒有用耳朵聽過**，只有用程式量音量和頻譜。
- 新的手部推開計算讓每一格多花一點時間（電腦上每位球員都算進去，每格約多 0.3 毫秒），手機上的影響還沒量。

## 7. 常用指令

先照 `dev/README.md` 把環境架好，然後：

| 指令 | 檢查什麼 | 通過的樣子 |
|---|---|---|
| `node dev/smoke.mjs` | 開遊戲、進比賽，有沒有錯誤或缺檔 | `problems: 0 []` |
| `node dev/play.mjs dev/endtest.js 412 915` | 六場比賽（不按、狂按跳過）都能走到結算畫面 | 六行都有 `score` |
| `node dev/play.mjs dev/extra/leave.js 412 915` | 中途離開比賽回標題，資源有沒有釋放 | `LEAVE ok … errors 0` |
| `node dev/portraits.mjs` | 逐人連得 17 分，檢查出場和拍貼動作 | 31 種出場、124 組拍貼演出，單場沒有重複的演出編號 |
| `node dev/kit.mjs` | 近遠景的球衣網格、袖口與腰間位移、回放 | 顯示 OK |
| `node dev/contacts.mjs` | 三個對手共 186 次觸球，量手指或前臂與未變形球面的距離，負值表示球面壓縮量 | 檢查各動作的最大間距與重疊，另以實際畫面確認 |
| `node dev/rigcheck.mjs flips` | 507 張手勢卡共 125,229 格，計算移動中突然反向的次數，含刻意變向 | 每千格手腕 2.61 次、手肘 2.36 次 |
| `bash dev/extra/run_h.sh dev/extra/fingercheck.js`、`jerseycheck.js`、`armcross.js` | 穿模（見第 3 節） | 不比第 3 節的表多 |
| `node dev/hand/pen.mjs 0.8` | 37 種手型自己有沒有穿過自己 | 0 筆 |
| `node dev/play.mjs dev/extra/titlehand.js 412 915` | 標題畫面六個鏡頭和手部特寫，圖在 `/tmp/th/` | 用眼睛看 |
| `K=recv ST=plat node dev/play.mjs dev/extra/mh.js 412 915` | 比賽中救球的手，從四個方向拍，圖在 `/tmp/mh_*.jpg` | 用眼睛看 |
| `node dev/play.mjs dev/extra/budget.js 412 915` | 一格畫面的繪製次數和三角形數 | 見第 4-2 節 |
| `node dev/extra/boottest.mjs 8123` | 載入畫面：檔案缺少、下載失敗、沒有 3D 時，有沒有寫出原因 | `plain`、`busy`、`asset`、`coarse` 是 `TITLE`，其他是 `BUTTON` |
| `bash dev/extra/all6.sh 8123` | 一次跑完大部分檢查（約 13 分鐘），結果在 `/tmp/all6_8123.log` | 每一段都沒有錯誤 |
| `N=2 node dev/play.mjs dev/extra/fullrun.js 412 915` | 完整比賽，中間隨機喊暫停、換人 | `bad` 是空的，`page errors 0` |
| `node dev/play.mjs dev/extra/tmobody.js 412 915` | 暫停、換人時有沒有人互相穿過 | 圍著教練時 0 次 |
| `node dev/play.mjs dev/extra/lgflow.js 412 915` | 從主選單按真的按鈕，打完一整季聯賽 | `page errors 0` |
| `END=1 K=serve T=1 node dev/play.mjs dev/extra/drl.js 412 915`（`K` 也可以是 `dig`、`set`） | 練習場打到結束 | 有分數，`page errors 0` |
| `TOUCH=1 node dev/play.mjs dev/extra/albflow.js 412 915` | 圖鑑和相簿每一頁，用觸控走一遍 | `page errors 0` |
| `node dev/play.mjs dev/extra/photos.js 412 915` 再 `python3 dev/extra/phsheet.py` | 打一場，把自動拍的照片排成 `/tmp/photos.jpg` | 用眼睛看 |
| `node dev/play.mjs dev/extra/comics.js 412 915` 再 `python3 dev/extra/cosheet.py` | 九篇四格漫畫的靜態畫面 | 用眼睛看 |
| `node dev/play.mjs dev/extra/cineall.js 412 915` | 九篇漫畫實際播放，每一句拍一張，圖在 `/tmp/ca_*.jpg` | `errors 0`，每篇 `done 1` |
| `MODE=recv,set,jump RALLIES=14 node dev/play.mjs dev/extra/nopress.js 412 915` | 沒按的那一下，球員有沒有自己打出去（`MODE` 是會按的那幾下，可以留空） | `played all the same: 0` |
| `node dev/reach.mjs 60` | 每一次接、托、扣的時候，人離球多遠（不開瀏覽器，約 20 秒） | 最後一行 `from too far away` 前面的數字接近 0 |
| `KIND=hit node dev/play.mjs dev/extra/nopics.js 412 915` | 沒按到時的畫面（`recv`、`set`、`jump`、`hit`、`serve`），圖在 `/tmp/np_*.jpg` | 用眼睛看 |

`tools/v3/jersey-study.blend` 是 4 號球衣的 Blender 4.3 試衣檔，含 Neutral 和 Forward drape 兩個形態鍵，使用簡化色塊。遊戲共用的網格變形與色彩由 `js/figure.js` 計算，編輯試衣檔不會自動更新遊戲。

### 球員比例與方小雨樣板

`tools/v3/quick-athlete.blend` 含球衣、內襯、軀幹試衣面、頭髮和 40 骨的編輯用骨架。遊戲沿用角色原有的表情、手指及動作系統，動態計算扭轉與中間關節。試衣面只用於 Blender，遊戲省略球衣遮住的軀幹表面。臉部貼圖、隊色、布料動態以遊戲顯示為準。

修改 `tools/v3/athlete.py` 後在專案根目錄執行以下指令，會重建試衣檔和 `assets/athlete.json`。若手掌拓撲或共用網格的頂點順序變更，也要重新產生。請先另存 Blender 手動編輯的版本。

```sh
node tools/v3/athlete.mjs > /tmp/athlete.json
blender -b -t 2 -P tools/v3/athlete.py
node dev/athlete.mjs
node dev/kit.mjs
node dev/opening.mjs
node dev/takeoff.mjs
```
