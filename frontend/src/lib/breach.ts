export class BreachCheckError extends Error {}

const API = "https://api.pwnedpasswords.com/range/";

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/** Parses "SUFFIX:COUNT" lines into a map. Entries with count 0 are padding and ignored. */
export function parseRange(body: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of body.split(/\r?\n/)) {
    const [suffix, count] = line.trim().split(":");
    const n = Number(count);
    if (suffix && Number.isFinite(n) && n > 0) out.set(suffix.toUpperCase(), n);
  }
  return out;
}

async function fetchRange(prefix: string, fetcher: Fetcher): Promise<Map<string, number>> {
  let res: Response;
  try {
    res = await fetcher(API + prefix, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
  } catch {
    throw new BreachCheckError("Could not reach the breach service.");
  }
  if (!res.ok) throw new BreachCheckError("The breach service returned an error.");
  return parseRange(await res.text());
}

/**
 * k-anonymity check against Have I Been Pwned. For each password only the first
 * 5 characters of its SHA-1 hash are sent; the match happens locally against the
 * returned list. Returns id -> number of times the password appears in breaches (0 = not found).
 */
export async function checkBreaches(
  items: { id: number; password: string }[],
  fetcher: Fetcher = (url, init) => fetch(url, init),
  concurrency = 4
): Promise<Map<number, number>> {
  const hashed = await Promise.all(
    items.map(async (i) => ({ id: i.id, hash: await sha1Hex(i.password) }))
  );

  // One request per distinct prefix, a few at a time.
  const prefixes = [...new Set(hashed.map((h) => h.hash.slice(0, 5)))];
  const ranges = new Map<string, Map<string, number>>();
  let next = 0;
  async function worker() {
    while (next < prefixes.length) {
      const prefix = prefixes[next++];
      ranges.set(prefix, await fetchRange(prefix, fetcher));
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, prefixes.length) }, worker)
  );

  return new Map(
    hashed.map((h) => [
      h.id,
      ranges.get(h.hash.slice(0, 5))?.get(h.hash.slice(5)) ?? 0,
    ])
  );
}
