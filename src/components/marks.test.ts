import { expect, test } from 'vitest';
import { positionResult } from '../api/engine';
import type { ClosedPosition, Position } from '../api/types';
import { barOf, linesOf, marksOf, priceAt } from './marks';
const p: Position = { id: 'a', at: 100, symbol: 'BTC', side: 'alza', amount: 10000, entry: 50000, stop: 5, take: 10, lev: 2 };
test('las líneas caen justo donde el servidor cierra la operación', () => {
  for (const q of [p, { ...p, side: 'baja' as const }, { ...p, lev: undefined }]) { expect(positionResult(q, priceAt(q, -5))).toBe(-500); expect(positionResult(q, priceAt(q, 10))).toBe(1000); }
  const l = linesOf([{ ...p, trail: 3, best: 4 }], () => 120); expect(l.map(x => x.kind)).toEqual(['entrada', 'perdida', 'objetivo', 'perdida']); expect(l[0].text).toBe('Entrada +US$ 1,20'); expect(l[1].v).toBeCloseTo(48750); expect(l[3].v).toBeCloseTo(50250);
});
test('marca entradas y cierres en su vela', () => {
  const c: ClosedPosition = { ...p, id: 'b', at: 50, side: 'baja', exit: 51000, closedAt: 150, result: -400, why: 'Cierre manual' }, m = marksOf([p], [c]); expect(m.map(x => x.at)).toEqual([50, 100, 150]); expect(m[2]).toMatchObject({ exit: true, good: false, v: 51000, text: 'Cierre -US$ 4,00' });
  expect([barOf([60, 120], 50), barOf([60, 120], 119), barOf([60, 120], 500)]).toEqual([-1, 0, 1]);
});
