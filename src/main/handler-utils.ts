/**
 * IPC 处理器安全工具 — 白名单校验
 *
 * 所有 ipcMain.handle 注册必须通过 safeHandle。允许列表与 preload 共用
 * 同一份通道契约，避免注册了却暴露不到渲染进程，或暴露了却没人注册。
 */
import { ipcMain } from "electron";
import { logger } from "@sixtdreamnight/companion-engine";
import { INVOKE_CHANNELS, isInvokeChannel } from "../shared/ipc-channels";

/** 所有允许注册的 IPC 通道名 */
export const ALLOWED_CHANNELS: ReadonlySet<string> = new Set(INVOKE_CHANNELS);

/** 带白名单校验的 ipcMain.handle 包装 */
export function safeHandle(
  channel: string,
  listener: (...args: any[]) => any,
): void {
  if (!isInvokeChannel(channel)) {
    logger.error(`[SECURITY] Refusing to register unlisted IPC channel: "${channel}"`);
    throw new Error(`IPC channel is not in the shared contract: ${channel}`);
  }
  ipcMain.handle(channel, listener);
}
