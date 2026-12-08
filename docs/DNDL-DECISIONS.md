# DNDL 3.0 迁移决策记录

本文件记录 ai-companion 从 DNDL 2.0 迁移到 3.0（Precision Paper）时偏离固定层的决定。
固定层 \`tokens.css\`、\`dndl.css\`、\`js/dndl.js\` 与 \`assets/fonts\` 逐字节复制自 dreamnight-design，
SHA256 与 \`audit/dndl3-migration/MIGRATION-CONTRACT.md\` 一致；下表只涉及产品层。

| 条款 | 决定 | 原因 | 影响 |
| --- | --- | --- | --- |
| 外壳 / rail | 84px 自绘 rail 改为 \`.d3-rail\` 56px，01–04 索引真实可点 | 3.0 唯一外壳几何，导航入口保留 | 会话、搜索、设置、反馈四个入口不减少 |
| 外壳 / topbar | 新增 \`.d3-topbar\`，品牌、导航、模型 meta、QQ/微信状态、主题切换 | 3.0 要求顶部条承载导航与状态 | 状态用 \`.d3-status\` + 文字，不只靠颜色 |
| 设置层 | 保留 Radix Dialog 原语，外观由 \`.d3-dialog\` 规则接管 | 不改业务逻辑与焦点管理，只换视觉 | Esc 关闭、焦点归还保持原实现 |
| 向导 | \`.ym-setup\` 栅格改为 3.0 间距与直角；步骤与 IPC 不变 | 16 步流程属于业务 | 步骤文案、校验、持久化零改动 |
| 聊天流 | 消息改为 \`.ym-line\` + \`.d3-mono\` 序号 + \`.d3-btn--ghost\` 操作 | 3.0 编号账本与 4/8px 间距 | 流式光标、停止、纠错、导出逻辑保留 |
| 动效 | 删除 \`ym-pulse\`、\`ym-spin\` 无限动画；状态改用静态 \`.d3-status\` 与文字 | 3.0 禁止无限循环，动效只解释状态 | 加载态仍有文字与形状提示 |
| 字体 | 仅使用 \`--d3-font-display/sans/narrow/mono\` 四角色 | 3.0 硬规则 | 标题宋体、数字窄体、技术信息等宽 |
| 设置导航 | 竖向 Tab 保留在 \`.d3-nav\` 内，面板用 \`.d3-panel\` 分区 | 5 个设置分项信息架构不变 | 焦点顺序与键盘操作保持 |
| 旧资产 | 删除 \`vendor/dndl\`（2.0 三文件与旧字体） | 契约要求旧 vendor 引用为 0 | \`globals.css\` 只引 \`vendor/dndl3\` |
| 错误 / 404 兜底 | NotFound 与 ErrorBoundary 外层补 `.ym-app` | Radix 的 `appearance="light"` 画布不随 DNDL 主题翻转，terminal 下会出现白底浅字 | 兜底页背景与文字使用 `--d3-canvas` / `--d3-ink`，两主题均可读 |

## 未验证边界（环境受限）

- 本机沙箱禁止 esbuild 子进程（\`spawn EPERM\`），\`electron-vite build\` 与真实渲染截图无法执行。
- 已通过 \`npm run typecheck\`（node + web 双配置，exit 0）与源码级审计；打包产物与截图标记为未验证，不伪造。
