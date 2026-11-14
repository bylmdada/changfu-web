# 宜蘭縣長期照護及社會福祉推廣協會官方網站專案說明

這是一個為宜蘭縣長期照護及社會福祉推廣協會設計的現代化、響應式官方網站。本專案採用純前端架構（HTML/CSS/JS），搭配 JSON 資料驅動內容，目標是提供一個高效、易維護且具備高無障礙標準的資訊平台。

## ✨ 專案特色

- **資料驅動 (Data-Driven)**：核心內容（如新聞、據點、服務項目）皆透過 `data/site-data.json` 管理，無需修改 HTML 即可更新內容。
- **蘭陽日出設計系統**：
  - **配色**：暖紙色中性色階，logo 的琥珀色（`#EA9026`）是唯一的強調色；文字用較深的琥珀（`#8A4F00`）以符合對比。
  - **字體**：大標題用 Noto Serif TC，介面用 Noto Sans TC，內文 18px，方便長輩與照顧者閱讀。
  - **宜蘭縱線**：首頁的據點地圖依鄉鎮概略位置（示意用）繪製，與類型篩選、據點卡片連動。
  - **服務時段狀態點**：依台北時間顯示目前是否在週一至週五 08:00–17:00 的服務時段（不含國定假日判斷）。
  - **動態克制**：只有進場與捲動揭示，全部尊重 `prefers-reduced-motion`。
- **無障礙友善 (Accessibility)**：
  - **閱讀輔助**（放大字體、高對比模式）：桌機是左下角的浮動按鈕，手機放在選單裡，並會記住使用者的選擇。
  - skip link、可見的焦點框、鍵盤可操作的選單與地圖、完整的 ARIA 標籤；文字對比皆達 WCAG AA。
- **響應式設計 (RWD)**：完美支援手機、平板與桌上型電腦。

## 🚀 快速開始

### 1. 環境準備

本專案為靜態網站，但由於使用了 `fetch` API 讀取 JSON 資料，**強烈建議**透過本地網頁伺服器 (Local Web Server) 運行，以避免瀏覽器的 CORS 安全限制問題。

您可以使用任何靜態伺服器軟體，以下以 Python 為例（Mac/Linux 系統通常已內建）。

### 2. 啟動專案

打開終端機 (Terminal)，進入專案資料夾：

```bash
cd "/Users/feng/Desktop/changfu web"
```

啟動 Python 簡易伺服器：

```bash
# Python 3 (推薦)
python3 -m http.server 8080
```

### 3. 瀏覽網站

打開瀏覽器，訪問以下網址：

[http://localhost:8080](http://localhost:8080)

## 📂 專案結構

```
changfu web/
├── index.html          # 首頁
├── about.html          # 關於我們
├── services.html       # 核心業務
├── news.html           # 最新消息
├── courses.html        # 課程訓練
├── jobs.html           # 招募徵才
├── contact.html        # 聯絡我們
├── css/
│   └── style.css       # 全站樣式表（:root 是設計代幣：色彩、字級、間距、動態）
├── js/
│   ├── main.js         # 資料載入與元件渲染（模板在這裡）
│   ├── ui.js           # 互動與動態（據點篩選與地圖、服務時段、進場）
│   ├── api.js          # Google Sheets (CSV) 資料來源
│   └── config.js       # 外部表單與遠端資料開關
├── assets/
│   ├── images/         # 網站圖片（WebP）；og-share.png 是社群分享圖
│   └── icons/          # favicon / apple-touch-icon
└── data/
    └── site-data.json  # 網站核心資料庫 (JSON 格式)
```

## 📝 如何維護與更新

### 更新網站內容 (新聞、據點、服務)
直接編輯 `data/site-data.json` 檔案。

- **新增新聞**：在 `news` 陣列中加入新的物件。
- **修改據點**：在 `serviceLocations` 中修改據點資訊。
- **調整組織資訊**：修改 `organization` 物件內的電話、地址等。

### 修改樣式 (CSS)
編輯 `css/style.css`。

- **全站配色/字體/間距**：修改檔案頂部的 `:root` 變數區塊（間距都在 4px 網格上）。
- **無障礙模式**：搜尋 `Display modes`（高對比）與 `text-large`（放大字體）。
- 不要在 HTML 或 `main.js` 的模板裡寫 inline `style`，請在 CSS 裡加 class。

### 更換或新增圖片
- 圖片放在 `assets/images/`，格式用 WebP。原本的 PNG 原檔可留在旁邊備查，網站不會載入它們。
- **服務據點照片需要兩個尺寸**：`名稱.webp`（約 960px 方圖）與 `名稱-sm.webp`（約 480px，列表縮圖）。`data/site-data.json` 只要填前者，縮圖由程式自動推導。
- 轉檔範例：`ffmpeg -i 原圖.png -vf scale=960:960 -c:v libwebp -quality 80 名稱.webp`。
- 圖片裡請不要放招牌、文字或標誌（會與網頁文字不一致），社群分享圖 `og-share.png`（1200×630）也一樣。

## 🛠 技術堆疊

- **核心**：HTML5, CSS3, JavaScript (ES6+)
- **資料交換**：JSON
- **外部依賴**：
  - Google Fonts (Noto Sans TC、Noto Serif TC)
  - Phosphor Icons（unpkg，已釘版本 2.1.2）
  - (本專案無使用 jQuery 或其他大型框架，保持輕量化)

---
© 2026 社團法人宜蘭縣長期照護及社會福祉推廣協會

## AI 搜尋內容維護

更新網站資料、服務卡片或 FAQ JSON-LD 後，執行 `node scripts/sync-search-content.cjs` 產生可直接爬取的 HTML 與 llms 文件，再執行 `python3 scripts/check-search-readiness.py` 驗證。詳見 [AEO／GEO 準備度報告](SEARCH_READINESS.md)。
