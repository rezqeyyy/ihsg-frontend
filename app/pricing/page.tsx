"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError, type PlanId, type Plans, type Quote } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { points } from "@/lib/format";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAuth } from "@/components/Auth";
import { ErrorBox, Panel, Skeleton } from "@/components/ui";

const rm = (v: number, d = 0) => `RM ${points(v, d)}`;
const RANK: Record<PlanId, number> = { free: 0, individual: 1, corporate: 2 };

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

/** Server price for this user (new / renew / upgrade with credit); null while loading or logged out. */
function useQuote(plan: PlanId, seats: number, enabled: boolean, version: number) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) { setQuote(null); setRefusal(null); return; }
    let live = true;
    const id = setTimeout(() => {
      api.quote(plan, seats)
        .then((q) => { if (live) { setQuote(q); setRefusal(null); } })
        .catch((e) => { if (live) { setQuote(null); setRefusal(e instanceof ApiError && e.status === 400 ? e.message : null); } });
    }, 250);
    return () => { live = false; clearTimeout(id); };
  }, [plan, seats, enabled, version]);
  return { quote, refusal };
}

function PlanCards({ plans }: { plans: Plans }) {
  const { t } = useI18n();
  const { account, ent, version } = useAuth();
  const router = useRouter();
  const org = account?.organization ?? null;
  const ownerSeats = ent.source === "org" && ent.role === "owner" ? (org?.subscription?.seats ?? plans.min_seats) : 0;
  const isMember = ent.source === "org" && ent.role === "member";
  const holds: PlanId = isMember ? "free" : ent.plan;   // what this user pays for
  const [seats, setSeats] = useState(Math.max(plans.min_seats, ownerSeats || 10));
  const [orgName, setOrgName] = useState("");
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (ownerSeats) setSeats(ownerSeats); }, [ownerSeats]);

  const ind = plans.plans.find((p) => p.id === "individual")!;
  const corp = plans.plans.find((p) => p.id === "corporate")!;
  const seatsOk = Number.isInteger(seats) && seats >= plans.min_seats && seats <= plans.max_seats;
  const corpList = corp.price_rm + (seatsOk ? seats : plans.min_seats) * corp.per_user_rm;

  const canInd = !!account && !isMember && RANK[holds] <= RANK.individual;
  const canCorp = !!account && !isMember && seatsOk && seats >= ownerSeats;
  const qi = useQuote("individual", 1, canInd, version);
  const qc = useQuote("corporate", seats, canCorp, version);

  const go = async (plan: PlanId) => {
    if (!account) { router.push("/register?next=/pricing"); return; }
    setBusy(plan); setError(null);
    try {
      const r = await api.checkout(plan === "corporate" ? { plan, seats, org_name: orgName.trim() } : { plan });
      router.push(`/checkout?id=${encodeURIComponent(r.payment.id)}`);
    } catch (e) { setError((e as Error).message); setBusy(null); }
  };

  const features = (p: { features: string[] }, hideDelayed: boolean) => (
    <ul className="feat">
      {p.features.filter((f) => !(hideDelayed && f === "delayed_estimate")).map((f) => <li key={f}>{t(`feat.${f}` as TKey)}</li>)}
    </ul>
  );
  const label = (q: Quote | null, fallback: TKey): string =>
    q?.kind === "upgrade" ? t("pay.upgrade") : q?.kind === "renew" ? t("pay.renew") : t(fallback);
  const priceLine = (q: Quote | null) => q && (
    <div className="quote">
      {q.kind === "upgrade" ? <>
        <div><span>{t("pay.qList")}</span><span>{rm(q.list_price_rm, 2)}</span></div>
        <div><span>{t("pay.qCredit", { d: q.credit_days })}</span><span>− {rm(q.credit_rm, 2)}</span></div>
        <div className="sum"><span>{t("pay.qNow")}</span><span>{rm(q.amount_rm, 2)}</span></div>
        <p className="faint small">{t("pay.qUpgradeNote", { d: (q.period_end ?? "").slice(0, 10) })}</p>
      </> : q.kind === "renew"
        ? <p className="faint small">{t("pay.qRenewNote", { d: (q.period_end ?? "").slice(0, 10) })}</p>
        : null}
    </div>
  );
  const badge = <span className="pill up">{t("pay.current")}</span>;

  return (
    <>
      {plans.payment_mode === "demo" && <div className="notice" style={{ marginBottom: 12 }}>{t("pay.demoNote")}</div>}
      {isMember && <div className="notice" style={{ marginBottom: 12 }}>{t("pay.memberNote", { org: ent.org ?? "" })}</div>}
      {error && <div className="notice" role="alert" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="prices plans">
        {/* ---------------- free */}
        <div className="price">
          <div className="price-top"><h3>{t("biz.free")}</h3>{account && holds === "free" && !isMember && badge}</div>
          <div className="p">RM 0</div>
          <div className="who">{t("biz.freeWho")}</div>
          {features(plans.plans.find((p) => p.id === "free")!, false)}
          <div className="price-foot">
            {!account && <Link className="btn secondary" href="/register">{t("pay.freeBtn")}</Link>}
            {account && holds !== "free" && <p className="faint small">{t("pay.downNote")}</p>}
          </div>
        </div>

        {/* ---------------- individual */}
        <div className="price featured">
          <div className="price-top"><h3>{t("biz.ind")}</h3>{holds === "individual" && badge}</div>
          <div className="p">{rm(ind.price_rm)}<small>{t("biz.month")}</small></div>
          <div className="who">{t("biz.indWho")}</div>
          {features(ind, true)}
          <div className="price-foot">
            {holds === "corporate" ? <p className="faint small">{t("pay.downNote")}</p> : <>
              {priceLine(qi.quote)}
              <button className="btn" disabled={busy !== null || isMember || (!!account && !canInd)} onClick={() => go("individual")}>
                {busy === "individual" ? t("auth.wait") : label(qi.quote, "pay.subscribe")}
              </button>
            </>}
          </div>
        </div>

        {/* ---------------- corporate */}
        <div className="price">
          <div className="price-top"><h3>{t("biz.corp")}</h3>{holds === "corporate" && badge}</div>
          <div className="p">{rm(corp.price_rm)}<small>{t("biz.month")}</small></div>
          <div className="who">{t("biz.perUserMonth", { v: corp.per_user_rm })} · {t("biz.corpWho")}</div>
          {features(corp, true)}
          <div className="price-foot corp-form">
            {!org && (
              <label className="field">{t("pay.company")}
                <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder={t("pay.companyPh")} disabled={isMember} />
              </label>
            )}
            <label className="field">{ownerSeats ? t("pay.seatsNow", { n: ownerSeats }) : t("pay.seats", { min: plans.min_seats })}
              <input type="number" min={Math.max(plans.min_seats, ownerSeats)} max={plans.max_seats} step={1} value={seats}
                     disabled={isMember} onChange={(e) => setSeats(Number(e.target.value))} />
            </label>
            <div className="corp-total">
              <strong>{rm(corpList)}</strong><span>{t("biz.month")}</span>
              <div className="faint small">{t("pay.corpBreak", { base: corp.price_rm, n: seatsOk ? seats : plans.min_seats, fee: corp.per_user_rm })}</div>
            </div>
            {ownerSeats > 0 && seats < ownerSeats && <p className="faint small">{t("pay.fewerSeats")}</p>}
            {priceLine(qc.quote)}
            {qc.refusal && <p className="faint small">{qc.refusal}</p>}
            <button className="btn" disabled={busy !== null || isMember || !seatsOk || (!!account && !canCorp) || (!org && !orgName.trim())}
                    onClick={() => go("corporate")}>
              {busy === "corporate" ? t("auth.wait") : label(qc.quote, "pay.subscribeCorp")}
            </button>
          </div>
        </div>
      </div>

      <Panel title={t("pay.faq")}>
        <dl className="faq">
          <dt>{t("pay.q1")}</dt><dd>{t("pay.a1")}</dd>
          <dt>{t("pay.q4")}</dt><dd>{t("pay.a4")}</dd>
          <dt>{t("pay.q2")}</dt><dd>{t("pay.a2", { days: plans.period_days })}</dd>
          <dt>{t("pay.q3")}</dt><dd>{t("pay.a3")}</dd>
        </dl>
      </Panel>
    </>
  );
}
