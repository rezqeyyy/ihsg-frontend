"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, type Payment } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { points } from "@/lib/format";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAuth } from "@/components/Auth";
import { ErrorBox, Panel, Skeleton } from "@/components/ui";

type Method = "card" | "fpx" | "ewallet";
const METHODS: Method[] = ["card", "fpx", "ewallet"];

export default function CheckoutPage() {
  return <Suspense fallback={<Skeleton h={300} />}><Checkout /></Suspense>;
}

function Checkout() {
  const { t } = useI18n();
  const id = useSearchParams().get("id") ?? "";
  const { ready, account } = useAuth();
  const { data, error, reload } = useApi<{ payment: Payment; payment_mode: string }>(
    () => (ready && account && id ? api.getCheckout(id) : Promise.resolve(null as never)), [ready, account?.user.id, id]);

  if (!id) return <div className="notice">{t("co.noId")} <Link href="/pricing">{t("nav.pricing")}</Link></div>;
  if (ready && !account) return <div className="notice">{t("pay.needLogin")} <Link href={`/login?next=/checkout?id=${id}`}>{t("auth.loginLink")}</Link></div>;
  return (
    <>
      <div className="page-head"><div><h1>{t("co.title")}</h1><p>{t("co.intro")}</p></div></div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Skeleton h={300} />}
      {data && <CheckoutBody payment={data.payment} mode={data.payment_mode} />}
    </>
  );
}

function CheckoutBody({ payment, mode }: { payment: Payment; mode: string }) {
  const { t } = useI18n();
  const { setAccount } = useAuth();
  const router = useRouter();
  const [method, setMethod] = useState<Method>("fpx");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const planName = t(payment.plan === "corporate" ? "biz.corp" : "biz.ind");

  const pay = async () => {
    setBusy(true); setError(null);
    try { setAccount(await api.pay(payment.id, method)); router.push("/account?paid=1"); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  };

  if (payment.status === "paid") {
    return <div className="notice">{t("co.alreadyPaid", { ref: payment.reference ?? "" })} <Link href="/account">{t("nav.account")}</Link></div>;
  }

  return (
    <div className="grid-2" style={{ marginTop: 0 }}>
      <Panel title={t("co.summary")}>
        <table className="data summary">
          <tbody>
            <tr><th>{t("co.plan")}</th><td>{planName}</td></tr>
            {payment.plan === "corporate" && <>
              <tr><th>{t("pay.company")}</th><td>{payment.org_name}</td></tr>
              <tr><th>{t("co.seats")}</th><td>{payment.seats}</td></tr>
            </>}
            {payment.kind && payment.kind !== "new" && <tr><th>{t("co.kind")}</th><td>{t(`co.k.${payment.kind}` as TKey)}</td></tr>}
            <tr><th>{t("co.period")}</th><td>{t(payment.kind === "renew" ? "co.periodRenew" : "co.periodV")}</td></tr>
            {!!payment.credit_rm && payment.list_price_rm != null && <>
              <tr><th>{t("pay.qList")}</th><td>RM {points(payment.list_price_rm, 2)}</td></tr>
              <tr><th>{t("co.credit")}</th><td>− RM {points(payment.credit_rm, 2)}</td></tr>
            </>}
            <tr className="total"><th>{t("co.total")}</th><td>RM {points(payment.amount_rm, 2)}</td></tr>
          </tbody>
        </table>
        <p className="faint small">{t("co.order", { id: payment.id })}</p>
      </Panel>
      <Panel title={t("co.method")}>
        {mode === "demo" && <div className="notice" style={{ marginBottom: 12 }}>{t("co.demo")}</div>}
        <div className="methods" role="radiogroup" aria-label={t("co.method")}>
          {METHODS.map((m) => (
            <label key={m} className={`method${method === m ? " on" : ""}`}>
              <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} />
              <span><strong>{t(`co.m.${m}` as TKey)}</strong><small>{t(`co.m.${m}.d` as TKey)}</small></span>
            </label>
          ))}
        </div>
        {error && <div className="notice" role="alert" style={{ marginTop: 12 }}>{error}</div>}
        <button className="btn" style={{ marginTop: 16, width: "100%" }} disabled={busy} onClick={pay}>
          {busy ? t("auth.wait") : t(mode === "demo" ? "co.payDemo" : "co.pay", { v: points(payment.amount_rm, 2) })}
        </button>
        <p className="faint small" style={{ marginTop: 8 }}><Link href="/pricing">{t("co.back")}</Link></p>
      </Panel>
    </div>
  );
}
