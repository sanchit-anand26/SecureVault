"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError, changePassword, getSalt, listItems, logoutAll } from "@/lib/api";
import { deriveKeys, generateSalt } from "@/lib/keys";
import { ReencryptError, reencryptItems } from "@/lib/rotate-keys";
import DeleteAccountCard from "@/components/DeleteAccountCard";
import TwoFactorCard from "@/components/TwoFactorCard";
import { AUTOLOCK_OPTIONS } from "@/lib/preferences";
import { useSession } from "@/lib/session";

export default function SettingsPage() {
  const router = useRouter();
  const { session, setSession, autoLockMinutes, setAutoLockMinutes } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) router.replace("/login");
  }, [session, router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setDone(false);
    if (!session) return;
    if (next.length < 12) {
      setError("The new master password must be at least 12 characters.");
      return;
    }
    if (next !== confirm) {
      setError("The two new passwords do not match.");
      return;
    }
    if (next === current) {
      setError("The new master password must be different from the current one.");
      return;
    }

    setBusy(true);
    try {
      const { kdf_salt } = await getSalt(session.email);
      const old = await deriveKeys(current, kdf_salt);
      const newSalt = generateSalt();
      const fresh = await deriveKeys(next, newSalt);
      const items = await reencryptItems(
        session.encKey,
        fresh.encKey,
        await listItems(session.token)
      );
      const { access_token } = await changePassword(session.token, {
        current_auth_key: old.authKey,
        new_kdf_salt: newSalt,
        new_auth_key: fresh.authKey,
        items,
      });
      setSession({ token: access_token, encKey: fresh.encKey, email: session.email });
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && err.message.includes("expired")) {
        setSession(null);
        router.replace("/login");
      } else if (err instanceof ApiError || err instanceof ReencryptError) {
        setError(err.message);
      } else {
        setError("Could not reach the server. Your password was not changed.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function signOutEverywhere() {
    if (!session) return;
    if (!window.confirm("Sign out of every device, including this one?")) return;
    try {
      await logoutAll(session.token);
      setSession(null);
      router.replace("/login");
    } catch {
      setError("Could not reach the server. Sessions were not revoked.");
    }
  }

  if (!session) return null;

  return (
    <main className="page">
      <div className="top">
        <div>
          <h1>Settings</h1>
          <span className="muted">{session.email}</span>
        </div>
      </div>
      <form className="card" onSubmit={onSubmit}>
        <h2>Change master password</h2>
        <p className="notice">
          Your whole vault is encrypted again in this browser with a new key. Keep
          this tab open until it finishes.
        </p>
        <label className="field">
          <span>Current master password</span>
          <input type="password" required autoComplete="current-password"
            value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="field">
          <span>New master password</span>
          <input type="password" required autoComplete="new-password"
            value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <label className="field">
          <span>Confirm new master password</span>
          <input type="password" required autoComplete="new-password"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {done && <p role="status">Master password changed. Your vault is re-encrypted.</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Re-encrypting..." : "Change master password"}
        </button>
      </form>
      <TwoFactorCard />
      <section className="card">
        <h2>Auto-lock</h2>
        <p className="muted">
          Locks the vault after this much time without activity. You will need your
          master password to unlock it again.
        </p>
        <label className="field">
          <span>Lock after</span>
          <select value={autoLockMinutes}
            onChange={(e) => setAutoLockMinutes(Number(e.target.value))}>
            {AUTOLOCK_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m === 60 ? "1 hour" : `${m} minute${m === 1 ? "" : "s"}`}
              </option>
            ))}
          </select>
        </label>
      </section>
      <section className="card">
        <h2>Sessions</h2>
        <p className="muted">
          Signs you out everywhere. Use this if you think someone else has access
          to one of your devices.
        </p>
        <button className="danger" onClick={signOutEverywhere}>Sign out everywhere</button>
      </section>
      <DeleteAccountCard />
    </main>
  );
}
