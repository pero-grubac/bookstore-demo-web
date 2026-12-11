import { useState } from "react";
import { Link, NavLink, useParams } from "react-router";
import { api } from "../api/endpoints";
import type { SentEmailRead } from "../api/schema";
import { Icon } from "../components/Icon";
import { Button, Empty, ErrorNotice, Loading } from "../components/ui";
import { formatDate, formatDateTime } from "../lib/format";
import { useApi, usePagedApi } from "../lib/useApi";

const PAGE_SIZE = 20;

/**
 * The demo's outbox, as an inbox. In demo mode the worker records every
 * e-mail instead of sending it; customers read their own, admins read all
 * (addresses masked by the API).
 */
export function Emails({ admin = false }: { admin?: boolean }) {
  const base = admin ? "/admin/emails" : "/emails";
  const selectedId = Number(useParams().id) || null;
  const emails = usePagedApi((skip, limit) => api.emails({ skip, limit }), "emails", PAGE_SIZE);

  return (
    <section className="page inbox-page" aria-labelledby="inbox-title">
      <div className="page-head page-head-row">
        <div>
          <h1 id="inbox-title">{admin ? "All e-mails" : "My e-mails"}</h1>
          <p className="muted">
            No real e-mail leaves the demo: the worker records each message, and this is where it
            lands.
          </p>
        </div>
        <Button onClick={emails.reload} busy={emails.loading}>
          <Icon name="refresh" size={18} />
          Refresh
        </Button>
      </div>
      <ErrorNotice error={emails.error} onRetry={emails.reload} />
      <div className={`inbox${selectedId ? " inbox-reading" : ""}`}>
        <div className="inbox-list">
          {emails.loading && emails.items.length === 0 ? (
            <Loading label="Loading e-mails" />
          ) : emails.items.length === 0 && !emails.error ? (
            <Empty title="No e-mails yet">
              {!admin && (
                <p>
                  Place an order and its confirmation shows up here a moment later.{" "}
                  <Link to="/">Find a book</Link>
                </p>
              )}
            </Empty>
          ) : (
            <ul aria-label="Messages">
              {emails.items.map((email) => (
                <li key={email.id}>
                  <NavLink to={`${base}/${email.id}`} className="inbox-item">
                    <span className="inbox-subject">{email.subject}</span>
                    <span className="inbox-meta">
                      {admin ? `To ${email.recipient}` : "From Bookstore"} ·{" "}
                      {formatDate(email.sent_at)}
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
          {emails.more && (
            <div className="load-more">
              <Button busy={emails.loading} onClick={emails.loadMore}>
                Load more
              </Button>
            </div>
          )}
        </div>
        <div className="inbox-pane">
          {selectedId ? (
            <Message id={selectedId} base={base} admin={admin} />
          ) : (
            <p className="inbox-hint muted">Choose a message to read it.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Message({ id, base, admin }: { id: number; base: string; admin: boolean }) {
  const email = useApi(() => api.email(id), `email:${id}`);
  return (
    <article className="message" aria-labelledby="message-subject">
      <Link className="back-link" to={base}>
        <Icon name="back" size={18} /> All messages
      </Link>
      {email.loading && !email.data ? (
        <Loading label="Opening the message" />
      ) : email.error ? (
        <ErrorNotice error={email.error} onRetry={email.reload} />
      ) : email.data ? (
        <MessageBody email={email.data} admin={admin} />
      ) : null}
    </article>
  );
}

function MessageBody({ email, admin }: { email: SentEmailRead; admin: boolean }) {
  return (
    <>
      <header className="message-head">
        <h2 id="message-subject">{email.subject}</h2>
        <dl>
          <div>
            <dt>From</dt>
            <dd>Bookstore (recorded by the worker)</dd>
          </div>
          <div>
            <dt>To</dt>
            <dd>{email.recipient}</dd>
          </div>
          <div>
            <dt>Sent</dt>
            <dd>{formatDateTime(email.sent_at)}</dd>
          </div>
          {email.order_id !== null && (
            <div>
              <dt>Order</dt>
              <dd>
                <Link to={admin ? "/admin/orders" : "/orders"}>#{email.order_id}</Link>
              </dd>
            </div>
          )}
        </dl>
      </header>
      {email.html_body ? (
        <EmailFrame html={email.html_body} subject={email.subject} />
      ) : (
        <pre className="message-text">{email.body}</pre>
      )}
    </>
  );
}

/**
 * The message's HTML in a sandboxed frame: no scripts, forms or navigation
 * (`allow-same-origin` only lets this page measure its height).
 */
function EmailFrame({ html, subject }: { html: string; subject: string }) {
  const [height, setHeight] = useState(360);
  return (
    <iframe
      className="message-frame"
      title={`Message: ${subject}`}
      sandbox="allow-same-origin"
      srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank"></head><body style="margin:20px">${html}</body></html>`}
      style={{ height }}
      onLoad={(event) => {
        const doc = event.currentTarget.contentDocument;
        if (doc) setHeight(doc.documentElement.scrollHeight + 4);
      }}
    />
  );
}
