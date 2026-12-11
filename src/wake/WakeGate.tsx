import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { configureClient } from "../api/client";
import { API_URL } from "../config";
import { waitForApi } from "./health";

type Status = "checking" | "waking" | "slow" | "ready";

/** Below this the API is awake: show nothing rather than flash the screen. */
export const QUIET_MS = 800;

/**
 * Holds the app until the API answers /health. Render's free plan sleeps
 * after 15 minutes without visitors, so the first visit may wait up to a
 * minute. If a later request finds the API unreachable, the check runs again
 * over the page instead of replacing it, so nothing typed is lost.
 */
export function WakeGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");
  const [everReady, setEverReady] = useState(false);
  const [started, setStarted] = useState(() => Date.now());
  const [attemptKey, setAttemptKey] = useState(0);
  const running = useRef(false);

  useEffect(() => {
    if (!API_URL) return;
    const controller = new AbortController();
    running.current = true;
    const quiet = setTimeout(() => setStatus((s) => (s === "checking" ? "waking" : s)), QUIET_MS);
    waitForApi(controller.signal).then((result) => {
      if (result === "aborted") return;
      running.current = false;
      clearTimeout(quiet);
      setStatus(result);
      if (result === "ready") setEverReady(true);
    });
    return () => {
      running.current = false;
      clearTimeout(quiet);
      controller.abort();
    };
  }, [attemptKey]);

  const retry = useCallback(() => {
    setStarted(Date.now());
    setStatus("waking");
    setAttemptKey((k) => k + 1);
  }, []);

  useEffect(() => {
    configureClient({
      onUnreachable: () => {
        if (!running.current) retry();
      },
    });
  }, [retry]);

  if (!API_URL) {
    return (
      <WakeScreen title="This build has no API address">
        <p>
          Set <code>VITE_API_URL</code> when building the frontend (the repository variable{" "}
          <code>API_URL</code> in CI). See the README.
        </p>
      </WakeScreen>
    );
  }
  if (status === "ready") return <>{children}</>;
  const screen =
    status === "checking" ? null : (
      <WakeScreen
        title={status === "slow" ? "Taking longer than usual" : "Waking up the bookshop"}
        overlay={everReady}
      >
        <p>
          The demo runs on free hosting that sleeps after 15 minutes without visitors. Waking it
          takes up to a minute.
        </p>
        {status === "slow" ? (
          <>
            <p>The server hasn&rsquo;t answered for two minutes. It may still be starting.</p>
            <button type="button" className="btn btn-primary" onClick={retry}>
              Retry
            </button>
          </>
        ) : (
          <Elapsed since={started} />
        )}
        <p className="wake-aside">
          While you wait: <Link to="/how-it-works">how the shop works</Link>.
        </p>
      </WakeScreen>
    );
  if (everReady) {
    return (
      <>
        {children}
        {screen}
      </>
    );
  }
  return screen ?? <div className="wake-blank" />;
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.round((now - since) / 1000));
  return (
    <p className="wake-progress" role="status">
      <span className="wake-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Waiting for the server&hellip; {seconds} s
    </p>
  );
}

function WakeScreen({
  title,
  overlay = false,
  children,
}: {
  title: string;
  overlay?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={overlay ? "wake wake-overlay" : "wake"}
      role={overlay ? "alertdialog" : undefined}
      aria-modal={overlay ? true : undefined}
      aria-labelledby="wake-title"
    >
      <div className="wake-card">
        <div className="wake-lamp" aria-hidden="true" />
        <h1 id="wake-title">{title}</h1>
        {children}
      </div>
    </div>
  );
}
