"use client";
import Link from "next/link";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAuth } from "./Auth";

/** Shown instead of a paid feature: what is locked, when it opens for free users, how to unlock. */
export default function Locked({ title, text, vars }: { title: TKey; text: TKey; vars?: Record<string, string | number> }) {
  const { t } = useI18n();
  const { account } = useAuth();
  return (
    <section className="locked panel" aria-live="polite">
      <div className="locked-icon" aria-hidden="true">🔒</div>
      <h2>{t(title)}</h2>
      <p>{t(text, vars)}</p>
      <div className="locked-actions">
        <Link className="btn" href="/pricing">{t("lock.subscribe")}</Link>
        {!account && <Link className="btn secondary" href="/login?next=/">{t("lock.login")}</Link>}
      </div>
    </section>
  );
}
