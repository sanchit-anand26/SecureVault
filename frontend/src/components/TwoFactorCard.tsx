"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toDataURL } from "qrcode";
import {
  ApiError,
  disableTwoFactor,
  enableTwoFactor,
  getMe,
  getSalt,
  setupTwoFactor,
} from "@/lib/api";
import { deriveKeys } from "@/lib/keys";
import { useSession } from "@/lib/session";
import { formatSecret, isTotpCode, isValidCodeFormat } from "@/lib/two-factor";

type View = "loading" | "off" | "setup" | "recovery" | "on";

export default function TwoFactorCard() {
  const { session } = useSession();
  const [view, setView] = useState<View>("loading");
  const [secret, setSecret] = useState("");
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fail = useCallback((err: unknown) => {
    setError(err instanceof ApiError ? err.message : "Could not reach the server.");
  }, []);

  useEffect(() => {
    if (!session) return;
    getMe(session.token)
      .then((me) => setView(me.two_factor_enabled ? "on" : "off"))
      .catch(fail);
  }, [session, fail]);

  async function startSetup() {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      const data = await setupTwoFactor(session.token);
      setSecret(data.secret);
      try {
        setQr(await toDataURL(data.otpauth_uri, { margin: 1, width: 192 }));
      } catch {
        setQr(""); // the typed setup key below still works
      }
      setCode("");
      setView("setup");
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function turnOn(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!session) return;
    if (!isTotpCode(code)) {
      setError("Enter the 6-digit code shown in your authenticator app.");
      return;
    }
    setBusy(true);
    try {
      const { recovery_codes } = await enableTwoFactor(session.token, code.trim());
      setCodes(recovery_codes);
      setCode("");
      setView("recovery");
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function turnOff(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!session) return;
    if (!isValidCodeFormat(code)) {
      setError("Enter a 6-digit code or a recovery code.");
      return;
    }
    setBusy(true);
    try {
      const { kdf_salt } = await getSalt(session.email);
      const { authKey } = await deriveKeys(password, kdf_salt);
      await disableTwoFactor(session.token, authKey, code.trim());
      setPassword("");
      setCode("");
      setView("off");
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  function downloadCodes() {
    const text =
      `SecureVault recovery codes for ${session?.email ?? ""}\n` +
      `Each code works once. Keep them somewhere safe.\n\n${codes.join("\n")}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "securevault-recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="card">
      <h2>Two-factor authentication</h2>
      {error && <p className="error" role="alert">{error}</p>}

      {view === "loading" && !error && <p className="muted">Loading...</p>}

      {view === "off" && (
        <>
          <p className="muted">
            Adds a code from an authenticator app to your login, so a stolen master
            password alone is not enough.
          </p>
          <button className="primary" onClick={startSetup} disabled={busy}>
            {busy ? "Starting..." : "Set up two-factor authentication"}
          </button>
        </>
      )}

      {view === "setup" && (
        <form onSubmit={turnOn}>
          <p className="muted">
            Scan this with an authenticator app (Google Authenticator, Authy, 1Password...),
            then enter the 6-digit code it shows.
          </p>
          {qr && <img src={qr} alt="QR code for your authenticator app" width={192} height={192} />}
          <p className="muted">
            Can&apos;t scan? Enter this key manually: <span className="secret">{formatSecret(secret)}</span>
          </p>
          <label className="field">
            <span>6-digit code</span>
            <input required inputMode="numeric" autoComplete="one-time-code"
              value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <div className="row">
            <button className="primary" type="submit" disabled={busy}>
              {busy ? "Checking..." : "Turn on"}
            </button>
            <button type="button" onClick={() => { setView("off"); setError(""); }}>Cancel</button>
          </div>
        </form>
      )}

      {view === "recovery" && (
        <>
          <p className="notice">
            Two-factor authentication is on. Save these recovery codes now: they are
            shown only once, and each works one time if you lose your authenticator.
          </p>
          <p className="secret">
            {codes.map((c) => <span key={c}>{c}<br /></span>)}
          </p>
          <div className="row">
            <button onClick={downloadCodes}>Download codes</button>
            <button className="primary" onClick={() => { setCodes([]); setView("on"); }}>
              I saved them
            </button>
          </div>
        </>
      )}

      {view === "on" && (
        <form onSubmit={turnOff}>
          <p>Two-factor authentication is <strong>on</strong>.</p>
          <p className="muted">To turn it off, confirm with your master password and a code.</p>
          <label className="field">
            <span>Master password</span>
            <input type="password" required autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label className="field">
            <span>6-digit code or recovery code</span>
            <input required autoComplete="one-time-code"
              value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <button className="danger" type="submit" disabled={busy}>
            {busy ? "Turning off..." : "Turn off two-factor authentication"}
          </button>
        </form>
      )}
    </section>
  );
}
