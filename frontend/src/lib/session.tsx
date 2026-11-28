"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export interface Session {
  token: string;
  encKey: CryptoKey;
  email: string;
}

interface SessionContextValue {
  session: Session | null;
  setSession: (s: Session | null) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Keeps the token and the encryption key in memory only. Nothing is written to
 * localStorage, so a page refresh locks the vault (by design).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  return (
    <SessionContext.Provider value={{ session, setSession }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
