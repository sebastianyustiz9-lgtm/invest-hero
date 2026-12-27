import { useState } from 'react';
import { positionResult } from '../api/demo';
import type { Position } from '../api/types';
import { usd } from '../format';
import { priceAt } from './marks';
import { Field } from './ui';
const write = (v: number | undefined) => v === undefined ? '' : String(+v.toPrecision(10)).replace('.', ',');
/** Cambia o quita el SL y el TP de una operación abierta. Vacío = quitar. */
export function EditStops({ o, busy, save, cancel }: { o: Position; busy: boolean; save: (sl?: number, tp?: number) => void; cancel: () => void }) {
  const [was] = useState(() => ({ sl: o.stop === undefined ? undefined : priceAt(o, -o.stop), tp: o.take === undefined ? undefined : priceAt(o, o.take) })), [sl, setSl] = useState(write(was.sl)), [tp, setTp] = useState(write(was.tp));
  // Lo que no se toca se envía con su valor exacto, sin redondear.
  const read = (t: string, old?: number) => t.trim() === write(old) ? old : t.trim() ? Number(t.trim().replace(',', '.')) : undefined, S = read(sl, was.sl), T = read(tp, was.tp), bad = [S, T].some(v => v !== undefined && !(v > 0 && v < 1e9));
  const hint = (v: number | undefined, none: string) => v === undefined ? none : v > 0 ? `Si llega ahí: ${usd(positionResult(o, v), true)}` : 'Escribe un precio';
  return <form className="stops" onSubmit={e => { e.preventDefault(); save(S, T); }}><div className="pair"><Field label="Stop Loss (precio)" inputMode="decimal" value={sl} placeholder="Sin SL" onChange={e => setSl(e.target.value)} hint={hint(S, 'Sin SL')} /><Field label="Take Profit (precio)" inputMode="decimal" value={tp} placeholder="Sin TP" onChange={e => setTp(e.target.value)} hint={hint(T, 'Sin TP')} /></div>
    <div className="row"><button className="btn small" disabled={busy || bad}>Guardar</button><button type="button" className="btn ghost small" onClick={() => setSl(write(o.entry))}>SL en la entrada</button><button type="button" className="btn ghost small" onClick={cancel}>Cancelar</button></div></form>;
}
