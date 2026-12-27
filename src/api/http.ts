// Cliente del servidor real (carpeta server/).
// La sesión viaja en una cookie HttpOnly que el JavaScript no puede leer.
import { ApiError, type Account, type AdminView, type Api, type BrokerView, type Rank, type TraderCard } from './types';
export function httpApi(base: string): Api {
  let csrf = '';
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const r = await fetch(base.replace(/\/$/, '') + '/v1' + path, { method, credentials: 'include', headers: { Accept: 'application/json', ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(method !== 'GET' && { 'X-CSRF-Token': csrf, 'Idempotency-Key': crypto.randomUUID() }) }, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => { throw new ApiError('No hay conexión con el servidor.'); });
    csrf = r.headers.get('X-CSRF-Token') || csrf; if (r.status === 204) return undefined as T; const j = await r.json().catch(() => null) as { message?: string } | null; if (!r.ok) throw new ApiError(j?.message || 'El servidor no pudo completar la acción.'); return j as T;
  }
  const post = (p: string, b: unknown = {}) => call<Account>('POST', p, b), e = encodeURIComponent;
  return {
    demo: false,
    me: () => call<Account | null>('GET', '/me'), register: d => post('/auth/register', d), login: d => post('/auth/login', d), guest: async () => { throw new ApiError('El modo invitado solo existe en la demostración.'); },
    logout: () => call('POST', '/auth/logout', {}), requestReset: email => call('POST', '/auth/reset', { email }), updateProfile: d => call('PATCH', '/me', d),
    equip: x => post(`/inventory/${e(x)}/equip`), buyItem: itemId => post('/shop/purchases', { itemId }), buyListing: x => post(`/market/listings/${e(x)}/purchase`), sellItem: (itemId, price) => post('/market/listings', { itemId, price }), cancelListing: x => call('DELETE', `/market/listings/${e(x)}`),
    claimDaily: () => post('/velkarys/daily'), claimMission: x => post(`/missions/${e(x)}/claim`), toggleWatch: s => post(`/watchlist/${e(s)}`),
    orderStock: (symbol, side, qty) => post('/sim/orders', { symbol, side, qty }), openPosition: d => post('/sim/positions', d), editPosition: (x, d) => post(`/sim/positions/${e(x)}/stops`, d), closePosition: x => post(`/sim/positions/${e(x)}/close`), cancelPending: x => call('DELETE', `/sim/orders/pending/${e(x)}`), copyTrader: (x, amount) => post(`/sim/copies/${e(x)}`, { amount }), stopCopy: x => call('DELETE', `/sim/copies/${e(x)}`),
    requestTransfer: (side, amount) => post('/test-usdt/transfers', { side, amount }), startMining: (planId, scenario) => post('/sim/mining', { planId, scenario }), advanceMining: (x, days) => post(`/sim/mining/${e(x)}/advance`, { days }), invest: (productId, amount) => post('/sim/investments', { productId, amount }), advanceInvestment: x => post(`/sim/investments/${e(x)}/advance`),
    demoRole: async () => { throw new ApiError('El rol lo asigna un administrador.'); }, admin: () => call<AdminView>('GET', '/admin'), setModule: (x, on, reason) => call<AdminView>('PATCH', `/admin/modules/${e(x)}`, { on, reason }), blockUser: (x, on, reason) => call<AdminView>('PATCH', `/admin/users/${e(x)}`, { blocked: on, reason }), reviewWithdrawal: (u, x, approve, reason) => call<AdminView>('POST', `/admin/users/${e(u)}/withdrawals/${e(x)}/review`, { approve, reason }),
    traders: () => call<TraderCard[]>('GET', '/traders'), ranking: () => call<Rank[]>('GET', '/ranking'), setTrader: (on, bio, fee) => post('/traders/me', { on, bio, fee }), follow: (x, amount, stop, fee) => post(`/traders/${e(x)}/follow`, { amount, stop, fee }), unfollow: x => call('DELETE', `/traders/${e(x)}/follow`),
    addAlert: (symbol, price) => post('/sim/alerts', { symbol, price }), removeAlert: x => call('DELETE', `/sim/alerts/${e(x)}`), broker: () => call<BrokerView>('GET', '/admin/broker'), brokerOrder: (d, reason) => call<BrokerView>('POST', '/admin/broker/orders', { ...d, reason })
  };
}
