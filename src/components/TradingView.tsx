import type { Asset } from '../api/types';
/** Símbolo de TradingView para un mercado nuestro. */
export const tvSymbol = (a: Asset) => a.sector === 'Criptomoneda' || a.symbol === 'XAU/USD' ? `BINANCE:${a.pair}` : a.live === 'frankfurter' ? `${a.sector === 'Metal' ? 'OANDA' : 'FX_IDC'}:${a.symbol.replace('/', '')}` : a.symbol === 'BRKB' ? 'BRK.B' : a.symbol;
/** Gráfica de TradingView en un marco aislado: su código no entra en nuestra página ni ve la sesión. Solo sirve para mirar. */
export function TradingView({ symbol, name }: { symbol: string; name: string }) {
  const small = window.innerWidth < 760, set = { autosize: true, width: '100%', height: '100%', symbol, interval: '60', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, theme: 'dark', style: '1', locale: 'es', allow_symbol_change: true, calendar: false, hide_side_toolbar: small, withdateranges: true, support_host: 'https://www.tradingview.com' };
  return <figure className="tv"><iframe key={symbol} title={`Gráfica de ${name} en TradingView`} src={`https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=es#${encodeURIComponent(JSON.stringify(set))}`} sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms" allowFullScreen referrerPolicy="no-referrer" />
    <figcaption>Gráfica de <a href="https://es.tradingview.com/" target="_blank" rel="noreferrer">TradingView</a>. Solo para mirar: puede ir con retraso y no es el precio de tus operaciones.</figcaption></figure>;
}
