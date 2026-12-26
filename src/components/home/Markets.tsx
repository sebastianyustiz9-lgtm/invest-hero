import { useState } from 'react';
import { ASSETS } from '../../api/catalog';
import { change, price } from '../../api/prices';
import { num, pct, tone } from '../../format';
import { liveStatus } from '../../api/live';
import { useLive, useNow } from '../../state';
import { Spark } from '../Charts';
import { Demo, Tabs } from '../ui';
import { Block } from './Block';
const T = [['cripto', 'Criptomonedas'], ['divisas', 'Divisas'], ['acciones', 'Acciones'], ['metales', 'Metales']] as const, PICK: Record<string, string[]> = { cripto: ['BTC', 'ETH', 'TRX'], divisas: ['EUR/USD', 'USD/CLP', 'USD/MXN'], acciones: ['AAPL', 'NVDA', 'TSLA'], metales: ['XAU/USD', 'XAG/USD', 'XPT/USD'] };
export function Markets() {
  const now = useNow(), [t, setT] = useState<typeof T[number][0]>('cripto'), list = PICK[t].map(s => ASSETS.find(a => a.symbol === s)!), st = liveStatus(t === 'divisas' ? 'frankfurter' : 'binance'); useLive();
  return <Block icon="mercados" title="Mercados financieros" side={<Demo>{st === 'vivo' ? (t === 'divisas' ? 'Referencia diaria' : 'Precios reales') : st === 'guardado' ? 'Precios guardados' : 'Conectando'}</Demo>} className="mkts"><Tabs label="Mercado" list={T} value={t} set={setT} /><ul>{list.map(a => { const c = change(a.symbol, 864e5, now); return <li key={a.symbol}><a href={a.market === 'bolsa' ? '#bolsa' : '#trading'}><i className="tick" aria-hidden="true">{a.name[0]}</i><b>{a.symbol}<small>{a.name}</small></b><span className="num">{Number.isFinite(c) ? num(price(a.symbol, now)) : '…'}</span><span className={'num ' + tone(c)}>{Number.isFinite(c) ? pct(c) : ''}</span><Spark symbol={a.symbol} now={now} /></a></li>; })}</ul></Block>;
}
