# 球場配音

## 比賽與圖鑑

[球員語音播放器](../../js/court-voice.js)使用 [第 8 版索引](../../assets/snd/index8.json) 和 `voice6.mp3`、`bench2.mp3` 的 Qwen3-TTS 原音。31 位球員中有 15 人合計 197 段可用，包含 3 位替補的署名片段和 3 位客隊隊長的戰術提醒。其餘 16 人目前留白。每位球員只用自己名下符合情境的片段。缺少錄音時不借用隊友、通用客隊聲線或廣播員的聲音。

比賽每次只播放一段喊聲，依原音時間軸同步嘴形，不顯示台詞字幕。圖鑑只提供有錄音的情境。教練與場館廣播另用第 10 版索引，共 94 段。

在儲存庫根目錄執行 `node dev/court-voice.mjs`，可檢查片段歸屬、嘴形時間軸、喊話間隔、試聽與靜音。新增球員原音時可參考[原版錄製腳本](../audio/clone4.py)，先以同一位球員的原音試錄並比對聲線、語氣和咬字，再更新索引和測試。

## 教練、廣播與封存的球員語音

`assets/calls/` 保留舊版 VITS 球員語音供離線比對。比賽與圖鑑不載入這批檔案。`node dev/remarks.mjs --audio` 僅檢查封存台本與音檔，其中的雙段組合數不能當作遊戲內可用的錄音數。

以下指令可重建教練、廣播與封存檔案。若只要重建教練與廣播，省略 `record.py`、不帶 `--desk` 的 `pack.py` 和封存檢查。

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

- 封存的球員錄音依聲線、文字與語速快取。中斷後在同一工作目錄重跑即可。只打包指定球員可在 `pack.py` 後加球員代號，例如 `ace setter`。輸出出現 `Pending` 表示該球員仍有片段缺失。
- 教練與廣播沿用第 8 版的事件名稱，另加入三位客隊自由球員的報名。變更台本時以 `desk.py --force` 重新合成，更新 `pack.py` 與 `js/audio.js` 內對應的 sprite 和索引版本，避免載到舊快取。
- 合成器輸出為 8 kHz 單聲道，輸出至 MP3 前會重採樣到 16 kHz。片頭的短脈衝供不同瀏覽器校正起始偏移，正式播放從第一個片段開始。
