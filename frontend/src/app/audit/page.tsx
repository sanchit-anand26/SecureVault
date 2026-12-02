"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, getAuditLogs, type AuditLogEntry } from "@/lib/api";
import { parseServerDate } from "@/lib/dates";
import { useSession } from "@/lib/session";

const LABELS: Record<string, string> = {
  signup: "Account created",
  login_success: "Logged in",
  login_failed: "Failed login attempt",
  item_created: "Item added",
  item_updated: "Item edited",
  item_deleted: "Item deleted",
  password_changed: "Master password changed",
  sessions_revoked: "Signed out of all sessions",
  two_factor_enabled: "Two-factor authentication turned on",
  two_factor_disabled: "Two-factor authentication turned off",
  recovery_code_used: "Recovery code used to log in",
};

export default function AuditPage() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const [logs, setLogs] = useState<AuditLogEntry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) {
      router.replace("/login");
      return;
    }
    getAuditLogs(session.token)
      .then(setLogs)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setSession(null);
          router.replace("/login");
        } else {
          setError("Could not load activity.");
        }
      });
  }, [session, router, setSession]);

  if (!session) return null;

  return (
    <main className="page">
      <div className="top">
        <div>
          <h1>Recent activity</h1>
          <span className="muted">Sign-ins and changes on your account</span>
        </div>
        <Link href="/vault">Back to vault</Link>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {logs && logs.length === 0 && <p className="muted">No activity yet.</p>}
      {logs?.map((log) => (
        <div key={log.id} className="card row spread">
          <span className={log.event === "login_failed" ? "error" : undefined}>
            {LABELS[log.event] ?? log.event}
          </span>
          <span className="muted">
            {parseServerDate(log.created_at).toLocaleString()}
            {log.ip ? ` from ${log.ip}` : ""}
          </span>
        </div>
      ))}
    </main>
  );
}
