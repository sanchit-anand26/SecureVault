import { useEffect, useRef } from "react";
import { ACTIVITY_EVENTS, shouldLock } from "./idle";

/**
 * Calls `onLock` once the user has been inactive for `minutes`. Uses timestamps
 * instead of one long timer, because browsers throttle timers in background tabs.
 */
export function useAutoLock(enabled: boolean, minutes: number, onLock: () => void): void {
  const onLockRef = useRef(onLock);
  useEffect(() => {
    onLockRef.current = onLock;
  });

  useEffect(() => {
    if (!enabled) return;
    const limitMs = minutes * 60_000;
    let lastActivity = Date.now();

    const touch = () => {
      lastActivity = Date.now();
    };
    const check = () => {
      if (shouldLock(lastActivity, Date.now(), limitMs)) onLockRef.current();
    };

    ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, touch, { passive: true }));
    document.addEventListener("visibilitychange", check);
    const id = window.setInterval(check, 5_000);

    return () => {
      ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, touch));
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(id);
    };
  }, [enabled, minutes]);
}
