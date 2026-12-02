"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AddItemForm from "@/components/AddItemForm";
import ItemCard from "@/components/ItemCard";
import SecurityScore, { type BreachCheckState } from "@/components/SecurityScore";
import { ApiError, createItem, deleteItem, listItems, updateItem } from "@/lib/api";
import { parseServerDate } from "@/lib/dates";
import { checkBreaches } from "@/lib/breach";
import { recordPasswordChange } from "@/lib/password-history";
import { DelayedActions } from "@/lib/delayed-actions";
import { sortFavoritesFirst } from "@/lib/favorites";
import { matchesQuery } from "@/lib/search";
import { SORT_MODES, sortEntries, type SortMode } from "@/lib/sort";
import { collectTags, hasTag } from "@/lib/tags";
import { useSession } from "@/lib/session";
import { decryptItem, encryptItem, type VaultItemData } from "@/lib/vault-crypto";
import { analyzeVault } from "@/lib/vault-health";

interface Entry {
  id: number;
  data: VaultItemData | null; // null = could not be decrypted
  updatedAt: Date;
}

export default function VaultPage() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState(false);
  // Items hidden while their delete is waiting out the undo window.
  const [hidden, setHidden] = useState<ReadonlySet<number>>(new Set());
  const [undoToast, setUndoToast] = useState<{ id: number; title: string } | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("name");
  const actions = useRef(new DelayedActions());

  // Leaving the page sends any delete that is still waiting, as the user intended.
  useEffect(() => {
    const pending = actions.current;
    return () => pending.flushAll();
  }, []);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [breached, setBreached] = useState<ReadonlySet<number>>(new Set());
  const [breachCheck, setBreachCheck] = useState<BreachCheckState>("idle");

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
          const updatedAt = parseServerDate(item.updated_at);
          try {
            return { id: item.id, data: await decryptItem(session.encKey, item), updatedAt };
          } catch {
            return { id: item.id, data: null, updatedAt };
          }
        })
      );
      setEntries(decrypted);
      setError("");
    } catch (err) {
      handleError(err);
    } finally {
      setLoaded(true);
    }
  }, [session, handleError]);

  useEffect(() => {
    if (!session) router.replace("/login");
    else load();
  }, [session, router, load]);

  const report = useMemo(
    () =>
      analyzeVault(
        entries.flatMap((e) =>
          e.data ? [{ id: e.id, password: e.data.password, updatedAt: e.updatedAt }] : []
        ),
        new Date(),
        breached
      ),
    [entries, breached]
  );

  function flagsFor(id: number): string[] {
    return [
      report.breached.includes(id) && "Breached",
      report.weak.includes(id) && "Weak",
      report.reused.includes(id) && "Reused",
      report.old.includes(id) && "Old",
    ].filter((f): f is string => typeof f === "string");
  }

  async function runBreachCheck() {
    setBreachCheck("running");
    try {
      const items = entries.flatMap((e) =>
        e.data ? [{ id: e.id, password: e.data.password }] : []
      );
      const counts = await checkBreaches(items);
      setBreached(new Set([...counts].filter(([, n]) => n > 0).map(([id]) => id)));
      setBreachCheck("done");
    } catch {
      setBreachCheck("error");
    }
  }

  async function onAdd(data: VaultItemData) {
    if (!session) return;
    try {
      await createItem(session.token, await encryptItem(session.encKey, data));
      await load();
    } catch (err) {
      handleError(err);
    }
  }

  async function onEdit(id: number, data: VaultItemData) {
    if (!session) return;
    try {
      // Keeps the old password in the item's history when the password changed.
      const previous = entries.find((e) => e.id === id)?.data;
      const toSave = previous ? recordPasswordChange(previous, data) : data;
      await updateItem(session.token, id, await encryptItem(session.encKey, toSave));
      // The password may have changed, so its earlier breach result no longer applies.
      setBreached((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      await load();
    } catch (err) {
      handleError(err);
    }
  }

  function showAgain(id: number) {
    setHidden((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  // The item disappears right away, but the request is only sent after the undo window.
  function onDelete(id: number) {
    if (!session) return;
    const token = session.token;
    const title = entries.find((e) => e.id === id)?.data?.title ?? "Item";
    setHidden((prev) => new Set(prev).add(id));
    setUndoToast({ id, title });
    actions.current.schedule(
      id,
      async () => {
        try {
          await deleteItem(token, id);
          setEntries((prev) => prev.filter((e) => e.id !== id));
          showAgain(id); // no longer in the list, so the hidden marker is not needed
        } catch (err) {
          showAgain(id); // delete failed: bring the item back instead of pretending it is gone
          handleError(err);
        } finally {
          setUndoToast((t) => (t?.id === id ? null : t));
        }
      },
      8000
    );
  }

  function undoDelete() {
    if (!undoToast) return;
    if (actions.current.cancel(undoToast.id)) showAgain(undoToast.id);
    setUndoToast(null);
  }

  const tagCounts = collectTags(entries.flatMap((e) => (e.data ? [e.data] : [])));
  // Ignore a selected tag once no item has it anymore (after an edit or delete).
  const tag = tagCounts.some((t) => t.tag === activeTag) ? activeTag : null;
  const visible = sortFavoritesFirst(
    sortEntries(
      entries
        .filter((e) => !hidden.has(e.id))
        .filter((e) =>
          e.data
            ? matchesQuery(e.data, query) && hasTag(e.data, tag)
            : query.trim() === "" && tag === null
        ),
      sortMode
    )
  );

  if (!session) return null;

  return (
    <main className="page">
      <div className="top">
        <div>
          <h1>Your vault</h1>
          <span className="muted">{session.email}</span>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <SecurityScore
        report={report}
        total={entries.filter((e) => e.data).length}
        breachCheck={breachCheck}
        onCheckBreaches={runBreachCheck}
      />
      <AddItemForm onSubmit={onAdd} />
      {entries.length > 0 && (
        <div className="row toolbar">
          <label className="field grow">
            <span>Search</span>
            <input type="search" value={query} placeholder="Name, username, website or tag"
              onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="field">
            <span>Sort by</span>
            <select value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
              {SORT_MODES.map(([mode, label]) => (
                <option key={mode} value={mode}>{label}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {tagCounts.length > 0 && (
        <div className="chips" role="group" aria-label="Filter by tag">
          <button className="chip" aria-pressed={tag === null} onClick={() => setActiveTag(null)}>
            All
          </button>
          {tagCounts.map((t) => (
            <button key={t.tag} className="chip" aria-pressed={tag === t.tag}
              onClick={() => setActiveTag(t.tag)}>
              {t.tag} ({t.count})
            </button>
          ))}
        </div>
      )}
      {!loaded ? (
        <div className="card skeleton" aria-busy="true" aria-label="Loading your vault" />
      ) : entries.every((e) => hidden.has(e.id)) ? (
        <p className="muted">Nothing saved yet. Add your first item above.</p>
      ) : visible.length === 0 ? (
        <p className="muted">No items match your search.</p>
      ) : (
        visible.map((e) => (
          <ItemCard
            key={e.id}
            data={e.data}
            flags={flagsFor(e.id)}
            updatedAt={e.updatedAt}
            onDelete={() => onDelete(e.id)}
            onEdit={(d) => onEdit(e.id, d)}
          />
        ))
      )}
      {undoToast && (
        <div className="toast" role="status">
          <span>Deleted “{undoToast.title}”</span>
          <button onClick={undoDelete}>Undo</button>
        </div>
      )}
    </main>
  );
}
