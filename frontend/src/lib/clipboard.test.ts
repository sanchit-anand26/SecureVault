import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearClipboardNow, copySecret } from "./clipboard";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const writeText = vi.fn().mockResolvedValue(undefined);

beforeEach(() => {
  writeText.mockClear();
  vi.stubGlobal("navigator", { clipboard: { writeText } });
});
afterEach(async () => {
  await clearClipboardNow();
  vi.unstubAllGlobals();
});

describe("clipboard auto-clear", () => {
  it("copies and then clears after the delay", async () => {
    await copySecret("hunter2", 20);
    expect(writeText).toHaveBeenLastCalledWith("hunter2");
    await sleep(60);
    expect(writeText).toHaveBeenCalledTimes(2);
    expect(writeText).toHaveBeenLastCalledWith("");
  });

  it("clearClipboardNow clears immediately and cancels the timer", async () => {
    await copySecret("hunter2", 20);
    await clearClipboardNow();
    expect(writeText).toHaveBeenLastCalledWith("");
    await sleep(60);
    expect(writeText).toHaveBeenCalledTimes(2); // no second clear
  });

  it("does nothing when no secret is pending", async () => {
    await clearClipboardNow();
    expect(writeText).not.toHaveBeenCalled();
  });

  it("a second copy restarts the timer", async () => {
    await copySecret("one", 40);
    await sleep(25);
    await copySecret("two", 40);
    await sleep(25);
    expect(writeText).toHaveBeenCalledTimes(2); // not cleared yet
    await sleep(40);
    expect(writeText).toHaveBeenLastCalledWith("");
  });
});
