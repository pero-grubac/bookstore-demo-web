import { useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { ApiError } from "../api/client";
import type { OrderStatus } from "../api/schema";
import { Icon } from "./Icon";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  /** Why the action is not available. The button stays focusable and shows the reason. */
  disabledReason?: string | null;
  busy?: boolean;
};

/**
 * A button that can be unavailable *with a reason*. A disabled button with a
 * reason keeps its place in the tab order (aria-disabled, not disabled), so a
 * keyboard user can reach it and read why; the reason shows as a tooltip on
 * hover and focus and is the button's description for screen readers.
 */
export function Button({
  variant = "secondary",
  disabledReason,
  busy = false,
  className = "",
  onClick,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const reasonId = useId();
  const unavailable = Boolean(disabledReason) || busy;
  const button = (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`.trim()}
      aria-disabled={unavailable || undefined}
      aria-describedby={disabledReason ? reasonId : undefined}
      aria-busy={busy || undefined}
      onClick={(event) => {
        if (unavailable) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </button>
  );
  // The wrapper is always there, so the button keeps its identity (and the
  // keyboard focus) when it becomes unavailable, e.g. at a quantity limit.
  return (
    <span className={disabledReason ? "btn-wrap has-tip" : "btn-wrap"}>
      {button}
      {disabledReason && (
        <span role="tooltip" id={reasonId} className="tip">
          {disabledReason}
        </span>
      )}
    </span>
  );
}

/** An API error as the visitor should read it; 403s show the server's reason. */
export function ErrorNotice({ error, onRetry }: { error: ApiError | null; onRetry?: () => void }) {
  if (!error) return null;
  const demo = error.kind === "forbidden";
  return (
    <div className={`notice ${demo ? "notice-demo" : "notice-error"}`} role="alert">
      <Icon name={demo ? "lock" : "info"} />
      <div>
        <p>{error.message}</p>
        {onRetry && error.kind === "unreachable" && (
          <button type="button" className="link-button" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <p className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}&hellip;
    </p>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  shipped: "Shipped",
  cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>;
}

export function DemoTag({ children = "Demo-created" }: { children?: ReactNode }) {
  return <span className="badge badge-demo">{children}</span>;
}

type FieldProps = {
  label: string;
  /** The limits that apply, shown next to the field. */
  hint?: ReactNode;
  error?: string;
  /** Characters used and allowed, for text fields with a demo limit. */
  count?: { used: number; max: number };
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
  }) => ReactNode;
};

/** A labelled field with its limits and the server's message for it. */
export function Field({ label, hint, error, count, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint || count ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ");
  const over = count ? count.used > count.max : false;
  return (
    <div className={`field${error ? " field-invalid" : ""}`}>
      <div className="field-top">
        <label htmlFor={id}>{label}</label>
        {count && (
          <span className={`field-count${over ? " field-count-over" : ""}`} aria-hidden="true">
            {count.used}/{count.max}
          </span>
        )}
      </div>
      {children({
        id,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {(hint || count) && (
        <p className="field-hint" id={hintId}>
          {hint}
          {count && (
            <span className="visually-hidden">
              {" "}
              {count.used} of {count.max} characters used.
            </span>
          )}
        </p>
      )}
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

export function QuantityStepper({
  value,
  onChange,
  max,
  maxReason,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  max: number;
  maxReason: string;
  label: string;
}) {
  return (
    <span className="qty" role="group" aria-label={label}>
      <Button
        variant="ghost"
        className="qty-btn"
        aria-label="One fewer"
        disabledReason={value <= 1 ? "At least one copy." : null}
        onClick={() => onChange(value - 1)}
      >
        <Icon name="minus" size={18} />
      </Button>
      <output aria-live="polite" aria-label="Quantity">
        {value}
      </output>
      <Button
        variant="ghost"
        className="qty-btn"
        aria-label="One more"
        disabledReason={value >= max ? maxReason : null}
        onClick={() => onChange(value + 1)}
      >
        <Icon name="plus" size={18} />
      </Button>
    </span>
  );
}
