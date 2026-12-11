import { Icon } from "../components/Icon";
import { SequenceDiagram } from "../components/SequenceDiagram";
import { REPOS, SWAGGER_URL } from "../config";
import { LANES, ORDER_STEPS } from "../lib/orderSteps";

const laneName = (id: string) => LANES.find((lane) => lane.id === id)?.label ?? id;

export function HowItWorks() {
  return (
    <section className="page how" aria-labelledby="how-title">
      <div className="page-head">
        <h1 id="how-title">How it works</h1>
        <p className="lede">
          A React page on GitHub Pages talks to a FastAPI service. Placing an order is one database
          transaction; the confirmation e-mail is sent afterwards by a Celery worker.
        </p>
      </div>

      <div className="link-row">
        {SWAGGER_URL && (
          <a className="btn btn-primary" href={SWAGGER_URL}>
            Try the API in Swagger UI <Icon name="external" size={16} />
          </a>
        )}
        <a className="btn btn-secondary" href={REPOS.api}>
          API source on GitHub <Icon name="external" size={16} />
        </a>
        <a className="btn btn-secondary" href={REPOS.web}>
          Frontend source on GitHub <Icon name="external" size={16} />
        </a>
      </div>

      <section className="panel" aria-labelledby="order-title">
        <h2 id="order-title">Placing an order</h2>
        <SequenceDiagram />
        <ol className="steps">
          {ORDER_STEPS.map((step, i) => (
            <li key={i}>
              <b>
                {laneName(step.from)} → {laneName(step.to)}:
              </b>{" "}
              {step.label}
            </li>
          ))}
        </ol>
        <p>
          The stock check and the reservation happen while the books&rsquo; rows are locked, so two
          visitors can&rsquo;t buy the last copy twice. If anything fails, nothing is saved.
          Cancelling a pending order returns its books to stock. The e-mail is queued only after the
          commit; if the queue is down, the order is still placed and only the e-mail is skipped.
        </p>
      </section>

      <div className="how-grid">
        <section className="panel" aria-labelledby="demo-title">
          <h2 id="demo-title">The demo&rsquo;s rules</h2>
          <p>Enforced by the API; the buttons here only explain them.</p>
          <ul>
            <li>No registration: everyone uses the shared demo accounts.</li>
            <li>No real e-mail: the worker records each message, and the inbox shows it.</li>
            <li>Small orders: up to 3 copies of a book and 5 different books per order.</li>
            <li>
              Demo admins may edit everything in the catalog but delete only what the demo created.
            </li>
            <li>Short, plain text: no links, e-mail addresses, phone numbers or HTML.</li>
            <li>Everything resets every few hours.</li>
          </ul>
        </section>
        <section className="panel" aria-labelledby="stack-title">
          <h2 id="stack-title">Where it runs</h2>
          <ul>
            <li>
              <b>Frontend:</b> React, TypeScript and Vite on GitHub Pages.
            </li>
            <li>
              <b>API and worker:</b> FastAPI, SQLAlchemy and Celery in one container on
              Render&rsquo;s free plan, which sleeps after 15 minutes without visitors.
            </li>
            <li>
              <b>Database:</b> PostgreSQL on Neon, migrated with Alembic.
            </li>
            <li>
              <b>Cache and queue:</b> Redis (Render Key Value).
            </li>
            <li>
              <b>Reset:</b> a scheduled GitHub Actions workflow reloads the demo data.
            </li>
          </ul>
        </section>
      </div>
    </section>
  );
}
