import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  margin,
  benchmark,
  bridge,
  stress,
  usMargin,
  yieldRate,
  cost,
  freeShare,
  flagged,
} from "./model";
import type { Book, Bank } from "./model";
import { pct, sign, period, money, billion } from "./format";
import { Trend } from "./Trend";
import { csv } from "./export";
import "./style.css";

function Attribution({ a, b }: { a: Bank; b: Bank }) {
  const amounts = Object.values(bridge(a, b)),
    max = Math.max(...amounts.map(Math.abs), 1);
  return (
    <section id="bridge">
      <h2>What changed net interest income?</h2>
      <p>
        Quarterly net interest income · {period(a.REPDTE)} to {period(b.REPDTE)}
      </p>
      {flagged(a) || flagged(b) ? (
        <p className="warning">
          Bridge withheld. A merger or closure code or filing discrepancy
          affects this comparison. Review both filings before attributing
          changes.
        </p>
      ) : (
        <>
          {["Asset volume", "Asset yield", "Funding burden", "Interaction"].map(
            (name, i) => {
              const v = amounts[i]!,
                w = (50 * Math.abs(v)) / max;
              return (
                <div className="bar" key={name}>
                  <span>{name}</span>
                  <div>
                    <i
                      style={{
                        width: w + "%",
                        left: (v < 0 ? 50 - w : 50) + "%",
                        background: v < 0 ? "#cc653f" : "#008470",
                      }}
                    />
                  </div>
                  <b>
                    {v > 0 ? "+" : ""}
                    {money(v)}
                  </b>
                </div>
              );
            },
          )}
          <div className="sum">
            Net change <strong>{money(b.NIMQ - a.NIMQ)}</strong>
          </div>
        </>
      )}
      <details>
        <summary>Check the calculation</summary>
        {[a, b].map((r) => (
          <p key={r.REPDTE}>
            {period(r.REPDTE)} · {money(r.INTINQ)} earned − {money(r.EINTXQ)}{" "}
            paid = {money(r.NIMQ)}. Event {r.ACTEVT ?? "none"}, YTD difference
            gap ${(r.gap / 1000).toLocaleString("en-US")}M.
          </p>
        ))}
        <p>
          Asset yield {sign((yieldRate(b) - yieldRate(a)) * 100)} · Funding
          burden {sign((cost(b) - cost(a)) * 100)}.
        </p>
        <p>
          Volume uses prior margin. Yield and funding burden changes use prior
          average earning assets. Interaction captures both changing together.
          Mix and pricing are combined within rates. Display rounding can affect
          sums.
        </p>
      </details>
    </section>
  );
}

