/**
 * 移动端聊天状态管理 — 直接调用 companion-engine，无需 IPC 层。
 *
 * 与桌面端共用同一个引擎 API：processMessageStream + AbortSignal。
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  processMessageStream,
  PipelineStreamError,
  GUI_USER_ID,
  loadShortTerm,
  removeLastTurn,
  loadProfile,
  loadConfig,
  createAIProvider,
  type Profile,
  type AppConfig,
} from "@sixtdreamnight/companion-engine";
import type { ChatMessage } from "../types";

const BURST_WINDOW = 2000;
const BURST_WAIT = 500;
const NORMAL_WAIT = 800;
const TYPING_WAIT = 1200;

function safeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(
    /(sk-[A-Za-z0-9_-]{8,}|(?:api[_-]?key|token|secret)\s*[:=]\s*\S+)/gi,
    "[redacted]",
  );
}

function lastStreamingIndex(messages: ChatMessage[]): number {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].streaming) return i;
  }
  return -1;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [queueSize, setQueueSize] = useState(0);
  const messagesEndRef = useRef<null>(null);
  const queueRef = useRef<string[]>([]);
  const pendingRef = useRef<string[]>([]);
  const enterHistoryRef = useRef<number[]>([]);
  const sendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastKeystrokeRef = useRef(0);
  const typingRef = useRef(false);
  const configRef = useRef<AppConfig | null>(null);
  const profileRef = useRef<Profile | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);

  // 初始化：加载 profile、config、历史消息
  useEffect(() => {
    (async () => {
      const [p, c] = await Promise.all([loadProfile(), loadConfig()]);
      if (p) {
        profileRef.current = p;
        setProfile(p);
      }
      configRef.current = c;
      setConfig(c);

      const history = await loadShortTerm(GUI_USER_ID, 24);
      if (history.length > 0) {
        const restored: ChatMessage[] = [];
        for (const t of history) {
          const role = t.role === "assistant" ? ("partner" as const) : ("user" as const);
          if (role === "partner") {
            const sentences = t.content.split(/(?<=[。！？.!?])/);
            for (const s of sentences) {
              const trimmed = s.trim();
              if (trimmed) restored.push({ role: "partner", content: trimmed, time: t.timestamp });
            }
          } else {
            restored.push({ role: "user", content: t.content, time: t.timestamp });
          }
        }
        setMessages(restored);
      }
    })().catch(() => {});
  }, []);

  const calcWait = useCallback((): number => {
    const typingNow = Date.now() - lastKeystrokeRef.current < 1500;
    const h = enterHistoryRef.current;
    const burst = h.length >= 2 && h[h.length - 1] - h[h.length - 2] < BURST_WINDOW;
    if (typingNow) return TYPING_WAIT;
    if (burst) return BURST_WAIT;
    return NORMAL_WAIT;
  }, []);

  const updateStreaming = useCallback((text: string) => {
    setMessages((prev) => {
      const idx = lastStreamingIndex(prev);
      if (idx < 0) {
        return [...prev, {
          role: "partner",
          content: text,
          time: new Date().toISOString(),
          streaming: true,
        }];
      }
      const next = [...prev];
      next[idx] = { ...next[idx], content: text, streaming: true };
      return next;
    });
  }, []);

  const finishStreaming = useCallback((text: string, error?: string, replace?: boolean) => {
    setMessages((prev) => {
      const idx = lastStreamingIndex(prev);
      if (idx >= 0) {
        const next = [...prev];
        const current = next[idx];
        next[idx] = {
          ...current,
          content: replace ? text : (text || current.content),
          streaming: false,
          error,
        };
        return next;
      }
      if (!text && !error) return prev;
      return [...prev, {
        role: "partner",
        content: text,
        time: new Date().toISOString(),
        error,
      }];
    });
  }, []);

  const runReply = useCallback(async (userMessage: string) => {
    const cfg = configRef.current;
    const prof = profileRef.current;
    if (!cfg || !prof) {
      finishStreaming("", "配置或角色卡尚未加载");
      return;
    }

    const controller = new AbortController();
    activeControllerRef.current = controller;
    setTyping(true);
    typingRef.current = true;
    let text = "";

    try {
      const model = await createAIProvider(cfg.ai);
      const pipelineCtx = { model, config: cfg, profile: prof };
      for await (const delta of processMessageStream(
        GUI_USER_ID,
        userMessage,
        pipelineCtx,
        { signal: controller.signal },
      )) {
        text += delta;
        updateStreaming(text);
      }
      finishStreaming(text);
    } catch (err) {
      if (controller.signal.aborted) {
        finishStreaming(text, "已停止生成");
      } else if (err instanceof PipelineStreamError && err.code === "output_blocked") {
        finishStreaming(err.safeReply ?? "", "回复未通过内容检查，已替换为安全回复", true);
      } else if (err instanceof PipelineStreamError) {
        const detail = safeErrorMessage(err.cause ?? err);
        finishStreaming(
          err.partialReply || text,
          err.partialReply ? "生成中断：" + detail : detail,
        );
      } else {
        finishStreaming(text, safeErrorMessage(err));
      }
    } finally {
      if (activeControllerRef.current === controller) activeControllerRef.current = null;
      setTyping(false);
      typingRef.current = false;
    }
  }, [finishStreaming, updateStreaming]);

  const flushPending = useCallback(async (msgs: string[]) => {
    if (msgs.length === 0) return;
    enterHistoryRef.current = [];
    await runReply(msgs.join("\n"));
  }, [runReply]);

  const scheduleFlush = useCallback(() => {
    if (sendTimerRef.current) clearTimeout(sendTimerRef.current);
    const wait = calcWait();
    sendTimerRef.current = setTimeout(() => {
      const batch = [...pendingRef.current];
      pendingRef.current = [];
      flushPending(batch);
    }, wait);
  }, [calcWait, flushPending]);

  const onTypingActivity = useCallback(() => {
    lastKeystrokeRef.current = Date.now();
    if (pendingRef.current.length > 0) scheduleFlush();
  }, [scheduleFlush]);

  useEffect(() => {
    if (!typing && !typingRef.current && queueRef.current.length > 0) {
      const batch = [...queueRef.current];
      queueRef.current = [];
      setQueueSize(0);
      const now = new Date().toISOString();
      setMessages((prev) => [...prev, ...batch.map((msg) => ({ role: "user" as const, content: msg, time: now }))]);
      flushPending(batch);
    }
  }, [typing, flushPending]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim()) return;
      const now = new Date().toISOString();
      setMessages((prev) => [...prev, { role: "user", content: content.trim(), time: now }]);
      if (typingRef.current) {
        queueRef.current.push(content.trim());
        setQueueSize(queueRef.current.length);
      } else {
        enterHistoryRef.current.push(Date.now());
        if (enterHistoryRef.current.length > 5) enterHistoryRef.current.shift();
        pendingRef.current.push(content.trim());
        scheduleFlush();
      }
    },
    [scheduleFlush],
  );

  const cancelReply = useCallback(() => {
    activeControllerRef.current?.abort(new Error("cancelled by user"));
  }, []);

  const regenerate = useCallback(async () => {
    const lastMsg = await removeLastTurn(GUI_USER_ID);
    if (!lastMsg) return;
    setMessages((prev) => {
      const lastUserIdx = prev.map((m) => m.role).lastIndexOf("user");
      if (lastUserIdx === -1) return prev;
      return prev.slice(0, lastUserIdx);
    });
    await runReply(lastMsg);
  }, [runReply]);

  const placeholder = queueSize > 0 ? "还有 " + queueSize + " 条排队中..." : "输入消息...";

  return {
    messages,
    typing,
    profile,
    config,
    messagesEndRef,
    sendMessage,
    regenerate,
    cancelReply,
    queueSize,
    onTypingActivity,
    placeholder,
  };
}
