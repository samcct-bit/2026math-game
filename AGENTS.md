# 2026math-game

## 專案目的

給國小學生使用的四上數學闖關遊戲，涵蓋十個單元、兩個綜合複習關與既有互動教具。

## 開發約定

- 介面文字使用繁體中文（臺灣）。
- 每單元一局 12 題，每題 20 分，滿分 240 分。
- 題目在同一學生的最近三次挑戰中不得重複；瀏覽器關閉後以 `sessionStorage` 清除該學生的暫存紀錄。
- 排行榜資料只透過 `/api/scores` 存取，不在前端信任分數。
- 不要把資料庫連線字串提交到 Git。

## 執行

1. 複製 `.env.example` 為 `.env.local` 並填入 Vercel Postgres 連線資訊（正式環境於 Vercel 設定）。
2. `npm install`
3. `npm run dev`（需要 Vercel CLI）
