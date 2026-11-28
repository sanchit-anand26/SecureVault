"use client";

import { useState } from "react";
import type { VaultItemData } from "@/lib/vault-crypto";

export default function ItemCard({
  data,
  onDelete,
}: {
  data: VaultItemData | null;
  onDelete: () => void;
}) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);

  function confirmDelete() {
    if (window.confirm("Delete this item? This cannot be undone.")) onDelete();
  }

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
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

  return (
    <div className="card">
      <div className="row spread">
        <strong>{data.title}</strong>
        <button className="danger" onClick={confirmDelete}>Delete</button>
      </div>
      {data.url && <p className="muted">{data.url}</p>}
      {data.username && <p className="muted">{data.username}</p>}
      <div className="row spread">
        <span className="secret">{shown ? data.password : "••••••••••••"}</span>
        <span className="row">
          <button onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
          <button onClick={() => copy(data.password)}>{copied ? "Copied" : "Copy"}</button>
        </span>
      </div>
    </div>
  );
}
