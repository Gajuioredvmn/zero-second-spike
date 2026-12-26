# 零秒扣殺

漫畫風的女子排球遊戲，手機網頁直接玩（直向、橫向都可以）。
企業女子排球聯賽的球員，跟著音樂的節拍接球、托球、扣殺。

線上玩：<https://gajuioredvmn.github.io/zero-second-spike/>

## 怎麼玩

圈圈什麼顏色，就按什麼顏色。每一球都跟著音樂：先聽到「咚、咚」兩聲，第三拍按下去，圈圈剛好縮到跟白圈重疊。每一下都要自己按：沒有按，她就不會動，球會掉下來。

- **紅圈，按紅鈕**：接球、托球、起跳、扣球、攔網。
- **藍圈，按藍鈕**：飛撲救遠球；對方攔網封死時輕輕吊過去；對手假裝要扣時留在地面等。
- **金圈，按紅鈕**：按得準會蓋上「一球入魂」四個字，集滿後下一次扣球就是必殺球。

## 有什麼可以玩

- **打聯賽**：四隊打兩輪，前兩名爭冠軍。連續出賽會累，要輪流排先發；每比完一天有一篇四格漫畫。
- **單場比賽**：選對手、選難度，直接開打。
- **排先發、暫停、換人**：十位球員排六個先發；每場可以喊兩次暫停、換三個人。喊暫停時，對手記住的習慣會忘掉一半。
- **練習場**：發球命中、連續接球、托球節奏，各有金銀銅牌。
- **圖鑑**：和對手比賽拿貼紙，收集每個人的慶祝手勢和說過的話；比賽的精彩時刻會自動拍照貼進相簿。

存檔放在瀏覽器裡，換瀏覽器或清掉網站資料就會不見。

## 資料夾

| 位置 | 內容 |
|---|---|
| `index.html`、`js/`、`assets/` | 遊戲本體（純 ES module，不需要編譯；用任何靜態網頁伺服器開 `index.html` 就能玩） |
| `tools/` | 製作素材用的程式：人物模型、頭髮、動作檔、字型、聲音 |
| `meshy/swift/` | 動作的原始錄製（Meshy Text to Motion「Motion Swift」輸出的 BVH）；`meshy/tasks_swift.txt` 是每一段用的提示詞 |
| `dev/` | 測試與拍照檢查用的程式（說明在 `dev/README.md`） |
| `licenses/` | 字型與程式庫的授權條款全文 |
| `GAPS.md` | **交接清單**：GPT 和 Claude 的分工、哪些檔案歸誰動、要補的動作和穿模、改畫面時不能退步的要求 |

## 素材來源與授權

- **人物、球館、特效、介面**：本專案自己用程式建立。頭部與髮束的起點是 pixiv VRoid 的 CC0 範例角色。
- **動作**：全部以 Meshy 的 Text to Motion（Motion Swift）生成，再用 `tools/motion.py` 重新對時、拼接，整理成 `assets/motion.json`。沒有使用 Motion Prime，也沒有使用 Meshy 動畫庫的動作。18 段待機、慶祝及懊惱動作與 9 段比賽動作都已加入新錄製，詳見 `GAPS.md`。發行前請核對[動作來源與授權](licenses/motion.md)。
- **配音**沿用 Qwen3-TTS 製作的球員原音，僅播放該名球員有收錄的情境。教練與場館廣播採用 [VITS 中文多說話人模型](https://huggingface.co/csukuangfj/vits-zh-aishell3)（AISHELL-3）。詳見[錄音來源與驗證方式](tools/calls/README.md)。
- **音樂與音效**：用 CC0／公有領域的樂器取樣（VCSL、VSCO 2 CE、SM Drums、Karoryfer Samples）和音效（SFX Kit by Wyzowl、SoundFX 套件中標示 CC0 的五個音效）合成。
- **字型**：Dela Gothic One、Yuji Boku、Anton，皆為 SIL Open Font License 1.1，只取用到的字。授權全文在 `licenses/`。
- **程式庫**：three.js r170（MIT）。

球員、隊伍、招式名稱都是本遊戲的原創設定。
