import { useState, useEffect, useCallback } from "react";
import { Heart, Settings, MessageCircle, MessageSquare, Search, Send, MessageSquareHeart, Square } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useChat } from "../hooks/useChat";
import MessageList from "../components/chat/MessageList";
import Button from "../components/ui/Button";
import SettingsDialog from "../components/shared/SettingsDialog";
import UpdateToast from "../components/shared/UpdateToast";
import SurveyDialog, { shouldShowSurvey } from "../components/shared/SurveyDialog";
import { getModels } from "../lib/models";
import NapCatSetup from "./NapCatSetup";
import WeChatSetup from "./WeChatSetup";

type ChannelState = "connected" | "busy" | "off" | "error";

const CHANNEL_LABEL: Record<ChannelState, string> = {
  connected: "已连接",
  busy: "连接中",
  off: "未启动",
  error: "异常",
};

function channelState(status: string): ChannelState {
  if (status === "connected") return "connected";
  if (["downloading", "extracting", "configuring", "starting", "waiting-qr", "checking", "pulling"].includes(status)) return "busy";
  if (status === "error" || status === "no-docker") return "error";
  return "off";
}

const RELATION_LABEL: Record<string, string> = { girlfriend: "女朋友", boyfriend: "男朋友" };
const MODE_LABEL: Record<string, string> = { direct: "直接情侣", slow_burn: "养成模式" };

/** 渠道连接状态 —— 来自主进程真实状态，不轮询、不编造 */
function useChannelStatus() {
  const [qq, setQq] = useState<string>("stopped");
  const [wechat, setWechat] = useState<string>("stopped");

  useEffect(() => {
    let mounted = true;
    window.api.getNapCatStatus().then((s: unknown) => {
      if (mounted) setQq((s as { status?: string })?.status ?? "stopped");
    }).catch(() => {});
    window.api.getWeChatStatus().then((s: unknown) => {
      if (mounted) setWechat((s as { status?: string })?.status ?? "stopped");
    }).catch(() => {});
    const unsubQq = window.api.on("napcat:status-changed", (s: unknown) => {
      setQq((s as { status?: string })?.status ?? "stopped");
    });
    const unsubWc = window.api.on("wechat:status-changed", (s: unknown) => {
      setWechat((s as { status?: string })?.status ?? "stopped");
    });
    return () => { mounted = false; unsubQq(); unsubWc(); };
  }, []);

  return { qq, wechat };
}

function channelTone(state: ChannelState): string {
  if (state === "connected") return "d3-status d3-status--success";
  if (state === "busy") return "d3-status d3-status--warning";
  if (state === "error") return "d3-status d3-status--danger";
  return "d3-status";
}

