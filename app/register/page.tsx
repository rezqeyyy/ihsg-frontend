"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/components/Auth";

const nextUrl = () => {
  try { const n = new URLSearchParams(window.location.search).get("next"); return n && n.startsWith("/") ? n : "/pricing"; }
  catch { return "/pricing"; }
};

export default function RegisterPage() {
  const { t } = useI18n();
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await register(name, email, password); router.push(nextUrl()); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <form className="panel auth-card" onSubmit={submit}>
        <h1>{t("auth.registerTitle")}</h1>
        <p className="muted small">{t("auth.registerIntro")}</p>
        <label className="field">{t("auth.name")}
          <input autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">{t("auth.email")}
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">{t("auth.password")}
          <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="faint" style={{ fontWeight: 400 }}>{t("auth.pwHint")}</span>
        </label>
        {error && <div className="notice" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? t("auth.wait") : t("auth.registerBtn")}</button>
        <p className="small">{t("auth.haveAccount")} <Link href="/login">{t("auth.loginLink")}</Link></p>
      </form>
    </div>
  );
}
