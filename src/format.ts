export const pct = (n: number) => n.toFixed(2) + "%";
export const money = (n: number) =>
  (n < 0 ? "−" : "") +
  "$" +
  (Math.abs(n) / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 }) +
  "M";
export const billion = (n: number) => "$" + (n / 1e6).toFixed(2) + "B";
export const period = (s: string) =>
  "Q" + Number(s.slice(4, 6)) / 3 + " " + s.slice(0, 4);
export const sign = (v: number) => (v > 0 ? "+" : "") + v.toFixed(2) + " bp";
