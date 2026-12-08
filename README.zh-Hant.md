**語言 / Language:** [English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

# 夢間 / Yumema

[![Version](https://img.shields.io/badge/version-0.4.1-blue)]()
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey)]()

> 一個安靜的桌面空間，用來聊天、整理記憶和設定日常互動。

**目前原始碼版本：v0.4.1** — 桌面端與行動端都透過 `companion-engine` 的公開套件 API 接入。

夢間 (Yumema) 是一個以可設定語言模型為基礎的桌面伴侶應用。你可以設定資料、說話方式和記憶，透過 QQ、微信或應用程式內聊天。完成精靈後即可開始使用。

![夢間桌面會話介面（DNDL 3.0 paper 主題）](docs/readme/chat.png)

*DNDL 3.0 paper 主題，1440×900，截取自目前渲染層建置。資料與會話來自本機 mock IPC 資料，圖中回覆是測試替身，不是真實模型輸出。*

![夢間桌面會話介面（DNDL 3.0 terminal 主題）](docs/readme/chat-terminal.png)

*同一外殼的 terminal 主題；主題切換位於頂欄。*

---

## 功能

- **桌面應用** — macOS / Windows / Linux，可安裝建置，支援自動更新
- **引導式設定** — 在同一個精靈中完成資料、模型與渠道設定
- **DNDL 3.0 介面** — Precision Paper 外殼：56 px 軌道、角色檔案、帶編號的訊息台帳，以及共享設計語言的四種字型角色
- **直接聊天** — 應用程式內聊天，逐 token 串流顯示，可隨時停止
- **失敗可見** — 供應商錯誤與被攔截的回覆會留在對話中，不會悄悄結束本輪
- **QQ 機器人** — 接入 QQ 群聊/私聊，掃碼登入
- **微信機器人** — 接入微信私聊/群聊，應用程式內一鍵啟動 Docker 服務
- **資料可設定** — 年齡、職業、愛好、說話方式和日常節奏
- **時間感知** — 知道早晚、週末、節日，會主動問候
- **記憶作用域** — 長期記憶依會話作用域存放，陳舊事實隨時間遞減
- **關係設定** — 選擇初始模式，並可隨時調整
- **安全過濾** — 敏感內容過濾，保護隱私
- **測試回饋** — 內建問卷，幫助產品持續改進

---

## 版本狀態

**v0.4.1** — 原始碼版本，功能仍在迭代。使用後歡迎透過內建問卷提交回饋。這個版本號不代表應用程式商店已發布對應版本。

記憶作用域 API 與串流錯誤型別位於 `companion-engine`。建置時必須解析到包含這些改動的引擎版本；本儲存庫不內建第二份 runtime。

### 引擎依賴（原始碼建置）

`package.json` 仍宣告 `@sixtdreamnight/companion-engine@^0.5.0`。npm 上已發布的 0.5.0 早於本程式碼使用的串流與記憶作用域 API，單獨執行 `npm install` 會安裝到不相容的引擎。新的引擎版本發布前，從同層目錄建置並取代已安裝副本：

```bash
git clone https://github.com/dreamnight16/companion-engine.git ../companion-engine
cd ../companion-engine
npm install
npm run build

cd ../ai-companion
npm install
npm install --no-save ../companion-engine
```

`--no-save` 只把本機 checkout 連結進 `node_modules`，不改 `package.json` 或 `package-lock.json`。請使用 npm，不要用 pnpm：儲存庫追蹤的鎖定檔是 `package-lock.json`。

---

## 快速開始

### 下載安裝

從 [Releases](https://github.com/dreamnight16/ai-companion/releases) 下載對應平台安裝套件：

- **macOS**: `.dmg` 安裝映像檔 (Apple Silicon / Intel)
- **Windows**: `.exe` NSIS 安裝程式 (x64 / ARM64)
- **Linux**: `.AppImage` 可執行檔 (x64)

### 從原始碼執行

```bash
# 前置需求：Node.js 20+
git clone https://github.com/dreamnight16/ai-companion.git
cd ai-companion
npm install

# 測試
npm test

# 開發模式
npm run dev

# CLI 模式（終端聊天）
npm start --terminal

# CLI 設定精靈
npm run setup
```

---

## 技術棧

| 層 | 技術 |
|---|---|
| 桌面框架 | Electron 41 |
| 建置工具 | electron-vite 5 |
| 前端 | React 19 + TypeScript + Tailwind CSS 4 |
| UI 元件 | shadcn/ui + Radix UI + lucide-react |
| 設計語言 | DNDL 3.0（隨儲存庫分發的 CSS、JS 與字型） |
| 執行環境 | companion-engine（公開套件 API） |
| AI 傳輸 | Vercel AI SDK (Claude / GPT / DeepSeek) |
| QQ 適配器 | NapCatQQ (OneBot v11) |
| 微信適配器 | Gewechat HTTP API |
| 自動更新 | electron-updater + GitHub Releases |
| 打包 | electron-builder (macOS/Windows/Linux 雙架構) |

---

## 目錄結構

```
ai-companion/
├── src/
│   ├── core/index.ts        # 對 companion-engine 的再匯出橋
│   ├── shared/
│   │   ├── ipc-channels.ts  # preload 與主程序共用的通道契約
│   │   └── ipc-schemas.ts   # IPC 載荷的 zod 結構
│   ├── adapters/            # QQ / 微信協定轉接
│   ├── cli/                 # 終端機入口
│   ├── main/
│   │   ├── index.ts         # 視窗生命週期、記憶遷移、自動更新
│   │   ├── preload.ts       # contextBridge API
│   │   ├── handler-utils.ts # 註冊通道時的契約守衛
│   │   ├── ipc-handlers.ts  # 應用、設定、頭像與資料通道
│   │   └── handlers/        # chat 與 setup 通道
│   └── renderer/            # React 渲染程序（pages / components / hooks）
│       ├── styles/          # 消費 --d3-* token 的產品佈局
│       └── vendor/dndl3/    # DNDL 3.0 的 CSS、JS 與字型
├── mobile/                  # React Native 用戶端
│   ├── App.tsx
│   └── src/                 # adapters / hooks / screens / lib
├── data/                    # 執行時期資料（資料、對話、記憶）
├── dist/                    # 建置輸出
├── docs/                    # 專案文件
└── resources/               # 應用圖示
```

---

## 執行環境邊界

`src/core/index.ts` 只做 `@sixtdreamnight/companion-engine` 的再匯出。桌面端與 `mobile/` 都直接呼叫該套件的管線、記憶、供應商建構與安全檢查；本儲存庫不複製這些實作。

`src/shared/ipc-channels.ts` 是唯一的通道契約。`preload.ts` 與主程序註冊都讀取它；註冊契約之外的通道會直接拋錯，而不是悄悄消失。

長期記憶寫在 `data/memory/<scope>/` 下。桌面端以本機資料 id 作為作用域，啟動時呼叫一次 `migrateLegacyMemory`；遷移只做複製，舊全域檔案保留，刪除作用域目錄即可回到遷移前狀態。

`chat:send` 啟動 `processMessageStream` 並回傳 stream id。主程序轉發 `chat:reply-delta`、`chat:reply-done`、`chat:reply-error`；`chat:cancel` 中止目前串流。被輸出檢查攔下的片段不會送出，錯誤事件帶的是安全替換文字。

---

## 介面設計

桌面 UI 使用 DNDL 3.0（Precision Paper）。`src/renderer/vendor/dndl3/` 存放從 `dreamnight-design` 原樣複製的 `tokens.css`、`dndl.css`、`js/dndl.js` 與共享字型，雜湊記錄在 `docs/DNDL-DECISIONS.md`。產品樣式在 `src/renderer/styles/product.css`，只消費 `var(--d3-*)`；2.0 的 `compat.css`、`ym-dndl2.css` 與 vendor 副本已刪除。固定層數值不改動；焦點輪廓使用 `--d3-focus`。

佈局由物件驅動：`Profile` 填角色檔案，`Message` 渲染為帶序號和署名的台帳列，`MemoryFact` 顯示在記憶區，`ChannelState` 驅動 QQ／微信狀態文案。`docs/object-model.md` 列出屬性、關係、動作和元件邊界。桌面視窗預設 1440×900。預設直角，間距取 4 的倍數，控制項高 28/32/40/48，陰影只解釋層級。

---

## 微信整合（可選）

夢間支援透過微信與 AI 伴侶聊天，基於 [Gewechat](https://github.com/Devo919/Gewechat) 服務：

- **應用程式內一鍵啟動**：在設定精靈或設定頁面點擊「啟動 Gewechat」，應用程式會自動檢查 Docker 環境並啟動容器
- **需預先安裝 [Docker](https://www.docker.com/)**

如需手動部署：

```bash
docker run -itd -p 2531:2531 -p 2532:2532 --name=gewe gewe
```

微信與 QQ 可同時設定，也可隨時在設定中啟用/停用。

---

## 文件

- [物件模型](docs/object-model.md) — Profile、Session、Message、MemoryFact、ChannelState 與元件邊界
- [常見問題](docs/faq.md) — QQ 掃碼、API Key、NapCatQQ
- [更新日誌](docs/CHANGELOG.md) — 版本變更記錄
- [路線圖](docs/ROADMAP.md) — 版本規劃與排程

---

## 重要提醒

- **AI 內容不代表作者立場**，本軟體僅供學習娛樂
- **QQ 使用第三方協定**，存在封號風險，建議使用小帳號
- **AI API 按量計費**，頻繁聊天會產生費用
- **TA 不能替代真實人際關係**，請保持現實生活中的社交
- **保護隱私**，勿透露身分證、銀行卡等敏感資訊

## 相關專案

- [companion-engine](https://github.com/dreamnight16/companion-engine) — 驅動本應用的核心引擎

## License

[GPL-3.0](LICENSE)

---

<div align="center">

**Language / 語言**

[**English**](README.md) | [**简体中文**](README.zh-CN.md) | [**繁體中文**](README.zh-Hant.md) | [**日本語**](README.ja.md)

</div>
