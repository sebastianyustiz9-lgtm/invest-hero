import { expect, test } from 'vitest';
import { priceAt } from '../components/marks';
import { asset, SHOWN } from './catalog';
import { positionResult } from './engine';
import { contractOf, lotsOf, lotUsd, marginOf, minLots, pctAt, readLots } from './lots';
test('los lotes valen lo mismo que en MetaTrader', () => {
  expect(marginOf(asset('EUR/USD')!, .1, 1.07, 20)).toBe(53500); expect(marginOf(asset('XAU/USD')!, .01, 3600, 1)).toBe(360000); expect(marginOf(asset('USD/CLP')!, 1, 950, 10)).toBe(1_000_000); expect(marginOf(asset('BTC')!, .01, 50000, 2)).toBe(25000);
  // 0,10 lotes de EUR/USD: cada pip (0,0001) vale US$ 1
  expect(positionResult({ side: 'alza', amount: marginOf(asset('EUR/USD')!, .1, 1.07, 20), entry: 1.07, lev: 20 }, 1.0701)).toBe(100);
});
test('ida y vuelta entre lotes y monto, y mínimo de US$ 10', () => {
  for (const s of ['BTC', 'DOGE', 'PEPE', 'EUR/USD', 'USD/JPY', 'AAPL']) { const a = asset(s)!, p = s === 'PEPE' ? .0000038 : s === 'DOGE' ? .05 : 100; for (const lev of [1, 2]) { const m = minLots(a, p, lev); expect(marginOf(a, m, p, lev)).toBeGreaterThanOrEqual(1000); expect(lotsOf({ symbol: s, amount: marginOf(a, m, p, lev), lev }, p)).toBeCloseTo(m, 2); expect(m === .01 || marginOf(a, m - .01, p, lev) < 1000).toBe(true); } }
  for (const a of SHOWN) expect(contractOf(a)).toBeGreaterThan(0); expect(lotUsd(asset('AAPL')!, 344)).toBe(344);
});
test('SL y TP en precio equivalen al porcentaje del servidor', () => { for (const side of ['alza', 'baja'] as const) { const o = { entry: 1.07, side, lev: 20 }; expect(pctAt(o, priceAt(o, -30))).toBeCloseTo(-30); } expect([readLots('0,10'), readLots('1.5')]).toEqual([.1, 1.5]); for (const s of ['0', '', '-1', '0,001', 'x']) expect(readLots(s)).toBeNaN(); });
