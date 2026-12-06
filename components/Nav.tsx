"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n, type TKey } from "@/lib/i18n";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import { useAuth } from "./Auth";

const LINKS: { href: string; key: TKey }[] = [
  { href: "/", key: "nav.estimate" },
  { href: "/simulator", key: "nav.simulator" },
  { href: "/accuracy", key: "nav.accuracy" },
  { href: "/performance", key: "nav.performance" },
  { href: "/history", key: "nav.history" },
  { href: "/news", key: "nav.news" },
  { href: "/data", key: "nav.data" },
  { href: "/business", key: "nav.business" },
  { href: "/pricing", key: "nav.pricing" },
];

export default function Nav() {
  const path = usePathname();
  const { t } = useI18n();
  const { ready, account, ent } = useAuth();
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand" aria-label={t("brand.home")}>
          <svg className="brand-mark" viewBox="0 0 26 26" aria-hidden="true">
            <circle cx="13" cy="17" r="7" fill="var(--dawn)" />
            <rect x="2" y="17" width="22" height="7" fill="var(--paper)" />
            <path d="M2 17h22" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
            <path d="M5 11l4-3 4 2 4-5 4 2" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>
            IHSG Opening Estimator
            <small>{t("brand.sub")}</small>
          </span>
        </Link>
        <nav className="nav" aria-label={t("nav.aria")}>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="top-actions">
          {ready && (account
            ? <Link href="/account" className="acct" aria-current={path === "/account" ? "page" : undefined}>
                <span className={`pill ${ent.paid ? "up" : "flat"}`}>{t(`plan.${ent.plan}` as TKey)}</span>
                <span className="acct-name">{account.user.name.split(" ")[0]}</span>
              </Link>
            : <Link href="/login" className="btn secondary small">{t("auth.loginBtn")}</Link>)}
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}