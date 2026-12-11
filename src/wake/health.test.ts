import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { retryDelay, waitForApi, WAKE_BUDGET_MS } from "./health";

describe("waitForApi", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("backs off 1, 2, 3, 5, 8 and then 10 seconds", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 20].map(retryDelay)).toEqual([
      1000, 2000, 3000, 5000, 8000, 10000, 10000, 10000,
    ]);
  });

  it("is ready as soon as /health answers", async () => {
    const check = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    const result = waitForApi(new AbortController().signal, check);
    await vi.advanceTimersByTimeAsync(3_000);
    await expect(result).resolves.toBe("ready");
    expect(check).toHaveBeenCalledTimes(3);
  });

  it("gives up after about two minutes, so the page can offer Retry", async () => {
    const check = vi.fn().mockResolvedValue(false);
    const result = waitForApi(new AbortController().signal, check);
    await vi.advanceTimersByTimeAsync(WAKE_BUDGET_MS + 1_000);
    await expect(result).resolves.toBe("slow");
    // At 0, 1, 3, 6, 11 and 19 s, then every 10 s, and a last one at 120 s.
    expect(check.mock.calls.length).toBe(17);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    const result = waitForApi(controller.signal, vi.fn().mockResolvedValue(false));
    controller.abort();
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(result).resolves.toBe("aborted");
  });
});
