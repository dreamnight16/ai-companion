import { describe, it, expect } from "vitest";
import {
  INVOKE_CHANNELS,
  EVENT_CHANNELS,
  isInvokeChannel,
  isEventChannel,
} from "./ipc-channels";

describe("ipc-channels", () => {
  it("has no duplicate invoke channels", () => {
    expect(new Set(INVOKE_CHANNELS).size).toBe(INVOKE_CHANNELS.length);
  });

  it("has no duplicate event channels", () => {
    expect(new Set(EVENT_CHANNELS).size).toBe(EVENT_CHANNELS.length);
  });

  it("exposes chat export and cancel as invoke channels", () => {
    expect(INVOKE_CHANNELS).toContain("chat:export");
    expect(INVOKE_CHANNELS).toContain("chat:cancel");
  });

  it("does not keep the app:export-chat duplicate", () => {
    expect(INVOKE_CHANNELS).not.toContain("app:export-chat");
  });

  it("exposes the real reply stream events, not the fake chunk event", () => {
    expect(EVENT_CHANNELS).toContain("chat:reply-delta");
    expect(EVENT_CHANNELS).toContain("chat:reply-done");
    expect(EVENT_CHANNELS).toContain("chat:reply-error");
    expect(EVENT_CHANNELS).not.toContain("chat:reply-chunk");
  });

  it("guards unknown channels", () => {
    expect(isInvokeChannel("chat:send")).toBe(true);
    expect(isInvokeChannel("chat:unknown")).toBe(false);
    expect(isEventChannel("chat:reply-delta")).toBe(true);
    expect(isEventChannel("chat:reply-chunk")).toBe(false);
  });
});
