/**
 * IPC channel contract shared by the preload bridge and the main process.
 *
 * The renderer can only reach channels listed here. Adding a handler without
 * adding the channel leaves it unreachable; adding a channel without a handler
 * fails fast in safeHandle instead of silently doing nothing.
 */

export const INVOKE_CHANNELS = [
  "app:get-state",
  "app:get-mbti-types",
  "app:get-version",
  "app:check-update",
  "app:download-update",
  "app:install-update",
  "app:pick-avatar",
  "app:get-avatar",
  "app:export-profile",
  "app:import-profile",
  "app:reset-data",
  "setup:parse-description",
  "setup:save-profile",
  "setup:import-card",
  "chat:send",
  "chat:load-history",
  "chat:regenerate",
  "chat:cancel",
  "chat:search",
  "chat:export",
  "window:transition-to-chat",
  "napcat:get-status",
  "napcat:start",
  "napcat:stop",
  "wechat:get-status",
  "wechat:start",
  "wechat:stop",
  "settings:get-config",
  "settings:update-config",
  "settings:update-profile",
  "memory:get-facts",
  "memory:update-fact",
  "memory:delete-fact",
  "survey:submit",
  "feedback:submit",
] as const;

export const EVENT_CHANNELS = [
  "napcat:status-changed",
  "napcat:qr-ready",
  "wechat:status-changed",
  "chat:reply-delta",
  "chat:reply-done",
  "chat:reply-error",
  "chat:typing",
  "app:update-status",
] as const;

export type InvokeChannel = (typeof INVOKE_CHANNELS)[number];
export type EventChannel = (typeof EVENT_CHANNELS)[number];

export function isInvokeChannel(channel: string): channel is InvokeChannel {
  return (INVOKE_CHANNELS as readonly string[]).includes(channel);
}

export function isEventChannel(channel: string): channel is EventChannel {
  return (EVENT_CHANNELS as readonly string[]).includes(channel);
}
