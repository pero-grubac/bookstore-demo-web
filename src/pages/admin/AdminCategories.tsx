import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api } from "../../api/endpoints";
import type { CategoryRead } from "../../api/schema";
import { useMe } from "../../auth/AuthContext";
import { Button, DemoTag, Empty, ErrorNotice, Field, Loading } from "../../components/ui";
import { DEMO_LIMITS } from "../../config";
import { useAction, useApi } from "../../lib/useApi";

export function AdminCategories() {
  const categories = useApi(() => api.categories(), "categories");
  const items = categories.data ?? [];
  const [formKey, setFormKey] = useState(0);

  return (
    <section className="page admin-page" aria-labelledby="categories-title">
      <div className="page-head">
        <h1 id="categories-title">Categories</h1>
        <p className="muted">
          Rename any category; only categories created in the demo can be deleted. Deleting one
          leaves its books in place.
        </p>
      </div>
      <div className="split">
        <div>
          <ErrorNotice error={categories.error} onRetry={categories.reload} />
          {categories.loading && !categories.data ? (
            <Loading label="Loading categories" />
          ) : items.length === 0 && !categories.error ? (
            <Empty title="No categories yet" />
          ) : (
            <ul className="rows">
              {items.map((category) => (
                <CategoryRow
                  key={category.id}
                  category={category}
                  onSaved={(saved) =>
                    categories.setData((list) => list?.map((c) => (c.id === saved.id ? saved : c)))
                  }
                  onDeleted={() =>
                    categories.setData((list) => list?.filter((c) => c.id !== category.id))
                  }
                />
              ))}
            </ul>
          )}
        </div>
        <NewCategory
          key={formKey}
          onCreated={(created) => {
            categories.setData((list) => [...(list ?? []), created]);
            setFormKey((k) => k + 1);
          }}
        />
      </div>
    </section>
  );
}

function CategoryRow({
  category,
  onSaved,
  onDeleted,
}: {
  category: CategoryRead;
  onSaved: (category: CategoryRead) => void;
  onDeleted: () => void;
}) {
  const me = useMe();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [confirming, setConfirming] = useState(false);
  const { busy, error, run } = useAction();

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const saved = await run(() => api.updateCategory(category.id, { name: name.trim() }));
    if (saved) {
      onSaved(saved);
      setEditing(false);
    }
  };
  const remove = async () => {
    setConfirming(false);
    const done = await run(async () => {
      await api.deleteCategory(category.id);
      return true;
    });
    if (done) onDeleted();
  };

  return (
    <li className="row panel">
      {editing ? (
        <form className="row-form" onSubmit={save}>
          <Field
            label={`New name for ${category.name}`}
            error={error?.fieldErrors.name}
            count={{ used: name.length, max: DEMO_LIMITS.text.categoryName }}
          >
            {(props) => (
              <input {...props} required value={name} onChange={(e) => setName(e.target.value)} />
            )}
          </Field>
          <div className="form-actions">
            <Button type="submit" variant="primary" busy={busy}>
              Save
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setName(category.name);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="row-main">
            <h2 className="row-title">
              {category.name} {category.demo_created && <DemoTag />}
            </h2>
            <Link className="small" to={`/?category=${category.id}`}>
              Books in {category.name}
            </Link>
          </div>
          <div className="row-actions">
            {confirming ? (
              <>
                <Button variant="danger" busy={busy} onClick={() => void remove()}>
                  Delete {category.name}
                </Button>
                <Button variant="ghost" onClick={() => setConfirming(false)}>
                  Keep
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  aria-label={`Rename ${category.name}`}
                  onClick={() => setEditing(true)}
                >
                  Rename
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`Delete ${category.name}`}
                  busy={busy}
                  disabledReason={
                    me.is_demo && !category.demo_created
                      ? "Not available in the demo: only categories created in the demo can be deleted."
                      : null
                  }
                  onClick={() => setConfirming(true)}
                >
                  Delete
                </Button>
              </>
            )}
          </div>
        </>
      )}
      {error && !error.fieldErrors.name && (
        <div className="row-error">
          <ErrorNotice error={error} />
        </div>
      )}
    </li>
  );
}

function NewCategory({ onCreated }: { onCreated: (category: CategoryRead) => void }) {
  const [name, setName] = useState("");
  const { busy, error, run } = useAction();
  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const created = await run(() => api.createCategory({ name: name.trim() }));
    if (created) onCreated(created);
  };
  return (
    <form className="panel form sticky" onSubmit={onSubmit} aria-labelledby="new-category-title">
      <h2 id="new-category-title">New category</h2>
      <p className="muted small">
        Up to 15 new categories between resets, shared by every visitor.
      </p>
      <Field
        label="Name"
        error={error?.fieldErrors.name}
        count={{ used: name.length, max: DEMO_LIMITS.text.categoryName }}
      >
        {(props) => (
          <input {...props} required value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      {error && !error.fieldErrors.name && <ErrorNotice error={error} />}
      <Button type="submit" variant="primary" busy={busy}>
        Add category
      </Button>
    </form>
  );
}
