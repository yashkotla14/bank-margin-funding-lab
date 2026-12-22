export interface Peer {
  CERT: number;
  NAME: string;
  ASSET: number;
  LNLSNET: number;
  NIMQ: number;
  ERNAST2: number;
}
export interface Bank extends Peer {
  REPDTE: string;
  ACTEVT: string | null;
  INTINQ: number;
  EINTXQ: number;
  NIMYQ: number;
  ROAQ: number;
  EEFFQ: number;
  IEFFQ: number;
  DEPDOM: number;
  DEPIDOM: number;
  DEPNIDOM: number;
  gap: number;
  peers: Peer[];
}
export interface US {
  REPDTE: string;
  banks: number;
  used: number;
  assets: number;
  nii: number;
  earning: number;
  income: number;
  expense: number;
}
export interface Book {
  banks: Bank[];
  nation: US[];
}
export const margin = (b: Peer) => (400 * b.NIMQ) / b.ERNAST2;
export const yieldRate = (b: Bank) => (400 * b.INTINQ) / b.ERNAST2;
export const cost = (b: Bank) => (400 * b.EINTXQ) / b.ERNAST2;
export const freeShare = (b: Bank) => (100 * b.DEPNIDOM) / b.DEPDOM;
export const usMargin = (n: US) => (400 * n.nii) / n.earning;
export function benchmark(peers: Peer[]) {
  const list = peers.map(margin).sort((a, b) => a - b);
  const mid = Math.floor(list.length / 2);
  return list.length < 5
    ? null
    : (list[mid]! + list[Math.floor((list.length - 1) / 2)]!) / 2;
}
export function bridge(a: Bank, b: Bank) {
  const volume = b.ERNAST2 - a.ERNAST2,
    dy = yieldRate(b) - yieldRate(a),
    dc = cost(b) - cost(a);
  return {
    volume: (volume * margin(a)) / 400,
    yield: (dy * a.ERNAST2) / 400,
    funding: (-dc * a.ERNAST2) / 400,
    interaction: (volume * (dy - dc)) / 400,
  };
}
export function flagged(b: Bank) {
  return Boolean(b.gap || b.ACTEVT);
}
export function stress(b: Bank, shock: number, migrate: number) {
  if (
    !Number.isFinite(shock + migrate) ||
    shock < 0 ||
    shock > 200 ||
    migrate < 0 ||
    migrate > 100
  )
    throw RangeError();
  const moved = (b.DEPNIDOM * migrate) / 100;
  const added = (b.DEPIDOM * shock) / 10000 + (moved * (200 + shock)) / 10000;
  return { moved, added, drag: (10000 * added) / b.ERNAST2 };
}