export default function ChatWindow() {
  const {
    messages, typing, composing, profile, messagesEndRef,
    sendMessage, regenerate, cancelReply, queueSize, pending, onTypingActivity,
  } = useChat();
  const channels = useChannelStatus();

  const [draft, setDraft] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [showNapCat, setShowNapCat] = useState(false);
  const [showWeChat, setShowWeChat] = useState(false);
  const [showSurvey, setShowSurvey] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<Array<{ snippet: string; role: string; timestamp: string }>>([]);
  const [searched, setSearched] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [currentModel, setCurrentModel] = useState("");
  const [appVersion, setAppVersion] = useState("");

  const doSearch = useCallback(async (query: string) => {
    const q = query.trim();
    if (q.length < 2) return;
    setSearched(true);
    const diskHits = (await window.api.searchChat(q)) as Array<{ snippet: string; role: string; timestamp: string }>;
    const localHits = messages
      .filter((m) => m.content.toLowerCase().includes(q.toLowerCase()))
      .map((m) => {
        const idx = m.content.toLowerCase().indexOf(q.toLowerCase());
        const start = Math.max(0, idx - 30);
        const end = Math.min(m.content.length, idx + q.length + 30);
        const snippet = (start > 0 ? "..." : "") + m.content.slice(start, end) + (end < m.content.length ? "..." : "");
        return { snippet, role: m.role === "partner" ? "assistant" : m.role, timestamp: m.time };
      });
    const seen = new Set<string>();
    setSearchHits([...diskHits, ...localHits]
      .filter((h) => { const key = h.snippet + h.timestamp; if (seen.has(key)) return false; seen.add(key); return true; })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 50));
  }, [messages]);

  useEffect(() => {
    let mounted = true;
    window.api.getAvatar().then((d: unknown) => { if (mounted) setAvatarData(d as string | null); });
    window.api.getConfig().then((c: unknown) => {
      if (!mounted) return;
      const ai = (c as { ai?: { model?: string } }).ai;
      if (ai?.model) setCurrentModel(ai.model);
    });
    window.api.getVersion().then((v: string) => { if (mounted) setAppVersion(v); });
    return () => { mounted = false; };
  }, []);

  // 侧栏时间：真实的本地时间，每 30 秒对齐一次
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { if (shouldShowSurvey()) setShowSurvey(true); }, []);

  const name = (profile?.name as string) || "伴侣";
  const nickname = (profile?.user_nickname as string) || "你";
  const relationship = RELATION_LABEL[profile?.relationship_type as string] || "";
  const mode = MODE_LABEL[profile?.relationship_mode as string] || "";
  const city = (profile?.city as string) || (profile?.user_city as string) || "";
  const occupation = (profile?.occupation as string) || "";

  const qqState = channelState(channels.qq);
  const wechatState = channelState(channels.wechat);

  const liveState = composing
    ? "正在输入"
    : typing
      ? "正在组织回复"
      : queueSize > 0
        ? `${queueSize} 条排队中`
        : pending
          ? "等待发送"
          : "空闲";
  const liveBusy = composing || typing || queueSize > 0 || pending;

  const placeholder = queueSize > 0
    ? `还有 ${queueSize} 条消息排队，发送后会依次回复`
    : pending
      ? "可以继续写，稍后一起发出"
      : "想聊点什么？Enter 发送，Shift+Enter 换行";
  const canSend = draft.trim().length > 0;

  const handleSend = () => {
    if (!draft.trim()) return;
    sendMessage(draft.trim());
    setDraft("");
  };

  const cycleModel = async () => {
    if (!currentModel) return;
    const prev = currentModel;
    const provider = currentModel.includes("claude") ? "anthropic" : currentModel.includes("gpt") ? "openai" : null;
    const models = provider ? getModels(provider) : [currentModel];
    const next = models[((models.indexOf(currentModel) + 1) % models.length)] || models[0];
    if (next === currentModel) return;
    setCurrentModel(next);
    try {
      await window.api.updateConfig({ ai: { model: next } });
    } catch {
      setCurrentModel(prev);
    }
  };

  const pickAvatar = async () => {
    try {
      const d = await window.api.pickAvatar();
      if (d) setAvatarData(d as string);
    } catch { /* 用户取消或读取失败时保持原头像 */ }
  };

  return (
    <div className="d3-app ym-app">
      <UpdateToast />
      <a className="d3-skip-link" href="#main">跳到会话</a>

      <aside className="d3-rail" aria-label="品牌脊">
        <span className="d3-rail__mark" aria-hidden="true">梦</span>
        <span className="d3-rail__label">Yumema · Local Companion</span>
        <nav className="d3-rail__index" aria-label="页面索引" style={{ WebkitAppRegion: "no-drag" }}>
          <button type="button" aria-current="page" aria-label="会话" title="会话">
            <span>01</span>
          </button>
          <button type="button" onClick={() => setShowSearch(true)} aria-label="搜索记录" title="搜索记录">
            <span>02</span>
          </button>
          <button type="button" onClick={() => setShowSettings(true)} aria-label="设置" title="设置">
            <span>03</span>
          </button>
          <button type="button" onClick={() => setShowSurvey(true)} aria-label="反馈" title="反馈">
            <span>04</span>
          </button>
        </nav>
        <span className="d3-rail__status" aria-hidden="true" data-on={qqState === "connected" || wechatState === "connected"} />
      </aside>

      <div className="d3-frame ym-frame">
        <header className="d3-topbar ym-topbar" style={{ WebkitAppRegion: "drag" }}>
          <span className="d3-topbar__brand">梦间 <span>YUMEMA / LOCAL</span></span>
          <nav className="d3-topbar__nav" aria-label="主导航" style={{ WebkitAppRegion: "no-drag" }}>
            <button type="button" className="d3-topbar__link" aria-current="page">01 会话</button>
            <button type="button" className="d3-topbar__link" onClick={() => setShowSearch(true)}>02 记录</button>
            <button type="button" className="d3-topbar__link" onClick={() => setShowSettings(true)}>03 设置</button>
            <button type="button" className="d3-topbar__link" onClick={() => setShowSurvey(true)}>04 反馈</button>
          </nav>
          <span className="d3-topbar__spacer" />
          <span className="d3-topbar__meta">{currentModel || "MODEL / LOCAL"}</span>
          <span className={channelTone(qqState)} title={`QQ · ${CHANNEL_LABEL[qqState]}`}>QQ</span>
          <span className={channelTone(wechatState)} title={`微信 · ${CHANNEL_LABEL[wechatState]}`}>微信</span>
          <button
            type="button"
            className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon"
            data-theme-toggle
            aria-label="切换主题"
            title="纸面 / 终端"
            style={{ WebkitAppRegion: "no-drag" }}
          >◐</button>
        </header>

        <main id="main" className="ym-main">
          <div className="d3-page d3-page--app ym-page">
            <div className="ym-workspace">
              <aside className="d3-panel ym-persona" aria-label="角色档案">
                <div className="d3-panel__head">
                  <span className="d3-panel__title">角色档案</span>
                  <span className="d3-mono">PERSONA / 001</span>
                </div>
                <div className="d3-panel__body ym-persona__body">
                  <button
                    type="button"
                    onClick={pickAvatar}
                    className="ym-portrait"
                    aria-label="更换伴侣头像"
                    title="更换伴侣头像"
                  >
                    <span className="ym-portrait__frame">
                      {avatarData
                        ? <img src={avatarData} alt="" />
                        : <span className="ym-portrait__glyph"><Heart size={38} aria-hidden="true" /></span>}
                    </span>
                  </button>

                  <div className="ym-persona__ident">
                    <h1 className="ym-persona__name">{name}</h1>
                    <p className="ym-persona__rel">{[relationship, mode].filter(Boolean).join(" / ") || "关系尚未设置"}</p>
                  </div>

                  <div className="ym-live">
                    <span
                      className={liveBusy ? "d3-status d3-status--live" : "d3-status"}
                      role="status"
                    >{liveState}</span>
                  </div>

                  <dl className="ym-facts">
                    {city && <div><dt>城市</dt><dd>{city}</dd></div>}
                    {occupation && <div><dt>职业</dt><dd>{occupation}</dd></div>}
                    <div><dt>称呼</dt><dd>{nickname}</dd></div>
                  </dl>

                  <div className="ym-memory-note">
                    <span className="d3-mono">MEMORY / 本机</span>
                    <p>长期记忆按当前角色隔离保存在这台设备。可在设置里逐条查看和修改。</p>
                  </div>

                  <div className="ym-persona__spacer" />

                  {currentModel && (
                    <button
                      type="button"
                      onClick={cycleModel}
                      className="d3-btn d3-btn--outline d3-btn--sm d3-btn--block ym-model"
                      title="切换到下一个可用模型"
                    >
                      <span className="d3-mono">MODEL</span>
                      <span className="ym-model__name">{currentModel}</span>
                    </button>
                  )}
                </div>
                <div className="d3-panel__foot ym-persona__foot">
                  <span className="d3-mono">本机保存</span>
                  <span className="d3-mono">{now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
              </aside>

              <section className="d3-panel ym-conversation" aria-label="会话">
                <div className="d3-panel__head ym-conversation__head">
                  <div>
                    <span className="d3-kicker d3-kicker--plain">CHAT LEDGER / 会话</span>
                    <h2 className="ym-conversation__title">对话</h2>
                  </div>
                  <div className="ym-conversation__id">
                    <span className="d3-mono">LOCAL SESSION</span>
                    <span><b>{messages.length}</b> 条记录</span>
                  </div>
                </div>

                <div className="ym-stream">
                  <MessageList
                    messages={messages}
                    typing={typing}
                    composing={composing}
                    messagesEndRef={messagesEndRef}
                    onRegenerate={regenerate}
                    partnerName={name}
                    partnerAvatar={avatarData}
                    userName={nickname}
                  />
                </div>

                <div className="ym-composer">
                  <div className="ym-composer__head">
                    <span className="d3-mono">COMPOSE / 写信</span>
                    <span className="d3-mono"><b>ENTER</b> 发送 · SHIFT+ENTER 换行</span>
                  </div>
                  <div className="ym-composer__inner">
                    <label className="d3-sr-only" htmlFor="ym-draft">消息内容</label>
                    <textarea
                      id="ym-draft"
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        onTypingActivity();
                        const el = e.target;
                        el.style.height = "auto";
                        el.style.height = Math.min(el.scrollHeight, 140) + "px";
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      rows={1}
                      placeholder={placeholder}
                      className="d3-textarea ym-composer__field"
                    />
                    {typing ? (
                      <Button
                        iconOnly
                        size="sm"
                        variant="secondary"
                        onClick={cancelReply}
                        aria-label="停止生成"
                        title="停止生成"
                      >
                        <Square size={13} aria-hidden="true" fill="currentColor" />
                      </Button>
                    ) : (
                      <Button
                        iconOnly
                        size="sm"
                        variant="primary"
                        onClick={handleSend}
                        disabled={!canSend}
                        aria-label="发送消息"
                        title="发送"
                      >
                        <Send size={15} aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                  <div className="ym-composer__meta">
                    <span className="d3-mono">应用内会话 · 本机保存</span>
                    <span className="ym-composer__hint">
                      {pending || queueSize > 0 ? "发送前会合并短时间内的多条消息" : "Enter 发送 · Shift+Enter 换行"}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>

      {/* ===== 覆盖层：底层页面与滚动位置保持不变 ===== */}
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}
      {showSurvey && <SurveyDialog onClose={() => setShowSurvey(false)} />}
      {showNapCat && <NapCatSetup onBack={() => setShowNapCat(false)} />}
      {showWeChat && <WeChatSetup onBack={() => setShowWeChat(false)} />}

      <Dialog.Root open={showSearch} onOpenChange={(open) => { if (!open) { setShowSearch(false); setSearched(false); } }}>
        <Dialog.Portal>
          <Dialog.Overlay className="d3-overlay ym-scrim" />
          <Dialog.Content className="d3-dialog ym-search-dialog" aria-describedby={undefined}>
            <header className="d3-dialog__head">
              <div>
                <span className="d3-dialog__eyebrow">SEARCH / 记录</span>
                <Dialog.Title className="d3-dialog__title">搜索聊天记录</Dialog.Title>
                <Dialog.Description className="ym-dialog__desc">
                  同时检索本地保存的历史记录与当前会话
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button type="button" className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon" aria-label="关闭搜索">×</button>
              </Dialog.Close>
            </header>

            <div className="d3-dialog__body ym-search">
              <div className="ym-search__bar">
                <input
                  type="search"
                  className="d3-input"
                  placeholder="输入至少 2 个字符"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && searchQuery.trim().length >= 2) doSearch(searchQuery); }}
                  aria-label="搜索关键词"
                />
                <Button size="sm" variant="primary" onClick={() => doSearch(searchQuery)} disabled={searchQuery.trim().length < 2}>
                  搜索
                </Button>
              </div>

              <div className="d3-list ym-search__results">
                {searchHits.map((hit, i) => (
                  <article key={`${hit.timestamp}-${i}`} className="d3-list__item ym-hit">
                    <div className="d3-list__main">
                      <div className="ym-hit__meta">
                        <span className="d3-kicker d3-kicker--plain">{hit.role === "user" ? "我" : name}</span>
                        <span className="d3-mono">{new Date(hit.timestamp).toLocaleString("zh-CN")}</span>
                      </div>
                      <p className="d3-list__title ym-hit__text">{hit.snippet}</p>
                    </div>
                  </article>
                ))}
                {searched && searchHits.length === 0 && (
                  <p className="d3-list__empty" role="status">没有匹配的消息</p>
                )}
                {!searched && (
                  <p className="d3-list__empty">输入关键词后按 Enter 或点击搜索</p>
                )}
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
