"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, getSalt, login, signup } from "@/lib/api";
import { deriveKeys, generateSalt } from "@/lib/keys";
import { useSession } from "@/lib/session";
import { isValidCodeFormat } from "@/lib/two-factor";

interface Pending {
  encKey: CryptoKey;
  authKey: string;
  email: string;
}

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const { setSession, lockReason } = useSession();
  const isSignup = mode === "signup";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Set when the password was right but the account also needs a second-factor code.
  const [pending, setPending] = useState<Pending | null>(null);
  const [code, setCode] = useState("");

  function finish(token: string, encKey: CryptoKey, userEmail: string) {
    setSession({ token, encKey, email: userEmail });
    router.push("/vault");
  }

  function showError(err: unknown, wrongCredentials: string) {
    if (err instanceof ApiError) {
      setError(err.status === 401 ? wrongCredentials : err.message);
    } else {
      setError("Could not reach the server. Check that the backend is running.");
    }
  }

  async function submitCode(p: Pending) {
    if (!isValidCodeFormat(code)) {
      setError("Enter the 6-digit code from your app, or a recovery code.");
      return;
    }
    setBusy(true);
    try {
      const { access_token } = await login(p.email, p.authKey, code.trim());
      finish(access_token, p.encKey, p.email);
    } catch (err) {
      showError(err, "That code is not valid.");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (pending) {
      await submitCode(pending);
      return;
    }
    if (isSignup) {
      if (password.length < 12) {
        setError("Master password must be at least 12 characters.");
        return;
      }
      if (password !== confirm) {
        setError("The two passwords do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const salt = isSignup ? generateSalt() : (await getSalt(cleanEmail)).kdf_salt;
      const { encKey, authKey } = await deriveKeys(password, salt);
      if (isSignup) {
        const { access_token } = await signup(cleanEmail, salt, authKey);
        finish(access_token, encKey, cleanEmail);
        return;
      }
      try {
        const { access_token } = await login(cleanEmail, authKey);
        finish(access_token, encKey, cleanEmail);
      } catch (err) {
        if (err instanceof ApiError && err.status === 403 && err.message === "two_factor_required") {
          setPending({ encKey, authKey, email: cleanEmail });
          return;
        }
        throw err;
      }
    } catch (err) {
      showError(err, "Wrong email or master password.");
    } finally {
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <main className="page">
        <h1>Two-factor authentication</h1>
        <form className="card" onSubmit={onSubmit}>
          <label className="field">
            <span>Code from your authenticator app, or a recovery code</span>
            <input autoFocus required inputMode="text" autoComplete="one-time-code"
              value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="primary" type="submit" disabled={busy}>
              {busy ? "Verifying..." : "Verify"}
            </button>
            <button type="button" onClick={() => { setPending(null); setCode(""); setError(""); }}>
              Cancel
            </button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>{isSignup ? "Create your vault" : "Unlock your vault"}</h1>
      {isSignup && (
        <p className="notice">
          There is no password recovery. If you lose your master password, your
          vault cannot be opened by anyone, including us.
        </p>
      )}
      {!isSignup && lockReason === "idle" && (
        <p className="notice" role="status">
          Your vault was locked because you were inactive. Enter your master password
          to unlock it.
        </p>
      )}
      <form className="card" onSubmit={onSubmit}>
        <label className="field">
          <span>Email</span>
          <input type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Master password</span>
          <input type="password" required
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {isSignup && (
          <label className="field">
            <span>Confirm master password</span>
            <input type="password" required autoComplete="new-password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Working..." : isSignup ? "Create account" : "Unlock vault"}
        </button>
      </form>
      <p className="muted">
        {isSignup ? (
          <>Already have an account? <Link href="/login">Log in</Link></>
        ) : (
          <>New here? <Link href="/signup">Create an account</Link></>
        )}
      </p>
    </main>
  );
}
