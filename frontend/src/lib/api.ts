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

export const login = (email: string, auth_key: string, totp_code?: string) =>
  request<{ access_token: string }>("/auth/login", {
    method: "POST",
    body: totp_code ? { email, auth_key, totp_code } : { email, auth_key },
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

export const getMe = (token: string) =>
  request<{ id: number; email: string; two_factor_enabled: boolean }>("/auth/me", { token });

export const setupTwoFactor = (token: string) =>
  request<{ secret: string; otpauth_uri: string }>("/account/2fa/setup", {
    method: "POST",
    token,
  });

export const enableTwoFactor = (token: string, code: string) =>
  request<{ recovery_codes: string[] }>("/account/2fa/enable", {
    method: "POST",
    body: { code },
    token,
  });

export const disableTwoFactor = (token: string, current_auth_key: string, code: string) =>
  request<void>("/account/2fa/disable", {
    method: "POST",
    body: { current_auth_key, code },
    token,
  });

export const deleteAccount = (token: string, current_auth_key: string, code?: string) =>
  request<void>("/account/delete", {
    method: "POST",
    body: code ? { current_auth_key, code } : { current_auth_key },
    token,
  });
