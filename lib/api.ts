// Typed client for the FastAPI backend.
import { tr } from "./i18n";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "https://ihsg-backend.onrender.com").replace(/\/$/, "");

export type Direction = "UP" | "DOWN" | "FLAT";

export interface FeatureInfo { key: string; label: string; group: string }

export interface Meta {
  champion: string;
  models: string[];
  model_errors: Record<string, string>;
  primary_config: string;
  trained_at: string;
  deploy_refit: boolean;
  n_trials: number;
  cv_rmse: Record<string, number>;
  intervals: Record<string, { q_lower: number; q_upper: number; test_coverage: number }>;
  ensemble?: { method: string; weights: Record<string, number>; weight_selected_by: string } | null;
  data_first: string;
  data_last: string;
  replay_min: string;
  replay_max: string;
  features: FeatureInfo[];
  premarket_features: string[];
  feature_set?: string;          // chosen in the notebook's ablation study (Section 2c); "base" = proposal
  train_start?: string;
  n_features?: number;
  extra_features?: string[];
  disclaimer: string;
}

export interface TimelineStop {
  time: string; key: string; label: string; venue: string; value: number;
  session?: string | null; closed?: boolean;
}

export interface ShapItem { key: string; label: string; value: number }

export interface Estimate {
  mode: "replay" | "live";
  target_date: string;
  /** free plan, session not opened yet: only target_date / prev_close / available_at are sent */
  locked?: boolean;
  available_at?: string;
  prev_close_date: string;
  model: string;
  y_hat: number;
  prev_close: number;
  open_hat: number;
  lower_y: number;
  upper_y: number;
  lower_open: number;
  upper_open: number;
  direction: Direction;
  features: Record<string, number>;
  shap: Record<string, number> | null;
  shap_base: number | null;
  shap_ranked: ShapItem[];
  sentiment: { score: number; label: string; z: Record<string, number>; breadth_up: number; breadth_total: number };
  analogs: { mean: number; median: number; share_up: number; k: number; rows: Record<string, number | string>[] };
  warnings: string[];
  etf_session: Record<string, string>;
  timeline: TimelineStop[];
  actual_open?: number;
  actual_y?: number;
  actual_flagged?: boolean;
  fetched_at?: string;
  /** live: an older cached estimate served at once while the server downloads new prices */
  refreshing?: boolean;
  in_sample?: boolean;     // replay date inside the dashboard model's training period
  fit_end?: string;
}

export interface SimCurve { key: string; label: string; x: number[]; y: number[]; current: number }

export interface Simulation {
  target_date: string;
  model: string;
  base: { y_hat: number; open_hat: number; lower_open: number; upper_open: number; direction: Direction };
  base_features: Record<string, number>;
  simulated: Estimate;
  delta_points: number;
  delta_return: number;
  curves: SimCurve[];
}

export type Row = Record<string, string | number | boolean | null>;

export interface Performance {
  config: string;
  configs: string[];
  champion: string;
  metrics: Row[];
  diebold_mariano: Row[];
  interval_coverage: Row[];
  group_importance: Row[];
  feature_importance: Row[];
  split_counts: Row[];
  best_hyperparameters: Row[];
  test_series: Row[];
}

export interface DataQuality {
  table_3_2: Row[];
  raw_quality: Row[];
  cleaning_log: Row[];
  quality_flags: Row[];
  missing_after_alignment: Row[];
  leakage_tests: Row[];
  etf_liquidity: Row[];
  verification_result: Row[];
  verification_sample: Row[];
  system_tests?: Row[];
  extra_data?: Row[];
}

export interface AccuracyRow {
  model: string;
  direction_accuracy: number | null;
  balanced_direction_accuracy: number | null;
  interval_hit_rate?: number | null;
  mean_error_points: number | null;
  median_error_points: number | null;
  within_10_points: number | null;
  within_20_points: number | null;
  dev_cv_direction_accuracy?: number | null;
  days?: number | null;
}

export interface Accuracy {
  champion: string;
  summary: AccuracyRow[];
  strong_signals: { signal_strength: string; threshold_pct: number; days_used: number; coverage: number; direction_accuracy: number | null }[];
  ablation: Row[];
  classification: Row[];
  backtest_stats: Row[];
  backtest_equity: Row[];
  feature_set: string;
  train_start: string;
  n_features: number;
}

export interface Business {
  pricing: Row[];
  projection: Row[];
  prices: { individual_rm: number; corporate_base_rm: number; corporate_per_user_rm: number };
}

export interface LiveSummary {
  n_done: number; n_pending: number; n_flagged: number;
  mae_points?: number; mae_pp?: number; direction_hit?: number | null; inside_95?: number;
}

export interface History {
  champion: string;
  live_log: Row[];
  live_summary?: LiveSummary;
  persistent?: boolean;
  backtest: { date: string; y: number; y_hat: number; mae_20: number | null; da_20: number | null }[];
}

