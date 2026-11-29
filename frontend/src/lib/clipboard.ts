const CLEAR_AFTER_MS = 30_000;

let timer: ReturnType<typeof setTimeout> | null = null;

/** Copies a secret and clears the clipboard again after a delay (30 s by default). */
export async function copySecret(
  text: string,
  clearAfterMs: number = CLEAR_AFTER_MS
): Promise<void> {
  await navigator.clipboard.writeText(text);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    void clearClipboardNow();
  }, clearAfterMs);
}

/**
 * Clears the clipboard, but only if a secret we copied is still pending, so an
 * unrelated clipboard is left alone (e.g. when locking a vault nothing was copied from).
 */
export async function clearClipboardNow(): Promise<void> {
  if (timer === null) return;
  clearTimeout(timer);
  timer = null;
  try {
    await navigator.clipboard.writeText("");
  } catch {
    // browsers can block clipboard writes while the tab is unfocused
  }
}
