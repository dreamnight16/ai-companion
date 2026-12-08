**Language:** [English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

# Yumema (梦间)

[![Version](https://img.shields.io/badge/version-0.4.1-blue)]()
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey)]()

> A quiet desktop space for conversation, memory, and the routines you choose.

A desktop companion built around a configurable language model. Define a profile,
keep a local conversation history, and connect in-app, through QQ, or via WeChat.
Install it, complete the setup, and start a conversation.

**Current source version: v0.4.1** — desktop and mobile consume the public `companion-engine` package API.

![Yumema desktop chat interface in the DNDL 3.0 paper theme](docs/readme/chat.png)

*DNDL 3.0 paper theme at 1440×900, captured from the current renderer build. The profile and conversation come from local mock IPC data; the replies are fixtures, not model output.*

![Yumema desktop chat interface in the DNDL 3.0 terminal theme](docs/readme/chat-terminal.png)

*The same shell in the terminal theme; the theme toggle is in the top bar.*

---

## Features

- **Desktop App** — macOS / Windows / Linux, installable build, auto-update
- **Guided Setup** — Profile, model, and channel configuration in one wizard
- **DNDL 3.0 Interface** — Precision Paper shell with a 56 px rail, a persona dossier, a numbered message ledger, and four font roles from the shared design language
- **Direct Chat** — In-app chat with real token streaming and a stop control
- **Visible Failures** — Provider errors and blocked replies stay in the conversation instead of closing it silently
- **QQ Bot** — Connect to QQ groups/DMs, QR code login
- **WeChat Bot** — Connect to WeChat DMs/groups, one-click Docker launch in-app
- **Configurable Profile** — Age, occupation, hobbies, speaking style, and routines
- **Time Awareness** — Knows morning/evening, weekends, holidays, initiates greetings
- **Scoped Memory** — Long-term memory stored per conversation scope; stale facts decay
- **Relationship Settings** — Choose the starting mode and adjust it over time
- **Safety Filtering** — Sensitive content filtering, privacy protection
- **Feedback Loop** — Built-in survey for product improvement

---

## Version Status

**v0.4.1** — Source version. Features are still iterating; feedback is welcome through the in-app survey. The package version does not imply that a store release exists.

The memory-scoping API and streaming error types used here live in `companion-engine`. Builds must resolve an engine version that contains them; this repository does not vendor a second copy of the runtime.

### Engine dependency (source builds)

`package.json` still declares `@sixtdreamnight/companion-engine@^0.5.0`. The 0.5.0 published on npm predates the streaming and scoped-memory APIs this tree calls, so `npm install` alone installs an incompatible engine. Until a new engine release is published, build the engine from a sibling checkout and replace the installed copy:

```bash
git clone https://github.com/dreamnight16/companion-engine.git ../companion-engine
cd ../companion-engine
npm install
npm run build

cd ../ai-companion
npm install
npm install --no-save ../companion-engine
```

`--no-save` links the checkout into `node_modules` without changing `package.json` or `package-lock.json`. Use npm, not pnpm: the tracked lockfile is `package-lock.json`.

---

## Quick Start

### Download

Download the installer for your platform from [Releases](https://github.com/dreamnight16/ai-companion/releases):

- **macOS**: `.dmg` image (Apple Silicon / Intel)
- **Windows**: `.exe` NSIS installer (x64 / ARM64)
- **Linux**: `.AppImage` executable (x64)

### Run from Source

```bash
# Prerequisites: Node.js 20+
git clone https://github.com/dreamnight16/ai-companion.git
cd ai-companion
npm install

# Tests
npm test

# Development mode
npm run dev

# CLI mode (terminal chat)
npm start --terminal

# CLI setup wizard
npm run setup
```

---

## Tech Stack

| Layer | Technology |
|-------|-------------|
| Desktop Framework | Electron 41 |
| Build Tooling | electron-vite 5 |
| Frontend | React 19 + TypeScript + Tailwind CSS 4 |
| UI Components | shadcn/ui + Radix UI + lucide-react |
| Design Language | DNDL 3.0 (vendored CSS, JS, and fonts) |
| Runtime | companion-engine (public package API) |
| AI Transport | Vercel AI SDK (Claude / GPT / DeepSeek) |
| QQ Adapter | NapCatQQ (OneBot v11) |
| WeChat Adapter | Gewechat HTTP API |
| Auto Update | electron-updater + GitHub Releases |
| Packaging | electron-builder (macOS/Windows/Linux dual-arch) |

---

## Directory Structure

```
ai-companion/
├── src/
│   ├── core/index.ts        # Re-export bridge to companion-engine
│   ├── shared/
│   │   ├── ipc-channels.ts  # Channel contract shared by preload and main
│   │   └── ipc-schemas.ts   # zod payload schemas
│   ├── adapters/            # QQ / WeChat protocol adapters
│   ├── cli/                 # Terminal entry points
│   ├── main/
│   │   ├── index.ts         # Window lifecycle, memory migration, auto-update
│   │   ├── preload.ts       # contextBridge API
│   │   ├── handler-utils.ts # Guard for handler registration
│   │   ├── ipc-handlers.ts  # App, settings, avatar, and data handlers
│   │   └── handlers/        # chat and setup handlers
│   └── renderer/            # React renderer (pages, components, hooks)
│       ├── styles/          # Product layout consuming --d3-* tokens
│       └── vendor/dndl3/    # DNDL 3.0 CSS, JS, and fonts
├── mobile/                  # React Native client
│   ├── App.tsx
│   └── src/                 # adapters, hooks, screens, lib
├── data/                    # Runtime data (profile, conversations, memory)
├── dist/                    # Build output
├── docs/                    # Project documentation
└── resources/               # App icons
```

---

## Runtime Boundary

`src/core/index.ts` only re-exports `@sixtdreamnight/companion-engine`. The Electron app and `mobile/` call that package directly for the pipeline, memory, provider construction, and safety checks; this repository does not copy them.

`src/shared/ipc-channels.ts` is the single channel contract. `preload.ts` and handler registration both read it, and registering a channel outside the contract throws instead of disappearing silently.

Long-term memory is written under `data/memory/<scope>/`. The desktop app uses the local profile id as the scope and calls `migrateLegacyMemory` once at startup. The migration copies the old global files and leaves them in place, so deleting the scoped directory returns to the previous state.

`chat:send` starts `processMessageStream` and returns a stream id. The main process forwards `chat:reply-delta`, `chat:reply-done`, and `chat:reply-error`; `chat:cancel` aborts the active stream. A chunk rejected by the output check is never sent, and the error event carries the safe replacement instead.

---

## Interface Design

The desktop UI uses DNDL 3.0 (Precision Paper). `src/renderer/vendor/dndl3/` carries `tokens.css`, `dndl.css`, `js/dndl.js`, and the shared fonts copied verbatim from `dreamnight-design`; hashes are recorded in `docs/DNDL-DECISIONS.md`. Product styles live in `src/renderer/styles/product.css` and only consume `var(--d3-*)`; the 2.0 `compat.css`, `ym-dndl2.css`, and vendor copy were removed. Fixed-layer values are never edited; focus outlines use `--d3-focus`.

Objects drive the layout: `Profile` fills the persona dossier, `Message` becomes a ledger row with a sequence number and byline, `MemoryFact` appears under memory, and `ChannelState` drives the QQ/WeChat status labels. `docs/object-model.md` lists properties, relations, actions, and component boundaries. The desktop window opens at 1440×900. Corners are square, spacing follows the 4 px scale, controls use 28/32/40/48 px heights, and shadows only explain elevation.

---

## WeChat Setup (Optional)

Yumema supports chatting via WeChat, powered by [Gewechat](https://github.com/Devo919/Gewechat):

- **One-click launch in-app**: In the setup wizard or settings page, click "Start Gewechat" — the app auto-checks Docker and starts the container
- **[Docker](https://www.docker.com/) must be pre-installed**

Manual deployment:

```bash
docker run -itd -p 2531:2531 -p 2532:2532 --name=gewe gewe
```

WeChat and QQ can be configured simultaneously and toggled in settings at any time.

---

## Documentation

- [Object model](docs/object-model.md) — Profile, Session, Message, MemoryFact, ChannelState, and component boundaries
- [FAQ](docs/faq.md) — QQ QR login, API Keys, NapCatQQ
- [Changelog](docs/CHANGELOG.md) — Version history
- [Roadmap](docs/ROADMAP.md) — Planned features and schedule

---

## Important Notes

- AI-generated content does not represent the author's views. This software is for learning and entertainment.
- QQ uses third-party protocols — account ban risk exists. Use a secondary account.
- AI API usage is metered — frequent chatting will incur costs.
- This companion cannot replace real human relationships. Maintain real-life social connections.
- Protect your privacy — do not share ID numbers, bank cards, or other sensitive information.

## Related

- [companion-engine](https://github.com/dreamnight16/companion-engine) — The core engine that powers this app

## License

[GPL-3.0](LICENSE)

---

<div align="center">

**Language / 语言 / 言語**

[**English**](README.md) | [**简体中文**](README.zh-CN.md) | [**繁體中文**](README.zh-Hant.md) | [**日本語**](README.ja.md)

</div>
