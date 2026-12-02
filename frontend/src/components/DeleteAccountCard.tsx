"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, deleteAccount, getMe, getSalt } from "@/lib/api";
import { emailMatches } from "@/lib/delete-account";
import { deriveKeys } from "@/lib/keys";
import { useSession } from "@/lib/session";
import { isValidCodeFormat } from "@/lib/two-factor";

export default function DeleteAccountCard() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const [needsCode, setNeedsCode] = useState(false);
  const [typedEmail, setTypedEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    getMe(session.token)
      .then((me) => setNeedsCode(me.two_factor_enabled))
      .catch(() => {}); // the server still enforces the code if this fails
  }, [session]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!session) return;
    if (!emailMatches(typedEmail, session.email)) {
      setError("Type your email address exactly to confirm.");
      return;
    }
    if (needsCode && !isValidCodeFormat(code)) {
      setError("Enter a 6-digit code or a recovery code.");
      return;
    }
    if (
      !window.confirm(
        "This permanently deletes your account and every item in it. It cannot be undone. Continue?"
      )
    ) {
      return;
    }

    setBusy(true);
    try {
      const { kdf_salt } = await getSalt(session.email);
      const { authKey } = await deriveKeys(password, kdf_salt);
      await deleteAccount(session.token, authKey, needsCode ? code.trim() : undefined);
      setSession(null);
      router.replace("/");
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && err.message === "two_factor_required") {
        setNeedsCode(true);
        setError("Enter your two-factor code to continue.");
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Could not reach the server. Nothing was deleted.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (!session) return null;

  return (
    <section className="card">
      <h2>Delete account</h2>
      <p className="muted">
        Permanently deletes your account, every item in your vault and your activity
        log. This cannot be undone.{" "}
        <Link href="/backup">Download an encrypted backup first</Link> if you might
        want your data later.
      </p>
      <form onSubmit={onSubmit}>
        <label className="field">
          <span>Type your email ({session.email}) to confirm</span>
          <input required autoComplete="off" value={typedEmail}
            onChange={(e) => setTypedEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Master password</span>
          <input type="password" required autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {needsCode && (
          <label className="field">
            <span>6-digit code or recovery code</span>
            <input required autoComplete="one-time-code"
              value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="danger" type="submit" disabled={busy}>
          {busy ? "Deleting..." : "Delete my account permanently"}
        </button>
      </form>
    </section>
  );
}
