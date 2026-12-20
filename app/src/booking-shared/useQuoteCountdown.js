import { useEffect, useState } from "react";
import { QUOTE_VALIDITY_MS } from "./quotesApi";

function toExpiryMs(expiresAt) {
  if (!expiresAt) return null;
  if (typeof expiresAt === "number" && Number.isFinite(expiresAt)) return expiresAt;
  const parsed = Date.parse(expiresAt);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatMmSs(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Countdown until quote expiresAt (epoch ms or ISO string).
 */
export function useQuoteCountdown(expiresAt) {
  const expiryMs = toExpiryMs(expiresAt);
  const [remainingMs, setRemainingMs] = useState(() => {
    if (!expiryMs) return QUOTE_VALIDITY_MS;
    return Math.max(0, expiryMs - Date.now());
  });

  useEffect(() => {
    if (!expiryMs) {
      setRemainingMs(QUOTE_VALIDITY_MS);
      return undefined;
    }

    const tick = () => {
      setRemainingMs(Math.max(0, expiryMs - Date.now()));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiryMs]);

  const isExpired = Boolean(expiryMs) && remainingMs <= 0;
  const isUrgent = remainingMs > 0 && remainingMs <= 5 * 60 * 1000;

  return {
    remainingMs,
    formatted: formatMmSs(remainingMs),
    isExpired,
    isUrgent,
  };
}

export { QUOTE_VALIDITY_MS };
