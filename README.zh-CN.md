**语言 / Language:** [English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

# 梦间 / Yumema

[![Version](https://img.shields.io/badge/version-0.4.1-blue)]()
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey)]()

> 一个安静的桌面空间，用来聊天、整理记忆和设置日常互动。

**当前源码版本：v0.4.1** — 桌面端与移动端都通过 `companion-engine` 的公开包 API 接入。

梦间 (Yumema) 是一个以可配置语言模型为基础的桌面伴侣应用。你可以设置资料、说话方式和记忆，通过 QQ、微信或应用内聊天。完成向导后即可开始使用。

![梦间桌面会话界面（DNDL 3.0 paper 主题）](docs/readme/chat.png)

*DNDL 3.0 paper 主题，1440×900，截取自当前渲染层构建。资料与会话来自本地 mock IPC 数据，图中回复是测试夹具，不是真实模型输出。*

![梦间桌面会话界面（DNDL 3.0 terminal 主题）](docs/readme/chat-terminal.png)

*同一外壳的 terminal 主题；主题切换在顶栏。*

---

## 功能

- **桌面应用** — macOS / Windows / Linux，可安装构建，支持自动更新
- **引导式设置** — 在一个向导里完成资料、模型和渠道配置
- **DNDL 3.0 界面** — Precision Paper 外壳：56 px 轨道、角色档案、带编号的消息台账，以及共享设计语言的四种字体角色
- **直接聊天** — 应用内聊天，逐 token 流式显示，可随时停止
- **失败可见** — 供应商错误和被拦截的回复留在对话里，而不是悄悄结束本轮
- **QQ 机器人** — 接入 QQ 群聊/私聊，扫码登录
- **微信机器人** — 接入微信私聊/群聊，应用内一键启动 Docker 服务
- **资料可配置** — 年龄、职业、爱好、说话方式和日常节奏
- **时间感知** — 知道早晚、周末、节日，会主动问候
- **记忆作用域** — 长期记忆按会话作用域存放，陈旧事实随时间衰减
- **关系设置** — 选择初始模式，并可随时调整
- **安全过滤** — 敏感内容过滤，保护隐私
- **测试反馈** — 内置问卷，帮助产品持续改进

---

## 版本状态

**v0.4.1** — 源码版本，功能仍在迭代。使用后欢迎通过内置问卷提交反馈。这个版本号不代表应用商店已发布对应版本。

记忆作用域 API 和流式错误类型位于 `companion-engine`。构建时必须解析到包含这些改动的引擎版本；本仓库不内置第二份 runtime。

### 引擎依赖（源码构建）

`package.json` 仍声明 `@sixtdreamnight/companion-engine@^0.5.0`。npm 上已发布的 0.5.0 早于本代码使用的流式与记忆作用域 API，单独执行 `npm install` 会装到不兼容的引擎。新的引擎版本发布前，从同级目录构建并替换已安装副本：

```bash
git clone https://github.com/dreamnight16/companion-engine.git ../companion-engine
cd ../companion-engine
npm install
npm run build

cd ../ai-companion
npm install
npm install --no-save ../companion-engine
```

`--no-save` 只把本地 checkout 链接进 `node_modules`，不改 `package.json` 或 `package-lock.json`。请使用 npm，不要用 pnpm：仓库跟踪的锁文件是 `package-lock.json`。

---

## 快速开始

### 下载安装

从 [Releases](https://github.com/dreamnight16/ai-companion/releases) 下载对应平台安装包：

- **macOS**: `.dmg` 安装镜像 (Apple Silicon / Intel)
- **Windows**: `.exe` NSIS 安装程序 (x64 / ARM64)
- **Linux**: `.AppImage` 可执行文件 (x64)

### 从源码运行

```bash
# 前置要求：Node.js 20+
git clone https://github.com/dreamnight16/ai-companion.git
cd ai-companion
npm install

# 测试
npm test

# 开发模式
npm run dev

# CLI 模式（终端聊天）
npm start --terminal

# CLI 设置向导
npm run setup
```

---

## 技术栈

| 层 | 技术 |
|---|---|
| 桌面框架 | Electron 41 |
| 构建工具 | electron-vite 5 |
| 前端 | React 19 + TypeScript + Tailwind CSS 4 |
| UI 组件 | shadcn/ui + Radix UI + lucide-react |
| 设计语言 | DNDL 3.0（随仓库分发的 CSS、JS 与字体） |
| 运行时 | companion-engine（公开包 API） |
| AI 传输 | Vercel AI SDK (Claude / GPT / DeepSeek) |
| QQ 适配 | NapCatQQ (OneBot v11) |
| 微信适配 | Gewechat HTTP API |
| 自动更新 | electron-updater + GitHub Releases |
| 打包 | electron-builder (macOS/Windows/Linux 双架构) |

---

## 目录结构

```
ai-companion/
├── src/
│   ├── core/index.ts        # 对 companion-engine 的再导出桥
│   ├── shared/
│   │   ├── ipc-channels.ts  # preload 与主进程共用的通道契约
│   │   └── ipc-schemas.ts   # IPC 载荷的 zod 结构
│   ├── adapters/            # QQ / 微信协议适配
│   ├── cli/                 # 终端入口
│   ├── main/
│   │   ├── index.ts         # 窗口生命周期、记忆迁移、自动更新
│   │   ├── preload.ts       # contextBridge API
│   │   ├── handler-utils.ts # 注册通道时的契约守卫
│   │   ├── ipc-handlers.ts  # 应用、设置、头像与数据通道
│   │   └── handlers/        # chat 与 setup 通道
│   └── renderer/            # React 渲染进程（pages / components / hooks）
│       ├── styles/          # 消费 --d3-* token 的产品布局
│       └── vendor/dndl3/    # DNDL 3.0 的 CSS、JS 与字体
├── mobile/                  # React Native 客户端
│   ├── App.tsx
│   └── src/                 # adapters / hooks / screens / lib
├── data/                    # 运行时数据（资料、对话、记忆）
├── dist/                    # 构建输出
├── docs/                    # 项目文档
└── resources/               # 应用图标
```

---

## 运行时边界

`src/core/index.ts` 只做 `@sixtdreamnight/companion-engine` 的再导出。桌面端和 `mobile/` 都直接调用该包的管道、记忆、供应商构造与安全检查；本仓库不复制这些实现。

`src/shared/ipc-channels.ts` 是唯一的通道契约。`preload.ts` 和主进程注册都读取它；注册契约之外的通道会直接抛错，而不是悄悄缺失。

长期记忆写在 `data/memory/<scope>/` 下。桌面端用本地资料 id 作为作用域，启动时调用一次 `migrateLegacyMemory`；迁移只做复制，旧全局文件保留，删掉作用域目录即可回到迁移前状态。

`chat:send` 启动 `processMessageStream` 并返回 stream id。主进程转发 `chat:reply-delta`、`chat:reply-done`、`chat:reply-error`；`chat:cancel` 中止当前流。被输出检查拦下的片段不会发送，错误事件里带的是安全替换文本。

---

## 界面设计

桌面 UI 使用 DNDL 3.0（Precision Paper）。`src/renderer/vendor/dndl3/` 存放从 `dreamnight-design` 原样复制的 `tokens.css`、`dndl.css`、`js/dndl.js` 与共享字体，哈希记录在 `docs/DNDL-DECISIONS.md`。产品样式在 `src/renderer/styles/product.css`，只消费 `var(--d3-*)`；2.0 的 `compat.css`、`ym-dndl2.css` 与 vendor 副本已删除。固定层数值不改动；焦点轮廓使用 `--d3-focus`。

布局由对象驱动：`Profile` 填角色档案，`Message` 渲染为带序号和署名的台账行，`MemoryFact` 显示在记忆区，`ChannelState` 驱动 QQ/微信状态文案。`docs/object-model.md` 列出属性、关系、动作和组件边界。桌面窗口默认 1440×900。默认直角，间距取 4 的倍数，控件高 28/32/40/48，阴影只解释层级。

---

## 微信接入（可选）

梦间支持通过微信与 AI 伴侣聊天，基于 [Gewechat](https://github.com/Devo919/Gewechat) 服务：

- **应用内一键启动**：在设置向导或设置页面点击「启动 Gewechat」，应用会自动检查 Docker 环境并启动容器
- **需预先安装 [Docker](https://www.docker.com/)**

如需手动部署：

```bash
docker run -itd -p 2531:2531 -p 2532:2532 --name=gewe gewe
```

微信与 QQ 可同时配置，也可随时在设置中启用/停用。

---

## 文档

- [对象模型](docs/object-model.md) — Profile、Session、Message、MemoryFact、ChannelState 与组件边界
- [常见问题](docs/faq.md) — QQ 扫码、API Key、NapCatQQ
- [更新日志](docs/CHANGELOG.md) — 版本变更记录
- [路线图](docs/ROADMAP.md) — 版本规划与排期

---

## 重要提醒

- **AI 内容不代表作者立场**，本软件仅供学习娱乐
- **QQ 使用第三方协议**，存在封号风险，建议使用小号
- **AI API 按量计费**，频繁聊天会产生费用
- **TA 不能替代真实人际关系**，请保持现实生活中的社交
- **保护隐私**，勿透露身份证、银行卡等敏感信息

## 相关项目

- [companion-engine](https://github.com/dreamnight16/companion-engine) — 驱动本应用的核心引擎

## License

[GPL-3.0](LICENSE)

---

<div align="center">

**Language / 语言**

[**English**](README.md) | [**简体中文**](README.zh-CN.md) | [**繁體中文**](README.zh-Hant.md) | [**日本語**](README.ja.md)

</div>
