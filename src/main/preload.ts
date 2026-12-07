import { contextBridge, ipcRenderer } from "electron";
import {
  EVENT_CHANNELS,
  INVOKE_CHANNELS,
  isEventChannel,
  isInvokeChannel,
} from "../shared/ipc-channels";

function safeInvoke(channel: string, ...args: unknown[]) {
  if (!isInvokeChannel(channel)) {
    return Promise.reject(new Error(`Blocked invoke on unlisted channel: ${channel}`));
  }
  return ipcRenderer.invoke(channel, ...args);
}

/** 提供给渲染进程的类型安全 API */
const api = {
  // 应用状态
  getState: () => safeInvoke("app:get-state"),
  getPlatform: () => process.platform,

  // 设置向导
  parseDescription: (desc: string) =>
    safeInvoke("setup:parse-description", desc),
  saveProfile: (data: Record<string, unknown>) =>
    safeInvoke("setup:save-profile", data),
  importCard: () =>
    safeInvoke("setup:import-card"),
  getMBTITypes: () =>
    safeInvoke("app:get-mbti-types"),
  getMemoryFacts: () =>
    safeInvoke("memory:get-facts"),
  updateMemoryFact: (fact: { topic: string; content: string }) =>
    safeInvoke("memory:update-fact", fact),
  deleteMemoryFact: (topic: string) =>
    safeInvoke("memory:delete-fact", topic),
  searchChat: (query: string) =>
    safeInvoke("chat:search", query),

  // 聊天
  sendMessage: (message: string) =>
    safeInvoke("chat:send", message),
  loadHistory: (limit?: number) =>
    safeInvoke("chat:load-history", limit),
  regenerateLast: () =>
    safeInvoke("chat:regenerate"),

  // 窗口控制
  transitionToChat: () => safeInvoke("window:transition-to-chat"),

  // NapCatQQ
  getNapCatStatus: () => safeInvoke("napcat:get-status"),
  startNapCat: () => safeInvoke("napcat:start"),
  stopNapCat: () => safeInvoke("napcat:stop"),

  // WeChat
  getWeChatStatus: () => safeInvoke("wechat:get-status"),
  startWeChat: () => safeInvoke("wechat:start"),
  stopWeChat: () => safeInvoke("wechat:stop"),

  // 设置
  getConfig: () => safeInvoke("settings:get-config"),
  updateConfig: (config: Record<string, unknown>) =>
    safeInvoke("settings:update-config", config),
  updateProfile: (data: Record<string, unknown>) =>
    safeInvoke("settings:update-profile", data),
  submitSurvey: (data: { satisfaction: number; features: string[]; problems: string[]; missing: string; notes: string }) =>
    safeInvoke("survey:submit", data),

  // 头像
  pickAvatar: () => safeInvoke("app:pick-avatar"),
  getAvatar: () => safeInvoke("app:get-avatar"),

  // 版本
  getVersion: () => safeInvoke("app:get-version"),

  // 角色卡导入导出
  exportProfile: () => safeInvoke("app:export-profile"),
  importProfile: () => safeInvoke("app:import-profile"),

  // 聊天记录导出
  exportChat: (format: "json" | "txt" | "md") => safeInvoke("chat:export", format),

  // 停止当前生成
  cancelChat: () => safeInvoke("chat:cancel"),

  // 消息反馈
  submitFeedback: (data: { type: string; userMessage: string; aiReply: string; correctionText?: string }) =>
    safeInvoke("feedback:submit", data),

  // 重置数据
  resetAllData: () => safeInvoke("app:reset-data"),

  // 自动更新
  checkUpdate: () => safeInvoke("app:check-update"),
  downloadUpdate: () => safeInvoke("app:download-update"),
  installUpdate: () => safeInvoke("app:install-update"),

  // 监听主进程推送事件
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    if (isEventChannel(channel)) {
      const listener = (_: Electron.IpcRendererEvent, ...args: unknown[]) =>
        callback(...args);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    }
    return () => {};
  },
};

contextBridge.exposeInMainWorld("api", api);

export { EVENT_CHANNELS, INVOKE_CHANNELS };
export type VPapi = typeof api;
