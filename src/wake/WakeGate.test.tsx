import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { json } from "../test/helpers";
import { WAKE_BUDGET_MS } from "./health";
import { QUIET_MS, WakeGate } from "./WakeGate";

function renderGate() {
  return render(
    <MemoryRouter>
      <WakeGate>
        <p>The shop</p>
      </WakeGate>
    </MemoryRouter>,
  );
}

describe("WakeGate", () => {
  afterEach(() => vi.useRealTimers());

  it("doesn't flash a wake-up screen when the API is awake", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ status: "ok" })));
    renderGate();
    expect(await screen.findByText("The shop")).toBeInTheDocument();
    expect(screen.queryByText(/Waking up/)).not.toBeInTheDocument();
  });

  it("explains the sleep, says when it takes too long, and retries", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    // Asleep: the host answers 503 while the service starts.
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    renderGate();

    await act(() => vi.advanceTimersByTimeAsync(QUIET_MS + 10));
    expect(screen.getByRole("heading", { name: "Waking up the bookshop" })).toBeInTheDocument();
    expect(screen.getByText(/sleeps after 15 minutes without visitors/)).toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(WAKE_BUDGET_MS));
    expect(screen.getByRole("heading", { name: "Taking longer than usual" })).toBeInTheDocument();

    // Awake now: Retry gets through.
    fetchMock.mockResolvedValue(json({ status: "degraded", database: "ok" }));
    vi.useRealTimers();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("The shop")).toBeInTheDocument();
  });

  it("treats a 'degraded' API (cache or e-mail queue down) as awake", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ status: "degraded" })));
    renderGate();
    expect(await screen.findByText("The shop")).toBeInTheDocument();
  });
});
