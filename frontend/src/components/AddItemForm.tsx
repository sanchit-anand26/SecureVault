"use client";

import { useState, type FormEvent } from "react";
import { DEFAULT_OPTIONS, generatePassword, type GeneratorOptions } from "@/lib/generator";
import { passwordStrength, STRENGTH_LABELS } from "@/lib/strength";
import { parseTags } from "@/lib/tags";
import GeneratorOptionsPanel from "./GeneratorOptionsPanel";
import type { VaultItemData } from "@/lib/vault-crypto";

interface Props {
  onSubmit: (data: VaultItemData) => Promise<void>;
  initial?: VaultItemData; // set when editing an existing item
  heading?: string;
  submitLabel?: string;
  onCancel?: () => void;
}

export default function AddItemForm({
  onSubmit,
  initial,
  heading = "Add an item",
  submitLabel = "Save item",
  onCancel,
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [username, setUsername] = useState(initial?.username ?? "");
  const [password, setPassword] = useState(initial?.password ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [tags, setTags] = useState(initial?.tags?.join(", ") ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [genOptions, setGenOptions] = useState<GeneratorOptions>(DEFAULT_OPTIONS);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const parsedTags = parseTags(tags);
      await onSubmit({
        title,
        username,
        password,
        url: url || undefined,
        notes: notes.trim() ? notes : undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        favorite: initial?.favorite,
      });
      if (!initial) {
        setTitle("");
        setUsername("");
        setPassword("");
        setUrl("");
        setTags("");
        setNotes("");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>{heading}</h2>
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
          <button type="button" onClick={() => setPassword(generatePassword(genOptions))}>
            Generate
          </button>
        </div>
        {password && (
          <small className="muted">
            Strength: {STRENGTH_LABELS[passwordStrength(password)]}
          </small>
        )}
        {initial?.history?.some((h) => h.password === password) && (
          <small className="error"> You used this password on this item before.</small>
        )}
      </label>
      <GeneratorOptionsPanel options={genOptions} onChange={setGenOptions} />
      <label className="field">
        <span>Website (optional)</span>
        <input value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <label className="field">
        <span>Tags (optional, separated by commas)</span>
        <input value={tags} placeholder="work, banking" onChange={(e) => setTags(e.target.value)} />
      </label>
      <label className="field">
        <span>Notes (optional, encrypted like everything else)</span>
        <textarea rows={3} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="row">
        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Saving..." : submitLabel}
        </button>
        {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
