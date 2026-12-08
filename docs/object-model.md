# Yumema 对象模型

DNDL 3.0（Precision Paper）的界面顺序是信息对象 → 属性 → 关系 → 动作 → 空间。这里记录 Yumema 桌面端当前实现的对象边界：组件只消费对象，不自行拼装业务状态；颜色、形状、字体与运动来自 `--d3-*` token。

## 角色 Profile

| 项 | 内容 |
| --- | --- |
| 属性 | `name`、`relationship`、`mode`、`city`、`occupation`、`user_nickname`、`custom_style`、本地头像 |
| 关系 | 一个数据根目录对应一个本地角色；会话、消息、长期记忆都归属于这个角色 |
| 动作 | 启动时读取、设置中修改、更换头像 |
| 空间 | 56px 轨道与 56px 顶栏内的左侧角色档案 panel：方形头像、名字、关系、本机状态、事实表、记忆说明、模型入口 |
| 实现 | `src/shared/ipc-schemas.ts` 的 `profileSchema`；`data/profile.json` |

`custom_style` 是对象，字段为 `emoticons`、`verbal_tics`、`catchphrases`、`typing_quirks`。它不是一段自由文本。

## 会话 Session

| 项 | 内容 |
| --- | --- |
| 属性 | 本地作用域 `gui-user`、短时消息列表、默认读取 24 条（上限 200）、按天分组 |
| 关系 | 属于当前角色；一条会话包含多条消息；长期记忆使用同一作用域 |
| 动作 | 发送、读取历史、重新生成、停止生成、导出 JSON/TXT/Markdown |
| 空间 | 右侧会话台账：标题、记录数、按天分隔的消息流、底部输入区 |
| 实现 | `chat:send` / `chat:load-history` / `chat:regenerate` / `chat:cancel` / `chat:export`；`data/conversations/` |

## 消息 Message

| 项 | 内容 |
| --- | --- |
| 属性 | `role`（user/partner）、`content`、`time`、`streaming`、`error` |
| 关系 | 属于一个会话和一个日期分组；最后一条伴侣消息可重新生成；反馈与纠错挂在单条消息上 |
| 动作 | 流式累积、停止、重新生成、点赞/点踩、纠错、导出 |
| 空间 | 三列台账：序号 / 头像 / 正文；用户消息镜像排列；流式时正文尾部显示光标 |
| 实现 | `src/renderer/hooks/useChat.ts` 的 `ChatMessage`；`chat:reply-delta`、`chat:reply-done`、`chat:reply-error` |

失败的回复保留在消息流中并显示原因；中断的回复保留已生成部分，不写入下一轮历史。

## 记忆 MemoryFact

| 项 | 内容 |
| --- | --- |
| 属性 | `topic`、`content`、`importance`，以及引擎维护的反馈元数据 |
| 关系 | 与当前角色作用域绑定；设置中的修改直接落到 `data/memory/<scope>/` |
| 动作 | 读取、修改重要度、修改内容、删除 |
| 空间 | 设置对话框的记忆列表；角色档案中的记忆说明只做入口提示 |
| 实现 | `memory:get-facts` / `memory:update-fact` / `memory:delete-fact`；长期记忆按作用域隔离，旧全局文件只做复制迁移 |

## 渠道 ChannelState

| 项 | 内容 |
| --- | --- |
| 属性 | 渠道（QQ/微信）、状态（未启动/启动中/等待扫码/已连接/错误）、可操作按钮 |
| 关系 | 属于桌面应用，不属于某个会话；连接状态影响设置页和侧栏提示 |
| 动作 | 启动、停止、扫码、查看错误 |
| 空间 | 84px 轨道底部的渠道行；设置与反馈对话框中的详情 |
| 实现 | `napcat:get-status` / `napcat:start` / `napcat:stop` / `wechat:get-status` / `wechat:start` / `wechat:stop` |

## 组件边界

| 组件 | 消费对象 | 不负责 |
| --- | --- | --- |
| `ChatWindow` | Profile、ChannelState、Message[] | 生成回复、读写文件 |
| `MessageList` | Message[]、typing/composing | 决定消息内容或重试 |
| `MessageBubble` | 单条 Message | 会话级状态 |
| `SettingsDialog` | Profile、MemoryFact[]、AI 配置 | 直接写磁盘 |
| 主进程 handler | 上述对象与文件 | 视觉呈现 |

视觉接入以 `src/renderer/vendor/dndl3/{tokens.css,dndl.css,js/dndl.js}` 与 `assets/fonts/` 为唯一来源；产品自己的 `product.css` 只做对象到空间的组合，只消费 `var(--d3-*)`，不写固定层数值。2.0 的 `ym-dndl2.css`、`legacy-product.css` 与 `compat.css` 已删除。