/* ---------------------------------------------------- accounts & subscriptions */
export type PlanId = "free" | "individual" | "corporate";

export interface User { id: string; email: string; name: string; created_at: string }

export interface Entitlement {
  plan: PlanId; paid: boolean; source: "own" | "org" | null;
  until?: string; org?: string; org_id?: string; role?: "owner" | "member";
}

export interface Subscription {
  id: string; owner_type: "user" | "org"; plan: PlanId; seats: number; amount_rm: number;
  status: "active" | "expired" | "cancelled"; started_at: string; current_period_end: string;
  cancel_at_period_end: boolean;
}

export interface Payment {
  id: string; plan: PlanId; seats: number; org_name?: string; amount_rm: number;
  method?: string | null; status: "pending" | "paid" | "failed"; reference?: string | null;
  created_at: string; paid_at?: string | null;
  kind?: ChangeKind | null; list_price_rm?: number | null; credit_rm?: number | null;
}

export type NewsTopic = "ihsg" | "rupiah" | "asia" | "global" | "rates" | "foreign" | "stocks";
export interface NewsItem {
  title: string; link: string; source: string; feed: string; published: string | null; summary: string;
  topics: NewsTopic[]; tone: "up" | "down" | "flat";
}
export interface News {
  items: NewsItem[]; total: number; topics: Record<NewsTopic, number>;
  sources: { name: string; ok: boolean; count: number; error?: string }[]; fetched_at: string;
}

/** new = first paid plan, renew = same plan +30 days, upgrade = bigger plan now (unused days credited) */
export type ChangeKind = "new" | "renew" | "upgrade";

export interface Quote {
  plan: PlanId; seats: number; kind: ChangeKind; list_price_rm: number; credit_rm: number; credit_days: number;
  amount_rm: number; from_plan: PlanId | null; from_seats: number | null; period_end: string | null;
}

export interface Account {
  user: User;
  entitlement: Entitlement;
  subscription: Subscription | null;
  organization: { id: string; name: string; subscription: Subscription | null;
                  members: { email: string; role: "owner" | "member"; added_at: string }[] } | null;
  payments: Payment[];
  payment_mode: string;
}

export interface Plans {
  currency: string; period_days: number; payment_mode: string; min_seats: number; max_seats: number;
  plans: { id: PlanId; price_rm: number; per_user_rm: number; features: string[] }[];
}

const TOKEN_KEY = "ihsg.token";
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t: string | null) => {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ }
  clearCache();   // answers depend on the plan of the signed-in user
};

/** Error with the HTTP status, so pages can tell "log in" (401) and "subscribe" (402) apart. */
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

let reached = false;  // true once any request got an answer: the backend is up and CORS works

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    const token = getToken();
    const headers = new Headers(init?.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    res = await fetch(`${API_URL}${path}`, { cache: "no-store", ...init, headers });
  } catch {
    // fetch only throws when no readable response arrived: server down/asleep, wrong URL, or blocked by CORS
    const here = typeof window !== "undefined" ? window.location.origin : "this website";
    const local = /localhost|127\.0\.0\.1/.test(API_URL);
    if (reached) throw new Error(tr("api.crash", { url: API_URL }));
    throw new Error(local ? tr("api.local", { url: API_URL }) : tr("api.remote", { url: API_URL, here }));
  }
  reached = true;
  if (!res.ok) {
    let detail = res.statusText;
    try { detail = (await res.json()).detail ?? detail; } catch { /* keep statusText */ }
    throw new ApiError(typeof detail === "string" ? detail : JSON.stringify(detail), res.status);
  }
  return res.json() as Promise<T>;
}

/* ------------------------------------------------------------------ response cache
 * Pages are fast when they do not wait for the network:
 *  - the same request made by two components at once is sent once (in-flight sharing);
 *  - answers are reused for a while (TTL below), so switching pages and coming back is instant;
 *  - answers that only change when the model is redeployed are also kept in sessionStorage, so a reload
 *    of the tab shows them at once.
 * The key includes the log-in token (a free and a paid user get different estimates); logging in/out,
 * paying or any other change clears the cache. */
const MIN = 60_000;
const RULES: [RegExp, number, boolean][] = [   // path, time to live, keep in sessionStorage
  [/^\/api\/(meta|performance|accuracy|business|data-quality|billing\/plans)\b/, 30 * MIN, true],
  [/^\/api\/sessions\b/, 10 * MIN, true],
  [/^\/api\/estimate\?|^\/api\/estimate$/, 15 * MIN, false],
  [/^\/api\/estimate\/live(?!.*force=true)/, 1 * MIN, false],
  [/^\/api\/news\b/, 5 * MIN, false],
  [/^\/api\/history$/, 1 * MIN, false],
];
const CACHE_VERSION = "v1";
type Entry = { at: number; data?: unknown; p?: Promise<unknown> };
const mem = new Map<string, Entry>();
const storeKey = (k: string) => `ihsg.cache.${CACHE_VERSION}.${API_URL}.${k}`;

