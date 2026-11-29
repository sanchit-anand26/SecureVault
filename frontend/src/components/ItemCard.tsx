"use client";

import { useState } from "react";
import AddItemForm from "./AddItemForm";
import { copySecret } from "@/lib/clipboard";
import type { PasswordHistoryEntry, VaultItemData } from "@/lib/vault-crypto";

export default function ItemCard({
  data,
  flags,
  onDelete,
  onEdit,
}: {
  data: VaultItemData | null;
  flags: string[];
  onDelete: () => void;
  onEdit: (data: VaultItemData) => Promise<void>;
}) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  function confirmDelete() {
    if (window.confirm("Delete this item? This cannot be undone.")) onDelete();
  }

  async function clearHistory() {
    if (!data) return;
    if (window.confirm("Remove all previous passwords of this item?")) {
      await onEdit({ ...data, history: [] });
    }
  }

  async function copy(text: string) {
    await copySecret(text); // clears the clipboard again after 30 seconds
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!data) {
    return (
      <div className="card row spread">
        <span className="error">This item could not be decrypted.</span>
        <button className="danger" onClick={confirmDelete}>Delete</button>
      </div>
    );
  }

  if (editing) {
    return (
      <AddItemForm
        heading="Edit item"
        submitLabel="Save changes"
        initial={data}
        onSubmit={async (d) => {
          await onEdit(d);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="card">
      <div className="row spread">
        <span>
          <strong>{data.title}</strong>
          {flags.map((f) => <span key={f} className="flag">{f}</span>)}
        </span>
        <span className="row">
          <button onClick={() => setEditing(true)}>Edit</button>
          <button className="danger" onClick={confirmDelete}>Delete</button>
        </span>
      </div>
      {data.tags && data.tags.length > 0 && (
        <p>{data.tags.map((t) => <span key={t} className="tag">{t}</span>)}</p>
      )}
      {data.url && <p className="muted">{data.url}</p>}
      {data.username && <p className="muted">{data.username}</p>}
      <div className="row spread">
        <span className="secret">{shown ? data.password : "••••••••••••"}</span>
        <span className="row">
          <button onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
          <button onClick={() => copy(data.password)}>{copied ? "Copied" : "Copy"}</button>
        </span>
      </div>
      {data.history && data.history.length > 0 && (
        <div>
          <button onClick={() => setShowHistory(!showHistory)}>
            {showHistory ? "Hide" : "Show"} previous passwords ({data.history.length})
          </button>
          {showHistory && (
            <>
              {data.history.map((h, i) => (
                <HistoryRow key={`${h.replacedAt}-${i}`} entry={h} />
              ))}
              <button className="danger" onClick={clearHistory}>Clear history</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function HistoryRow({ entry }: { entry: PasswordHistoryEntry }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    await copySecret(entry.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="row spread">
      <span className="muted">{new Date(entry.replacedAt).toLocaleDateString()}</span>
      <span className="secret">{shown ? entry.password : "••••••••"}</span>
      <span className="row">
        <button onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
        <button onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      </span>
    </div>
  );
}
