import { useEffect, useState } from 'react';
import { asset } from '../api/catalog';
import { depth, liveCandles, liveStatus, savedAt, SOURCES } from '../api/live';
import { price, type Candle, type Range } from '../api/prices';
import { num, when } from '../format';
import { Candles } from './Charts';
import { Empty, Tabs } from './ui';
export const RG: readonly (readonly [Range, string])[] = [['1D', '1 día'], ['1S', '1 semana'], ['1M', '1 mes'], ['1A', '1 año']];
/** Velas reales del activo elegido; se renuevan cada 20 segundos. */
function useCandles(s: string, rg: Range, live: boolean, ready: string) {
  const [d, set] = useState<{ key: string; data: Candle[]; line: boolean } | null>(null), key = s + rg;
  useEffect(() => { if (!live) return; let on = true; const go = () => void liveCandles(s, rg).then(x => { if (on) set({ key, ...x }); }); go(); const t = setInterval(go, 20000); return () => { on = false; clearInterval(t); }; }, [s, rg, live, key, ready]);
  return d?.key === key ? d : null;
}
/** Estado de la fuente de un activo: null si es uno de los inventados de la primera demo. */
export const statusOf = (s: string) => { const l = asset(s)?.live; return l ? liveStatus(l) : null; };
export function Source({ s }: { s: string }) {
  const x = asset(s)!, st = statusOf(s); if (!x.live) return <p className="src inventado">Precio inventado de la primera demo. Solo puedes vender o cerrar.</p>;
  return <p className={'src ' + st} role="status">{st === 'vivo' ? <>{x.live === 'frankfurter' ? 'Referencia diaria real' : 'Precio real en vivo, en USDT'}{x.market === 'bolsa' && ' (versión digital de la acción)'}. Fuente: <a href={SOURCES[x.live].url} target="_blank" rel="noreferrer">{SOURCES[x.live].name}</a></> : st === 'guardado' ? `Precio real guardado (${when(savedAt()!).replace(/\.$/, '')}). Sin conexión en vivo no se puede operar.` : st === 'cargando' ? 'Buscando el precio real…' : 'Sin conexión con el mercado.'}</p>;
}
export function LiveChart({ s, now, lines }: { s: string; now: number; lines: { v: number; text: string }[] }) {
  const x = asset(s)!, st = statusOf(s), daily = x.live === 'frankfurter', [rg, setRg] = useState<Range>('1D'), [ma, setMa] = useState(false), range = daily && rg !== '1A' ? '1M' : rg, k = useCandles(s, range, !!x.live, st || ''), p = price(s, now);
  const data = k?.data.length ? k.data.map((y, i) => i === k.data.length - 1 && st === 'vivo' && !k.line ? { ...y, c: p, h: Math.max(y.h, p), l: Math.min(y.l, p) } : y) : null;
  return <><div className="chartbar"><Tabs label="Periodo" list={daily ? RG.filter(r => r[0] === '1M' || r[0] === '1A') : RG} value={range} set={setRg} /><button type="button" className="btn ghost small" aria-pressed={ma} onClick={() => setMa(!ma)}>Medias móviles</button></div>
    {!x.live || data ? <Candles symbol={s} range={range} now={now} data={data || undefined} line={k?.line} lines={lines} ma={ma} /> : <Empty>{st === 'sin' || st === 'guardado' && k ? 'Este gráfico necesita conexión con el mercado.' : 'Cargando gráfico…'}</Empty>}</>;
}
export function Book({ s }: { s: string }) {
  const [d, set] = useState<Awaited<ReturnType<typeof depth>> | null>(null), [bad, setBad] = useState(false);
  useEffect(() => { let on = true; const go = () => void depth(s).then(x => { if (on) { set(x); setBad(false); } }).catch(() => { if (on) setBad(true); }); set(null); go(); const t = setInterval(go, 4000); return () => { on = false; clearInterval(t); }; }, [s]);
  if (!d) return <Empty>{bad ? 'El libro de órdenes necesita conexión con el mercado.' : 'Cargando…'}</Empty>; const max = Math.max(...d.bids.map(x => x[1]), ...d.asks.map(x => x[1])), side = (l: [number, number][], c: string, h: string) => <div><p className={c}>{h}</p><ul className={'book ' + c}>{l.map(([p, q]) => <li key={p}><i style={{ width: `${q / max * 100}%` }} /><b>{num(p)}</b><span>{q.toLocaleString('es-CL', { maximumSignificantDigits: 4 })}</span></li>)}</ul></div>;
  return <div className="books">{side(d.bids, 'up', 'Quieren comprar')}{side(d.asks, 'down', 'Quieren vender')}</div>;
}
/** Descarga una tabla para abrirla en Excel. */
export function saveCsv(name: string, rows: (string | number)[][]) { const u = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n')], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
