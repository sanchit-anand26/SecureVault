"use client";

import { useRouter } from "next/navigation";
import { useSession } from "@/lib/session";
import { useAutoLock } from "@/lib/use-auto-lock";

/** Renders nothing. Locks the vault after inactivity and sends the user to login. */
export default function AutoLock() {
  const router = useRouter();
  const { session, autoLockMinutes, lockForInactivity } = useSession();

  useAutoLock(session !== null, autoLockMinutes, () => {
    lockForInactivity();
    router.replace("/login");
  });

  return null;
}
