import { useState } from 'react';
import { api } from '../api';
import { followValue, positionResult } from '../api/demo';
import { price } from '../api/prices';
import { Card, Demo, Dialog, Empty, Field, Head } from '../components/ui';
import { usd } from '../format';
import { useAccount, useLive, useNow } from '../state';
/** Cómo se conectará cada bróker. Hoy solo funciona la cuenta de práctica: los demás se muestran sin pedir ningún dato. */
type Way = 'practica' | 'mt5' | 'ctrader' | 'permiso';
const WAY: Record<Way, string> = { practica: 'Cuenta de práctica', mt5: 'MetaTrader 5', ctrader: 'cTrader', permiso: 'Permiso en su página' };
const LIST: { name: string; way: Way }[] = [
  { name: 'INVEST-HERO', way: 'practica' }, { name: 'Pepperstone', way: 'ctrader' }, { name: 'IC Markets', way: 'ctrader' }, { name: 'FxPro', way: 'ctrader' },
  { name: 'Exness', way: 'mt5' }, { name: 'XM', way: 'mt5' }, { name: 'Admirals', way: 'mt5' }, { name: 'Alpaca', way: 'permiso' }, { name: 'Bybit', way: 'permiso' }, { name: 'OKX', way: 'permiso' }
];
function Connect({ close, user }: { close: () => void; user: string }) {
  const [q, setQ] = useState(''), [pick, setPick] = useState(LIST[0]), [step, setStep] = useState(1), show = LIST.filter(b => (b.name + ' ' + WAY[b.way]).toLowerCase().includes(q.trim().toLowerCase())), mt = pick.way === 'practica' || pick.way === 'mt5';
  return <Dialog title={step === 1 ? 'Abrir una cuenta' : pick.name} close={close}>{step === 1 ? <form className="mtwin" onSubmit={e => { e.preventDefault(); if (show.includes(pick)) setStep(2); }}>
      <Field label="Busca tu bróker" value={q} placeholder="Escribe el nombre de la empresa" onChange={e => setQ(e.target.value)} />
      <div className="firms" role="group" aria-label="Brókers">{show.map(b => <button type="button" key={b.name} aria-pressed={b === pick} onClick={() => setPick(b)}><b>{b.name}</b><span>{WAY[b.way]}</span><em className={b.way === 'practica' ? 'up' : ''}>{b.way === 'practica' ? 'Conectado' : 'En preparación'}</em></button>)}{!show.length && <Empty>Ese bróker todavía no está en la lista.</Empty>}</div>
      <p className="hint">INVEST-HERO no tiene acuerdos con estas empresas.</p>
      <div className="row"><button className="btn" disabled={!show.includes(pick)}>Siguiente</button><button type="button" className="btn ghost" onClick={close}>Cancelar</button></div></form>
    : <div className="mtwin"><p>{WAY[pick.way]}</p>{mt ? <><Field label="Cuenta" value={pick.way === 'practica' ? user : ''} placeholder="Número de tu cuenta" disabled readOnly /><Field label="Clave" value="" placeholder={pick.way === 'practica' ? 'No hace falta' : 'La clave de tu cuenta'} disabled readOnly /><Field label="Servidor" value={pick.way === 'practica' ? 'InvestHero-Practica' : ''} placeholder={`Servidor de ${pick.name}`} disabled readOnly /></> : <p>Irás a la página de {pick.way === 'ctrader' ? 'cTrader' : pick.name}, entrarás ahí y darás permiso para operar. INVEST-HERO no verá tu clave.</p>}
      <p className="note">{pick.way === 'practica' ? 'Esta cuenta ya está conectada. Usa dinero de práctica.' : 'Esta conexión todavía no funciona. No le des a nadie la clave de tu bróker.'}</p>
      <div className="row">{pick.way === 'practica' ? <a className="btn" href="#trading">Operar</a> : <button className="btn" disabled>Conectar</button>}<button type="button" className="btn ghost" onClick={() => setStep(1)}>Atrás</button></div></div>}</Dialog>;
}
export function Broker() {
  useLive(); useNow(5000); const a = useAccount(), [open, setOpen] = useState(false), own = a.positions.filter(p => !p.copy), value = own.reduce((t, p) => t + p.amount + positionResult(p, price(p.symbol)), 0), copies = a.follows.reduce((t, f) => t + followValue(a, f), 0);
  return <><Head title="Mi bróker" side={<button className="btn" onClick={() => setOpen(true)}>Conectar un bróker</button>}>Conecta tu cuenta, opera desde aquí y deja que te copien.</Head>
    <Card title="Cuentas" side={<Demo>Dinero de práctica</Demo>}><div className="acct"><div><i className="dot" /><b>INVEST-HERO</b><small>{a.user.name}, InvestHero-Practica</small></div><dl><div><dt>Disponible</dt><dd>{usd(a.sim)}</dd></div><div><dt>En operaciones</dt><dd>{usd(value)}</dd></div>{!api.demo && <><div><dt>En copias</dt><dd>{usd(copies)}</dd></div><div><dt>Ganado por ser copiado</dt><dd className={a.earned ? 'up' : ''}>{usd(a.earned || 0)}</dd></div></>}</dl><div className="row"><a className="btn small" href="#trading">Operar</a><a className="btn ghost small" href="#copy">Copy trading</a></div></div></Card>
    <h2 className="sep">Cómo funciona</h2><ol className="steps">{[['Conectas tu bróker', 'Hoy funciona la cuenta de práctica. Las cuentas de otros brókers están en preparación.'], ['Operas desde aquí', 'Compras, vendes y cambias SL y TP en la página de Trading.'], ['Te copian', 'Quien te copia repite tus operaciones en su propia cuenta, en proporción a su dinero.'], ['Ganas tu parte', 'Tú eliges el porcentaje. Se cobra solo de las ganancias de quien te copia.']].map(([t, x], i) => <li key={t}><b>{i + 1}</b><div><h3>{t}</h3><p>{x}</p></div></li>)}</ol>
    {open && <Connect user={a.user.name} close={() => setOpen(false)} />}</>;
}
