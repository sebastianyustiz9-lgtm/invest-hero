import type { ClosedPosition, Position } from '../api/types';
import { usd } from '../format';
export interface Line { id: string; v: number; text: string; kind: 'entrada' | 'perdida' | 'objetivo' | 'orden' }
export interface Mark { at: number; v: number; text: string; up: boolean; good: boolean; exit: boolean }
/** Precio en el que una operación llega a un resultado (en % de lo puesto). */
export const priceAt = (p: Pick<Position, 'entry' | 'side' | 'lev'>, r: number) => p.entry * (1 + (p.side === 'alza' ? 1 : -1) * r / 100 / (p.lev || 1));
/** Líneas de las operaciones abiertas: entrada con su resultado, límite de pérdida, objetivo y stop móvil. */
export const linesOf = (l: Position[], result: (p: Position) => number): Line[] => l.flatMap((p, i) => {
  const n = l.length > 1 ? ` ${i + 1}` : '', out: Line[] = [{ id: p.id, v: p.entry, text: `Entrada${n} ${usd(result(p), true)}`, kind: 'entrada' }], add = (k: string, r: number, text: string, kind: Line['kind']) => { const v = priceAt(p, r); if (v > 0) out.push({ id: p.id + k, v, text: text + n, kind }); };
  if (p.stop !== undefined) add('s', -p.stop, 'SL', p.stop > 0 ? 'perdida' : 'objetivo'); if (p.take !== undefined) add('t', p.take, 'TP', 'objetivo'); if (p.trail) add('m', (p.best || 0) - p.trail, 'Stop móvil', 'perdida'); return out;
});
/** Flechas donde se entró y puntos donde se cerró, en orden de tiempo. */
export const marksOf = (open: Position[], closed: ClosedPosition[]): Mark[] => [
  ...[...open, ...closed].map(p => ({ at: p.at, v: p.entry, text: 'Entrada', up: p.side === 'alza', good: p.side === 'alza', exit: false })),
  ...closed.map(p => ({ at: p.closedAt, v: p.exit, text: `Cierre ${usd(p.result, true)}`, up: p.side !== 'alza', good: p.result >= 0, exit: true }))].sort((a, b) => a.at - b.at);
/** La vela donde cae un momento: la última que empezó antes. -1 si es anterior al gráfico. */
export const barOf = (times: number[], at: number) => { let i = times.length - 1; while (i >= 0 && times[i] > at) i--; return i; };
