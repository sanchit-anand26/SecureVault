"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AddItemForm from "@/components/AddItemForm";
import ItemCard from "@/components/ItemCard";
import { ApiError, createItem, deleteItem, listItems } from "@/lib/api";
import { useSession } from "@/lib/session";
import { decryptItem, encryptItem, type VaultItemData } from "@/lib/vault-crypto";

interface Entry {
  id: number;
  data: VaultItemData | null; // null = could not be decrypted
}

export default function VaultPage() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");

  const lock = useCallback(() => {
    setSession(null);
    router.replace("/login");
  }, [setSession, router]);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) return lock();
      setError(err instanceof ApiError ? err.message : "Could not reach the server.");
    },
    [lock]
  );

  const load = useCallback(async () => {
    if (!session) return;
    try {
      const raw = await listItems(session.token);
      const decrypted = await Promise.all(
        raw.map(async (item): Promise<Entry> => {
          try {
            return { id: item.id, data: await decryptItem(session.encKey, item) };
          } catch {
            return { id: item.id, data: null };
          }
        })
      );
      setEntries(decrypted);
      setError("");
    } catch (err) {
      handleError(err);
    }
  }, [session, handleError]);

  useEffect(() => {
    if (!session) router.replace("/login");
    else load();
  }, [session, router, load]);

  async function onAdd(data: VaultItemData) {
    if (!session) return;
    try {
      await createItem(session.token, await encryptItem(session.encKey, data));
      await load();
    } catch (err) {
      handleError(err);
    }
  }

  async function onDelete(id: number) {
    if (!session) return;
    try {
      await deleteItem(session.token, id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      handleError(err);
    }
  }

  if (!session) return null;

  return (
    <main className="page">
      <div className="top">
        <div>
          <h1>Your vault</h1>
          <span className="muted">{session.email}</span>
        </div>
        <button onClick={() => { setSession(null); router.push("/"); }}>Log out</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <AddItemForm onAdd={onAdd} />
      {entries.length === 0 ? (
        <p className="muted">Nothing saved yet. Add your first item above.</p>
      ) : (
        entries.map((e) => (
          <ItemCard key={e.id} data={e.data} onDelete={() => onDelete(e.id)} />
        ))
      )}
    </main>
  );
}
