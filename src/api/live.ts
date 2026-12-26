// PRECIOS REALES, solo lectura. Criptomonedas: datos públicos de Binance. Divisas: referencia diaria de Frankfurter.
// No usa claves ni cuentas y no puede enviar órdenes. En producción estas consultas pasan al servidor.
import type { Candle, Range } from './prices';
import { ApiError, type Asset } from './types';
type Src = NonNullable<Asset['live']>; type Pt = [number, number];
const BIN = 'https://data-api.binance.vision/api/v3', FX = 'https://api.frankfurter.dev/v2/rates', KEY = 'invest-hero-precios';
const B = (symbol: string, pair: string, name: string, sector: string, market: Asset['market'], text: string): Asset => ({ symbol, pair, name, sector, market, base: 1, vol: 0, text, live: 'binance' });
const C = (id: string, name: string, text: string) => B(id, id + 'USDT', name, 'Criptomoneda', 'trading', text);
/** Acciones y fondos: precio de su versión digital en Binance (bStocks), respaldada por acciones. Puede diferir un poco del precio de la bolsa. */
const E = (id: string, name: string, sector: string, text: string) => B(id, id + 'BUSDT', name, sector, 'bolsa', text);
const F = (id: string, name: string, sector = 'Divisa'): Asset => ({ symbol: id, name, sector, market: 'trading', base: 1, vol: 0, text: 'Precio de referencia. Se publica una vez al día.', live: 'frankfurter' });
export const LIVE: Asset[] = [
  C('BTC', 'Bitcoin', 'La primera criptomoneda.'), C('ETH', 'Ethereum', 'Red de contratos inteligentes.'), C('BNB', 'BNB', 'Moneda de BNB Chain.'), C('SOL', 'Solana', 'Red rápida de contratos.'), C('XRP', 'XRP', 'Moneda de XRP Ledger.'), C('TRX', 'TRON', 'Moneda de la red prevista para VELKARYS.'),
  C('ADA', 'Cardano', 'Red de contratos inteligentes.'), C('DOGE', 'Dogecoin', 'Nació como broma. Muy variable.'), C('LTC', 'Litecoin', 'Pagos entre personas.'), C('LINK', 'Chainlink', 'Lleva datos a contratos.'), C('AVAX', 'Avalanche', 'Red de contratos inteligentes.'), C('DOT', 'Polkadot', 'Conecta distintas redes.'),
  C('BCH', 'Bitcoin Cash', 'Variante de Bitcoin para pagos.'), C('ZEC', 'Zcash', 'Pagos con privacidad opcional.'), C('XLM', 'Stellar', 'Red de pagos internacionales.'), C('SUI', 'Sui', 'Red de contratos inteligentes.'), C('NEAR', 'NEAR', 'Red de contratos inteligentes.'), C('AAVE', 'Aave', 'Préstamos entre criptomonedas.'), C('UNI', 'Uniswap', 'Intercambio descentralizado.'), C('HBAR', 'Hedera', 'Red para empresas.'), C('ATOM', 'Cosmos', 'Conecta distintas redes.'), C('ALGO', 'Algorand', 'Red de contratos inteligentes.'), C('ETC', 'Ethereum Classic', 'Red original de Ethereum.'), C('FIL', 'Filecoin', 'Almacenamiento de archivos.'), C('ICP', 'Internet Computer', 'Aplicaciones en cadena.'), C('ARB', 'Arbitrum', 'Red secundaria de Ethereum.'), C('POL', 'Polygon', 'Red secundaria de Ethereum.'), C('SHIB', 'Shiba Inu', 'Moneda meme. Muy variable.'), C('PEPE', 'Pepe', 'Moneda meme. Muy variable.'),
  F('EUR/USD', 'Euro'), F('GBP/USD', 'Libra esterlina'), F('AUD/USD', 'Dólar australiano'), F('NZD/USD', 'Dólar neozelandés'), F('USD/JPY', 'Yen japonés'), F('USD/CHF', 'Franco suizo'), F('USD/CAD', 'Dólar canadiense'), F('EUR/GBP', 'Euro contra libra'), F('EUR/JPY', 'Euro contra yen'), F('GBP/JPY', 'Libra contra yen'),
  F('USD/MXN', 'Peso mexicano'), F('USD/BRL', 'Real brasileño'), F('USD/CLP', 'Peso chileno'), F('USD/COP', 'Peso colombiano'), F('USD/PEN', 'Sol peruano'), F('USD/ARS', 'Peso argentino'), F('USD/UYU', 'Peso uruguayo'), F('USD/BOB', 'Boliviano'), F('USD/PYG', 'Guaraní'), F('USD/DOP', 'Peso dominicano'), F('USD/GTQ', 'Quetzal'), F('USD/CRC', 'Colón costarricense'),
  F('USD/CNY', 'Yuan chino'), F('USD/INR', 'Rupia india'), F('USD/KRW', 'Won surcoreano'), F('USD/SGD', 'Dólar de Singapur'), F('USD/HKD', 'Dólar de Hong Kong'), F('USD/TRY', 'Lira turca'), F('USD/ZAR', 'Rand sudafricano'), F('USD/SEK', 'Corona sueca'), F('USD/NOK', 'Corona noruega'), F('USD/PLN', 'Esloti polaco'),
  E('AAPL', 'Apple', 'Tecnología', 'iPhone, Mac y servicios.'), E('MSFT', 'Microsoft', 'Tecnología', 'Windows, Office y nube.'), E('NVDA', 'NVIDIA', 'Chips', 'Procesadores para gráficos e inteligencia artificial.'), E('AMZN', 'Amazon', 'Comercio', 'Tienda en línea y nube.'), E('GOOGL', 'Alphabet (Google)', 'Tecnología', 'Buscador, YouTube y nube.'), E('META', 'Meta', 'Tecnología', 'Facebook, Instagram y WhatsApp.'), E('TSLA', 'Tesla', 'Automóviles', 'Autos eléctricos y baterías.'), E('NFLX', 'Netflix', 'Entretenimiento', 'Series y películas.'), E('AMD', 'AMD', 'Chips', 'Procesadores.'), E('INTC', 'Intel', 'Chips', 'Procesadores y fábricas.'), E('AVGO', 'Broadcom', 'Chips', 'Chips y programas.'), E('TSM', 'TSMC', 'Chips', 'Fabrica chips para otras empresas.'), E('ASML', 'ASML', 'Chips', 'Máquinas para fabricar chips.'), E('ARM', 'Arm', 'Chips', 'Diseño de procesadores.'), E('MU', 'Micron', 'Chips', 'Memorias.'),
  E('ORCL', 'Oracle', 'Tecnología', 'Bases de datos y nube.'), E('IBM', 'IBM', 'Tecnología', 'Servicios para empresas.'), E('CRM', 'Salesforce', 'Tecnología', 'Programas de ventas.'), E('ADBE', 'Adobe', 'Tecnología', 'Programas de diseño.'), E('DELL', 'Dell', 'Tecnología', 'Computadores y servidores.'), E('PLTR', 'Palantir', 'Tecnología', 'Análisis de datos.'), E('COIN', 'Coinbase', 'Finanzas', 'Compra y venta de criptomonedas.'), E('PYPL', 'PayPal', 'Finanzas', 'Pagos en línea.'), E('JPM', 'JPMorgan', 'Finanzas', 'Banco.'), E('GS', 'Goldman Sachs', 'Finanzas', 'Banco de inversión.'), E('BRKB', 'Berkshire Hathaway', 'Finanzas', 'Seguros e inversiones.'), E('COST', 'Costco', 'Comercio', 'Supermercados mayoristas.'), E('LLY', 'Eli Lilly', 'Salud', 'Medicamentos.'), E('BABA', 'Alibaba', 'Comercio', 'Comercio en línea de China.'),
  E('SPY', 'S&P 500', 'ETF', 'Fondo que sigue a 500 grandes empresas de Estados Unidos.'), E('QQQ', 'Nasdaq 100', 'ETF', 'Fondo que sigue a 100 grandes empresas del Nasdaq.'), E('IWM', 'Russell 2000', 'ETF', 'Fondo de empresas pequeñas de Estados Unidos.'), E('SOXX', 'Semiconductores', 'ETF', 'Fondo de fabricantes de chips.'), E('EWZ', 'Brasil', 'ETF', 'Fondo de empresas de Brasil.'), E('EWJ', 'Japón', 'ETF', 'Fondo de empresas de Japón.'), E('IBIT', 'Fondo de Bitcoin', 'ETF', 'Fondo que guarda Bitcoin.'),
  B('XAU/USD', 'PAXGUSDT', 'Oro', 'Metal', 'trading', 'Una onza de oro, según PAXG, un token respaldado por oro físico.'), F('XAG/USD', 'Plata', 'Metal'), F('XPT/USD', 'Platino', 'Metal'), F('XPD/USD', 'Paladio', 'Metal')
];
const BIN_LIST = LIVE.filter(a => a.live === 'binance'), FX_LIST = LIVE.filter(a => a.live === 'frankfurter'), pairOf = (s: string) => LIVE.find(a => a.symbol === s)!.pair!;
const src = (s: string): Src | undefined => LIVE.find(a => a.symbol === s)?.live;
export const SOURCES: Record<Src, { name: string; url: string; max: number }> = { binance: { name: 'Binance', url: 'https://www.binance.com', max: 45e3 }, frankfurter: { name: 'Frankfurter', url: 'https://frankfurter.dev', max: 3 * 36e5 } };
export type Status = 'cargando' | 'vivo' | 'guardado' | 'sin';
interface Saved { at: number; quotes: Record<string, [number, number]>; week: Record<string, number[]>; candles: Record<string, Partial<Record<Range, number[][]>>>; fx: Record<string, Pt[]> }
const S = { q: {} as Record<string, { p: number; day: number; at: number }>, week: {} as Record<string, number[]>, fx: {} as Record<string, Pt[]>, year: {} as Record<string, Pt[]>, st: { binance: 'cargando', frankfurter: 'cargando' } as Record<Src, Status>, saved: null as Saved | null };
try { S.q = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* sin almacenamiento */ }
const subs = new Set<() => void>(), tell = () => { try { localStorage.setItem(KEY, JSON.stringify(S.q)); } catch { /* igual */ } subs.forEach(f => f()); };
const json = async (u: string) => { const r = await fetch(u, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`); return r.json(); };
export const livePrice = (s: string) => S.q[s]?.p ?? NaN;
export const liveDay = (s: string) => S.q[s]?.day ?? NaN;
export const liveWeek = (s: string) => S.week[s] || [];
export const liveStatus = (k: Src) => S.st[k];
export const savedAt = () => S.saved?.at;
/** ¿El precio es lo bastante nuevo para operar o cerrar? */
export const fresh = (s: string, slack = 1) => { const k = src(s); return !k || S.st[k] === 'vivo' && Date.now() - (S.q[s]?.at || 0) < SOURCES[k].max * slack; };
/** Filas de Frankfurter (1 USD = x) a series por par: A/B = cuántos B vale un A. */
export function fxSeries(rows: { date: string; quote: string; rate: number }[]) {
  const by: Record<string, Record<string, number>> = {}, out: Record<string, Pt[]> = {}; for (const r of rows) if (r.rate > 0) (by[r.date] ??= { USD: 1 })[r.quote] = r.rate; const days = Object.keys(by).sort();
  for (const { symbol } of FX_LIST) { const [a, b] = symbol.split('/'); out[symbol] = days.filter(d => by[d][a] && by[d][b]).map(d => [Date.parse(d + 'T12:00:00Z'), by[d][b] / by[d][a]] as Pt); } return out;
}
export const fxQuotes = (list: string[] = FX_LIST.map(a => a.symbol)) => [...new Set(list.flatMap(s => s.split('/')))].filter(x => x !== 'USD').join();
export const toCandles = (k: (string | number)[][]): Candle[] => k.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[7] }));
async function crypto() { const d: { symbol: string; lastPrice: string; openPrice: string }[] = await json(`${BIN}/ticker/24hr?type=MINI&symbols=${encodeURIComponent(JSON.stringify(BIN_LIST.map(a => a.pair)))}`), by = new Map(d.map(x => [x.symbol, x])), at = Date.now(); for (const a of BIN_LIST) { const x = by.get(a.pair!); if (x && +x.lastPrice > 0) S.q[a.symbol] = { p: +x.lastPrice, day: +x.lastPrice / +x.openPrice - 1, at }; } }
/** Respaldo del servidor: Binance rechaza a Cloudflare. Kraken tiene las criptomonedas, el oro y acciones y ETF en versión digital (xStocks), pero solo unas once con compra y venta bien juntas. Pasa de dólares a USDT para usar la misma unidad que Binance. */
const KRAKEN = 'https://api.kraken.com/0/public/Ticker', ALIAS: Record<string, string> = { BTC: 'XBT', DOGE: 'XDG' };
const KRA_LIST = BIN_LIST.filter(a => a.market === 'trading').map(a => { const b = a.pair!.slice(0, -4); return { symbol: a.symbol, base: ALIAS[b] || b }; });
/** Acciones y ETF que Kraken no tiene: esperan a Binance. */
const NO_KRAKEN = ['COST', 'BABA', 'EWZ', 'EWJ', 'IBIT'], KRA_STOCKS = BIN_LIST.filter(a => a.market === 'bolsa' && !NO_KRAKEN.includes(a.symbol)).map(a => ({ symbol: a.symbol, pair: (a.symbol === 'BRKB' ? 'BRK.B' : a.symbol) + 'xUSD' }));
const WIDE = .01;   // si compra y venta se separan más de 1%, el precio no es confiable y no se usa
let skipUntil = 0;   // si Binance prohíbe el acceso, no se insiste durante 10 minutos
interface Ticker { error?: string[]; result?: Record<string, { a: string[]; b: string[]; o: string }> }
async function krakenStocks(usdt: number) {
  const d: Ticker = await json(`${KRAKEN}?asset_class=tokenized_asset&pair=${KRA_STOCKS.map(x => x.pair).join()}`); if (d.error?.length || !d.result) throw new Error(`Kraken: ${d.error?.join()}`); const at = Date.now();
  for (const { symbol, pair } of KRA_STOCKS) { const x = d.result[pair]; if (!x) continue; const a = +x.a[0], b = +x.b[0], p = (a + b) / 2; if (b > 0 && a >= b && (a - b) / p <= WIDE) S.q[symbol] = { p: p / usdt, day: p / +x.o - 1, at }; }
}
async function kraken() {
  const d: Ticker = await json(`${KRAKEN}?pair=${[...KRA_LIST.map(x => x.base), 'USDT'].map(b => b + 'USD').join()}`); if (d.error?.length || !d.result) throw new Error(`Kraken: ${d.error?.join()}`);
  const row = (b: string) => d.result![b + 'USD'] || d.result![`X${b}ZUSD`] || d.result![b + 'ZUSD'], mid = (b: string) => { const x = row(b); return x ? (+x.a[0] + +x.b[0]) / 2 : NaN; }, usdt = mid('USDT'), at = Date.now(); if (!(usdt > .9 && usdt < 1.1)) throw new Error('Kraken: sin precio de USDT');
  let n = 0; for (const { symbol, base } of KRA_LIST) { const p = mid(base); if (p > 0) { S.q[symbol] = { p: p / usdt, day: p / +row(base).o - 1, at }; n++; } } if (!n) throw new Error('Kraken: respuesta vacía');
  try { await krakenStocks(usdt); } catch (e) { console.error('Sin precios de acciones:', String(e)); }   // si fallan las acciones, las criptomonedas siguen
}
const onServer = () => typeof document === 'undefined';
async function binance() {
  if (!onServer()) return crypto(); let why: unknown = 'en pausa';
  if (Date.now() >= skipUntil) try { return await crypto(); } catch (e) { why = e; if (/\b(403|451)\b/.test(String(e).slice(0, 12))) skipUntil = Date.now() + 6e5; console.error('Sin precios de Binance, se usa Kraken:', String(e)); }
  try { await kraken(); } catch (e) { throw new Error(`Binance: ${why}. ${e}`); }
}
const since = (days: number) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
async function forex() {
  S.fx = fxSeries(await json(`${FX}?base=USD&quotes=${fxQuotes()}&from=${since(45)}`));
  for (const s in S.fx) { const f = S.fx[s], n = f.length; if (n > 1) { S.q[s] = { p: f[n - 1][1], day: f[n - 1][1] / f[n - 2][1] - 1, at: Date.now() }; S.week[s] = f.slice(-30).map(x => x[1]); } }
}
async function fallback(k: Src) {   // sin conexión con la fuente: se muestran precios guardados, con su fecha, y no se puede operar
  if (S.st[k] === 'vivo' && LIVE.some(a => a.live === k && fresh(a.symbol, 2))) return;
  try { S.saved ??= await json('./datos/precios.json') as Saved; for (const a of LIVE) if (a.live === k && S.saved.quotes[a.symbol]) { const [p, day] = S.saved.quotes[a.symbol]; if ((S.q[a.symbol]?.at || 0) < S.saved.at) S.q[a.symbol] = { p, day, at: S.saved.at }; S.week[a.symbol] ??= S.saved.week[a.symbol]; if (k === 'frankfurter') S.fx[a.symbol] ??= S.saved.fx[a.symbol]; } S.st[k] = 'guardado'; } catch { S.st[k] = 'sin'; }
}
const load = (k: Src) => (k === 'binance' ? binance() : forex()).then(() => { S.st[k] = 'vivo'; }).catch(e => { if (onServer()) console.error(`Sin precios de ${SOURCES[k].name}:`, String(e)); return fallback(k); }).then(tell);
let sparks = false;
async function weeks() {   // de a 8, para no saturar un teléfono
  if (sparks || S.st.binance !== 'vivo') return; sparks = true; const q = [...BIN_LIST]; await Promise.all(Array.from({ length: 8 }, async () => { for (let a = q.shift(); a; a = q.shift()) try { S.week[a.symbol] = toCandles(await json(`${BIN}/klines?symbol=${a.pair}&interval=6h&limit=28`)).map(c => c.c); } catch { /* sin mini gráfico */ } })); tell(); }
let timers: ReturnType<typeof setInterval>[] = [];
export function watchLive(f: () => void) {
  subs.add(f); if (subs.size === 1) { void load('binance').then(weeks); if (!fresh('EUR/USD', .5) || !S.fx['EUR/USD']) void load('frankfurter'); timers = [setInterval(() => { if (typeof document === 'undefined' || !document.hidden) void load('binance').then(weeks); }, 6000), setInterval(() => void load('frankfurter'), 36e5)]; }
  return () => { subs.delete(f); if (!subs.size) timers.forEach(clearInterval); };
}
/** Antes de abrir o cerrar se exige un precio reciente. */
export async function ensureFresh(s: string) { const k = src(s); if (!k || fresh(s, .3)) return; await load(k); if (!fresh(s)) throw new ApiError(onServer() && BIN_LIST.some(a => a.symbol === s && a.market === 'bolsa') ? 'No hay un precio reciente y confiable de esta acción. Prueba más tarde o con otra, como AAPL o SPY.' : 'No hay un precio reciente de este mercado. Inténtalo en un momento.'); }
const IV: Record<Range, [string, number]> = { '1D': ['30m', 48], '1S': ['4h', 42], '1M': ['12h', 60], '1A': ['1w', 52] };
export async function liveCandles(s: string, r: Range): Promise<{ data: Candle[]; line: boolean }> {
  if (src(s) === 'frankfurter') { if (r === '1A' && !S.year[s] && S.st.frankfurter === 'vivo') try { S.year[s] = fxSeries(await json(`${FX}?base=USD&quotes=${fxQuotes([s])}&from=${since(366)}`))[s]; } catch { /* se usa lo guardado */ }
    const from = Date.now() - 31 * 864e5, all = r === '1A' ? S.year[s] || S.saved?.fx[s] || S.fx[s] || [] : S.fx[s] || [], d = r === '1A' ? all : all.filter((x, i) => x[0] > from || i > all.length - 20); return { line: true, data: d.map(([t, v]) => ({ t, o: v, h: v, l: v, c: v })) }; }
  try { return { line: false, data: toCandles(await json(`${BIN}/klines?symbol=${pairOf(s)}&interval=${IV[r][0]}&limit=${IV[r][1]}`)) }; } catch { await fallback('binance'); return { line: false, data: (S.saved?.candles[s]?.[r] || []).map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v })) }; }
}
/** Velas para la gráfica de operaciones. Divisas y metales solo tienen un precio por día. */
export const FRAMES = { '1m': '1m', '5m': '5m', '15m': '15m', '1h': '1h', '4h': '4h', '1D': '1d' } as const; export type Frame = keyof typeof FRAMES;
export async function tradeCandles(s: string, f: Frame): Promise<Candle[]> { return src(s) === 'frankfurter' ? (await liveCandles(s, '1A')).data : toCandles(await json(`${BIN}/klines?symbol=${pairOf(s)}&interval=${FRAMES[f]}&limit=500`)); }
export async function depth(s: string): Promise<{ bids: Pt[]; asks: Pt[] }> { const d = await json(`${BIN}/depth?symbol=${pairOf(s)}&limit=7`), n = (x: string[][]) => x.map(([p, q]) => [+p, +q] as Pt); return { bids: n(d.bids), asks: n(d.asks) }; }
/** Para el servidor: actualiza los precios sin tener una página abierta. */
let fxAt = 0; export async function refreshLive() { const jobs = [load('binance')]; if (Date.now() - fxAt > 36e5 || S.st.frankfurter !== 'vivo' && Date.now() - fxAt > 6e4) { fxAt = Date.now(); jobs.push(load('frankfurter')); } await Promise.all(jobs); }
