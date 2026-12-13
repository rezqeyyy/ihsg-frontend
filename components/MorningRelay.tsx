"use client";
import type { CSSProperties } from "react";
import type { Estimate, TimelineStop } from "@/lib/api";
import { directionWord, pct, points, tone } from "@/lib/format";
import { useI18n, type TKey } from "@/lib/i18n";
import { WithFlag } from "./Flag";

/** The pre-market morning as it unfolds in WIB: New York closes, currency & commodity bars close,
 *  Sydney/Tokyo/Seoul open, Taipei/Singapore/KL open, Hong Kong/Shanghai open, then the IHSG
 *  opening estimate at 09:00. Columns appear only for the signals the model actually uses. */
const COLS: { time: string; label: string; title: (keys: string[]) => TKey }[] = [
  { time: "04:00", label: "03:00–04:00", title: () => "relay.us" },
  { time: "05:00", label: "05:00–06:00", title: () => "relay.fx" },
  { time: "07:00", label: "06:00–07:00", title: (k) => (k.includes("asx_gap") ? "relay.sydTokyo" : "relay.tokyo") },
  { time: "08:00", label: "08:00", title: () => "relay.sea" },
  { time: "08:30", label: "08:30", title: () => "relay.hk" },
];

export default function MorningRelay({ est }: { est: Estimate }) {
  const { t } = useI18n();
  const cols = COLS
    .map((c) => ({ ...c, stops: est.timeline.filter((s) => s.time === c.time) }))
    .filter((c) => c.stops.length > 0)
    .map((c) => ({ ...c, title: c.title(c.stops.map((s) => s.key)), time: c.time === "07:00" && !c.stops.some((s) => s.key === "asx_gap") ? "07:00" : c.label }));
  const venue = (s: TimelineStop) =>
    s.key === "us10y_ret" ? t("relay.yield")
      : s.key.endsWith("_gap") ? t("relay.gap")
        : ["eido_ret", "idx_ret", "sp500_ret", "nasdaq_ret", "vix_ret"].includes(s.key)
          ? `${t("relay.overnight")}${s.session ? ` (${t("relay.session", { d: s.session.slice(5) })})` : ""}`
          : t("relay.daily");
  const tn = tone(est.y_hat);
  return (
    <section className="relay" aria-label={t("relay.aria")}>
      <div className="relay-head">
        <h1>{t("relay.title")}</h1>
        <span className="small muted">{est.mode === "live" ? t("relay.live") : t("relay.replay")}</span>
      </div>
      <div className="relay-track" style={{ "--relay-cols": cols.length } as CSSProperties}>
        {cols.map((c) => (
          <div className="relay-col" key={c.time}>
            <div className="relay-time">{c.time}</div>
            <div className="relay-dot" />
            <div className="relay-label">{t(c.title)}</div>
            <div className="relay-stops">
              {c.stops.map((s) => (
                <div className={`relay-stop${s.closed ? " closed" : ""}`} key={s.key}>
                  <div className="name"><WithFlag k={s.key}>{s.label}</WithFlag></div>
                  <div className={`val ${s.closed ? "" : tone(s.value)}`}>
                    {s.closed ? t("relay.closed") : pct(s.value, 2)}
                  </div>
                  <div className="venue">{venue(s)}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="relay-col relay-final">
          <div className="relay-time">09:00</div>
          <div className="relay-dot" />
          <div className="relay-label"><WithFlag k="ihsg">{t("relay.estimate")}</WithFlag></div>
          <div className="figure num">{points(est.open_hat)}</div>
          <div className={`sub ${tn}`}>
            {est.direction === "UP" ? "▲" : est.direction === "DOWN" ? "▼" : "■"} {directionWord(est.direction)}{" "}
            {pct(est.y_hat, 3)} {t("relay.from")} {points(est.prev_close)}
          </div>
        </div>
      </div>
    </section>
  );
}