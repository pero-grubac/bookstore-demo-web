import { useState, type FormEvent } from "react";
import { api } from "../api/endpoints";
import { useAuth, useMe } from "../auth/AuthContext";
import { Icon } from "../components/Icon";
import { Button, ErrorNotice, Field } from "../components/ui";
import { DEMO_LIMITS } from "../config";
import { formatDate } from "../lib/format";
import { useAction } from "../lib/useApi";

export function Account() {
  const me = useMe();
  const { setMe } = useAuth();
  const [name, setName] = useState(me.full_name);
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const nameAction = useAction();
  const passwordAction = useAction();
  const max = DEMO_LIMITS.text.customerName;

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(null);
    const updated = await nameAction.run(() => api.updateMe({ full_name: name.trim() }));
    if (updated) {
      setMe(updated);
      setSaved("Your name is saved.");
    }
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(null);
    const updated = await passwordAction.run(() => api.updateMe({ password }));
    if (updated) {
      setPassword("");
      setSaved("Your password is changed.");
    }
  };

  return (
    <section className="page narrow" aria-labelledby="account-title">
      <div className="page-head">
        <h1 id="account-title">Your account</h1>
        <p className="muted">
          {me.is_demo ? "A shared demo account" : "Your own account"} ·{" "}
          {me.is_admin ? "admin" : "customer"} · since {formatDate(me.created_at)}
        </p>
      </div>
      {saved && (
        <p className="notice notice-ok" role="status">
          <Icon name="check" />
          <span>{saved}</span>
        </p>
      )}

      <form className="panel form" onSubmit={saveName}>
        <h2>Profile</h2>
        <Field
          label="Full name"
          error={nameAction.error?.fieldErrors.full_name}
          count={{ used: name.length, max }}
          hint={me.is_demo ? "Other visitors may use this account too." : undefined}
        >
          {(props) => (
            <input
              {...props}
              required
              maxLength={200}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        <Field
          label="E-mail"
          hint={
            me.is_demo
              ? "Demo accounts can't change their e-mail address."
              : "Sign-in address; it can't be changed here."
          }
        >
          {(props) => <input {...props} value={me.email} readOnly />}
        </Field>
        {!nameAction.error?.fieldErrors.full_name && <ErrorNotice error={nameAction.error} />}
        <Button type="submit" variant="primary" busy={nameAction.busy}>
          Save name
        </Button>
      </form>

      <form className="panel form" onSubmit={savePassword}>
        <h2>Password</h2>
        {me.is_demo ? (
          <>
            <p className="muted">
              The demo accounts share one public password, so it can&rsquo;t be changed.
            </p>
            <Button disabledReason="Not available in the demo: demo accounts can't change their password.">
              <Icon name="lock" size={18} />
              Change password
            </Button>
          </>
        ) : (
          <>
            <Field
              label="New password"
              hint="8 to 128 characters."
              error={passwordAction.error?.fieldErrors.password}
            >
              {(props) => (
                <input
                  {...props}
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              )}
            </Field>
            {!passwordAction.error?.fieldErrors.password && (
              <ErrorNotice error={passwordAction.error} />
            )}
            <Button type="submit" variant="primary" busy={passwordAction.busy}>
              Change password
            </Button>
          </>
        )}
      </form>
    </section>
  );
}
