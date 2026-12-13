"use client";
import { api, type Accuracy, type Row } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { dec, modelLabel, pct, points, shortDate } from "@/lib/format";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAppState } from "@/components/AppState";
import { LineChart } from "@/components/charts";
import { DataTable, ErrorBox, Panel, Skeleton } from "@/components/ui";

const share = (v: Row[string] | undefined | null, d = 0) => (v == null ? "–" : pct(Number(v), d, false));

/** Translate a back-test strategy name written by the notebook. */
const strategyKey = (s: string): TKey | null =>
  s.includes("strong signals") ? "strat.strong" : s.includes("all signals") ? "strat.all"
    : s.startsWith("Always long") ? "strat.long" : s.startsWith("Perfect") ? "strat.perfect" : null;

export default function AccuracyPage() {
  const { meta } = useAppState();
  const { t } = useI18n();
  const { data, error, reload } = useApi<Accuracy>(() => api.accuracy(), []);
  const modelName = (m: string) => (m === "Ensemble" ? modelLabel(m, meta?.ensemble)
    : m === "Zero" ? t("model.Zero") : m === "Majority direction" ? t("model.majority") : m);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("acc.title")}</h1>
          <p>{t("acc.intro")}</p>
        </div>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Skeleton h={320} />}
      {data && !data.summary.length && <div className="notice">{t("acc.empty")}</div>}
      {data && data.summary.length > 0 && <AccuracyBody data={data} modelName={modelName} />}
    </>
  );
}

