import { useState, useCallback, memo, useEffect, useRef } from "react";
import { Heart, Smile, ThumbsUp, ThumbsDown, MoreHorizontal } from "lucide-react";
import type { ChatMessage } from "../../hooks/useChat";

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
}

/**
 * 会话台账的一条记录：序号、说话人、时间、内容。
 * 用户消息右对齐并以二级色实色块标记；伴侣消息左对齐，保持纸面阅读感。
 */
const MessageBubble = memo(function MessageBubble({
  message, seq, showAvatar, partnerName, partnerAvatar, userName, canRegenerate, onRegenerate,
}: {
  message: ChatMessage;
  seq: number;
  showAvatar: boolean;
  partnerName: string;
  partnerAvatar: string | null;
  userName: string;
  canRegenerate?: boolean;
  onRegenerate?: () => void;
}) {
  const isPartner = message.role === "partner";
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctionText, setCorrectionText] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback(() => {
    setMenuPos(null);
    moreRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!menuPos) return;
    const first = menuRef.current?.querySelector<HTMLButtonElement>("button");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); closeMenu(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuPos, closeMenu]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    if (!canRegenerate || !onRegenerate) return;
    e.preventDefault();
    setMenuPos({ x: e.clientX, y: e.clientY });
  }, [canRegenerate, onRegenerate]);

  const handleRegenerate = useCallback(() => {
    setMenuPos(null);
    onRegenerate?.();
  }, [onRegenerate]);

  const submitFeedback = useCallback(async (type: "thumbs_up" | "thumbs_down") => {
    if (feedbackSent) return;
    setFeedbackSent(true);
    try {
      await window.api.submitFeedback({ type, userMessage: "", aiReply: message.content });
    } catch { /* 反馈失败不影响继续聊天 */ }
    if (type === "thumbs_down") setShowCorrection(true);
  }, [feedbackSent, message.content]);

  const submitCorrection = useCallback(async () => {
    if (!correctionText.trim()) {
      setShowCorrection(false);
      return;
    }
    try {
      await window.api.submitFeedback({
        type: "correction",
        userMessage: "",
        aiReply: message.content,
        correctionText: correctionText.trim(),
      });
    } catch { /* 反馈失败不影响继续聊天 */ }
    setShowCorrection(false);
    setCorrectionText("");
  }, [correctionText, message.content]);

  const exportChat = useCallback(async (format: "txt" | "md") => {
    setMenuPos(null);
    await window.api.exportChat(format);
  }, []);

  return (
    <>
      <div
        className={`ym-msg ${isPartner ? "ym-msg--partner" : "ym-msg--user"}`}
        data-streaming={message.streaming ? "true" : undefined}
        onContextMenu={handleContextMenu}
      >
        <span className="ym-msg__seq" aria-hidden="true">{String(seq).padStart(2, "0")}</span>

        <div className="ym-msg__avatar" aria-hidden="true">
          {showAvatar && (isPartner
            ? (partnerAvatar
              ? <img src={partnerAvatar} alt="" />
              : <Heart size={16} fill="currentColor" />)
            : (userName
              ? <span className="ym-msg__initial">你</span>
              : <Smile size={16} />))}
        </div>

        <div className="ym-msg__col">
          <div className="ym-msg__byline">
            <b>{isPartner ? partnerName : userName || "你"}</b>
            <time dateTime={message.time}>{formatTime(message.time)}</time>
            {message.streaming && <span>生成中</span>}
          </div>

          {message.content && <p className="ym-msg__bubble">{message.content}</p>}
          {message.error && (
            <p className="ym-msg__error" role="status">{message.error}</p>
          )}

          {isPartner && canRegenerate && (
            <div className="ym-msg__meta">
              <div className="ym-msg__actions">
                {!feedbackSent && (
                  <>
                    <button type="button" className="ym-icon-btn ym-icon-btn--sm ym-focus"
                      onClick={() => submitFeedback("thumbs_up")} aria-label="这条回复很好" title="这条回复很好">
                      <ThumbsUp size={15} aria-hidden="true" />
                    </button>
                    <button type="button" className="ym-icon-btn ym-icon-btn--sm ym-focus"
                      onClick={() => submitFeedback("thumbs_down")} aria-label="这条回复需要改进" title="这条回复需要改进">
                      <ThumbsDown size={15} aria-hidden="true" />
                    </button>
                  </>
                )}
                {feedbackSent && !showCorrection && <span className="ym-mono">已记录反馈</span>}
                <button
                  ref={moreRef}
                  type="button"
                  className="ym-icon-btn ym-icon-btn--sm ym-focus"
                  aria-haspopup="menu"
                  aria-expanded={menuPos !== null}
                  onClick={(e) => {
                    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    setMenuPos({ x: r.left, y: r.bottom + 4 });
                  }}
                  aria-label="更多操作"
                  title="更多操作"
                >
                  <MoreHorizontal size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {showCorrection && (
            <div className="ym-correction">
              <label className="ym-kicker" htmlFor={`ym-correction-${message.time}`}>希望 TA 怎么说</label>
              <div className="ym-correction__row">
                <input
                  id={`ym-correction-${message.time}`}
                  value={correctionText}
                  onChange={(e) => setCorrectionText(e.target.value)}
                  placeholder="写下你更希望的说法"
                  className="ym-field ym-focus"
                  onKeyDown={(e) => { if (e.key === "Enter") submitCorrection(); }}
                />
                <button type="button" onClick={submitCorrection} className="ym-btn ym-btn--primary ym-btn--sm ym-focus">
                  发送
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {menuPos && (
        <>
          <div className="ym-menu-scrim" onClick={closeMenu} />
          <div
            ref={menuRef}
            role="menu"
            aria-label="消息操作"
            className="ym-menu"
            style={{ left: menuPos.x, top: menuPos.y }}
          >
            <button type="button" role="menuitem" className="ym-menu__item ym-focus" onClick={handleRegenerate}>
              重新生成
            </button>
            <button type="button" role="menuitem" className="ym-menu__item ym-focus" onClick={() => exportChat("txt")}>
              导出 TXT
            </button>
            <button type="button" role="menuitem" className="ym-menu__item ym-focus" onClick={() => exportChat("md")}>
              导出 Markdown
            </button>
          </div>
        </>
      )}
    </>
  );
});

export default MessageBubble;
