/**
 * Chat + Memory IPC handlers
 */
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { BrowserWindow, dialog } from "electron";
import {
  adjustFactImportance,
  createAIProvider,
  deleteFact,
  exportToMarkdown,
  exportToTXT,
  GUI_USER_ID,
  loadConfig,
  loadLongTerm,
  loadProfile,
  loadShortTerm,
  logger,
  PipelineStreamError,
  processMessageStream,
  removeLastTurn,
  saveFeedback,
  searchConversations,
  updateFact,
} from "@sixtdreamnight/companion-engine";
import type { PipelineContext } from "@sixtdreamnight/companion-engine";
import { safeHandle } from "../handler-utils.js";
import {
  feedbackSchema,
  memoryFactSchema,
  searchSchema,
  sendMessageSchema,
} from "../../shared/ipc-schemas.js";

let pipelineCtx: PipelineContext | null = null;
let activeStream: { id: string; controller: AbortController } | null = null;

async function createPipelineContext(): Promise<PipelineContext> {
  const config = await loadConfig();
  const profile = await loadProfile();
  if (!profile) throw new Error("Profile not found");
  const model = await createAIProvider(config.ai);
  return { model, config, profile };
}

export function pipelineInvalidate() {
  pipelineCtx = null;
}

/** Stops the reply currently being generated. Returns false when nothing is running. */
export function abortActiveStream(): boolean {
  if (!activeStream) return false;
  activeStream.controller.abort(new Error("cancelled by user"));
  return true;
}

function win() { return BrowserWindow.getAllWindows()[0] ?? null; }

function sendEvent(channel: string, payload: unknown) {
  const w = win();
  if (w && !w.isDestroyed()) w.webContents.send(channel, payload);
}

function safeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(
    /(sk-[A-Za-z0-9_-]{8,}|(?:api[_-]?key|token|secret)\s*[:=]\s*\S+)/gi,
    "[redacted]",
  );
}

async function runStream(
  streamId: string,
  userMessage: string,
  controller: AbortController,
) {
  let text = "";
  try {
    if (!pipelineCtx) pipelineCtx = await createPipelineContext();
    for await (const delta of processMessageStream(
      GUI_USER_ID,
      userMessage,
      pipelineCtx,
      { signal: controller.signal },
    )) {
      text += delta;
      sendEvent("chat:reply-delta", { streamId, delta, text });
    }
    sendEvent("chat:reply-done", { streamId, text });
  } catch (err) {
    const aborted = controller.signal.aborted;
    const isPipelineError = err instanceof PipelineStreamError;

    if (aborted) {
      sendEvent("chat:reply-error", {
        streamId,
        code: "cancelled",
        message: "已停止生成",
        text,
      });
    } else if (isPipelineError && err.code === "output_blocked") {
      sendEvent("chat:reply-error", {
        streamId,
        code: err.code,
        message: "回复未通过内容检查，已替换为安全回复",
        text: err.safeReply ?? "",
        replace: true,
      });
      logger.warn("Chat output blocked", { streamId });
    } else if (isPipelineError) {
      const detail = safeErrorMessage(err.cause ?? err);
      sendEvent("chat:reply-error", {
        streamId,
        code: err.code,
        message: err.partialReply ? "生成中断：" + detail : detail,
        text: err.partialReply || text,
      });
      logger.warn("Chat provider stream failed", { streamId, code: err.code, detail });
    } else {
      const detail = safeErrorMessage(err);
      sendEvent("chat:reply-error", {
        streamId,
        code: "internal",
        message: detail,
        text,
      });
      logger.error("Chat stream failed", { streamId, detail });
    }
  } finally {
    if (activeStream?.id === streamId) activeStream = null;
  }
}

/** Cancels a previous stream, then starts generating in the background. */
function beginStream(userMessage: string): string {
  if (activeStream) activeStream.controller.abort(new Error("superseded"));
  const streamId = randomUUID();
  const controller = new AbortController();
  activeStream = { id: streamId, controller };
  void runStream(streamId, userMessage, controller);
  return streamId;
}

