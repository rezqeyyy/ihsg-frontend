"use client";
import Link from "next/link";
import { api, type Estimate, type News, type NewsItem } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { useI18n, type TKey } from "@/lib/i18n";
import { Panel, Skeleton } from "./ui";

/** "12 menit lalu" / "3 Des 14:05" in WIB */
export function useWhen() {
  const { t, lang } = useI18n();
  return (iso: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    const min = Math.round((Date.now() - d.getTime()) / 60000);
    if (min >= 0 && min < 60) return t("news.minAgo", { n: Math.max(1, min) });
    if (min >= 60 && min < 24 * 60) return t("news.hourAgo", { n: Math.round(min / 60) });
    return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", {
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
    }).format(d) + " WIB";
  };
}

export function NewsList({ items, compact = false }: { items: NewsItem[]; compact?: boolean }) {
  const { t } = useI18n();
  const when = useWhen();
  return (
    <ul className={`news${compact ? " compact" : ""}`}>
      {items.map((n) => (
        <li key={n.link}>
          <a href={n.link} target="_blank" rel="noopener noreferrer" className="news-title">{n.title}</a>
          {!compact && n.summary && <p className="news-sum">{n.summary}</p>}
          <div className="news-meta">
            <span className="news-src">{n.source}</span>
            {n.published && <span>{when(n.published)}</span>}
            {n.tone !== "flat" && <span className={`pill ${n.tone}`}>{t(n.tone === "up" ? "news.toneUp" : "news.toneDown")}</span>}
            {n.topics.slice(0, compact ? 2 : 4).map((x) => <span key={x} className="news-tag">{t(`news.t.${x}` as TKey)}</span>)}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** News published between the previous close (16:00 WIB) and the opening (09:00 WIB) of the shown session.
 *  RSS feeds only reach a few days back, so for older replay dates the panel says so. */
export function SessionNews({ est }: { est: Pick<Estimate, "target_date" | "prev_close_date"> }) {
  const { t } = useI18n();
  const since = `${est.prev_close_date}T16:00:00+07:00`;
  const until = `${est.target_date}T09:00:00+07:00`;
  const { data, error } = useApi<News>(() => api.news({ since, until, limit: 6 }), [since, until]);
  const old = Date.now() - new Date(until).getTime() > 6 * 86400000;
  return (
    <Panel title={t("news.sessionTitle")} note={t("news.sessionNote")}
           right={<Link className="btn secondary small" href="/news">{t("news.all")}</Link>}>
      {!data && !error && <Skeleton h={120} />}
      {error && <p className="muted small">{t("news.unavailable")}</p>}
      {data && data.items.length > 0 && <NewsList items={data.items} compact />}
      {data && data.items.length === 0 && <p className="muted small">{t(old ? "news.tooOld" : "news.noneWindow")}</p>}
    </Panel>
  );
}
