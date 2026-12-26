import { useState } from 'react';
import { TradingView } from '../components/TradingView';
import { Card, Demo, Head, Tabs } from '../components/ui';
/** Mercados que se pueden mirar en TradingView. No se opera con estos precios. */
const LIST = {
  'Divisas': [['FX_IDC:EURUSD', 'Euro / dólar'], ['FX_IDC:GBPUSD', 'Libra / dólar'], ['FX_IDC:USDJPY', 'Dólar / yen'], ['FX_IDC:USDCLP', 'Dólar / peso chileno'], ['FX_IDC:USDMXN', 'Dólar / peso mexicano'], ['FX_IDC:USDBRL', 'Dólar / real'], ['FX_IDC:USDCOP', 'Dólar / peso colombiano'], ['FX_IDC:EURGBP', 'Euro / libra']],
  'Índices': [['FOREXCOM:SPXUSD', 'S&P 500'], ['FOREXCOM:NSXUSD', 'Nasdaq 100'], ['FOREXCOM:DJI', 'Dow Jones'], ['OANDA:DE30EUR', 'Alemania 40'], ['OANDA:UK100GBP', 'Reino Unido 100'], ['OANDA:JP225USD', 'Japón 225']],
  'Energía y materias primas': [['OANDA:WTICOUSD', 'Petróleo WTI'], ['OANDA:BCOUSD', 'Petróleo Brent'], ['OANDA:NATGASUSD', 'Gas natural'], ['OANDA:XCUUSD', 'Cobre'], ['OANDA:CORNUSD', 'Maíz'], ['OANDA:WHEATUSD', 'Trigo']],
  'Metales': [['OANDA:XAUUSD', 'Oro'], ['OANDA:XAGUSD', 'Plata'], ['OANDA:XPTUSD', 'Platino'], ['OANDA:XPDUSD', 'Paladio']],
  'Acciones y ETF': [['NASDAQ:AAPL', 'Apple'], ['NASDAQ:TSLA', 'Tesla'], ['NASDAQ:NVDA', 'NVIDIA'], ['NASDAQ:AMZN', 'Amazon'], ['NASDAQ:MSFT', 'Microsoft'], ['AMEX:SPY', 'ETF S&P 500'], ['NASDAQ:QQQ', 'ETF Nasdaq 100']],
  'Criptomonedas': [['BINANCE:BTCUSDT', 'Bitcoin'], ['BINANCE:ETHUSDT', 'Ethereum'], ['BINANCE:SOLUSDT', 'Solana'], ['BINANCE:XRPUSDT', 'XRP'], ['BINANCE:TRXUSDT', 'TRON'], ['BINANCE:DOGEUSDT', 'Dogecoin']]
} as const;
type Group = keyof typeof LIST; const GROUPS = Object.keys(LIST) as Group[];
export function FullMarket() {
  const [g, setG] = useState<Group>('Divisas'), [s, setS] = useState<string>(LIST.Divisas[0][0]), name = LIST[g].find(x => x[0] === s)?.[1] ?? s;
  return <><Head title="Mercado completo" side={<Demo>Solo para mirar</Demo>}>Divisas, índices, petróleo, acciones y más. Para buscar otro mercado, toca el nombre que aparece arriba a la izquierda de la gráfica. <a href="#trading">Ir a practicar en Trading</a></Head>
    <Tabs label="Tipo de mercado" list={GROUPS.map(x => [x, x] as const)} value={g} set={v => { setG(v); setS(LIST[v][0][0]); }} />
    <Card className="full"><Tabs label={g} list={LIST[g].map(x => [x[0] as string, x[1] as string] as const)} value={s} set={setS} /><TradingView symbol={s} name={name} /></Card></>;
}
