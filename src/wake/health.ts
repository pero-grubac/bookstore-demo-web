import { API_URL } from "../config";

/** Waits between health checks: quick at first, then every 10 s. */
export const RETRY_DELAYS_MS = [1_000, 2_000, 3_000, 5_000, 8_000, 10_000];
/** After this long without an answer the screen says "Taking longer than usual". */
export const WAKE_BUDGET_MS = 120_000;
/** One health check may wait this long (a sleeping host holds the request). */
export const ATTEMPT_TIMEOUT_MS = 20_000;

export function retryDelay(attempt: number): number {
  return RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)] ?? 10_000;
}

/**
 * True when the API answers /health with 200: the database is up. ("degraded"
 * means the cache or the e-mail broker is down; the shop still works.) A 503
 * (database down), a host error or no answer at all is false.
 */
export async function checkHealth(signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/health`, { cache: "no-store", signal });
    return response.ok;
  } catch {
    return false;
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/**
 * Check /health until it answers, backing off between attempts. Resolves
 * "ready", or "slow" once the budget is spent (the caller offers a Retry).
 */
export async function waitForApi(
  signal: AbortSignal,
  check: (signal: AbortSignal) => Promise<boolean> = checkHealth,
  budgetMs: number = WAKE_BUDGET_MS,
): Promise<"ready" | "slow" | "aborted"> {
  const started = Date.now();
  const left = () => budgetMs - (Date.now() - started);
  for (let attempt = 0; ; attempt++) {
    // One attempt never runs past the budget, so "slow" shows on time.
    const timeout = Math.max(1_000, Math.min(ATTEMPT_TIMEOUT_MS, left()));
    if (await check(AbortSignal.any([signal, AbortSignal.timeout(timeout)]))) return "ready";
    if (signal.aborted) return "aborted";
    const rest = left();
    if (rest <= 0) return "slow";
    await sleep(Math.min(retryDelay(attempt), rest), signal);
    if (signal.aborted) return "aborted";
  }
}
