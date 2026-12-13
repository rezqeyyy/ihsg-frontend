"use client";
import { useEffect, useState } from "react";
import { onPending } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

/** When a request has been waiting for a few seconds, the free backend is usually starting up:
 *  say so, instead of leaving the visitor with grey skeletons. */
export default function SlowNotice() {
  const { t } = useI18n();
  const [since, setSince] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => onPending(setSince), []);
  useEffect(() => {
    if (!since) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [since]);
  const waited = since && now ? Math.round((now - since) / 1000) : 0;
  if (!since || waited < 4) return null;
  return (
    <div className="slow-notice" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {t(waited < 75 ? "slow.waking" : "slow.long", { s: waited })}
    </div>
  );
}