function AccuracyBody({ data, modelName }: { data: Accuracy; modelName: (m: string) => string }) {
  const { t } = useI18n();
  const main = data.summary.find((r) => r.model === data.champion) ?? data.summary[0];
  const bars = data.summary.filter((r) => r.direction_accuracy != null);
  const ab = data.ablation;
  const chosen = ab.find((r) => r.chosen === true || r.chosen === "True");
  const base = ab.find((r) => r.feature_set === "base" && String(r.train_start).startsWith("2012"));
  const eq = data.backtest_equity;
  // the "strong signals only" strategy is not shown on the website
  const isStrong = (s: string) => s.includes("strong signals");
  const eqCols = eq.length ? Object.keys(eq[0]).filter((k) => k !== "date" && !isStrong(k)) : [];
  const colors = ["var(--ink)", "var(--focus)", "var(--series-muted)", "var(--c5)"];

  return (
    <>
      <div className="kpis">
        <Kpi value={share(main.direction_accuracy)} label={t("acc.kpiDir")} sub={t("acc.kpiDirSub")} tone="up" />
        <Kpi value={share(main.interval_hit_rate)} label={t("acc.kpiRange")} sub={t("acc.kpiRangeSub")} />
        <Kpi value={points(main.mean_error_points, 1)} label={t("acc.kpiErr")} sub={t("acc.kpiErrSub")} />
        <Kpi value={share(main.within_20_points)} label={t("acc.kpi20")} sub={t("acc.kpi20Sub")} />
      </div>
      <p className="plain">
        <strong>{t("est.plainTitle")}</strong>
        {t("acc.plain", { da: share(main.direction_accuracy), err: points(main.mean_error_points, 0) })}
      </p>

      <div className="grid-2">
        <Panel title={t("acc.byModel")} note={t("acc.byModelNote")}>
          <HBars rows={bars.map((r) => ({ label: modelName(r.model), value: Number(r.direction_accuracy), main: r.model === data.champion }))}
            reference={0.5} referenceLabel={t("acc.coin")} />
        </Panel>
        <Panel title={t("acc.strong")} note={t("acc.strongNote")}>
          <HBars rows={data.strong_signals.map((r, i) => ({
            label: i === 0 ? t("strength.all") : t("strength.q", { q: (r.signal_strength.match(/(\d+)th/) ?? ["", "?"])[1] }),
            value: Number(r.direction_accuracy), main: i === data.strong_signals.length - 1,
            note: t("acc.daysShare", { p: share(r.coverage) }),
          }))} reference={0.5} referenceLabel={t("acc.coin")} />
        </Panel>
      </div>

      <Panel title={t("acc.table")}>
        <DataTable rows={data.summary as unknown as Row[]}
          columns={[
            { key: "model", label: t("col.model") },
            { key: "direction_accuracy", label: t("col.dirAcc"), align: "r" },
            { key: "balanced_direction_accuracy", label: t("col.dirBal"), align: "r" },
            { key: "interval_hit_rate", label: t("col.inRange"), align: "r" },
            { key: "mean_error_points", label: t("col.errPts"), align: "r" },
            { key: "within_20_points", label: t("col.w20"), align: "r" },
            { key: "dev_cv_direction_accuracy", label: t("col.cvDir"), align: "r" },
          ]}
          format={{
            model: (v) => modelName(String(v)),
            direction_accuracy: (v) => share(v, 1), balanced_direction_accuracy: (v) => share(v, 1),
            interval_hit_rate: (v) => share(v, 1), within_20_points: (v) => share(v, 1),
            dev_cv_direction_accuracy: (v) => share(v, 1), mean_error_points: (v) => points(v as number | null, 1),
          }}
          highlight={(r) => r.model === data.champion} />
      </Panel>

      {ab.length > 0 && (
        <Panel title={t("acc.ablation")}
          note={t("acc.ablationNote", { n: data.n_features, y: data.train_start.slice(0, 4) })}>
          {chosen && base && (
            <p className="plain" style={{ marginTop: 0, marginBottom: 14 }}>
              {t("acc.ablationUp", { a: share(base.test_DA, 1), b: share(chosen.test_DA, 1) })}
            </p>
          )}
          <DataTable rows={ab}
            columns={[
              { key: "feature_set", label: t("col.candidate") },
              { key: "n_features", label: t("col.nFeat"), align: "r" },
              { key: "CV_DA", label: t("col.cvDa"), align: "r" },
              { key: "CV_RMSE", label: "CV RMSE (pp)", align: "r" },
              { key: "test_DA", label: t("col.testDa"), align: "r" },
            ]}
            format={{
              feature_set: (v, r) => `${t(`set.${String(v)}` as TKey)} · ${t("set.from", { y: String(r.train_start).slice(0, 4) })}`,
              CV_DA: (v) => share(v, 1), test_DA: (v) => share(v, 1),
              CV_RMSE: (v) => (v == null ? "–" : dec(Number(v) * 100, 4)),
            }}
            highlight={(r) => r.chosen === true || r.chosen === "True"} />
        </Panel>
      )}

      {data.classification.length > 0 && (
        <Panel title={t("acc.cls")} note={t("acc.clsNote")}>
          <DataTable rows={data.classification}
            columns={[
              { key: "model", label: t("col.model") },
              { key: "test_accuracy", label: t("col.testAcc"), align: "r" },
              { key: "test_balanced_accuracy", label: t("col.testBal"), align: "r" },
              { key: "confident_accuracy", label: t("col.confAcc"), align: "r" },
              { key: "confident_share", label: t("col.confShare"), align: "r" },
            ]}
            format={{
              test_accuracy: (v) => share(v, 1), test_balanced_accuracy: (v) => share(v, 1),
              confident_accuracy: (v) => share(v, 1), confident_share: (v) => share(v, 0),
            }}
            highlight={(r) => String(r.model).includes("regression")} />
        </Panel>
      )}

      {eq.length > 0 && (
        <Panel title={t("acc.bt")} note={t("acc.btNote")}>
          <LineChart
            x={eq.map((r) => String(r.date))}
            series={eqCols.map((c, i) => ({
              name: strategyKey(c) ? t(strategyKey(c)!) : c, color: colors[i % colors.length],
              values: eq.map((r) => (r[c] == null ? null : Number(r[c]) - 1)), width: i === 0 ? 2 : 1.4,
            }))}
            yFormat={(v) => pct(v, 0)} xFormat={(v) => shortDate(String(v))} height={300} />
          <div style={{ height: 12 }} />
          <DataTable rows={data.backtest_stats.filter((r) => !isStrong(String(r.strategy)))}
            columns={[
              { key: "strategy", label: t("col.strategy") }, { key: "cost_bps", label: t("col.cost"), align: "r" },
              { key: "total_return", label: t("col.totalRet"), align: "r" }, { key: "win_rate", label: t("col.winRate"), align: "r" },
              { key: "max_drawdown", label: t("col.maxDd"), align: "r" }, { key: "trades", label: t("col.trades"), align: "r" },
            ]}
            format={{
              strategy: (v) => (strategyKey(String(v)) ? t(strategyKey(String(v))!) : String(v)),
              total_return: (v) => (v == null ? "–" : pct(Number(v), 1)), win_rate: (v) => share(v, 1),
              max_drawdown: (v) => (v == null ? "–" : pct(Number(v), 1)), cost_bps: (v) => String(v), trades: (v) => String(v),
            }} />
          <div className="notice" style={{ marginTop: 12 }}>{t("acc.btWarn")}</div>
        </Panel>
      )}
    </>
  );
}

function Kpi({ value, label, sub, tone }: { value: string; label: string; sub: string; tone?: "up" | "down" }) {
  return (
    <div className="kpi">
      <div className={`v num ${tone ?? ""}`}>{value}</div>
      <div className="l">{label}</div>
      <div className="s">{sub}</div>
    </div>
  );
}

/** Horizontal bars on a 0-100% scale with a dashed reference line (e.g. the 50% coin flip). */
function HBars({ rows, reference, referenceLabel }: {
  rows: { label: string; value: number; main?: boolean; note?: string }[]; reference?: number; referenceLabel?: string;
}) {
  return (
    <div className="hbars" role="list">
      {rows.map((r) => (
        <div className={`hbar${r.main ? " main" : ""}`} role="listitem" key={r.label}>
          <span className="lab" title={r.label}>{r.label}{r.note && <span className="xs faint"> · {r.note}</span>}</span>
          <span className="track">
            <span className="fill" style={{ width: `${Math.max(0, Math.min(1, r.value)) * 88}%` }} />
            <span className="v num" style={{ left: `${Math.max(0, Math.min(1, r.value)) * 88}%` }}>{pct(r.value, 1, false)}</span>
            {reference != null && <span className="ref" style={{ left: `${reference * 88}%` }} aria-hidden="true" />}
          </span>
        </div>
      ))}
      {referenceLabel && <div className="ref-label">┆ {referenceLabel}</div>}
    </div>
  );
}
