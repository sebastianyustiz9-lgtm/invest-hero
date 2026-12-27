import { readLots, showLots } from '../api/lots';
import { num } from '../format';
/** Volumen en lotes con botones de menos y más. */
export function LotInput({ value, set, min, id }: { value: string; set: (v: string) => void; min: number; id?: string }) {
  const n = readLots(value), step = (d: number) => { const v = n || min, s = v + d / 1e9 < .1 ? .01 : v + d / 1e9 < 1 ? .05 : v + d / 1e9 < 10 ? .1 : 1; set(showLots(Math.max(min, Math.round((v + d * s) * 100) / 100))); };
  return <span className="lots"><button type="button" aria-label="Menos lotes" onClick={() => step(-1)}>−</button><input id={id} aria-label="Volumen en lotes" inputMode="decimal" value={value} aria-invalid={!(n >= min)} onChange={e => set(e.target.value)} onBlur={() => { if (n) set(showLots(n)); }} /><button type="button" aria-label="Más lotes" onClick={() => step(1)}>+</button></span>;
}
/** Precio con las dos últimas cifras grandes. */
export function Big({ p }: { p: number }) { const t = num(p); return <b className="bigp">{t.slice(0, -2)}<i>{t.slice(-2)}</i></b>; }
/** Panel de un clic: vender, lotes, comprar. Abre a precio de mercado sin preguntar. */
export function OneClick({ s, p, lots, set, min, off, send }: { s: string; p: number; lots: string; set: (v: string) => void; min: number; off: boolean; send: (side: 'alza' | 'baja') => void }) {
  return <div className="oneclick" role="group" aria-label={`Venta y compra rápida de ${s}`}><button type="button" className="sell" disabled={off} onClick={() => send('baja')}><small>VENTA</small>{p > 0 ? <Big p={p} /> : '…'}</button><LotInput value={lots} set={set} min={min} /><button type="button" className="buy" disabled={off} onClick={() => send('alza')}><small>COMPRA</small>{p > 0 ? <Big p={p} /> : '…'}</button></div>;
}
