"use client";

import { useState, type FormEvent } from "react";
import { generatePassword } from "@/lib/generator";
import type { VaultItemData } from "@/lib/vault-crypto";

export default function AddItemForm({
  onAdd,
}: {
  onAdd: (data: VaultItemData) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onAdd({ title, username, password, url: url || undefined });
      setTitle("");
      setUsername("");
      setPassword("");
      setUrl("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={onSubmit}>
      <h2>Add an item</h2>
      <label className="field">
        <span>Name</span>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="field">
        <span>Username or email</span>
        <input value={username} autoComplete="off"
          onChange={(e) => setUsername(e.target.value)} />
      </label>
      <label className="field">
        <span>Password</span>
        <div className="row">
          <input required className="secret" value={password} autoComplete="off"
            onChange={(e) => setPassword(e.target.value)} />
          <button type="button" onClick={() => setPassword(generatePassword())}>
            Generate
          </button>
        </div>
      </label>
      <label className="field">
        <span>Website (optional)</span>
        <input value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <button className="primary" type="submit" disabled={busy}>
        {busy ? "Saving..." : "Save item"}
      </button>
    </form>
  );
}
