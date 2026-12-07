# Changelog

> **Versioning note:** The `v1.0.0-beta.*` tags (beta.2 → beta.8, April–May 2026) belong to an
> early parallel release line that was superseded by the stable `0.x` series. Highlights from that
> line — shadcn/ui refactor, AI config GUI, sakura-pink theme, unified title bar, WeChat
> integration, avatar upload, and data reset — were folded into the stable `0.x` releases.
> Development follows `0.x`; the `v1.0.0-beta.*` tags are historical and no longer maintained.
> `package.json` reflects the latest stable `0.x` tag.

## [0.4.1] - 2026-12-07

### Fixed

- Desktop packaging now installs `@sixtdreamnight/companion-engine` 0.5.1 from its GitHub Release tarball. The npm 0.5.0 tarball pointed its runtime entry at `src/index.ts`, which Electron's Node runtime rejects with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`; 0.4.0's packaged app could therefore open only an error dialog.
- The rebuilt NSIS installer was launched and checked: the real window "梦间 / Yumema" renders the onboarding screen, with no main-process error dialog.

## [0.4.0] - 2026-12-07

### Changed — DNDL 2.0

- The desktop conversation interface was rebuilt on DNDL 2.0 (upstream revision 72b8eb4). Vendored CSS, JavaScript and tokens match upstream byte-for-byte.
- The chat ledger, persona panel, composer and empty/failure states now use the 2.0 shape, type, colour and motion tokens.

### Verified

- TypeScript checks for the node and web configurations, 4 Vitest files (66 tests), and the electron-vite production build pass against this source tree. Screenshots use the local mock provider; no live model was called.

## [0.3.0] - 2026-10-08

### Added — DreamNight Design Language (DNDL v1.0)

- **Brand adoption**: the interface was redesigned against DNDL v1.0 (implementation 1.1.0).
  `tokens.css`, `materials.css`, `motion.css` and `LICENSE` are vendored verbatim at a pinned
  version with a `VERSION` provenance file, keeping the files side by side. No brand value was
  modified in place.
- **Geometry & typography**: square corners, large brand colour fields, and display-scale type
  instead of decorative container stacking.
- **Legibility**: text on colour fields uses `--dn-text-on-color`; secondary small text on light
  backgrounds uses `--dn-text-secondary`. Contrast was measured per WCAG rather than dimmed with
  element-level opacity.
- **Accessibility**: interactive targets use `--dn-target-min`; focus is visible; supports
  `prefers-reduced-motion`, transparency-off and `forced-colors` fallbacks; state is no longer
  conveyed by colour alone.
- **Information architecture**: page structure and navigation were rebuilt around the product's
  real content rather than recoloured.

## v0.2.3 (2026-10-08)

- **Mobile app**: standalone React Native app in `mobile/` (RNFS StorageAdapter, AsyncStorage KVStore, 8-step setup wizard, FlatList chat UI, dark mode, memory management)
- **Dependencies**: companion-engine bumped to `^0.5.0` (mutex file locks, circuit breaker, structured logging, API-key encryption infrastructure)
- **Reliability**: NapCatQQ auto-restart on crash (3 retries, 5s interval); friendly EADDRINUSE port-conflict error
- **CI**: electron-vite build step added for full type checking (main + preload + renderer)

## v0.2.2 (2026-06-05)

### Security Fixes
- **macOS hardening**: enable `hardenedRuntime` and `gatekeeperAssess` in `electron-builder.yml`
- **Shell injection**: replace `execSync` with `spawn(shell: false)` in `extractZip`
- **Renderer isolation**: explicit `nodeIntegration: false` and `sandbox: true`; add dev-mode CSP meta tag in `index.html`; remove unreferenced `chat:export` channel from the handler whitelist

### Documentation
- Complete `zh-Hant` and `ja` README translations
- Add community health files (`CODE_OF_CONDUCT.md`, `SECURITY.md`, `CONTRIBUTING.md`, `.editorconfig`) and GitHub issue/PR templates
- Split README into 4 languages (EN, zh-CN, zh-Hant, JA)

### CI
- Drop Node 18 from CI

## v0.2.1 (2026-05-24)

- **Refactor**: clean up `src/core/` — remove 21 duplicate source files and 3 test files + `stages/` already covered by companion-engine's 111 tests
- Delegate all core imports to the `@sixtdreamnight/companion-engine` package; `src/core/index.ts` kept as a thin re-export bridge
- Fix `QuickStartStep.tsx` import: `src/core/role-templates` → `companion-engine`
- Add CI workflow (`tsc --noEmit` + vitest on Node 18/20/22)

## v0.2.0 (2026-05-24)

### Security Fixes
- **macOS hardening**: `hardenedRuntime: true`, `gatekeeperAssess: true` in `electron-builder.yml`
- **Renderer sandbox**: `sandbox: true` in `webPreferences`
- **Crash logs**: stack traces sanitized (api_key, token, secret masked)
- **NapCatQQ download**: file size verification + SHA256 checksum validation (when provided)
- **Docker**: image digest pinning note in `wechat-manager.ts`

### Bug Fixes
- **Renderer import**: `QuickStartStep.tsx` now imports from local `src/core/role-templates` instead of npm package (fixes build)
- **Scheduler**: cron callbacks wrapped in try-catch
- **Config**: empty config updates rejected by Zod schema
- **IPC**: stale `chat:export` channel removed from handler allowlist
- **Channels**: handler-utils and preload channel lists synchronized

## v0.1.1 (2026-05-23)
- Security audit fixes

## v0.1.0 (2026-05-16)
- Initial Electron build with AI companion engine
