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

## 常用檢查

| 指令 | 用途 |
|---|---|
| `node dev/smoke.mjs` | 整場比賽跑過一遍，看有沒有錯誤 |
| `node dev/play.mjs <腳本.js> 412 915` | 用無頭瀏覽器開遊戲、停住時鐘，跑一段腳本拍照 |
| `node dev/play.mjs dev/extra/titlehand.js 412 915` | 標題畫面每個鏡頭＋手部特寫 |
| `node dev/hand/pen.mjs 0.8` | 33 種手型在真實網格上量手指、拇指、手掌有沒有互相穿過（單位 mm） |
| `node dev/hand/solve2.mjs fist,rock` | 重新解會碰在一起的手型 |
| `python3 tools/motion.py` | 把動作來源檔烘成 `assets/motion.json` |

## 骨架

0 hips、1 spine、2 chest、3 upper、4 neck、5 head、6–12 左鎖骨到左手（9 手掌、10/11 手指收合、12 拇指根）、13–19 右邊、20–27 雙腿、28 起頭髮、48/49 前臂中段。
左邊是本地 +x。我方在 z>0，球網在 z=0。

## 手

`js/hand.js`：手在靜止姿勢下定義（掌心朝下、手指朝 +x、拇指朝 +z），右手是鏡像。每根手指三個關節在頂點著色器裡彎，`js/signs.js` 的 `HANDS` 是每個手型的角度（度）。
