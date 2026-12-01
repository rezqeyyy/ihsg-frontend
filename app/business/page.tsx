"use client";
import { useState } from "react";
import { api, type Business, type Row } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { pct, points } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { DataTable, ErrorBox, Panel, Skeleton } from "@/components/ui";
import Link from "next/link";

const rm = (v: number | null | undefined, d = 0) => (v == null ? "–" : `RM ${points(v, d)}`);

export default function BusinessPage() {
  const { t } = useI18n();
  const { data, error, reload } = useApi<Business>(() => api.business(), []);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("biz.title")}</h1>
          <p>{t("biz.intro")}</p>
        </div>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Skeleton h={300} />}
      {data && <BusinessBody data={data} />}
    </>
  );
}

function BusinessBody({ data }: { data: Business }) {
  const { t } = useI18n();
  const p = data.prices;
  const [users, setUsers] = useState(100);
  const [baseFee, setBaseFee] = useState(p.corporate_base_rm);
  const [userFee, setUserFee] = useState(p.corporate_per_user_rm);
  const monthly = baseFee + users * userFee;
  const perUser = users > 0 ? monthly / users : 0;
  const saving = p.individual_rm > 0 ? 1 - perUser / p.individual_rm : 0;
  const proj = data.projection;
  const yearlyCost = proj.length ? Number(proj[0].cost_rm) : null;

  return (
    <>
      <div className="grid-2" style={{ marginTop: 0 }}>
        <Panel title={t("biz.product")}>
          <p>{t("biz.productText")}</p>
        </Panel>
        <Panel title={t("biz.users")}>
          <ol className="users-list">
            <li>{t("biz.u1")}</li>
            <li>{t("biz.u2")}</li>
            <li>{t("biz.u3")}</li>
          </ol>
        </Panel>
      </div>

      <Panel title={t("biz.pricing")} right={<Link className="btn" href="/pricing">{t("biz.cta")}</Link>}>
        <div className="prices">
          <div className="price">
            <h3>{t("biz.free")}</h3>
            <div className="p">RM 0</div>
            <div className="who">{t("biz.freeWho")}</div>
            <div className="inc">{t("biz.freeInc")}</div>
          </div>
          <div className="price featured">
            <h3>{t("biz.ind")}</h3>
            <div className="p">{rm(p.individual_rm)}<small>{t("biz.month")}</small></div>
            <div className="who">{t("biz.indWho")}</div>
            <div className="inc">{t("biz.indInc")}</div>
          </div>
          <div className="price">
            <h3>{t("biz.corp")}</h3>
            <div className="p">{rm(p.corporate_base_rm)}<small>{t("biz.month")}</small></div>
            <div className="who">{t("biz.perUserMonth", { v: p.corporate_per_user_rm })} · {t("biz.corpWho")}</div>
            <div className="inc">{t("biz.corpInc")}</div>
          </div>
        </div>
      </Panel>

      <Panel title={t("biz.calc")} note={t("biz.calcNote")}>
        <div className="calc">
          <NumField label={t("biz.nUsers")} value={users} onChange={setUsers} min={1} step={10} />
          <NumField label={t("biz.baseFee")} value={baseFee} onChange={setBaseFee} min={0} step={100} />
          <NumField label={t("biz.userFee")} value={userFee} onChange={setUserFee} min={0} step={1} />
        </div>
        <div className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          <div className="kpi"><div className="v num">{rm(monthly)}</div><div className="l">{t("biz.monthly")}</div></div>
          <div className="kpi"><div className="v num">{rm(perUser, 1)}</div><div className="l">{t("biz.perUser")}</div>
            <div className="s">{t("biz.vsInd", { v: p.individual_rm })}</div></div>
          <div className="kpi"><div className={`v num ${saving > 0 ? "up" : "down"}`}>{pct(saving, 0, false)}</div><div className="l">{t("biz.saving")}</div></div>
        </div>
      </Panel>

      <Panel title={t("biz.proj")} note={t("biz.projNote")}>
        {proj.length ? (
          <>
            <ProjectionBars rows={proj} />
            <div style={{ height: 14 }} />
            <DataTable rows={proj}
              columns={[
                { key: "year", label: t("col.year") }, { key: "individual", label: t("col.individual"), align: "r" },
                { key: "companies", label: t("col.companies"), align: "r" }, { key: "users_per_company", label: t("col.usersPer"), align: "r" },
                { key: "revenue_rm", label: t("col.revenue"), align: "r" }, { key: "cost_rm", label: t("col.costRm"), align: "r" },
                { key: "profit_rm", label: t("col.profit"), align: "r" },
              ]}
              format={{
                individual: (v) => points(v as number, 0), companies: (v) => points(v as number, 0),
                users_per_company: (v) => points(v as number, 0), revenue_rm: (v) => points(v as number, 0),
                cost_rm: (v) => points(v as number, 0),
                profit_rm: (v) => <strong className={Number(v) >= 0 ? "up" : "down"}>{points(v as number, 0)}</strong>,
              }} />
            {yearlyCost != null && (
              <p className="small muted" style={{ marginTop: 10 }}>
                {t("biz.breakEven", {
                  n: points(yearlyCost / (12 * p.individual_rm), 0),
                  c: points(yearlyCost / (12 * (p.corporate_base_rm + 50 * p.corporate_per_user_rm)), 1),
                })}
              </p>
            )}
          </>
        ) : <p className="muted small">{t("biz.empty")}</p>}
        <div className="notice" style={{ marginTop: 12 }}>{t("biz.license")}</div>
      </Panel>
    </>
  );
}

function NumField({ label, value, onChange, min, step }: {
  label: string; value: number; onChange: (v: number) => void; min: number; step: number;
}) {
  return (
    <label className="field">
      {label}
      <input type="number" value={value} min={min} step={step}
        onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))} />
    </label>
  );
}

/** Revenue vs cost per year as paired bars; profit is shown in the table below. */
function ProjectionBars({ rows }: { rows: Row[] }) {
  const { t } = useI18n();
  const max = Math.max(1, ...rows.flatMap((r) => [Number(r.revenue_rm), Number(r.cost_rm)]));
  return (
    <div className="hbars" role="list">
      {rows.map((r) => (
        <div key={String(r.year)} role="listitem">
          <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>{String(r.year)}</div>
          {([["revenue_rm", "series.revenue", "var(--up)"], ["cost_rm", "series.cost", "var(--down)"]] as const).map(([k, lab, col]) => (
            <div className="hbar" key={k} style={{ marginBottom: 4 }}>
              <span className="lab xs">{t(lab)}</span>
              <span className="track" style={{ height: 22 }}>
                <span className="fill" style={{ width: `${(Number(r[k]) / max) * 80}%`, background: col }} />
                <span className="v num" style={{ left: `${(Number(r[k]) / max) * 80}%` }}>{rm(Number(r[k]))}</span>
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
