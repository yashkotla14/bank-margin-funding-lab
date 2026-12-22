import type { Bank, US } from "./model";
import {
  margin,
  benchmark,
  bridge,
  stress,
  usMargin,
  yieldRate,
  cost,
  freeShare,
} from "./model";
export function csv(
  a: Bank,
  b: Bank,
  n: US,
  shock: number,
  mix: number,
  blocked: boolean,
) {
  const { moved, added, drag } = stress(b, shock, mix);
  const rows: unknown[][] = [
    ["CERT", b.CERT, b.NAME],
    ["Quarter end", b.REPDTE],
    ["FDIC", "risview_20261119164126"],
    ["Money", "USD thousands"],
    ["Rates", "percent unless bp"],
    ["Series", "Prior", "Current"],
  ];
  for (const k of Object.keys(b) as (keyof Bank)[])
    if (k !== "peers") rows.push([k, a[k], b[k]]);
  for (const f of [margin, yieldRate, cost, freeShare])
    rows.push([
      f === margin
        ? "Margin"
        : f === yieldRate
          ? "Yield"
          : f === cost
            ? "Funding burden (interest expense / avg earning assets, annualized)"
            : "Noninterest share",
      f(a),
      f(b),
    ]);
  rows.push(
    ["Efficiency", (100 * a.EEFFQ) / a.IEFFQ, (100 * b.EEFFQ) / b.IEFFQ],
    ["US margin", usMargin(n)],
    ...Object.entries(n),
    ["Bridge", blocked ? "Suppressed: event or gap" : "Quarterly change"],
  );
  if (!blocked)
    rows.push(
      ...Object.entries(bridge(a, b)).map(([key, value]) => [
        key === "funding" ? "Funding burden contribution" : key,
        value,
      ]),
    );
  rows.push(
    ["Scenario only", "annual"],
    [
      "Zero migration offset bp for annualized gain",
      !blocked && b.NIMQ > a.NIMQ && b.DEPIDOM > 0
        ? ((b.NIMQ - a.NIMQ) * 40000) / b.DEPIDOM
        : null,
    ],
    ["Shock bp", shock],
    ["Migration %", mix],
    ["New base bp", 200],
    ["Moved $000", moved],
    ["Added $000/year", added],
    ["Drag bp", drag],
    ["Peers", "0.5–2x assets", "within 15pp net loans/assets", "no event"],
    ["Median %", benchmark(b.peers)],
    [
      "CERT",
      "Name",
      "Assets",
      "Net loans",
      "NII",
      "Avg earning assets",
      "Margin %",
    ],
    ...b.peers.map((p) => [
      p.CERT,
      p.NAME,
      p.ASSET,
      p.LNLSNET,
      p.NIMQ,
      p.ERNAST2,
      margin(p),
    ]),
  );
  return rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            (typeof v === "string" && /^[=+@-]/.test(v) ? "'" : "") +
            String(v ?? "").replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
}
