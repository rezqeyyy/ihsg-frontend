"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { api, type Account } from "@/lib/api";
import { points } from "@/lib/format";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAuth } from "@/components/Auth";
import { Panel, Skeleton } from "@/components/ui";

const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : "–");

export default function AccountPage() {
  const { t } = useI18n();
  const { ready, account, logout } = useAuth();
  const [paid, setPaid] = useState(false);
  useEffect(() => { try { setPaid(new URLSearchParams(window.location.search).get("paid") === "1"); } catch { /* ignore */ } }, []);

  if (!ready) return <Skeleton h={300} />;
  if (!account) {
    return <div className="notice">{t("pay.needLogin")} <Link href="/login?next=/account">{t("auth.loginLink")}</Link></div>;
  }
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("me.title")}</h1>
          <p>{account.user.name} · {account.user.email}</p>
        </div>
        <button className="btn secondary" onClick={logout}>{t("auth.logout")}</button>
      </div>
      {paid && <div className="notice ok" style={{ marginBottom: 16 }}>{t("me.thanks")}</div>}
      <PlanPanel a={account} />
      {account.organization && <TeamPanel a={account} />}
      <PaymentsPanel a={account} />
    </>
  );
}

function PlanPanel({ a }: { a: Account }) {
  const { t } = useI18n();
  const { setAccount } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const e = a.entitlement;
  const sub = e.source === "org" ? a.organization?.subscription : a.subscription;
  const canManage = e.source === "own" || (e.source === "org" && e.role === "owner");

  const toggle = async (resume: boolean) => {
    setBusy(true); setError(null);
    try { setAccount(await api.cancel(resume)); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <Panel title={t("me.plan")}>
      <div className="kpis fit">
        <div className="kpi"><div className="l">{t("me.planNow")}</div><div className="v sm">{t(`plan.${e.plan}` as TKey)}</div></div>
        <div className="kpi"><div className="l">{t("me.status")}</div><div className="v sm">{!e.paid ? t("me.st.free") : sub?.cancel_at_period_end ? t("me.st.ending") : t("me.st.active")}</div></div>
        <div className="kpi"><div className="l">{sub?.cancel_at_period_end ? t("me.endsOn") : t("me.renews")}</div><div className="v sm">{e.paid ? day(e.until) : "–"}</div></div>
        {e.source === "org" && <div className="kpi"><div className="l">{t("me.via")}</div><div className="v sm">{e.org}</div></div>}
      </div>
      {!e.paid && (
        <div className="row-actions">
          <span>{t("me.freeText")}</span>
          <Link className="btn" href="/pricing">{t("lock.subscribe")}</Link>
        </div>
      )}
      {e.source === "org" && e.role === "member" && <p className="muted small">{t("me.memberNote", { org: e.org ?? "" })}</p>}
      {e.paid && canManage && sub && (
        <div className="row-actions">
          {sub.cancel_at_period_end
            ? <button className="btn" disabled={busy} onClick={() => toggle(true)}>{t("me.resume")}</button>
            : <button className="btn secondary" disabled={busy} onClick={() => toggle(false)}>{t("me.cancel")}</button>}
          <Link className="btn secondary" href="/pricing">{t("me.change")}</Link>
          <span className="faint small">{sub.cancel_at_period_end ? t("me.cancelledNote", { d: day(sub.current_period_end) }) : t("me.cancelNote")}</span>
        </div>
      )}
      {error && <div className="notice" role="alert">{error}</div>}
    </Panel>
  );
}

function TeamPanel({ a }: { a: Account }) {
  const { t } = useI18n();
  const { setAccount } = useAuth();
  const org = a.organization!;
  const owner = a.entitlement.role === "owner";
  const seats = org.subscription?.seats ?? 0;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<Account>) => {
    setBusy(true); setError(null);
    try { setAccount(await fn()); setEmail(""); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  const add = (ev: FormEvent) => { ev.preventDefault(); run(() => api.addMember(email.trim())); };

  return (
    <Panel title={t("me.team", { org: org.name })} note={t("me.seatsUsed", { n: org.members.length, m: seats })}>
      <div className="seatbar" aria-hidden="true"><i style={{ width: `${seats ? Math.min(100, (org.members.length / seats) * 100) : 0}%` }} /></div>
      <div className="table-wrap"><table className="data">
        <thead><tr><th>{t("auth.email")}</th><th>{t("me.role")}</th><th>{t("me.added")}</th>{owner && <th />}</tr></thead>
        <tbody>
          {org.members.map((m) => (
            <tr key={m.email}>
              <td>{m.email}</td>
              <td>{t(m.role === "owner" ? "me.owner" : "me.member")}</td>
              <td>{day(m.added_at)}</td>
              {owner && <td>{m.role !== "owner" &&
                <button className="btn secondary small" disabled={busy} onClick={() => run(() => api.removeMember(m.email))}>{t("me.remove")}</button>}</td>}
            </tr>
          ))}
        </tbody>
      </table></div>
      {owner && (
        <form className="add-member" onSubmit={add}>
          <label className="field">{t("me.addLabel")}
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="analis@perusahaan.com" />
          </label>
          <button className="btn" type="submit" disabled={busy || org.members.length >= seats}>{t("me.add")}</button>
        </form>
      )}
      {owner && <p className="faint small">{t("me.addNote")}</p>}
      {error && <div className="notice" role="alert">{error}</div>}
    </Panel>
  );
}

function PaymentsPanel({ a }: { a: Account }) {
  const { t } = useI18n();
  if (!a.payments.length) return null;
  return (
    <Panel title={t("me.payments")} note={a.payment_mode === "demo" ? t("me.demoNote") : undefined}>
      <div className="table-wrap"><table className="data">
        <thead><tr><th>{t("me.date")}</th><th>{t("co.plan")}</th><th>{t("co.total")}</th><th>{t("co.method")}</th><th>{t("me.status")}</th><th>{t("me.ref")}</th></tr></thead>
        <tbody>
          {a.payments.map((p) => (
            <tr key={p.id}>
              <td>{day(p.paid_at ?? p.created_at)}</td>
              <td>{t(`plan.${p.plan}` as TKey)}{p.plan === "corporate" ? ` · ${p.seats}` : ""}
                {p.kind && p.kind !== "new" && <span className="faint"> ({t(`co.k.${p.kind}` as TKey)})</span>}</td>
              <td>RM {points(p.amount_rm, 2)}</td>
              <td>{p.method ? t(`co.m.${p.method}` as TKey) : "–"}</td>
              <td><span className={`pill ${p.status === "paid" ? "up" : p.status === "failed" ? "down" : "flat"}`}>{t(`me.ps.${p.status}` as TKey)}</span></td>
              <td>{p.reference ?? (p.status === "pending" ? <Link href={`/checkout?id=${p.id}`}>{t("me.payNow")}</Link> : "–")}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Panel>
  );
}
