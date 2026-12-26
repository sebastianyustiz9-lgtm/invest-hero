// Conexión con un bróker de verdad: Alpaca, SOLO su cuenta de práctica (paper). La dirección está fija a propósito:
// este código no puede enviar órdenes con dinero real. Las claves se leen de secretos.env y nunca llegan al navegador.
import { ApiError, type BrokerView } from '../src/api/types';
const PAPER = 'https://paper-api.alpaca.markets';
type Row = Record<string, string | null>;
export function alpaca(env: Record<string, string | undefined>, testUrl?: string) {
  const id = env.ALPACA_KEY_ID?.trim(), secret = env.ALPACA_SECRET_KEY?.trim(), base = testUrl && /^http:\/\/127\.0\.0\.1:\d+$/.test(testUrl) ? testUrl : PAPER, configured = !!(id && secret);
  async function call<T>(path: string, body?: unknown): Promise<T> {
    const r = await fetch(base + '/v2' + path, { method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(10000), headers: { 'APCA-API-KEY-ID': id!, 'APCA-API-SECRET-KEY': secret!, ...(body !== undefined && { 'Content-Type': 'application/json' }) }, body: body ? JSON.stringify(body) : undefined }).catch(() => { throw new ApiError('Alpaca no responde. Inténtalo más tarde.'); });
    if (r.status === 401 || r.status === 403) throw new ApiError('Alpaca rechazó la solicitud. Revisa que las claves sean de la cuenta de práctica y que haya fondos.'); if (!r.ok) throw new ApiError(`Alpaca no aceptó la solicitud (código ${r.status}).`); return r.json() as Promise<T>;
  }
  const view = async (): Promise<BrokerView> => {
    if (!configured) return { configured }; const [a, c, p, o] = await Promise.all([call<Row>('/account'), call<{ is_open: boolean }>('/clock'), call<Row[]>('/positions'), call<Row[]>('/orders?status=all&limit=20')]);
    return { configured, status: a.status ?? '', cash: a.cash ?? '0', equity: a.equity ?? '0', marketOpen: c.is_open, positions: p.map(x => ({ symbol: x.symbol!, qty: x.qty!, value: x.market_value ?? '0', result: x.unrealized_pl ?? '0' })), orders: o.map(x => ({ id: x.id!, at: x.submitted_at!, symbol: x.symbol!, side: x.side!, qty: x.qty ?? '', state: x.status!, price: x.filled_avg_price })) };
  };
  return { configured, view, async order(d: { symbol: string; side: 'compra' | 'venta'; qty: number }) {
    if (!configured) throw new ApiError('Falta configurar Alpaca en el servidor.'); if (!/^[A-Z.]{1,6}$/.test(d.symbol)) throw new ApiError('Escribe el símbolo de la acción, como AAPL.'); if (!['compra', 'venta'].includes(d.side)) throw new ApiError('Elige compra o venta.'); if (!(d.qty > 0 && d.qty <= 1000)) throw new ApiError('La cantidad va de 0 a 1.000.');
    await call('/orders', { symbol: d.symbol, qty: String(d.qty), side: d.side === 'compra' ? 'buy' : 'sell', type: 'market', time_in_force: 'day' });
  } };
}
