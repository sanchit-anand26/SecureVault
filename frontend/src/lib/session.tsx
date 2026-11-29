"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { clearClipboardNow } from "./clipboard";
import {
  DEFAULT_AUTOLOCK_MINUTES,
  readAutoLockMinutes,
  writeAutoLockMinutes,
} from "./preferences";

export interface Session {
  token: string;
  encKey: CryptoKey;
  email: string;
}

interface SessionContextValue {
  session: Session | null;
  setSession: (s: Session | null) => void;
  /** Why the vault was locked, so the login page can explain it. */
  lockReason: "idle" | null;
  lockForInactivity: () => void;
  autoLockMinutes: number;
  setAutoLockMinutes: (minutes: number) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Keeps the token and the encryption key in memory only. Nothing secret is
 * written to localStorage, so a page refresh locks the vault (by design).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(null);
  const [lockReason, setLockReason] = useState<"idle" | null>(null);
  const [autoLockMinutes, setAutoLockMinutesState] = useState(DEFAULT_AUTOLOCK_MINUTES);

  // Read the saved preference after mount so server and client HTML match.
  useEffect(() => {
    setAutoLockMinutesState(readAutoLockMinutes());
  }, []);

  const setSession = useCallback((s: Session | null) => {
    if (s) setLockReason(null);
    else void clearClipboardNow();
    setSessionState(s);
  }, []);

  const lockForInactivity = useCallback(() => {
    void clearClipboardNow();
    setLockReason("idle");
    setSessionState(null);
  }, []);

  const setAutoLockMinutes = useCallback((minutes: number) => {
    setAutoLockMinutesState(minutes);
    writeAutoLockMinutes(minutes);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        session,
        setSession,
        lockReason,
        lockForInactivity,
        autoLockMinutes,
        setAutoLockMinutes,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
