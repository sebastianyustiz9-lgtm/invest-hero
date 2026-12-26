// Minería e inversiones SIMULADAS. No hay máquinas, contratos ni empresas detrás.
import { unit } from './prices';
export const U = 1_000_000;                      // USDT de prueba: enteros con 6 decimales
export type Scenario = 'referencia' | 'favorable' | 'adverso';
/** Supuestos de minería. El ingreso por potencia es una referencia publicada; el resto son hipótesis. */
export const MINING = { hashprice: 21.41, hashpriceDate: '22 de diciembre de 2026', hashpriceSource: 'Hashrate Index', joulesPerTh: 17, kwh: .06, maintenance: .02, fee: .03 };
export const SCENARIOS: Record<Scenario, { name: string; k: number; drift: number; text: string }> = {
  referencia: { name: 'Precio de hoy', k: 1, drift: -.0003, text: 'Parte del ingreso publicado y sube un poco la dificultad cada día.' },
  favorable: { name: 'Favorable', k: 1.5, drift: 0, text: 'Supone que cada unidad de potencia gana una vez y media lo de hoy.' },
  adverso: { name: 'Adverso', k: .8, drift: -.0015, text: 'Supone menos ingreso y una dificultad que sube rápido.' }
};
export interface Plan { id: string; name: string; th: number; days: number; price: number }
export const PLANS: Plan[] = [{ id: 'veta', name: 'Veta', th: 10, days: 90, price: 15 * U }, { id: 'galeria', name: 'Galería', th: 50, days: 180, price: 90 * U }, { id: 'montana', name: 'Montaña', th: 200, days: 365, price: 480 * U }];
export interface DayResult { gross: number; power: number; maintenance: number; fee: number; net: number; stopped: boolean }
/** Un día de minería. Si la electricidad cuesta más que lo minado, el equipo se apaga y ese día no produce. */
export function miningDay(seed: string, th: number, sc: Scenario, day: number): DayResult {
  const s = SCENARIOS[sc], r = (x: number) => Math.round(x * U), g = th / 1000 * MINING.hashprice * s.k * Math.exp(s.drift * day) * (1 + .12 * unit(seed, day)), power = th * MINING.joulesPerTh * 24 / 1000 * MINING.kwh, m = g * MINING.maintenance;
  if (g - power - m <= 0) return { gross: 0, power: 0, maintenance: 0, fee: 0, net: 0, stopped: true };
  const gross = r(g), p = r(power), mm = r(m), left = gross - p - mm, fee = Math.max(0, Math.round(left * MINING.fee)); return { gross, power: p, maintenance: mm, fee, net: Math.max(0, left - fee), stopped: false };
}
export const project = (th: number, days: number, sc: Scenario, seed = 'calculadora') => { const t = { gross: 0, power: 0, maintenance: 0, fee: 0, net: 0, stopped: 0 }; for (let d = 0; d < days; d++) { const x = miningDay(seed, th, sc, d); t.gross += x.gross; t.power += x.power; t.maintenance += x.maintenance; t.fee += x.fee; t.net += x.net; t.stopped += x.stopped ? 1 : 0; } return t; };

export interface Product { id: string; name: string; source: string; risk: 1 | 2 | 3 | 4 | 5; months: number; min: number; mean: number; sd: number; fee: number; text: string }
export const PRODUCTS: Product[] = [
  { id: 'prudente', name: 'Cartera prudente', source: 'Intereses de deuda de corto plazo (inventada)', risk: 2, months: 6, min: 20 * U, mean: .002, sd: .008, fee: .1, text: 'Varía poco. Aun así, puede terminar con menos de lo que pusiste.' },
  { id: 'negocios', name: 'Negocios del reino', source: 'Ventas de cosméticos y comisiones del juego (inventadas)', risk: 4, months: 12, min: 50 * U, mean: .003, sd: .035, fee: .15, text: 'Depende de que el juego venda. Hay meses en rojo.' },
  { id: 'cripto', name: 'Cartera de criptomonedas', source: 'Cambio de precio de activos digitales (inventado)', risk: 5, months: 6, min: 50 * U, mean: .002, sd: .13, fee: .15, text: 'Sube y baja con fuerza. Puedes perder la mayor parte.' }];
/** Resultado de un mes, en proporción del valor. Puede ser negativo. */
export const productMonth = (p: Product, seed: string, m: number) => Math.max(-.95, p.mean + p.sd * (unit(seed, m * 3) + unit(seed, m * 3 + 1) + unit(seed, m * 3 + 2)));
