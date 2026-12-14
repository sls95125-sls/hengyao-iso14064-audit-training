# 恒耀工業 × 恒耀國際｜ISO 14064-1 內稽實戰解謎互動教學簡報與線上認證系統

專為每年 **1 月 14 日** 恒耀工業（Boltun）與恒耀國際（QST）ISO 14064-1:2018 內部稽核員教育訓練與分組工作分配打造之網頁版互動教學簡報（60 分鐘課程設計）與線上測驗系統。

- **公開上課網址（GitHub Pages）**：https://sls95125-sls.github.io/hengyao-iso14064-audit-training/
- **三年溫盤與稽核缺失總結資訊圖表**：https://sls95125-sls.github.io/hengyao-iso14064-audit-training/infographic.html
- **直達線上認證考試**：https://sls95125-sls.github.io/hengyao-iso14064-audit-training/#exam
- **成績留存 Google 試算表**：[ISO14064-1 內稽教育訓練線上測驗成績留存表](https://docs.google.com/spreadsheets/d/1Ds4ifoJ9HiyzNJ0ApPURbLhdXteeInGAPImaiOlhEuw/edit)

---

## 課程架構（60 分鐘）

1. **00–05m 任務簡報**：恒耀工業（180,056 tCO₂e）與恒耀國際（56,550 tCO₂e）盤查概況、2024–2026 TÜV 五大高頻地雷統計與內稽四心法
2. **05–15m 關卡一：邊界與電力迷宮**（4 處真實案例找碴）
3. **15–25m 關卡二：類別一隱藏陷阱**（4 處真實案例找碴）
4. **25–35m 關卡三：係數與 GWP 密碼戰**（4 處真實案例找碴）
5. **35–45m 關卡四：類別三＆四億級重災區**（4 處真實案例找碴 + 下游運輸暴增 9 倍對比圖）
6. **45–50m 分組內部稽核工作分配**：完整恒耀工業（GM81A・14 組）與恒耀國際（GHG-P02-A・13 組）交叉查核表與高風險提示
7. **50–60m 線上認證考試（10 題單選）**：登入公司別／部門／員工編號，70 分及格、允許不限次數重考、即時寫入 Google 試算表

---

## 前後台串接啟用步驟（60 秒完成）

1. 開啟 [ISO14064-1 內稽教育訓練線上測驗成績留存表](https://docs.google.com/spreadsheets/d/1Ds4ifoJ9HiyzNJ0ApPURbLhdXteeInGAPImaiOlhEuw/edit)。
2. 上方選單點選「**擴充功能**」→「**Apps Script**」。
3. 將本儲存庫中的 [`Code.gs`](./Code.gs) 完整貼上並儲存（`Ctrl+S`）。
4. 點選右上角「**部署**」→「**新增部署作業**」→ 類型選「**網頁應用程式**」：
   - 執行身分：**我 (Me)**
   - 誰可以存取：**所有人 (Anyone)**
5. 完成授權後複製 `https://script.google.com/macros/s/.../exec` 網址。
6. 選擇以下任一種方式綁定前台：
   - **永久寫死（推薦）**：將該網址填入 `index.html` 的 `DEFAULT_GAS_URL` 常數並 push，所有學員開啟公開連結即自動連線。
   - **即時設定免改碼**：開啟公開網址右上角「**試算表設定**」貼上並儲存，即可產生含 `?gas=...` 之學員直連網址。
