// Precios inventados pero coherentes: dependen solo del símbolo y de la hora,
// así el gráfico, la cartera y las órdenes muestran siempre el mismo valor.
import { asset, TRADERS } from './catalog';
import { liveDay, livePrice } from './live';
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const rnd = (seed: number, n: number) => { let x = Math.imul(seed ^ Math.imul(n | 0, 374761393), 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296 * 2 - 1; };
/** Número repetible entre -1 y 1. */
export const unit = (seed: string, n: number) => rnd(hash(seed), n);
const noise = (seed: number, x: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return rnd(seed, i) * (1 - u) + rnd(seed, i + 1) * u; };
const MIN = 60000, WAVES: [number, number][] = [[260 * 1440, 1], [70 * 1440, .55], [16 * 1440, .3], [3 * 1440, .15], [600, .07], [110, .03], [18, .014], [3, .006], [.4, .0025]];
export function curve(symbol: string, vol: number, t: number) { const s = hash(symbol); return Math.exp(vol * WAVES.reduce((a, [p, w], i) => a + w * noise(s + i * 7919, t / (p * MIN)), 0)); }
export function price(symbol: string, t = Date.now()) { const a = asset(symbol); if (!a) throw new Error('Activo desconocido'); if (a.live) return livePrice(symbol); return round(a.base * curve(symbol, a.vol, t), a.base); }
const round = (v: number, base: number) => { const k = base < 10 ? 1e4 : 100; return Math.round(v * k) / k; };
export const change = (symbol: string, ms = 864e5, t = Date.now()) => asset(symbol)?.live ? liveDay(symbol) : price(symbol, t) / price(symbol, t - ms) - 1;
export const RANGES = { '1D': 864e5, '1S': 6048e5, '1M': 2592e6, '1A': 31536e6 } as const;
export type Range = keyof typeof RANGES;
export interface Candle { t: number; o: number; h: number; l: number; c: number; v?: number }
export function candles(symbol: string, range: Range, n = 60, now = Date.now()): Candle[] {
  const step = RANGES[range] / n, end = Math.ceil(now / step) * step;
  return Array.from({ length: n }, (_, i) => { const t = end - (n - i) * step, v = Array.from({ length: 9 }, (_, k) => price(symbol, Math.min(now, t + step * k / 8))); return { t, o: v[0], h: Math.max(...v), l: Math.min(...v), c: v[8] }; });
}
/** Índice del trader: 1 = punto de partida. Puede bajar igual que subir. */
export function traderIndex(id: string, t = Date.now()) { const x = TRADERS.find(q => q.id === id); if (!x) throw new Error('Trader desconocido'); return curve(x.symbol, x.vol, t); }
export function traderStats(id: string, now = Date.now()) {
  const pts = Array.from({ length: 121 }, (_, i) => traderIndex(id, now - (120 - i) * 2592e6 * 3 / 120)); let top = 0, dd = 0; for (const p of pts) { top = Math.max(top, p); dd = Math.min(dd, p / top - 1); }
  const days = pts.slice(1).map((p, i) => p >= pts[i]); return { points: pts.map(p => p / pts[0]), total: pts[120] / pts[0] - 1, month: pts[120] / pts[80] - 1, drawdown: dd, wins: days.filter(Boolean).length / days.length };
}
