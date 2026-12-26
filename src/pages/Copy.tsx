import { useMemo, useState } from 'react';
import { api } from '../api';
import { TRADERS } from '../api/catalog';
import { copyValue } from '../api/demo';
import { traderStats } from '../api/prices';
import { Line } from '../components/Charts';
import { Card, Demo, Dialog, Empty, Field, Head, Table } from '../components/ui';
import { cents, pct, tone, usd, when } from '../format';
import { RealCopy } from './RealCopy';
import { useAccount, useApp, useNow } from '../state';
export const Copy = () => api.demo ? <Examples /> : <RealCopy />;
/** Demostración del navegador: traders de ejemplo, porque aquí no hay otros usuarios. */
function Examples() {
  const a = useAccount(), { run, busy } = useApp(), now = useNow(5000), hour = Math.floor(now / 36e5), stats = useMemo(() => TRADERS.map(t => ({ t, s: traderStats(t.id, hour * 36e5) })), [hour]), [pick, setPick] = useState<string | null>(null), [amt, setAmt] = useState('500'), c = cents(amt), who = TRADERS.find(t => t.id === pick);
  return <><Head title="Copy trading" side={<Demo>Simulado</Demo>}>Personas y resultados de ejemplo. Copiar a usuarios reales funciona en la versión con servidor. Copiar a alguien también puede hacerte perder: lo que pasó antes no dice qué pasará después.</Head>
    {a.copies.length > 0 && <Card title="A quién copias"><Table heads={['Trader', 'Desde', 'Pusiste', 'Vale hoy', 'Resultado', 'Acción']} empty="" rows={a.copies.map(x => { const v = copyValue(x), r = v - x.amount; return { key: x.traderId, cells: [TRADERS.find(t => t.id === x.traderId)!.name, when(x.since), usd(x.amount), usd(v), <b className={tone(r)}>{usd(r, true)}</b>, <button className="btn ghost small" disabled={busy} onClick={() => run(() => api.stopCopy(x.traderId), 'Dejaste de copiar')}>Dejar de copiar</button>] }; })} /></Card>}
    <div className="traders">{stats.map(({ t, s }) => { const on = a.copies.some(x => x.traderId === t.id); return <Card key={t.id} className={on ? 'on' : ''}><div className="trader"><span className="crest" aria-hidden="true">{t.name.split(' ').map(w => w[0]).join('')}</span><div><h2>{t.name}</h2><p>{t.style}</p></div><p className="risk">Riesgo {t.risk} de 5<span aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= t.risk ? 'f' : ''} />)}</span></p></div><p>{t.text}</p><Line points={s.points} /><dl className="tstats"><div><dt>90 días</dt><dd className={tone(s.total)}>{pct(s.total)}</dd></div><div><dt>30 días</dt><dd className={tone(s.month)}>{pct(s.month)}</dd></div><div><dt>Peor caída</dt><dd className="down">{pct(s.drawdown)}</dd></div><div><dt>Periodos en alza</dt><dd>{Math.round(s.wins * 100)}%</dd></div></dl><button className="btn" disabled={on || busy} onClick={() => setPick(t.id)}>{on ? 'Ya lo copias' : 'Copiar en simulación'}</button></Card>; })}</div>
    <Card title="Historial de estrategias copiadas">{a.copyLog.length ? <ul className="moves">{a.copyLog.slice(0, 20).map((l, i) => <li key={i}><span>{l.text}<small>{when(l.at)}</small></span>{l.result !== undefined && <b className={tone(l.result)}>{usd(l.result, true)}</b>}</li>)}</ul> : <Empty>Cuando copies a alguien, verás aquí cuándo empezaste, cuándo paraste y el resultado.</Empty>}</Card>
    {who && <Dialog title={`Copiar a ${who.name}`} close={() => setPick(null)}><form onSubmit={async e => { e.preventDefault(); if (await run(() => api.copyTrader(who.id, c), `Copias a ${who.name} en simulación`)) setPick(null); }}><Field label="Monto de práctica (US$)" inputMode="decimal" value={amt} onChange={e => setAmt(e.target.value)} hint={`Disponible: ${usd(a.sim)}`} /><p>En los últimos 90 días su peor caída simulada fue de {pct(stats.find(x => x.t.id === who.id)!.s.drawdown)}. Podrías perder eso o más.</p><div className="row"><button className="btn" disabled={busy || !(c >= 1000) || c > a.sim}>Copiar</button><button type="button" className="btn ghost" onClick={() => setPick(null)}>Cancelar</button></div></form></Dialog>}</>;
}
