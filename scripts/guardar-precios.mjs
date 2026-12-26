// Guarda una foto de precios reales en public/datos/precios.json. La página la usa solo cuando no hay conexión, con su fecha a la vista.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' }), { LIVE, fxSeries, fxQuotes } = await v.ssrLoadModule('/src/api/live.ts');
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }, B = 'https://data-api.binance.vision/api/v3', out = { at: Date.now(), quotes: {}, week: {}, candles: {}, fx: {} }, p = (n, k = 6) => +(+n).toPrecision(k);
const list = LIVE.filter(a => a.live === 'binance'), full = ['BTC', 'ETH', 'XAU/USD', 'AAPL', 'SPY'];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let a = list.shift(); a; a = list.shift()) {
    const k = async (i, n) => (await get(`${B}/klines?symbol=${a.pair}&interval=${i}&limit=${n}`)).map(x => [x[0], ...x.slice(1, 5).map(y => p(y)), Math.round(x[7])]), t = await get(`${B}/ticker/24hr?type=MINI&symbol=${a.pair}`), all = full.includes(a.symbol);
    out.quotes[a.symbol] = [+t.lastPrice, p(t.lastPrice / t.openPrice - 1)]; out.week[a.symbol] = (await k('6h', 28)).map(c => c[4]); out.candles[a.symbol] = { '1D': await k('30m', 48), ...(all && { '1S': await k('4h', 42), '1A': await k('1w', 52) }), '1M': await k('12h', 60) };
  }
}));
const fx = fxSeries(await get(`https://api.frankfurter.dev/v2/rates?base=USD&quotes=${fxQuotes()}&from=${new Date(Date.now() - 366 * 864e5).toISOString().slice(0, 10)}`));
for (const s in fx) { const f = fx[s].map(([t, x]) => [t, p(x)]), n = f.length; out.fx[s] = f.filter((_, i) => i > n - 32 || i % 5 === 0); out.quotes[s] = [f[n - 1][1], p(f[n - 1][1] / f[n - 2][1] - 1)]; out.week[s] = f.slice(-30).map(x => x[1]); }
const miss = LIVE.filter(a => !out.quotes[a.symbol]).map(a => a.symbol); if (miss.length) throw new Error('Sin precio: ' + miss);
writeFileSync('public/datos/precios.json', JSON.stringify(out)); console.log(Object.keys(out.quotes).length, 'mercados guardados', new Date(out.at).toISOString()); await v.close();
