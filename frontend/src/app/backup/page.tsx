"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError, createItem, listItems } from "@/lib/api";
import { BackupError, createBackup, readBackup } from "@/lib/backup";
import { CsvImportError, parseCredentialsCsv } from "@/lib/csv-import";
import { mergeNew } from "@/lib/import-merge";
import { useSession } from "@/lib/session";
import { decryptItem, encryptItem, type VaultItemData } from "@/lib/vault-crypto";

async function decryptAll(token: string, key: CryptoKey) {
  const raw = await listItems(token);
  const results = await Promise.all(
    raw.map(async (item) => {
      try {
        return await decryptItem(key, item);
      } catch {
        return null;
      }
    })
  );
  const items = results.filter((i): i is VaultItemData => i !== null);
  return { items, failed: results.length - items.length };
}

function download(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function BackupPage() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const [exportPass, setExportPass] = useState("");
  const [importPass, setImportPass] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvKey, setCsvKey] = useState(0);
  const [busy, setBusy] = useState<"" | "export" | "import" | "csv">("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) router.replace("/login");
  }, [session, router]);

  function handleError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      setSession(null);
      router.replace("/login");
    } else if (
      err instanceof ApiError ||
      err instanceof BackupError ||
      err instanceof CsvImportError
    ) {
      setError(err.message);
    } else {
      setError("Something went wrong. Check your connection and try again.");
    }
  }

  async function onExport(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!session) return;
    if (exportPass.length < 12) {
      setError("The backup passphrase must be at least 12 characters.");
      return;
    }
    setBusy("export");
    try {
      const { items, failed } = await decryptAll(session.token, session.encKey);
      if (items.length === 0) {
        setError("There is nothing to export yet.");
        return;
      }
      const json = await createBackup(items, exportPass);
      download(json, `securevault-backup-${new Date().toISOString().slice(0, 10)}.json`);
      setMessage(
        `Exported ${plural(items.length, "item")}.` +
          (failed ? ` ${plural(failed, "item")} could not be decrypted and were left out.` : "")
      );
      setExportPass("");
    } catch (err) {
      handleError(err);
    } finally {
      setBusy("");
    }
  }

  async function onImport(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!session) return;
    if (!file) {
      setError("Choose a backup file first.");
      return;
    }
    setBusy("import");
    try {
      const incoming = await readBackup(await file.text(), importPass);
      const { items: existing } = await decryptAll(session.token, session.encKey);
      const fresh = mergeNew(existing, incoming);
      for (const item of fresh) {
        await createItem(session.token, await encryptItem(session.encKey, item));
      }
      setMessage(
        `Imported ${plural(fresh.length, "item")}. Skipped ${plural(
          incoming.length - fresh.length,
          "duplicate"
        )}.`
      );
      setImportPass("");
      setFile(null);
      setFileKey((k) => k + 1);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy("");
    }
  }

  async function onImportCsv(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!session) return;
    if (!csvFile) {
      setError("Choose a CSV file first.");
      return;
    }
    setBusy("csv");
    try {
      const { items: incoming, skipped, format } = parseCredentialsCsv(await csvFile.text());
      if (incoming.length === 0) {
        setError("No logins were found in this file.");
        return;
      }
      const { items: existing } = await decryptAll(session.token, session.encKey);
      const fresh = mergeNew(existing, incoming);
      for (const item of fresh) {
        await createItem(session.token, await encryptItem(session.encKey, item));
      }
      setMessage(
        `Imported ${plural(fresh.length, "item")} from ${format}. ` +
          `Skipped ${plural(incoming.length - fresh.length, "duplicate")}` +
          (skipped ? ` and ${plural(skipped, "row")} that were not logins` : "") +
          ". Delete the CSV file now: it contains your passwords in plain text."
      );
      setCsvFile(null);
      setCsvKey((k) => k + 1);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy("");
    }
  }

  if (!session) return null;

  return (
    <main className="page">
      <div className="top">
        <div>
          <h1>Backup</h1>
          <span className="muted">Export and import your vault</span>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <form className="card" onSubmit={onExport}>
        <h2>Export</h2>
        <p className="notice">
          The file is encrypted in your browser with the passphrase you enter here.
          Anyone who has the file and the passphrase can read your passwords, so
          store both carefully and separately.
        </p>
        <label className="field">
          <span>Backup passphrase</span>
          <input type="password" required autoComplete="new-password"
            value={exportPass} onChange={(e) => setExportPass(e.target.value)} />
        </label>
        <button className="primary" type="submit" disabled={busy !== ""}>
          {busy === "export" ? "Encrypting..." : "Download encrypted backup"}
        </button>
      </form>

      <form className="card" onSubmit={onImport}>
        <h2>Import</h2>
        <p className="muted">
          Adds items from a SecureVault backup. Items that already exist are skipped.
        </p>
        <label className="field">
          <span>Backup file</span>
          <input key={fileKey} type="file" accept="application/json,.json" required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <label className="field">
          <span>Backup passphrase</span>
          <input type="password" required autoComplete="off"
            value={importPass} onChange={(e) => setImportPass(e.target.value)} />
        </label>
        <button className="primary" type="submit" disabled={busy !== ""}>
          {busy === "import" ? "Importing..." : "Import backup"}
        </button>
      </form>

      <form className="card" onSubmit={onImportCsv}>
        <h2>Import from another password manager</h2>
        <p className="notice">
          Works with CSV exports from Chrome, Edge, Firefox, Bitwarden and 1Password.
          The file is read in your browser and encrypted before it is uploaded, but
          the CSV itself contains your passwords in plain text, so delete it after
          importing.
        </p>
        <label className="field">
          <span>CSV file</span>
          <input key={csvKey} type="file" accept=".csv,text/csv" required
            onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)} />
        </label>
        <button className="primary" type="submit" disabled={busy !== ""}>
          {busy === "csv" ? "Importing..." : "Import CSV"}
        </button>
      </form>
    </main>
  );
}