export function clearCache() {
  mem.clear();
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k?.startsWith("ihsg.cache.")) sessionStorage.removeItem(k);
    }
  } catch { /* no storage */ }
}

/* requests that are still waiting: lets the page say "the server is waking up" */
let pending = 0;
let pendingSince = 0;
const listeners = new Set<(since: number) => void>();
export const onPending = (fn: (since: number) => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const emit = () => listeners.forEach((fn) => fn(pending ? pendingSince : 0));
function track<T>(p: Promise<T>): Promise<T> {
  if (pending++ === 0) pendingSince = Date.now();
  emit();
  return p.finally(() => { pending--; emit(); });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const rule = (method === "GET" || path.startsWith("/api/estimate/live")) ? RULES.find(([rx]) => rx.test(path)) : undefined;
  if (!rule) {
    const out = await track(fetchJson<T>(path, init));
    if (method !== "GET" && !path.startsWith("/api/estimate/live")) clearCache();   // a change: drop old answers
    return out;
  }
  const [, ttl, persist] = rule;
  const key = `${method} ${path} ${getToken() ?? ""}`;
  const now = Date.now();
  let e = mem.get(key);
  if (!e && persist) {
    try {
      const raw = sessionStorage.getItem(storeKey(key));
      if (raw) { e = JSON.parse(raw) as Entry; mem.set(key, e); }
    } catch { /* ignore */ }
  }
  if (e?.data !== undefined && now - e.at < ttl) return e.data as T;
  if (e?.p) return (persist && e.data !== undefined ? e.data : e.p) as T | Promise<T>;
  const stale = persist && e?.data !== undefined ? (e.data as T) : undefined;
  const p = track(fetchJson<T>(path, init)).then((data) => {
    const refreshing = (data as { refreshing?: boolean } | null)?.refreshing;
    if (refreshing) { mem.delete(key); return data; }   // ask again soon for the new prices
    const entry = { at: Date.now(), data };
    mem.set(key, entry);
    if (persist) { try { sessionStorage.setItem(storeKey(key), JSON.stringify(entry)); } catch { /* full */ } }
    return data;
  }, (err) => { mem.delete(key); throw err; });
  // model-only answers: show the old copy now, the new one replaces it next time (stale-while-revalidate)
  if (stale !== undefined) { mem.set(key, { at: e!.at, data: stale, p }); p.catch(() => undefined); return stale; }
  mem.set(key, { at: 0, p });
  return p;
}

const json = (body: unknown): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `?${s}` : "";
};

export const api = {
  meta: () => request<Meta>("/api/meta"),
  sessions: (limit = 60) => request<{ sessions: string[] }>(`/api/sessions?limit=${limit}`),
  estimate: (date?: string, model?: string) => request<Estimate>(`/api/estimate${q({ date, model })}`),
  live: (model?: string, force = false) =>
    request<Estimate>(`/api/estimate/live${q({ model, force: force ? "true" : undefined })}`, { method: "POST" }),
  simulate: (body: { date?: string; model?: string; overrides: Record<string, number> }) =>
    request<Simulation>("/api/simulate", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }),
  performance: (config = "A") => request<Performance>(`/api/performance?config=${config}`),
  dataQuality: () => request<DataQuality>("/api/data-quality"),
  history: () => request<History>("/api/history"),
  accuracy: () => request<Accuracy>("/api/accuracy"),
  business: () => request<Business>("/api/business"),
  register: (body: { email: string; password: string; name: string }) =>
    request<{ token: string; user: User }>("/api/auth/register", json(body)),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>("/api/auth/login", json(body)),
  me: () => request<Account>("/api/auth/me"),
  plans: () => request<Plans>("/api/billing/plans"),
  checkout: (body: { plan: PlanId; seats?: number; org_name?: string }) =>
    request<{ payment: Payment; quote: Quote; payment_mode: string }>("/api/billing/checkout", json(body)),
  news: (p: { limit?: number; since?: string; until?: string; topic?: string } = {}) =>
    request<News>(`/api/news${q({ limit: p.limit ? String(p.limit) : undefined, since: p.since, until: p.until, topic: p.topic })}`),
  quote: (plan: PlanId, seats?: number) => request<Quote>(`/api/billing/quote${q({ plan, seats: seats ? String(seats) : undefined })}`),
  getCheckout: (id: string) => request<{ payment: Payment; payment_mode: string }>(`/api/billing/checkout/${encodeURIComponent(id)}`),
  pay: (id: string, method: "card" | "fpx" | "ewallet") =>
    request<Account>(`/api/billing/checkout/${encodeURIComponent(id)}/pay`, json({ method })),
  cancel: (resume = false) => request<Account>("/api/billing/cancel", json({ resume })),
  addMember: (email: string) => request<Account>("/api/billing/members", json({ email })),
  removeMember: (email: string) =>
    request<Account>(`/api/billing/members/${encodeURIComponent(email)}`, { method: "DELETE" }),
};