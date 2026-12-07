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
  const liveStateTone: ChannelState = composing || typing || queueSize > 0 || pending ? "busy" : "off";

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
    <div className="ym-shell">
      <UpdateToast />

      {/* ===== 84px 轨道：导航、渠道、时间 ===== */}
      <nav className="ym-rail2" aria-label="主导航">
        <span className="ym-rail2__mark" aria-hidden="true">
          <Heart size={17} fill="currentColor" />
        </span>

        <div className="ym-rail2__nav" style={{ WebkitAppRegion: "no-drag" }}>
          <button type="button" className="ym-rbtn on" aria-current="page" aria-label="会话" title="会话">
            <MessageSquareHeart size={19} aria-hidden="true" />
            <span>会话</span>
          </button>
          <button type="button" className="ym-rbtn" onClick={() => setShowSearch(true)} aria-label="搜索记录" title="搜索记录">
            <Search size={19} aria-hidden="true" />
            <span>记录</span>
          </button>
          <button type="button" className="ym-rbtn" onClick={() => setShowSettings(true)} aria-label="设置" title="设置">
            <Settings size={19} aria-hidden="true" />
            <span>设置</span>
          </button>
          <button type="button" className="ym-rbtn" onClick={() => setShowSurvey(true)} aria-label="反馈" title="反馈">
            <MessageCircle size={19} aria-hidden="true" />
            <span>反馈</span>
          </button>
        </div>

        <div className="ym-rail2__channels" style={{ WebkitAppRegion: "no-drag" }}>
          <button
            type="button"
            className="ym-rch"
            onClick={() => setShowNapCat(true)}
            aria-label={`QQ 渠道：${CHANNEL_LABEL[qqState]}`}
            title={`QQ · ${CHANNEL_LABEL[qqState]}`}
          >
            <MessageCircle size={17} aria-hidden="true" />
            <span>QQ</span>
            <span
              className="ym-rch__dot"
              data-on={qqState === "connected"}
              data-busy={qqState === "busy"}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            className="ym-rch"
            onClick={() => setShowWeChat(true)}
            aria-label={`微信渠道：${CHANNEL_LABEL[wechatState]}`}
            title={`微信 · ${CHANNEL_LABEL[wechatState]}`}
          >
            <MessageSquare size={17} aria-hidden="true" />
            <span>微信</span>
            <span
              className="ym-rch__dot"
              data-on={wechatState === "connected"}
              data-busy={wechatState === "busy"}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="ym-rail2__foot" style={{ WebkitAppRegion: "no-drag" }}>
          <time className="ym-rail2__time" dateTime={now.toISOString()}>
            {now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
          </time>
          <span className="ym-mono">
            {now.toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" })}
          </span>
          <span className="ym-mono">v{appVersion || "0.0.0"}</span>
        </div>
      </nav>

      <div className="ym-stage">
        <header className="ym-top" style={{ WebkitAppRegion: "drag" }}>
          <div className="ym-crumb">
            梦间 / <b>YUMEMA</b>
          </div>
          <div className="ym-top__right" style={{ WebkitAppRegion: "no-drag" }}>
            <span className="ym-meta-chip">DESKTOP / LOCAL</span>
            <span className="ym-meta-chip ym-meta-chip--live">
              {now.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" })}
            </span>
          </div>
        </header>

        <div className="ym-body">
          {/* ===== 角色档案：立绘孔径、关系、本机状态 ===== */}
          <aside className="ym-persona" aria-label="角色档案">
            <div className="ym-persona__top">
              <span className="ym-mono">PERSONA / 001</span>
              <span className="d-orbit" aria-hidden="true" />
            </div>
            <span className="ym-kana" aria-hidden="true">ゆめま</span>

            <button
              type="button"
              onClick={pickAvatar}
              className="ym-portrait cam-tilt ym-focus"
              style={{ WebkitAppRegion: "no-drag" }}
              aria-label="更换伴侣头像"
              title="更换伴侣头像"
            >
              <span className="ym-portrait__frame">
                {avatarData
                  ? <img src={avatarData} alt="" />
                  : <span className="ym-portrait__glyph"><Heart size={38} aria-hidden="true" /></span>}
              </span>
              <span className="ym-stamp" aria-hidden="true">梦</span>
            </button>

            <h1 className="ym-persona__name">{name}</h1>
            <p className="ym-persona__rel">
              {[relationship, mode].filter(Boolean).join(" / ") || "关系尚未设置"}
            </p>

            <div className="ym-live">
              <span
                className="ym-status-dot"
                data-state={liveStateTone === "busy" ? "busy" : "off"}
                aria-hidden="true"
              />
              <span>{liveState}</span>
            </div>

            <dl className="ym-facts">
              {city && <div><dt>城市</dt><dd>{city}</dd></div>}
              {occupation && <div><dt>职业</dt><dd>{occupation}</dd></div>}
              <div><dt>称呼</dt><dd>{nickname}</dd></div>
            </dl>

            <div className="ym-memory-note">
              <span className="ym-mono">MEMORY / 本机</span>
              <p>长期记忆按当前角色隔离保存在这台设备。可在设置里逐条查看和修改。</p>
            </div>

            <div className="ym-persona__spacer" />

            {currentModel && (
              <button
                type="button"
                onClick={cycleModel}
                className="ym-model ym-focus"
                style={{ WebkitAppRegion: "no-drag" }}
                title="切换到下一个可用模型"
              >
                <span className="ym-mono">MODEL</span>
                <span className="ym-model__name">{currentModel}</span>
              </button>
            )}
          </aside>

          {/* ===== 会话台账：消息、输入、真实流式状态 ===== */}
          <section className="ym-conversation" aria-label="会话">
            <header className="ym-conversation__head">
              <div>
                <span className="ym-mono">CHAT LEDGER / 会话</span>
                <h2 className="ym-conversation__title">对话</h2>
              </div>
              <div className="ym-conversation__id">
                <span>LOCAL SESSION</span>
                <span><b>{messages.length}</b> 条记录</span>
              </div>
            </header>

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
                <span>COMPOSE / 写一封信</span>
                <span><b>ENTER</b> 发送 · SHIFT+ENTER 换行</span>
              </div>
              <div className="ym-composer__inner">
                <label className="sr-only" htmlFor="ym-draft">消息内容</label>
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
                  className="ym-composer__field ym-focus"
                />
                {typing ? (
                  <Button
                    iconOnly
                    variant="secondary"
                    onClick={cancelReply}
                    aria-label="停止生成"
                    title="停止生成"
                  >
                    <Square size={14} aria-hidden="true" fill="currentColor" />
                  </Button>
                ) : (
                  <Button
                    iconOnly
                    variant="primary"
                    onClick={handleSend}
                    disabled={!canSend}
                    aria-label="发送消息"
                    title="发送"
                  >
                    <Send size={16} aria-hidden="true" />
                  </Button>
                )}
              </div>
              <div className="ym-composer__meta">
                <span className="ym-mono">应用内会话 · 本机保存</span>
                <span className="ym-composer__hint">
                  {pending || queueSize > 0 ? "发送前会合并短时间内的多条消息" : "Enter 发送 · Shift+Enter 换行"}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ===== 覆盖层：底层页面与滚动位置保持不变 ===== */}
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}
      {showSurvey && <SurveyDialog onClose={() => setShowSurvey(false)} />}
      {showNapCat && <NapCatSetup onBack={() => setShowNapCat(false)} />}
      {showWeChat && <WeChatSetup onBack={() => setShowWeChat(false)} />}

      <Dialog.Root open={showSearch} onOpenChange={(open) => { if (!open) { setShowSearch(false); setSearched(false); } }}>
        <Dialog.Portal>
          <Dialog.Overlay className="ym-scrim" />
          <Dialog.Content className="ym-dialog ym-dialog--wide">
            <header className="ym-dialog__head">
              <div>
                <Dialog.Title className="ym-dialog__title">搜索聊天记录</Dialog.Title>
                <Dialog.Description className="ym-dialog__desc">
                  同时检索本地保存的历史记录与当前会话
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button type="button" className="ym-icon-btn ym-focus" aria-label="关闭搜索">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </Dialog.Close>
            </header>

            <div className="ym-search">
              <div className="ym-search__bar">
                <input
                  type="search"
                  className="ym-field ym-focus"
                  placeholder="输入至少 2 个字符"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && searchQuery.trim().length >= 2) doSearch(searchQuery); }}
                  aria-label="搜索关键词"
                />
                <Button variant="primary" onClick={() => doSearch(searchQuery)} disabled={searchQuery.trim().length < 2}>
                  搜索
                </Button>
              </div>

              <div className="ym-search__results">
                {searchHits.map((hit, i) => (
                  <article key={`${hit.timestamp}-${i}`} className="ym-hit">
                    <div className="ym-hit__meta">
                      <span className="ym-kicker">{hit.role === "user" ? "我" : name}</span>
                      <span className="ym-kicker">{new Date(hit.timestamp).toLocaleString("zh-CN")}</span>
                    </div>
                    <p className="ym-hit__text">{hit.snippet}</p>
                  </article>
                ))}
                {searched && searchHits.length === 0 && (
                  <p className="ym-empty">没有匹配的消息</p>
                )}
                {!searched && (
                  <p className="ym-empty">输入关键词后按 Enter 或点击搜索</p>
                )}
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}