function read() {
  const q = new URLSearchParams(location.search);
  const num = (k: string, d: number, max: number) => {
    const v = Number(q.get(k) ?? d);
    return Number.isInteger(v) && v >= 0 && v <= max ? v : d;
  };
  return {
    id: Number(q.get("bank")),
    date: q.get("quarter"),
    shock: num("shock", 25, 200),
    mix: num("mix", 5, 100),
  };
}
function App({ data }: { data: Book }) {
  const [state, set] = useState(read);
  useEffect(() => {
    if (["#bridge", "#scenario"].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  const choices = data.banks.filter(
    (r) => r.REPDTE === data.nation.at(-1)!.REPDTE,
  );
  const id = choices.find((r) => r.CERT === state.id)?.CERT ?? 12368;
  const historyRows = data.banks.filter((r) => r.CERT === id);
  const idx = data.nation.findIndex((r) => r.REPDTE === state.date);
  const i = idx > 0 ? idx : data.nation.length - 1;
  const a = historyRows[i - 1]!,
    b = historyRows[i]!,
    n = data.nation[i]!;
  const { shock, mix } = state,
    scenario = stress(b, shock, mix);
  const peer = benchmark(b.peers),
    blocked = flagged(a) || flagged(b);
  const delta = b.NIMQ - a.NIMQ;
  const change = (margin(b) - margin(a)) * 100;
  useEffect(() => {
    history.replaceState(
      null,
      "",
      "?bank=" +
        id +
        "&quarter=" +
        n.REPDTE +
        "&shock=" +
        shock +
        "&mix=" +
        mix +
        location.hash,
    );
  }, [id, n, shock, mix]);
  const action =
    "Review renewal pricing on " +
    billion(b.DEPIDOM) +
    " of interest-bearing domestic deposits.";
  const diff = (v: number) => money(Math.abs(v)) + (v >= 0 ? " more" : " less");
  return (
    <>
      <header>
        <nav>
          <strong>
            <span className="logo">▂▅▇</span> Margin & Funding Lab
          </strong>
          <a href="#scenario">Stress test ↓</a>
          <a
            download={"FDIC-" + id + "-" + b.REPDTE + ".csv"}
            href={
              "data:text/csv;charset=utf-8," +
              encodeURIComponent(csv(a, b, n, shock, mix, blocked))
            }
          >
            ↓ Evidence CSV
          </a>
        </nav>
      </header>
      <main>
        <div className="filters">
          <div>
            <small>Quarterly treasury brief</small>
            <h1>Margin review</h1>
            <p className="scope">3 example banks · 90 selectable cases</p>
          </div>
          <label>
            Insured bank
            <select
              value={id}
              onChange={(e) => set({ ...state, id: +e.target.value })}
            >
              {choices.map((r) => (
                <option key={r.CERT} value={r.CERT}>
                  {r.NAME}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quarter
            <select
              value={b.REPDTE}
              onChange={(e) => set({ ...state, date: e.target.value })}
            >
              {data.nation
                .slice(1)
                .reverse()
                .map((r) => (
                  <option key={r.REPDTE} value={r.REPDTE}>
                    {period(r.REPDTE)}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <article>
          <div>
            <small>
              {b.NAME} · FDIC {id} / {period(b.REPDTE)}
            </small>
            <h2>
              {blocked ? (
                "Review filing changes before comparing earnings."
              ) : (
                <>
                  Net interest income {delta >= 0 ? "rose" : "fell"}{" "}
                  {money(Math.abs(delta))} vs prior quarter.
                </>
              )}
            </h2>
            {blocked ? (
              <p>
                Structural activity or a filing gap affects this quarter or the
                prior one. See the filing evidence below.
              </p>
            ) : (
              <p>
                The bank earned {diff(b.INTINQ - a.INTINQ)} in interest and paid{" "}
                {diff(b.EINTXQ - a.EINTXQ)} than last quarter. {action}
              </p>
            )}
            <a href="#bridge">See the evidence →</a>
          </div>
          <div className="hero">
            <small>Net interest margin</small>
            <strong>{pct(margin(b))}</strong>
            {blocked
              ? "Comparison withheld"
              : sign(change) + " vs prior quarter"}
          </div>
        </article>
        <div className="metrics">
          {[
            ["Net interest income", money(b.NIMQ), "This quarter"],
            ["Asset yield", pct(yieldRate(b)), "Interest earned"],
            ["Funding burden", pct(cost(b)), "All interest paid"],
            ["Noninterest deposits", pct(freeShare(b)), "Of domestic deposits"],
            ["Return on assets", pct(b.ROAQ), "Annualized"],
            [
              "Efficiency ratio",
              pct((100 * b.EEFFQ) / b.IEFFQ),
              "Expense / revenue",
            ],
          ].map(([name, v, sub]) => (
            <div key={name}>
              {name}
              <strong>{v}</strong>
              <span>{sub}</span>
            </div>
          ))}
        </div>
        <p className="guide">
          <strong>Net interest margin (NIM)</strong> shows what the bank keeps
          after paying interest, per dollar of average earning assets each year.{" "}
          <strong>Funding burden</strong> is annualized interest expense divided
          by those same assets. One basis point (bp) is 0.01 percentage point.
        </p>
        <div className="grid">
          <Trend
            rows={historyRows.slice(0, i + 1)}
            nation={data.nation.slice(0, i + 1)}
          />
          <Attribution a={a} b={b} />
          <section>
            <small>Observed · {period(b.REPDTE)}</small>
            <h2>How does the bank compare?</h2>
            <div className="sum">
              Bank margin<strong>{pct(margin(b))}</strong>
            </div>
            <div className="sum">
              Peer median · {b.peers.length} banks
              <strong>{peer === null ? "Below floor" : pct(peer)}</strong>
            </div>
            <div className="sum">
              US industry · weighted<strong>{pct(usMargin(n))}</strong>
            </div>
            <p>
              {n.used.toLocaleString()} of {n.banks.toLocaleString()} insured
              institutions eligible. Total industry assets $
              {(n.assets / 1e9).toFixed(2)}T. Margin uses summed income and
              average earning assets for eligible banks.
            </p>
            <details>
              <summary>Inspect the peer group</summary>
              <p>
                Same quarter, half to twice {billion(b.ASSET)} in assets, net
                loans/assets within 15 percentage points of{" "}
                {pct((100 * b.LNLSNET) / b.ASSET)}. Excludes this certificate
                and event flags. Minimum five for a median.
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Bank</th>
                    <th>Assets</th>
                    <th>Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {b.peers.map((p) => (
                    <tr key={p.CERT}>
                      <td>
                        {p.NAME} · {p.CERT}
                      </td>
                      <td>{billion(p.ASSET)}</td>
                      <td>{pct(margin(p))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>
          <section id="scenario">
            <small>Hypothetical · one year</small>
            <h2>What if deposits cost more?</h2>
            <label>
              Rate increase on paid balances <b>{shock} bp</b>
              <input
                type="range"
                max="200"
                value={shock}
                onChange={(e) => set({ ...state, shock: +e.target.value })}
              />
            </label>
            <label>
              Unpaid balances moving to paid <b>{mix}%</b>
              <input
                type="range"
                max="100"
                value={mix}
                onChange={(e) => set({ ...state, mix: +e.target.value })}
              />
            </label>
            <div className="sum" aria-live="polite">
              Added annual expense<strong>{money(scenario.added)}</strong>
            </div>
            <p>
              Margin drag {scenario.drag.toFixed(2)} bp. All{" "}
              {billion(b.DEPIDOM)} paid domestic deposits reprice immediately.{" "}
              {billion(scenario.moved)} of {billion(b.DEPNIDOM)} unpaid moves at
              2% plus the shock. Flat balances and asset yield. No behavioral
              forecast.
            </p>
            {!blocked && delta > 0 && b.DEPIDOM > 0 && (
              <p>
                <strong>Pricing check.</strong> With zero migration, a{" "}
                {((delta * 40000) / b.DEPIDOM).toFixed(2)} bp increase on the
                paid balance would absorb this quarter’s {money(delta)} gain if
                it repeated for four quarters.
              </p>
            )}
            <button onClick={() => set({ ...state, shock: 0, mix: 0 })}>
              Zero both assumptions
            </button>
          </section>
        </div>
        <footer>
          <details>
            <summary>Definitions, sources & limitations</summary>
            <p>
              Net interest income equals interest earned less interest paid.
              Multiply each quarterly amount by four and divide by two-point
              average earning assets ({billion(b.ERNAST2)}) for annualized
              yield, funding burden and margin. Funding burden includes
              nondeposit expense. 100 basis points (bp) = one percentage point.
              Changes use unrounded inputs.
            </p>
            <p>
              Return on assets measures annualized net income relative to
              average assets. Efficiency uses FDIC quarterly adjusted expense /
              adjusted income. Lower values indicate less expense per revenue
              dollar. Noninterest deposits pay no interest. Margin alone cannot
              explain credit losses, taxes or total profitability.
            </p>
            <a href="https://api.fdic.gov/banks/docs/">FDIC BankFind</a> ·{" "}
            <a href="/sources.json">Source checksums</a>
          </details>
          <p>
            National coverage across 31 quarterly snapshots totals 146,968
            insured-bank observations. The selector covers 3 example banks and
            90 cases.
          </p>
          <p>
            Independent portfolio research · FDIC quarterly filings through Q3
            2026 · No institutional affiliation
          </p>
        </footer>
      </main>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
fetch("/brief.json")
  .then((r) => r.json())
  .then((data: Book) => root.render(<App data={data} />))
  .catch(() =>
    root.render(<p>Quarterly filings unavailable. Reload to retry.</p>),
  );
