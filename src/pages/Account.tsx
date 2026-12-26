import { useState } from 'react';
import { api } from '../api';
import { SHOWN, HEROES, item, ITEMS } from '../api/catalog';
import { copyValue, followValue, positionResult, today } from '../api/demo';
import { price } from '../api/prices';
import type { Account } from '../api/types';
import { Bar, Card, Demo, Empty, Field, Head, ItemArt, Movements, Vlk } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { pct, tone, usd, usdt, when } from '../format';
import { useAccount, useApp, useNow } from '../state';
export function totals(a: Account, now: number) {
  const stocks = Object.entries(a.holdings).reduce((s, [k, h]) => s + Math.round(price(k, now) * h.qty * 100), 0), cost = Object.values(a.holdings).reduce((s, h) => s + h.cost, 0), pos = a.positions.filter(p => !p.copy).reduce((s, p) => s + p.amount + positionResult(p, price(p.symbol, now)), 0), copies = a.copies.reduce((s, c) => s + copyValue(c), 0) + a.follows.reduce((s, f) => s + followValue(a, f), 0);
  const held = a.pending.reduce((s, p) => s + p.amount + (p.fee || 0), 0); return { stocks, cost, pos, copies, all: a.sim + stocks + pos + copies + held };
}
/** Avisos calculados con el estado actual de la cuenta. */
function notices(a: Account) {
  const out: [string, string][] = []; if (a.rewardDay !== today()) out.push(['Tienes una recompensa diaria sin reclamar', 'velkarys']);
  const m = a.missions.filter(m => m.done >= m.goal && !m.claimed).length; if (m) out.push([m === 1 ? 'Una misión lista para cobrar' : `${m} misiones listas para cobrar`, 'velkarys']);
  const w = a.transfers.filter(t => t.state === 'pendiente').length; if (w) out.push([`Retiros de prueba en revisión: ${w}`, 'finanzas']); if (a.closedModules.length) out.push([`Módulos cerrados por administración: ${a.closedModules.length}`, 'estado']);
  return out;
}
export function Panel() {
  const a = useAccount(), { run, busy } = useApp(), now = useNow(), t = totals(a, now), own = Object.keys(a.items), res = t.all - 1_000_000, nt = notices(a), off = (k: string) => a.closedModules.includes(k);
  return <><Head title={`Hola, ${a.user.name}`} />
    <div className="panel"><section className="card me"><img src={`./img/heroe-${a.user.hero + 1}.webp`} alt="" /><div><h2>{HEROES[a.user.hero][0]}</h2><p>Nivel {a.hero.level}</p><Bar v={a.hero.xp} max={a.hero.next} label="Experiencia" /><small>{a.hero.xp} de {a.hero.next} de experiencia</small><div className="row"><a className="btn small" href="#juego">Ver personaje</a><button className="btn small" disabled>Jugar: pronto</button></div></div></section>
      <Card title="VELKARYS" side={<Demo />}><p className="big"><Vlk n={a.vlk} /></p><p>Moneda virtual del juego.</p><a href="#velkarys">Ver economía</a></Card>
      <Card title="Cartera de práctica" side={<Demo>Simulada</Demo>}><p className="big">{usd(t.all)}</p><p>Resultado desde el inicio: <b className={tone(res)}>{usd(res, true)}</b></p><a href="#billetera">Ver billetera</a></Card>
      <Card title="Avisos">{nt.length ? <ul className="moves">{nt.map(([x, k]) => <li key={x}><a href={'#' + k}>{x}</a></li>)}</ul> : <Empty>Estás al día.</Empty>}</Card>
      <Card title="USDT de prueba" side={<Demo>Simulado</Demo>}><p className="big">{usdt(a.usdt)}</p><p>Para practicar minería e inversiones.</p><a href="#finanzas">Abrir panel financiero</a></Card>
      <Card title="Misiones">{a.missions.map(m => <div className="mission" key={m.id}><span>{m.text}<small>{m.done} de {m.goal}</small></span><button className="btn small" disabled={busy || m.claimed || m.done < m.goal} onClick={() => run(() => api.claimMission(m.id), 'Recompensa recibida')}>{m.claimed ? 'Listo' : <Vlk n={m.prize} sign />}</button></div>)}</Card>
      <Card title="Inventario" side={<a href="#juego">Abrir</a>} className="span2"><div className="mini">{own.slice(0, 6).map(k => <ItemArt key={k} i={item(k)!} />)}</div></Card>
      <Card title="Actividad"><Activity a={a} n={3} /></Card>
      <Card title="Módulos" className="span3 modcard"><div className="mods">{([['marketplace', 'Marketplace', `${ITEMS.length} objetos en la tienda`, 'tienda'], ['inversiones', 'Inversiones', `${a.investments.filter(i => !i.closed).length} activas`, 'inversion'], ['mineria', 'Minería', `${a.mining.filter(m => m.day < m.days).length} contratos activos`, 'mineria'], ['bolsa', 'Bolsa', `${SHOWN.filter(x => x.market === 'bolsa').length} acciones y ETF`, 'bolsa'], ['trading', 'Trading', `${a.positions.length} ${a.positions.length === 1 ? 'operación abierta' : 'operaciones abiertas'}`, 'trading'], ['copy', 'Copy trading', `Sigues a ${a.copies.length + a.follows.length}`, 'copy']] as [string, string, string, IconName][]).map(([k, n, x, i]) => <a key={k} href={'#' + k}><Icon n={i} /><b>{n}</b><small>{off(k === 'marketplace' ? 'tienda' : k) ? 'Cerrado' : x}</small></a>)}</div></Card></div></>;
}
const Activity = ({ a, n }: { a: Account; n: number }) => <ul className="moves">{a.activity.slice(0, n).map((x, i) => <li key={i}><span>{x.text}<small>{when(x.at)}</small></span></li>)}</ul>;
export function Profile() {
  const a = useAccount(), { run, busy } = useApp(), [f, set] = useState({ name: a.user.name, bio: a.user.bio, hero: a.user.hero });
  return <><Head title="Perfil y actividad" /><div className="two"><Card title="Tus datos"><form onSubmit={e => { e.preventDefault(); void run(() => api.updateProfile(f), 'Perfil guardado'); }}><Field label="Nombre de héroe" value={f.name} maxLength={20} onChange={e => set({ ...f, name: e.target.value })} /><Field label="Descripción" value={f.bio} maxLength={160} onChange={e => set({ ...f, bio: e.target.value })} hint="Hasta 160 caracteres." /><fieldset><legend>Personaje</legend><div className="pick">{HEROES.map(([n], i) => <button type="button" key={n} aria-pressed={f.hero === i} onClick={() => set({ ...f, hero: i })}><img src={`./img/heroe-${i + 1}.webp`} alt="" />{n}</button>)}</div></fieldset><button className="btn" disabled={busy}>Guardar</button></form><p>Correo: {a.user.email}</p></Card>
    <div className="stack"><Card title="Seguridad"><p>Rol: {a.role === 'admin' ? 'administrador de prueba' : 'jugador'}. <a href="#admin">Administración</a></p><p>La verificación en dos pasos, las sesiones abiertas y el cambio de contraseña estarán disponibles cuando exista el servidor.</p></Card><Card title="Actividad reciente"><Activity a={a} n={12} /></Card></div></div></>;
}
export function Wallet() {
  const a = useAccount(), now = useNow(), t = totals(a, now), n = Object.values(a.items).reduce((s, x) => s + x, 0), parts: [string, number, string][] = [['Fondos sin usar', a.sim, '#7d92c4'], ['Acciones', t.stocks, '#f0b545'], ['Trading', t.pos, '#5b8fee'], ['Copy trading', t.copies, '#c9d6f5']], simMoves = a.movements.filter(m => m.wallet === 'SIM');
  return <><Head title="Billetera">Cinco espacios separados. No se suman ni se convierten entre sí.</Head>
    <div className="wallets"><Card title="VELKARYS" side={<Demo />} className="gold"><p className="big"><Vlk n={a.vlk} /></p><p>Moneda virtual del juego, sin valor en dinero.</p><a href="#velkarys">Ver movimientos</a></Card>
      <Card title="Dinero real" side={<span className="demo off">No disponible</span>} className="off"><p className="big">Sin activar</p><p>No aceptamos depósitos ni retiros. Requiere autorizaciones y un proveedor regulado.</p></Card>
      <Card title="Acciones y activos" side={<Demo>Simulado</Demo>} className="blue"><p className="big">{usd(t.all)}</p><p>Fondos de práctica, no son dólares reales.</p><a href="#bolsa">Ir a la bolsa</a></Card>
      <Card title="USDT de prueba" side={<Demo>Simulado</Demo>} className="blue"><p className="big">{usdt(a.usdt)}</p><p>Para minería e inversiones simuladas. No es USDT real.</p><a href="#finanzas">Panel financiero</a></Card>
      <Card title="Objetos virtuales" side={<Demo />}><p className="big">{n} {n === 1 ? 'objeto' : 'objetos'}</p><p>Solo se usan dentro del videojuego.</p><a href="#juego">Ver inventario</a></Card></div>
    <div className="two"><Card title="Cómo se reparte tu cartera de práctica"><div className="split" aria-hidden="true">{parts.map(([k, v, c]) => v > 0 && <i key={k} style={{ flexGrow: v, background: c }} />)}</div><ul className="moves">{parts.map(([k, v, c]) => <li key={k}><span><i className="dot" style={{ background: c }} />{k}</span><b>{usd(v)}<small>{pct(v / t.all).replace('+', '')}</small></b></li>)}</ul></Card><Card title="Movimientos de práctica">{simMoves.length ? <Movements list={simMoves} max={7} /> : <Empty>Sin movimientos.</Empty>}</Card></div></>;
}
