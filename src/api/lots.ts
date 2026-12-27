import { asset, classOf } from './catalog';
import { price } from './prices';
import type { Asset, Position } from './types';
/** Lotes al estilo de MetaTrader 5. El servidor sigue guardando el monto; aquí solo se convierte. */
const TEN = ['BNB', 'ZEC', 'BCH', 'SOL', 'AAVE', 'LTC'], THOUSAND = ['LINK', 'UNI', 'AVAX', 'ETC', 'NEAR', 'ICP'], METAL: Record<string, number> = { 'XAU/USD': 100, 'XAG/USD': 5000, 'XPT/USD': 100, 'XPD/USD': 100 };
/** Cuántas unidades trae 1 lote. */
export const contractOf = (a: Asset) => METAL[a.symbol] || (a.symbol.includes('/') ? 100000 : a.market === 'bolsa' || ['BTC', 'ETH'].includes(a.symbol) ? 1 : TEN.includes(a.symbol) ? 10 : THOUSAND.includes(a.symbol) ? 1000 : ['SHIB', 'PEPE'].includes(a.symbol) ? 1e9 : 10000);
export const unitOf = (a: Asset) => METAL[a.symbol] ? 'onzas' : a.symbol.includes('/') ? a.symbol.split('/')[0] : a.market === 'bolsa' ? classOf(a) === 'ETF' ? 'cuota' : 'acción' : a.symbol;
/** Dólares que vale 1 lote con el activo a precio `p`. En USD/CLP la unidad ya es el dólar; en EUR/GBP se usa EUR/USD. */
export function lotUsd(a: Asset, p: number) { const [b, q] = a.symbol.split('/'); return contractOf(a) * (!q || q === 'USD' ? p : b === 'USD' ? 1 : price(`${b}/USD`)); }
/** Margen en centavos para unos lotes. */
export const marginOf = (a: Asset, lots: number, p: number, lev: number) => Math.round(lots * lotUsd(a, p) * 100 / lev);
/** Lote más pequeño que cumple el mínimo de US$ 10. */
export const minLots = (a: Asset, p: number, lev: number) => { let n = Math.max(1, Math.ceil(1000 * lev / (lotUsd(a, p) * 100) * 100 - 1e-9)); while (marginOf(a, n / 100, p, lev) < 1000) n++; return n / 100; };
export const lotsOf = (o: Pick<Position, 'symbol' | 'amount' | 'lev'>, entry: number) => { const a = asset(o.symbol); return a ? o.amount * (o.lev || 1) / 100 / lotUsd(a, entry) : NaN; };
/** Resultado, en % del margen, si el precio llega a `v`. Es lo contrario de `priceAt`. */
export const pctAt = (o: Pick<Position, 'entry' | 'side' | 'lev'>, v: number) => (v / o.entry - 1) * 100 * (o.lev || 1) * (o.side === 'alza' ? 1 : -1);
/** "0,10" a lotes, con dos decimales; NaN si no se entiende. */
export const readLots = (s: string) => /^\d{1,6}([.,]\d{1,2})?$/.test(s.trim()) ? +s.trim().replace(',', '.') || NaN : NaN;
export const showLots = (n: number) => n.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: n < .01 ? 4 : 2, useGrouping: false });
