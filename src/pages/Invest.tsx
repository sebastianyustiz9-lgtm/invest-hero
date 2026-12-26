import { useState } from 'react';
import { api } from '../api';
import { PRODUCTS, U } from '../api/plans';
import { Line } from '../components/Charts';
import { Closed } from '../components/Closed';
import { Bar, Card, Demo, Dialog, Empty, Field, Head } from '../components/ui';
import { micro, pct, tone, usdt } from '../format';
import { useAccount, useApp } from '../state';
const Risk = ({ n }: { n: number }) => <p className="risk">Riesgo {n} de 5<span aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= n ? 'f' : ''} />)}</span></p>;
export function Invest() {
  const a = useAccount(), { run, busy } = useApp(), [pick, setPick] = useState<string | null>(null), [amt, setAmt] = useState('100'), p = PRODUCTS.find(x => x.id === pick), c = micro(amt), off = a.closedModules.includes('inversiones'), bad = !p || !(c >= p.min);
  return <><Head title="Inversiones" side={<Demo>Simuladas</Demo>}>Productos inventados para entender plazos, comisiones y pérdidas. Ninguno promete una ganancia y no aceptamos dinero real.</Head><Closed id="inversiones" />
    <div className="traders three">{PRODUCTS.map(x => <Card key={x.id} title={x.name}><Risk n={x.risk} /><p>{x.text}</p><dl className="facts"><div><dt>De dónde saldría el resultado</dt><dd>{x.source}</dd></div><div><dt>Plazo</dt><dd>{x.months} meses, sin salida anticipada</dd></div><div><dt>Comisión</dt><dd>{pct(x.fee).replace('+', '').replace(',00', '')} de cada mes con ganancia</dd></div><div><dt>Mínimo</dt><dd>{usdt(x.min)} de prueba</dd></div></dl><button className="btn" disabled={busy || off} onClick={() => setPick(x.id)}>Invertir en simulación</button></Card>)}</div>
    <h2 className="sep">Mis inversiones</h2>{!a.investments.length && <Empty>Aún no tienes inversiones simuladas.</Empty>}
    <div className="two">{a.investments.map(i => { const x = PRODUCTS.find(q => q.id === i.product)!, r = i.value - i.amount; return <Card key={i.id} title={x.name} side={<Demo>{i.closed ? 'Terminada' : 'Activa'}</Demo>}><p>Mes {i.month} de {x.months}</p><Bar v={i.month} max={x.months} label="Avance de la inversión" /><div className="kpis"><p>Pusiste<b>{usdt(i.amount)}</b></p><p>{i.closed ? 'Recibiste' : 'Vale hoy'}<b>{usdt(i.value)}</b></p><p>Resultado<b className={tone(r)}>{usdt(r, true)}</b></p></div>{i.history.length > 1 && <Line points={i.history} />}<p>Comisiones pagadas: {usdt(i.fees)}</p>{!i.closed && <button className="btn small" disabled={busy || off} onClick={() => run(() => api.advanceInvestment(i.id))}>Simular el mes siguiente</button>}</Card>; })}</div>
    {p && <Dialog title={`Invertir en ${p.name}`} close={() => setPick(null)}><form onSubmit={async e => { e.preventDefault(); if (await run(() => api.invest(p.id, c), 'Inversión simulada creada')) setPick(null); }}><Field label="Monto en USDT de prueba" inputMode="decimal" value={amt} onChange={e => setAmt(e.target.value)} hint={`Disponible: ${usdt(a.usdt)}`} /><p>No podrás sacarlo durante {p.months} meses simulados y puedes terminar con menos de lo que pusiste.</p><div className="row"><button className="btn" disabled={busy || bad || c > a.usdt}>{bad ? `Mínimo ${p.min / U} USDT` : c > a.usdt ? 'Te faltan USDT de prueba' : 'Invertir'}</button><button type="button" className="btn ghost" onClick={() => setPick(null)}>Cancelar</button></div></form></Dialog>}</>;
}
