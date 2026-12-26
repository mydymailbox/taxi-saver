# 離線地名索引

`bkk.json`、`tpe.json`：`[名稱（多語以 | 分隔）, 緯度×1e5, 經度×1e5, 類型]`，擷取自 Overture Maps 2026-12-16.0。

- 道路、車站、建築與土地使用名稱：© OpenStreetMap contributors，依 [ODbL](https://opendatacommons.org/licenses/odbl/) 授權，經 Overture Maps Foundation 整理。
- 地點（飯店、醫院、商場、景點）：Overture Maps Foundation places，各來源授權見 https://docs.overturemaps.org/attribution/ 。

本資料夾的衍生資料庫同樣以 ODbL 提供。`terms.json` 是自編的中、日、泰、英地名對照，由 `tools/terms.txt` 產生。
