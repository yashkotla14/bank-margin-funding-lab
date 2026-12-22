import type { Bank, US } from "./model";
import { margin, usMargin, flagged } from "./model";
import { period, pct } from "./format";
export function Trend({ rows, nation }: { rows: Bank[]; nation: US[] }) {
  const values = rows.map(margin),
    baseline = nation.map(usMargin);
  const low = Math.floor(Math.min(...values, ...baseline) * 2) / 2,
    high = Math.ceil(Math.max(...values, ...baseline) * 2) / 2;
  const x = (i: number) => 47 + (475 * i) / (rows.length - 1),
    y = (v: number) => 18 + (154 * (high - v)) / (high - low);
  const points = (arr: number[]) =>
    arr.map((v, i) => x(i) + "," + y(v)).join(" ");
  return (
    <section>
      <h2>Net interest margin</h2>
      <div className="legend">
        <span>● Bank</span> <span>┄ US industry</span>{" "}
        <span>◇ Filing flag</span>
      </div>
      <svg
        viewBox="0 0 540 208"
        role="img"
        aria-label="Annualized margin trend. Exact values in table below."
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <path stroke="#dee5df" d={"M47 " + (18 + 154 * f) + "h475"} />
            <text y={22 + 154 * f}>
              {(high - f * (high - low)).toFixed(2)}%
            </text>
          </g>
        ))}
        <polyline
          fill="none"
          points={points(baseline)}
          stroke="#77889a"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
        <polyline
          fill="none"
          points={points(values)}
          stroke="#007b64"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {rows.map((b, i) => (
          <g key={b.REPDTE}>
            {flagged(b) && (
              <rect
                transform={
                  "translate(" + x(i) + " " + y(values[i]!) + ") rotate(45)"
                }
                x="-4"
                y="-4"
                width="8"
                height="8"
                fill="#d18a27"
              />
            )}
            {i === rows.length - 1 && (
              <circle cx={x(i)} cy={y(values[i]!)} r="5" fill="#007b64" />
            )}
            {[0, Math.floor((rows.length - 1) / 2), rows.length - 1].includes(
              i,
            ) && (
              <text
                x={x(i)}
                y="200"
                textAnchor={i === rows.length - 1 ? "end" : "middle"}
              >
                {period(b.REPDTE)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <details>
        <summary>Quarterly values & flags</summary>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>Bank</th>
              <th>US</th>
              <th>Event / gap*</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b, i) => (
              <tr key={b.REPDTE}>
                <td>{period(b.REPDTE)}</td>
                <td>{pct(margin(b))}</td>
                <td>{pct(baseline[i]!)}</td>
                <td>
                  {b.ACTEVT ?? "—"} / {b.gap}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          * FDIC merger or closure activity code / change in year-to-date income
          less reported quarterly net interest income ($000). Trend includes
          flagged observations.
        </p>
      </details>
    </section>
  );
}
