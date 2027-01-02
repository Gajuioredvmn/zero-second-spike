# 球場配音

## 比賽與圖鑑

[球員語音播放器](../../js/court-voice.js)共使用 77 位具名球員的 751 段錄音。自創球員沿用所選性格的聲音。圖鑑按情境播放，直式[動作室](../../dev/react.html)的試聽鍵會輪流播放該球員的不同情境。兩個播放器與正式比賽共用同一份白名單，預覽不消耗比賽的輪替記錄。

| 來源 | 球員 | 片段 |
|---|---:|---:|
| [第 8 版索引](../../assets/snd/index8.json)的 Qwen3-TTS 個人原音，含戰術喊話 | 18 | 202 |
| [舊版球員錄音](../../assets/calls/)中逐一挑選的本人片段 | 13 | 114 |
| Sound 建立的獨立中文聲線，含 28 名聯賽球員、18 名街頭球員 | 46 | 435 |

優先使用原音。部分球員只有一段署名錄音，只用在適合的情境。沒有該句時跳過，失誤時也可改說本人的鼓勵語。落地、失誤與場館廣播依音訊時間排開。乾淨得分不會讓無辜的防守球員道歉。教練與場館廣播另用第 10 版索引，共 94 段。每人 100 種指肢體反應，語音依場上事件另行輪替。

### 新增及驗證

- `selections.json` 記錄審聽通過的歸屬與段落。`archive` 使用原檔的組名和序號，`studio` 使用從零開始的段落編號。
- `python3 tools/calls/roster.py /path/to/masters [output]` 會建立 [roster1.json](../../assets/snd/roster1.json) 和 13 個分隊音檔。需要 NumPy、SciPy 及含 libmp3lame 的 FFmpeg。私人工作區母檔不進版本庫，每名新錄音球員各有以球員鍵命名的 48 kHz 雙聲道 16 位元 WAV 和 JSON，含 `k` 與 `rows`（12 個兩秒時段，每段依序為情境、台詞、起、迄）。不要上傳聲線識別碼。
- 編碼後回讀每段、校正 MP3 起點、檢查波形，按成品每 60 毫秒計算音量與口形。沿用的錄音保留原速度和音高。
- `node dev/court-voice.mjs` 驗證歸屬、輪替、靜音、載入失敗和中止。用網頁伺服器提供遊戲後，以 `node dev/voice-view.mjs http://localhost:8284/game/` 驗證實際解碼、手機試聽和切換角色。

## 教練、廣播與封存的球員語音

`assets/calls/` 保留舊版 VITS 球員語音供離線比對。遊戲載入的是重新分隊封裝後的精選片段。`node dev/remarks.mjs --audio` 僅檢查封存台本與音檔，其中的雙段組合數不能當作遊戲內可用的錄音數。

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