export function registerChatHandlers() {
  // ---- 聊天 ----
  safeHandle("chat:send", async (_, message: string) => {
    const parsed = sendMessageSchema.safeParse({ message });
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }
    return { success: true, data: { streamId: beginStream(parsed.data.message) } };
  });

  safeHandle("chat:cancel", async () => {
    return { success: true, data: { cancelled: abortActiveStream() } };
  });

  safeHandle("chat:load-history", async (_, limit?: number) => {
    const safeLimit = typeof limit === "number" && Number.isFinite(limit)
      ? Math.min(Math.max(Math.trunc(limit), 1), 200)
      : 24;
    return await loadShortTerm(GUI_USER_ID, safeLimit);
  });

  safeHandle("chat:export", async (_, format: "json" | "txt" | "md") => {
    try {
      if (format !== "json" && format !== "txt" && format !== "md") {
        return { success: false, error: "不支持的导出格式" };
      }
      const w = win();
      if (!w) return { success: false, error: "无窗口" };
      const ext = format;
      const result = await dialog.showSaveDialog(w, {
        title: "导出聊天记录",
        defaultPath: "yumema-chat-" + Date.now() + "." + ext,
        filters: [{
          name: format === "json" ? "JSON" : format === "md" ? "Markdown" : "文本文件",
          extensions: [ext],
        }],
      });
      if (result.canceled || !result.filePath) {
        return { success: false, error: "已取消" };
      }
      let content: string;
      if (format === "json") {
        content = JSON.stringify(await loadShortTerm(GUI_USER_ID, 1000), null, 2);
      } else {
        const profile = await loadProfile();
        content = format === "md"
          ? await exportToMarkdown(GUI_USER_ID, profile)
          : await exportToTXT(GUI_USER_ID, profile);
      }
      writeFileSync(result.filePath, content, "utf-8");
      return { success: true, data: { path: result.filePath } };
    } catch (err) {
      return { success: false, error: "导出失败: " + safeErrorMessage(err) };
    }
  });

  safeHandle("chat:regenerate", async () => {
    const lastUserMsg = await removeLastTurn(GUI_USER_ID);
    if (!lastUserMsg) {
      return { success: false, error: "没有可重新生成的消息" };
    }
    return { success: true, data: { streamId: beginStream(lastUserMsg) } };
  });

  safeHandle("chat:search", async (_, query: string) => {
    const parsed = searchSchema.safeParse({ query });
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }
    return await searchConversations(parsed.data.query);
  });

  // ---- 记忆 ----
  safeHandle("memory:get-facts", async () => {
    return (await loadLongTerm(GUI_USER_ID)).facts;
  });

  safeHandle("memory:update-fact", async (_, raw: unknown) => {
    try {
      const parsed = memoryFactSchema.safeParse(raw);
      if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0].message };
      }
      const fact = parsed.data;
      const memory = await loadLongTerm(GUI_USER_ID);
      const exists = memory.facts.some((f) => f.topic === fact.topic);
      if (exists) {
        await adjustFactImportance(GUI_USER_ID, fact.topic, 0, fact.content);
      } else {
        await updateFact(GUI_USER_ID, fact.topic, fact.content);
      }
      return { success: true, data: (await loadLongTerm(GUI_USER_ID)).facts };
    } catch (err) {
      return { success: false, error: safeErrorMessage(err) };
    }
  });

  safeHandle("memory:delete-fact", async (_, topic: string) => {
    try {
      await deleteFact(GUI_USER_ID, topic);
      return { success: true, data: (await loadLongTerm(GUI_USER_ID)).facts };
    } catch (err) {
      return { success: false, error: safeErrorMessage(err) };
    }
  });

  // ---- 消息反馈 ----
  safeHandle("feedback:submit", async (_, raw: unknown) => {
    try {
      const parsed = feedbackSchema.safeParse(raw);
      if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0].message };
      }
      await saveFeedback(GUI_USER_ID, {
        ...parsed.data,
        timestamp: new Date().toISOString(),
      });
      return { success: true };
    } catch (err) {
      return { success: false, error: safeErrorMessage(err) };
    }
  });

  // ---- 窗口控制 ----
  safeHandle("window:transition-to-chat", () => {
    const w = win();
    if (w) {
      w.setMinimumSize(1120, 720);
      w.setResizable(true);
      w.setSize(1440, 900, true);
    }
    return { success: true };
  });
}
