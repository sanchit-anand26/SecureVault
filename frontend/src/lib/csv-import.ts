import { parseCsv } from "./csv";
import { normalizeTag } from "./tags";
import { normalizeUrl } from "./url";
import type { VaultItemData } from "./vault-crypto";

export class CsvImportError extends Error {}

export interface CsvImportResult {
  items: VaultItemData[];
  skipped: number; // rows that were not logins or had no password
  format: string;
}

// Column names used by Chrome, Edge, Firefox, Bitwarden, 1Password and similar exports.
const ALIASES = {
  title: ["name", "title", "login_name", "account"],
  url: ["url", "login_uri", "website", "web site", "login_url"],
  username: ["username", "login_username", "user name", "user", "login", "email"],
  password: ["password", "login_password", "pass"],
  notes: ["notes", "note", "extra", "comments"],
  folder: ["folder", "grouping", "tags"],
  type: ["type"],
} as const;

const LOGIN_TYPES = new Set(["", "login", "password"]);

const cap = (text: string, max: number) => (text.length > max ? text.slice(0, max) : text);

function findColumn(headers: string[], aliases: readonly string[]): number {
  for (const alias of aliases) {
    const index = headers.indexOf(alias);
    if (index !== -1) return index;
  }
  return -1;
}

function detectFormat(headers: string[]): string {
  if (headers.includes("login_uri") && headers.includes("login_username")) return "Bitwarden";
  if (headers.includes("httprealm") || headers.includes("formactionorigin")) return "Firefox";
  if (headers.includes("name") && headers.includes("url") && headers.includes("username")) {
    return "Chrome or Edge";
  }
  if (headers.includes("title")) return "1Password";
  return "CSV file";
}

function hostOf(url: string): string {
  const href = normalizeUrl(url);
  if (!href) return "";
  return new URL(href).hostname.replace(/^www\./, "");
}

/** Reads a CSV export from another password manager into vault items. Runs entirely in the browser. */
export function parseCredentialsCsv(text: string): CsvImportResult {
  const rows = parseCsv(text);
  if (rows.length === 0) throw new CsvImportError("The file is empty.");

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const col = {
    title: findColumn(headers, ALIASES.title),
    url: findColumn(headers, ALIASES.url),
    username: findColumn(headers, ALIASES.username),
    password: findColumn(headers, ALIASES.password),
    notes: findColumn(headers, ALIASES.notes),
    folder: findColumn(headers, ALIASES.folder),
    type: findColumn(headers, ALIASES.type),
  };
  if (col.password === -1) {
    throw new CsvImportError(
      "This CSV has no password column, so it does not look like a password export."
    );
  }

  const cell = (row: string[], index: number) => (index === -1 ? "" : row[index] ?? "");
  const items: VaultItemData[] = [];
  let skipped = 0;

  for (const row of rows.slice(1)) {
    const password = cell(row, col.password); // not trimmed: spaces can be part of a password
    const type = cell(row, col.type).trim().toLowerCase();
    if (password === "" || !LOGIN_TYPES.has(type)) {
      skipped++;
      continue;
    }

    const url = cap(cell(row, col.url).trim().split(/\r?\n/)[0] ?? "", 2000); // first address only
    const username = cap(cell(row, col.username).trim(), 500);
    const title =
      cap(cell(row, col.title).trim(), 200) || hostOf(url) || username || "Imported item";
    const notes = cap(cell(row, col.notes).trim(), 5000);
    const tag = normalizeTag(cell(row, col.folder));

    items.push({
      title,
      username,
      password: cap(password, 1000),
      url: url || undefined,
      notes: notes || undefined,
      tags: tag ? [tag] : undefined,
    });
  }

  return { items, skipped, format: detectFormat(headers) };
}
