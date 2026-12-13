/* Small inline SVG flags (emoji flags show as letters on Windows, so they are drawn here). */
import type { ReactNode } from "react";

export type FlagCode = "id" | "us" | "jp" | "kr" | "hk" | "cn";

/** Market of each model signal: U.S.-listed Indonesia ETFs -> U.S., Asian indices -> their country,
 *  IHSG's own history -> Indonesia. Signals without a flag return null. */
export function flagOf(key: string): FlagCode | null {
  if (key === "eido_ret" || key === "idx_ret" || key === "eido" || key === "idx") return "us";
  if (key.startsWith("nikkei")) return "jp";
  if (key.startsWith("kospi")) return "kr";
  if (key.startsWith("hangseng") || key.startsWith("hsi")) return "hk";
  if (key.startsWith("shanghai")) return "cn";
  if (key.startsWith("ihsg")) return "id";
  return null;
}

const NAMES: Record<FlagCode, string> = {
  id: "Indonesia", us: "United States", jp: "Japan", kr: "South Korea", hk: "Hong Kong", cn: "China",
};

const star = (cx: number, cy: number, r: number, rot = 0) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = rot + (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.38 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return <polygon points={pts.join(" ")} />;
};

const BODY: Record<FlagCode, ReactNode> = {
  id: <><rect width="30" height="10" fill="#CE1126" /><rect y="10" width="30" height="10" fill="#fff" /></>,
  jp: <><rect width="30" height="20" fill="#fff" /><circle cx="15" cy="10" r="6" fill="#BC002D" /></>,
  us: <>
    <rect width="30" height="20" fill="#fff" />
    {[0, 2, 4, 6, 8, 10, 12].map((i) => <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#B22234" />)}
    <rect width="13" height={(20 / 13) * 7} fill="#3C3B6E" />
    <g fill="#fff">{[2.2, 6.5, 10.8].flatMap((x) => [2.3, 5.4, 8.5].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.75" />))}</g>
  </>,
  kr: <>
    <rect width="30" height="20" fill="#fff" />
    <path d="M10 10a5 5 0 0 1 10 0z" fill="#CD2E3A" />
    <path d="M10 10a5 5 0 0 0 10 0z" fill="#0047A0" />
    <circle cx="12.5" cy="10" r="2.5" fill="#CD2E3A" />
    <circle cx="17.5" cy="10" r="2.5" fill="#0047A0" />
    <g fill="#000">
      {[[5, 4.5, -33.7], [25, 4.5, 33.7], [5, 15.5, 33.7], [25, 15.5, -33.7]].map(([x, y, a]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${a})`}>
          <rect x="-2.2" y="-2" width="4.4" height="0.9" /><rect x="-2.2" y="-0.45" width="4.4" height="0.9" />
          <rect x="-2.2" y="1.1" width="4.4" height="0.9" />
        </g>
      ))}
    </g>
  </>,
  hk: <>
    <rect width="30" height="20" fill="#DE2910" />
    <g fill="#fff">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="15" cy="6.6" rx="2" ry="3.4" transform={`rotate(${a} 15 10) rotate(18 15 6.6)`} />
      ))}
    </g>
    <circle cx="15" cy="10" r="0.8" fill="#DE2910" />
  </>,
  cn: <>
    <rect width="30" height="20" fill="#DE2910" />
    <g fill="#FFDE00">
      {star(5, 5, 3)}
      {star(10, 2, 1.2, 0.9)}{star(12, 4.2, 1.2, 0.5)}{star(12, 7.2, 1.2, 0)}{star(10, 9.2, 1.2, 0.9)}
    </g>
  </>,
};

export default function Flag({ code, size = 16 }: { code: FlagCode | null; size?: number }) {
  if (!code) return null;
  return (
    <svg className="flag" width={size * 1.5} height={size} viewBox="0 0 30 20" role="img" aria-label={NAMES[code]}>
      <title>{NAMES[code]}</title>
      {BODY[code]}
    </svg>
  );
}

/** A signal name with the flag of its market in front. */
export function WithFlag({ k, children }: { k: string; children: ReactNode }) {
  const c = flagOf(k);
  return c ? <span className="with-flag"><Flag code={c} />{children}</span> : <>{children}</>;
}
