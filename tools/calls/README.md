# 球場配音

31 位選手各有固定的合成聲線。每人有 17 類場內喊話，每類 8 段，另有 3 段失分反應、3 段暫停閒聊、2 段賽後對話。三位對手隊長另有各 10 段戰術提醒。兩位教練和場館廣播合計 94 段。

[場內台本](../../js/remarks.js)的 `follow` 指定每個情境能接的下一種喊話。圖鑑每種情境有 8 × 8 種雙段組合，合計每人 1,088 組，會重用同一批短句。比賽中來不及說完兩句時只喊一句。每一段音訊都帶有單獨的嘴形時間軸。文字僅用於剪輯索引和測試，遊戲無需字幕或連線語音服務。

## 在本機製作

使用 [sherpa-onnx 發布的 VITS 中文多說話人模型](https://huggingface.co/csukuangfj/vits-zh-aishell3)，訓練資料為 AISHELL-3。模型卡標示 Apache-2.0。需要 Python 3、Node.js 20 以上與帶有 libmp3lame 的 FFmpeg。從儲存庫根目錄執行以下指令。模型與工作檔保留在暫存資料夾。

```bash
ROOT="$PWD"
WORK=$(mktemp -d)
cd "$WORK"
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install numpy soundfile opencc-python-reimplemented onnxruntime
curl -fLO https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-zh-aishell3.tar.bz2
tar -xjf vits-zh-aishell3.tar.bz2
export OPENBLAS_NUM_THREADS=1
JOBS=4 python3 "$ROOT/tools/calls/record.py"
python3 "$ROOT/tools/calls/desk.py" --root "$ROOT" --voices "$PWD"
python3 "$ROOT/tools/calls/pack.py"
python3 "$ROOT/tools/calls/pack.py" --desk
cd "$ROOT"
node dev/remarks.mjs --audio
node dev/court-voice.mjs
```

- 球員錄音依聲線、文字與語速快取。中斷後在同一工作目錄重跑即可。只打包指定球員可在 `pack.py` 後加球員代號，例如 `ace setter`。輸出出現 `Pending` 表示該球員仍有片段缺失。
- 教練與廣播沿用第 8 版的事件名稱，另加入三位客隊自由球員的報名。變更台本時以 `desk.py --force` 重新合成，更新 `pack.py` 與 `js/audio.js` 內對應的 sprite 和索引版本，避免載到舊快取。
- 合成器輸出為 8 kHz 單聲道，輸出至 MP3 前會重採樣到 16 kHz。片頭的短脈衝供不同瀏覽器校正起始偏移，正式播放從第一個片段開始。
