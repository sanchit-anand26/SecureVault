import type { EncryptedItem } from "./vault-crypto";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface ServerItem extends EncryptedItem {
  id: number;
  created_at: string;
  updated_at: string;
}

async function request<T>(
  path: string,
  opts: { method?: string; body?: unknown; token?: string } = {}
): Promise<T> {
  const res = await fetch(API_URL + path, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const json = await res.json();
      if (typeof json.detail === "string") detail = json.detail;
    } catch {
      // keep statusText
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const getSalt = (email: string) =>
  request<{ kdf_salt: string }>(`/auth/salt?email=${encodeURIComponent(email)}`);

export const signup = (email: string, kdf_salt: string, auth_key: string) =>
  request<{ access_token: string }>("/auth/signup", {
    method: "POST",
    body: { email, kdf_salt, auth_key },
  });

export const login = (email: string, auth_key: string) =>
  request<{ access_token: string }>("/auth/login", {
    method: "POST",
    body: { email, auth_key },
  });

export const listItems = (token: string) =>
  request<ServerItem[]>("/vault/items", { token });

export const createItem = (token: string, item: EncryptedItem) =>
  request<ServerItem>("/vault/items", { method: "POST", body: item, token });

export const deleteItem = (token: string, id: number) =>
  request<void>(`/vault/items/${id}`, { method: "DELETE", token });

export const updateItem = (token: string, id: number, item: EncryptedItem) =>
  request<ServerItem>(`/vault/items/${id}`, { method: "PUT", body: item, token });

export interface AuditLogEntry {
  id: number;
  event: string;
  ip: string | null;
  created_at: string;
}

export const getAuditLogs = (token: string, limit = 100) =>
  request<AuditLogEntry[]>(`/audit/logs?limit=${limit}`, { token });

export interface ChangePasswordBody {
  current_auth_key: string;
  new_kdf_salt: string;
  new_auth_key: string;
  items: { id: number; ciphertext: string; iv: string }[];
}

export const changePassword = (token: string, body: ChangePasswordBody) =>
  request<{ access_token: string }>("/account/change-password", {
    method: "POST",
    body,
    token,
  });

export const logoutAll = (token: string) =>
  request<void>("/account/logout-all", { method: "POST", token });
