import { useState } from 'react';
import { api } from '../api';
import { MINING as M, PLANS, project, SCENARIOS, type Scenario } from '../api/plans';
import { Bar, Card, Demo, Empty, Head, Table, Tabs } from '../components/ui';
import { num, tone, usdt } from '../format';
import { Closed } from '../components/Closed';
import { useAccount, useApp } from '../state';
const SC = (Object.keys(SCENARIOS) as Scenario[]).map(k => [k, SCENARIOS[k].name] as const);
export function Mining() {
  const a = useAccount(), { run, busy } = useApp(), [sc, setSc] = useState<Scenario>('referencia'), [pid, setPid] = useState('galeria'), p = PLANS.find(x => x.id === pid)!, t = project(p.th, p.days, sc), res = t.net - p.price, off = a.closedModules.includes('mineria');
  return <><Head title="Minería en la nube" side={<Demo>Simulada</Demo>}>Aprende cómo funciona un contrato de minería. No hay máquinas detrás y no se mina ninguna moneda.</Head><Closed id="mineria" />
    <div className="two"><Card title="Calculadora de contrato"><Tabs label="Contrato" list={PLANS.map(x => [x.id, x.name] as const)} value={pid} set={setPid} /><p>{p.th} TH/s de potencia durante {p.days} días. Cuesta {usdt(p.price)} de prueba.</p><Tabs label="Escenario" list={SC} value={sc} set={setSc} /><p>{SCENARIOS[sc].text}</p>
      <ul className="moves sumlist"><li><span>Producción</span><b>{usdt(t.gross)}</b></li><li><span>Electricidad</span><b>{usdt(-t.power)}</b></li><li><span>Mantenimiento</span><b>{usdt(-t.maintenance)}</b></li><li><span>Comisión</span><b>{usdt(-t.fee)}</b></li><li><span>Precio del contrato</span><b>{usdt(-p.price)}</b></li><li className="tot"><span>Resultado estimado</span><b className={tone(res)}>{usdt(res, true)}</b></li></ul>
      {t.stopped > 0 && <p className="note">{t.stopped === p.days ? 'Todos los días' : `${t.stopped} días`} la electricidad cuesta más que lo minado. El equipo se apaga y no produce.</p>}
      <button className="btn" disabled={busy || off || a.usdt < p.price} onClick={() => run(() => api.startMining(pid, sc), 'Contrato simulado creado')}>{a.usdt < p.price ? 'Te faltan USDT de prueba' : `Contratar ${p.name} en simulación`}</button><p>Tienes {usdt(a.usdt)} de prueba. <a href="#finanzas">Agregar más</a></p></Card>
      <Card title="De dónde salen los números"><dl className="facts"><div><dt>Ingreso por potencia</dt><dd>{num(M.hashprice)} dólares diarios por cada 1.000 TH/s. Es el dato publicado por {M.hashpriceSource} el {M.hashpriceDate}.</dd></div><div><dt>Consumo del equipo</dt><dd>{M.joulesPerTh} vatios por TH/s. Supuesto.</dd></div><div><dt>Electricidad</dt><dd>{num(M.kwh, 2)} dólares por kWh. Supuesto.</dd></div><div><dt>Mantenimiento y comisión</dt><dd>{M.maintenance * 100}% de la producción y {M.fee * 100}% de lo que queda. Supuestos.</dd></div><div><dt>Precio de los contratos</dt><dd>Inventado. No es una oferta de ningún proveedor.</dd></div></dl></Card></div>
    <h2 className="sep">Mis contratos</h2>{!a.mining.length && <Empty>Aún no tienes contratos simulados.</Empty>}
    <div className="two">{a.mining.map(m => { const end = m.day >= m.days, r = m.total.net - m.paid; return <Card key={m.id} title={PLANS.find(x => x.id === m.plan)?.name} side={<Demo>{end ? 'Terminado' : SCENARIOS[m.scenario].name}</Demo>}><p>{m.th} TH/s. Día {m.day} de {m.days}{m.stopped > 0 && `, ${m.stopped} sin producir`}.</p><Bar v={m.day} max={m.days} label="Avance del contrato" />
      <div className="kpis"><p>Pagaste<b>{usdt(m.paid)}</b></p><p>Producción neta<b>{usdt(m.total.net)}</b></p><p>Resultado{!end && ' hasta hoy'}<b className={tone(r)}>{usdt(r, true)}</b></p></div>
      {!end && <div className="row"><button className="btn small" disabled={busy || off} onClick={() => run(() => api.advanceMining(m.id, 1))}>Simular 1 día</button><button className="btn ghost small" disabled={busy || off} onClick={() => run(() => api.advanceMining(m.id, 30))}>Simular 30 días</button></div>}
      {m.last.length > 0 && <details><summary>Historial diario</summary><Table heads={['Día', 'Producción', 'Costos', 'Comisión', 'Neto']} empty="" rows={m.last.slice(0, 30).map(d => ({ key: String(d.day), cells: [d.day, d.stopped ? 'Apagado' : usdt(d.gross), usdt(d.power + d.maintenance), usdt(d.fee), usdt(d.net)] }))} /></details>}</Card>; })}</div></>;
}
