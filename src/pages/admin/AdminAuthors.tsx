import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api } from "../../api/endpoints";
import type { AuthorRead } from "../../api/schema";
import { useMe } from "../../auth/AuthContext";
import { Button, DemoTag, Empty, ErrorNotice, Field, Loading } from "../../components/ui";
import { DEMO_LIMITS } from "../../config";
import { useAction, usePagedApi } from "../../lib/useApi";

const PAGE_SIZE = 50;

export function AdminAuthors() {
  const authors = usePagedApi((skip, limit) => api.authors({ skip, limit }), "authors", PAGE_SIZE);
  const [editing, setEditing] = useState<AuthorRead | null>(null);
  const [formKey, setFormKey] = useState(0);

  const saved = (author: AuthorRead, created: boolean) => {
    authors.setItems((items) =>
      created ? [...items, author] : items.map((a) => (a.id === author.id ? author : a)),
    );
    setEditing(null);
    setFormKey((k) => k + 1);
  };

  return (
    <section className="page admin-page" aria-labelledby="authors-title">
      <div className="page-head">
        <h1 id="authors-title">Authors</h1>
        <p className="muted">
          Edit any author; only authors created in the demo, with no books, can be deleted.
        </p>
      </div>
      <div className="split">
        <div>
          <ErrorNotice error={authors.error} onRetry={authors.reload} />
          {authors.loading && authors.items.length === 0 ? (
            <Loading label="Loading authors" />
          ) : authors.items.length === 0 && !authors.error ? (
            <Empty title="No authors yet" />
          ) : (
            <ul className="rows">
              {authors.items.map((author) => (
                <AuthorRow
                  key={author.id}
                  author={author}
                  editing={editing?.id === author.id}
                  onEdit={() => {
                    setEditing(author);
                    setFormKey((k) => k + 1);
                  }}
                  onDeleted={() =>
                    authors.setItems((items) => items.filter((a) => a.id !== author.id))
                  }
                />
              ))}
            </ul>
          )}
          {authors.more && (
            <div className="load-more">
              <Button busy={authors.loading} onClick={authors.loadMore}>
                Load more
              </Button>
            </div>
          )}
        </div>
        <AuthorEditor
          key={formKey}
          author={editing}
          onSaved={saved}
          onCancel={() => {
            setEditing(null);
            setFormKey((k) => k + 1);
          }}
        />
      </div>
    </section>
  );
}

function AuthorRow({
  author,
  editing,
  onEdit,
  onDeleted,
}: {
  author: AuthorRead;
  editing: boolean;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const me = useMe();
  const { busy, error, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  const remove = async () => {
    setConfirming(false);
    const done = await run(async () => {
      await api.deleteAuthor(author.id);
      return true;
    });
    if (done) onDeleted();
  };
  return (
    <li className={`row panel${editing ? " row-active" : ""}`}>
      <div className="row-main">
        <h2 className="row-title">
          {author.name} {author.demo_created && <DemoTag />}
        </h2>
        <p className="muted row-sub">{author.bio || "No biography."}</p>
        <Link className="small" to={`/?author=${author.id}`}>
          Books by {author.name}
        </Link>
      </div>
      <div className="row-actions">
        {confirming ? (
          <>
            <Button variant="danger" busy={busy} onClick={() => void remove()}>
              Delete {author.name}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Keep
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" aria-label={`Edit ${author.name}`} onClick={onEdit}>
              Edit
            </Button>
            <Button
              variant="ghost"
              aria-label={`Delete ${author.name}`}
              busy={busy}
              disabledReason={
                me.is_demo && !author.demo_created
                  ? "Not available in the demo: only authors created in the demo can be deleted."
                  : null
              }
              onClick={() => setConfirming(true)}
            >
              Delete
            </Button>
          </>
        )}
      </div>
      {error && (
        <div className="row-error">
          <ErrorNotice error={error} />
        </div>
      )}
    </li>
  );
}

function AuthorEditor({
  author,
  onSaved,
  onCancel,
}: {
  author: AuthorRead | null;
  onSaved: (author: AuthorRead, created: boolean) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(author?.name ?? "");
  const [bio, setBio] = useState(author?.bio ?? "");
  const { busy, error, run } = useAction();
  const errors = error?.fieldErrors ?? {};

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const data = { name: name.trim(), bio: bio.trim() || null };
    const saved = await run(() =>
      author ? api.updateAuthor(author.id, data) : api.createAuthor(data),
    );
    if (saved) onSaved(saved, !author);
  };

  return (
    <form className="panel form sticky" onSubmit={onSubmit} aria-labelledby="author-form-title">
      <h2 id="author-form-title">{author ? `Edit ${author.name}` : "New author"}</h2>
      {!author && (
        <p className="muted small">Up to 30 new authors between resets, shared by every visitor.</p>
      )}
      <Field
        label="Name"
        error={errors.name}
        count={{ used: name.length, max: DEMO_LIMITS.text.authorName }}
      >
        {(props) => (
          <input {...props} required value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      <Field
        label="Biography"
        hint="Optional. Plain text: no links, e-mail addresses, phone numbers or HTML."
        error={errors.bio}
        count={{ used: bio.length, max: DEMO_LIMITS.text.authorBio }}
      >
        {(props) => (
          <textarea {...props} rows={5} value={bio} onChange={(e) => setBio(e.target.value)} />
        )}
      </Field>
      {error && !errors.name && !errors.bio && <ErrorNotice error={error} />}
      <div className="form-actions">
        <Button type="submit" variant="primary" busy={busy}>
          {author ? "Save changes" : "Add author"}
        </Button>
        {author && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
