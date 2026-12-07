import { describe, it, expect } from "vitest";
import * as core from "./index";
import * as engine from "@sixtdreamnight/companion-engine";

describe("core bridge", () => {
  it("re-exports the engine runtime instead of copying it", () => {
    expect(typeof core.processMessageStream).toBe("function");
    expect(typeof core.migrateLegacyMemory).toBe("function");
    expect(typeof core.createAIProvider).toBe("function");
    expect(core.processMessageStream).toBe(engine.processMessageStream);
    expect(core.migrateLegacyMemory).toBe(engine.migrateLegacyMemory);
    expect(core.createAIProvider).toBe(engine.createAIProvider);
  });
});
