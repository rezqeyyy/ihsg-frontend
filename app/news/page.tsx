"use client";
import { useState } from "react";
import { api, type News, type NewsTopic } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { useI18n, type TKey } from "@/lib/i18n";
import { NewsList, useWhen } from "@/components/News";
import { ErrorBox, Skeleton } from "@/components/ui";

const TOPICS: NewsTopic[] = ["ihsg", "rupiah", "foreign", "global", "asia", "rates", "stocks"];

export default function NewsPage() {
  const { t } = useI18n();
  const when = useWhen();
  const [topic, setTopic] = useState<NewsTopic | "">("");
  const { data, error, reload, loading } = useApi<News>(() => api.news({ limit: 60, topic: topic || undefined }), [topic]);
  const down = data?.sources.filter((s) => !s.ok) ?? [];
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t("news.title")}</h1>
          <p>{t("news.intro")}</p>
        </div>
      </div>
      <div className="news-filter" role="group" aria-label={t("news.filter")}>
        <button aria-pressed={topic === ""} onClick={() => setTopic("")}>{t("news.allTopics")}</button>
        {TOPICS.map((x) => (
          <button key={x} aria-pressed={topic === x} onClick={() => setTopic(x)}>
            {t(`news.t.${x}` as TKey)}{data?.topics?.[x] ? ` · ${data.topics[x]}` : ""}
          </button>
        ))}
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Skeleton h={400} />}
      {data && (
        <section className="panel" style={{ opacity: loading ? 0.6 : 1 }}>
          {data.items.length ? <NewsList items={data.items} /> : <p className="muted">{t("news.none")}</p>}
          <p className="faint small news-foot">
            {t("news.updated", { w: when(data.fetched_at) })} · {t("news.sources", { s: data.sources.filter((s) => s.ok).map((s) => s.name).join(", ") || "–" })}
            {down.length > 0 && <> · {t("news.down", { s: down.map((s) => s.name).join(", ") })}</>}
          </p>
          <p className="faint small">{t("news.disclaimer")}</p>
        </section>
      )}
    </>
  );
}
