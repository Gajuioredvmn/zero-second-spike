# 排球動作的來源與發行檢查

遊戲讀取的是 `assets/motion.json`。重建時，`tools/motion.py` 和 `tools/mbake.py` 只讀取 `meshy/swift/` 內的 BVH。生成記錄在 `meshy/tasks_swift.txt`，包含檔名、秒數、Meshy 任務 ID 和提示詞。原始檔的 SHA-256 校驗值、生成模式和任務編號見 `meshy/league.json`，可執行 `python3 dev/motion-audit.py` 核對。本次 27 份 `league_` 錄製皆由 Motion Swift 生成，各花費 3 點，總計 81 點。遊戲依片段選用部分或全部動作，另做鏡像、重新對時、姿勢混合、起跳與落地校正。手指姿勢和觸球校正由遊戲程式處理。

從倉庫根目錄執行以下指令，確認發行版能從留存的素材重建。需要 Python 3 和 NumPy。

```sh
python3 tools/motion.py motion-check.json
cmp assets/motion.json motion-check.json
```

## 商業發行前

- [Meshy 使用條款第 3.2 節](https://www.meshy.ai/terms-of-use) 區分免費與付費方案。免費方案的輸出依 CC BY 4.0 使用，需適當署名、附授權連結並標示修改。付費方案的輸出歸屬以適用法律與條款為準。保留生成當時的方案證明與條款版本。現有任務清單本身無法證明當時的方案。
- 專案僅採用 Text to Motion 的 Motion Swift。新增錄製時，先核對生成模式、素材授權和發行地區，並留存生成記錄。不要混用 Motion Prime、Meshy 動畫庫或其他遊戲的角色動作。
- 上架包只需要遊戲執行檔案及適用的授權和署名。原始 BVH、開發工具與測試資料可排除。公開原始 BVH 前另行核對再散布權限。
- 本頁僅記錄動作來源。音訊、字型、人物基底與其他第三方素材需分別保留原始授權和出處。
