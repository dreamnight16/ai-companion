import { type RefObject, useEffect, useMemo, memo } from "react";
import { Heart } from "lucide-react";
import type { ChatMessage } from "../../hooks/useChat";
import MessageBubble from "./MessageBubble";

function formatDateLabel(ts: string): string | null {
  const d = new Date(ts);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (target.getTime() === today.getTime()) return "今天";
  if (target.getTime() === yesterday.getTime()) return "昨天";
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

interface GroupedMessages {
  label: string | null;
  messages: { msg: ChatMessage; idx: number }[];
}

function groupByDate(messages: ChatMessage[]): GroupedMessages[] {
  const groups: GroupedMessages[] = [];
  let lastLabel: string | null = null;
  messages.forEach((msg, idx) => {
    const label = formatDateLabel(msg.time);
    if (label !== lastLabel) {
      groups.push({ label, messages: [] });
      lastLabel = label;
    }
    groups[groups.length - 1].messages.push({ msg, idx });
  });
  return groups;
}

const MessageList = memo(function MessageList({
  messages, typing, composing, messagesEndRef, onRegenerate,
  partnerName, partnerAvatar, userName,
}: {
  messages: ChatMessage[];
  typing: boolean;
  composing: boolean;
  messagesEndRef: RefObject<HTMLDivElement | null>;
  onRegenerate?: () => void;
  partnerName: string;
  partnerAvatar: string | null;
  userName: string;
}) {
  const groups = useMemo(() => groupByDate(messages), [messages]);
  // 只有最后一条 AI 消息可以重新生成
  const lastAssistantIdx = messages.map(m => m.role).lastIndexOf("partner");

  useEffect(() => {
    const el = messagesEndRef.current;
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing, composing, messagesEndRef]);

  if (messages.length === 0) {
    return (
      <div className="ym-empty">
        <span className="ym-empty__orbit d-orbit" aria-hidden="true" />
        <span className="ym-empty__index" aria-hidden="true">01</span>
        <span className="ym-empty__kicker">NO CONVERSATION / 会话</span>
        <h2 className="ym-empty__title">还没有对话</h2>
        <span className="ym-empty__rule" aria-hidden="true" />
        <p className="ym-empty__text">
          发送第一条消息，TA 会按你设置的资料、说话方式和记忆回复。
          长期记忆按角色隔离保存在本机，可以在设置中逐条查看和修改。
        </p>
        <span className="ym-empty__foot">YUMEMA / LOCAL LEDGER / 001</span>
        <span className="ym-empty__kana" aria-hidden="true">ゆめま</span>
      </div>
    );
  }

  return (
    <div role="log" aria-live="polite" aria-label="聊天消息">
      {groups.map((group, gi) => (
        <section key={gi} className="ym-daygroup">
          {group.label && (
            <h2 className="ym-daygroup__label">
              <span className="ym-mono">{group.label}</span>
            </h2>
          )}
          {group.messages.map(({ msg, idx }, mi) => (
            <MessageBubble
              key={`${msg.time}-${idx}`}
              message={msg}
              seq={idx + 1}
              showAvatar={mi === 0 || group.messages[mi - 1]?.msg.role !== msg.role}
              partnerName={partnerName}
              partnerAvatar={partnerAvatar}
              userName={userName}
              canRegenerate={idx === lastAssistantIdx && msg.role === "partner" && !msg.streaming && !msg.error}
              onRegenerate={onRegenerate}
            />
          ))}
        </section>
      ))}

      {(typing || composing) && !messages.some((m) => m.streaming) && (
        <div className="ym-msg ym-msg--partner ym-msg--typing">
          <span className="ym-msg__seq" aria-hidden="true">··</span>
          <div className="ym-msg__avatar" aria-hidden="true">
            {partnerAvatar
              ? <img src={partnerAvatar} alt="" />
              : <Heart size={16} fill="currentColor" />}
          </div>
          <div className="ym-msg__col">
            <div className="ym-msg__byline">
              <b>{partnerName}</b>
              <span>NOW</span>
            </div>
            <p className="ym-typing" role="status">
              <span>正在组织回复</span>
              <span className="bounce-dot" aria-hidden="true" />
              <span className="bounce-dot" aria-hidden="true" />
              <span className="bounce-dot" aria-hidden="true" />
            </p>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
});

export default MessageList;
