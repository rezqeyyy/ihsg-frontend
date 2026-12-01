"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, type PlanId, type Plans } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { points } from "@/lib/format";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAuth } from "@/components/Auth";
import { ErrorBox, Panel, Skeleton } from "@/components/ui";

const rm = (v: number) => `RM ${points(v, 0)}`;

export default function PricingPage() {
  const { t } = useI18n();
  const { data, error, reload } = useApi<Plans>(() => api.plans(), []);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("pay.title")}</h1>
          <p>{t("pay.intro")}</p>
        </div>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Skeleton h={320} />}
      {data && <PlanCards plans={data} />}
    </>
  );
}

function PlanCards({ plans }: { plans: Plans }) {
  const { t } = useI18n();
  const { account, ent } = useAuth();
  const router = useRouter();
  const [seats, setSeats] = useState(Math.max(plans.min_seats, 10));
  const [org, setOrg] = useState("");
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ind = plans.plans.find((p) => p.id === "individual")!;
  const corp = plans.plans.find((p) => p.id === "corporate")!;
  const seatsOk = seats >= plans.min_seats && seats <= plans.max_seats && Number.isInteger(seats);
  const corpTotal = corp.price_rm + (seatsOk ? seats : plans.min_seats) * corp.per_user_rm;

  const subscribe = async (plan: PlanId) => {
    if (!account) { router.push(`/register?next=/pricing`); return; }
    setBusy(plan); setError(null);
    try {
      const r = await api.checkout(plan === "corporate" ? { plan, seats, org_name: org.trim() } : { plan });
      router.push(`/checkout?id=${encodeURIComponent(r.payment.id)}`);
    } catch (e) { setError((e as Error).message); setBusy(null); }
  };

  const current = (p: PlanId) => ent.plan === p;
  const features = (p: { features: string[] }) => (
    <ul className="feat">
      {p.features.filter((f) => f !== "delayed_estimate" || p.features.length < 6).map((f) => (
        <li key={f}>{t(`feat.${f}` as TKey)}</li>
      ))}
    </ul>
  );

  return (
    <>
      {plans.payment_mode === "demo" && <div className="notice" style={{ marginBottom: 16 }}>{t("pay.demoNote")}</div>}
      {error && <div className="notice" role="alert" style={{ marginBottom: 16 }}>{error}</div>}
      <div className="prices plans">
        <div className="price">
          <h3>{t("biz.free")}</h3>
          <div className="p">RM 0</div>
          <div className="who">{t("biz.freeWho")}</div>
          {features(plans.plans.find((p) => p.id === "free")!)}
          {current("free") && account
            ? <span className="pill flat">{t("pay.current")}</span>
            : !account && <Link className="btn secondary" href="/register">{t("pay.freeBtn")}</Link>}
        </div>

        <div className="price featured">
          <h3>{t("biz.ind")}</h3>
          <div className="p">{rm(ind.price_rm)}<small>{t("biz.month")}</small></div>
          <div className="who">{t("biz.indWho")}</div>
          {features(ind)}
          {current("individual")
            ? <span className="pill up">{t("pay.current")}</span>
            : <button className="btn" disabled={busy !== null || ent.paid} onClick={() => subscribe("individual")}>
                {busy === "individual" ? t("auth.wait") : t("pay.subscribe")}
              </button>}
        </div>

        <div className="price">
          <h3>{t("biz.corp")}</h3>
          <div className="p">{rm(corp.price_rm)}<small>{t("biz.month")}</small></div>
          <div className="who">{t("biz.perUserMonth", { v: corp.per_user_rm })} · {t("biz.corpWho")}</div>
          {features(corp)}
          {current("corporate") ? <span className="pill up">{t("pay.current")}</span> : (
            <div className="corp-form">
              <label className="field">{t("pay.company")}
                <input value={org} onChange={(e) => setOrg(e.target.value)} placeholder={t("pay.companyPh")} />
              </label>
              <label className="field">{t("pay.seats", { min: plans.min_seats })}
                <input type="number" min={plans.min_seats} max={plans.max_seats} step={1} value={seats}
                       onChange={(e) => setSeats(Number(e.target.value))} />
              </label>
              <div className="corp-total">
                <strong>{rm(corpTotal)}</strong><span>{t("biz.month")}</span>
                <div className="faint small">{t("pay.corpBreak", { base: corp.price_rm, n: seatsOk ? seats : plans.min_seats, fee: corp.per_user_rm })}</div>
              </div>
              <button className="btn" disabled={busy !== null || !seatsOk || !org.trim() || ent.paid}
                      onClick={() => subscribe("corporate")}>
                {busy === "corporate" ? t("auth.wait") : t("pay.subscribeCorp")}
              </button>
            </div>
          )}
        </div>
      </div>
      {ent.paid && !current("free") && <p className="small muted" style={{ marginTop: 12 }}>{t("pay.alreadyPaid")} <Link href="/account">{t("nav.account")}</Link></p>}

      <Panel title={t("pay.faq")}>
        <dl className="faq">
          <dt>{t("pay.q1")}</dt><dd>{t("pay.a1")}</dd>
          <dt>{t("pay.q2")}</dt><dd>{t("pay.a2", { days: plans.period_days })}</dd>
          <dt>{t("pay.q3")}</dt><dd>{t("pay.a3")}</dd>
        </dl>
      </Panel>
    </>
  );
}
