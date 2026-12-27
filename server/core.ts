// Núcleo de la API /v1. No depende de dónde se ejecute: lo usan app.ts (Node) y nube.ts (Cloudflare). Todo sigue siendo de práctica.
import headers from './cabeceras.json';
import { allow, engine, follow, mirror, newAccount, okMail, okName, setTrader, trade, traderCard, unfollow, type Db } from '../src/api/engine';
import { ensureFresh, refreshLive } from '../src/api/live';
import { ApiError, type Account, type Api } from '../src/api/types';
import { alpaca } from './alpaca';
import { checkPass, hashPass, limiter, mark, token } from './auth';
import type { DbApi } from './base';
export interface Req { method: string; path: string; headers: Record<string, string | string[] | undefined>; ip: string; /** Lee el mensaje; falla si pasa del máximo. */ body(max: number): Promise<string> }
export interface Reply { status: number; headers: Record<string, string>; body?: string }
type Res = { statusCode: number; setHeader(k: string, v: string): void };
class Http extends ApiError { constructor(readonly code: number, m: string) { super(m); } }
type Body = Record<string, unknown>; type Who = { id: string; csrf: string; hash: string };
const DAY = 864e5, SESSION = 14 * DAY;
const str = (b: Body, k: string, max = 200) => { const v = b[k]; if (typeof v !== 'string' || v.length > max) throw new Http(400, 'Faltan datos o no son válidos.'); return v; }, num = (b: Body, k: string) => { const v = b[k]; if (typeof v !== 'number' || !Number.isFinite(v)) throw new Http(400, 'Escribe un número válido.'); return v; }, opt = (b: Body, k: string) => b[k] === undefined || b[k] === null ? undefined : num(b, k), bool = (b: Body, k: string) => { if (typeof b[k] !== 'boolean') throw new Http(400, 'Faltan datos o no son válidos.'); return b[k] as boolean; };
type Route = [string, RegExp, (api: Api, p: string[], b: Body) => Promise<unknown>];
const R = (m: string, path: string, f: Route[2]): Route => [m, new RegExp('^' + path.replace(/:x/g, '([^/]+)') + '$'), f];
const ROUTES: Route[] = [
  R('PATCH', '/me', (a, _, b) => a.updateProfile({ name: str(b, 'name'), bio: str(b, 'bio'), hero: num(b, 'hero') })), R('POST', '/inventory/:x/equip', (a, p) => a.equip(p[0])), R('POST', '/shop/purchases', (a, _, b) => a.buyItem(str(b, 'itemId'))), R('POST', '/market/listings', (a, _, b) => a.sellItem(str(b, 'itemId'), num(b, 'price'))), R('DELETE', '/market/listings/:x', (a, p) => a.cancelListing(p[0])),
  R('POST', '/velkarys/daily', a => a.claimDaily()), R('POST', '/missions/:x/claim', (a, p) => a.claimMission(p[0])), R('POST', '/watchlist/:x', (a, p) => a.toggleWatch(p[0])),
  R('POST', '/sim/orders', (a, _, b) => { const s = str(b, 'side'); if (s !== 'compra' && s !== 'venta') throw new Http(400, 'Elige compra o venta.'); return a.orderStock(str(b, 'symbol'), s, num(b, 'qty')); }),
  R('POST', '/sim/positions', (a, _, b) => a.openPosition({ symbol: str(b, 'symbol'), side: str(b, 'side') as 'alza', amount: num(b, 'amount'), limit: opt(b, 'limit'), trigger: b.trigger === undefined ? undefined : str(b, 'trigger') as 'stop', stop: opt(b, 'stop'), take: opt(b, 'take'), lev: opt(b, 'lev'), trail: opt(b, 'trail') })),
  R('POST', '/sim/positions/:x/stops', (a, p, b) => a.editPosition(p[0], { sl: opt(b, 'sl'), tp: opt(b, 'tp') })), R('POST', '/sim/positions/:x/close', (a, p) => a.closePosition(p[0])), R('DELETE', '/sim/orders/pending/:x', (a, p) => a.cancelPending(p[0])), R('POST', '/sim/alerts', (a, _, b) => a.addAlert(str(b, 'symbol'), num(b, 'price'))), R('DELETE', '/sim/alerts/:x', (a, p) => a.removeAlert(p[0])),
  R('DELETE', '/sim/copies/:x', (a, p) => a.stopCopy(p[0])), R('POST', '/test-usdt/transfers', (a, _, b) => { const s = str(b, 'side'); if (s !== 'deposito' && s !== 'retiro') throw new Http(400, 'Elige depósito o retiro.'); return a.requestTransfer(s, num(b, 'amount')); }),
  R('POST', '/sim/mining', (a, _, b) => a.startMining(str(b, 'planId'), str(b, 'scenario') as 'referencia')), R('POST', '/sim/mining/:x/advance', (a, p, b) => a.advanceMining(p[0], num(b, 'days'))), R('POST', '/sim/investments', (a, _, b) => a.invest(str(b, 'productId'), num(b, 'amount'))), R('POST', '/sim/investments/:x/advance', (a, p) => a.advanceInvestment(p[0]))
];
const ADMIN: Route[] = [R('GET', '/admin', a => a.admin()), R('PATCH', '/admin/modules/:x', (a, p, b) => a.setModule(p[0], bool(b, 'on'), str(b, 'reason'))), R('PATCH', '/admin/users/:x', (a, p, b) => a.blockUser(p[0], bool(b, 'blocked'), str(b, 'reason'))), R('POST', '/admin/users/:x/withdrawals/:x/review', (a, p, b) => a.reviewWithdrawal(p[0], p[1], bool(b, 'approve'), str(b, 'reason')))];
export interface CoreOptions { db: DbApi; https?: boolean; env?: Record<string, string | undefined>; alpacaTest?: string }
export function createCore({ db, https = false, env = {}, alpacaTest }: CoreOptions) {
  const tries = db.limit('clave', 10, 15 * 60e3), byIp = db.limit('ip', 50, 15 * 60e3), signups = db.limit('alta', 20, 36e5), writes = limiter(120, 60e3), broker = alpaca(env, alpacaTest), done = new Map<string, { at: number; sign: string; job: Promise<{ code: number; data: unknown }> }>(), COOKIE = https ? '__Host-ih' : 'ih';
  let rank = { at: 0, list: [] as ReturnType<DbApi['ranking']> };   // calcularlo lee todas las cuentas
  const whoIs = (q: Req): Who | null => { const c = String(q.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '=')); if (!c) return null; const hash = mark(c.slice(COOKIE.length + 1)), s = db.session(hash); return s ? { id: s.cuenta, csrf: s.csrf, hash } : null; };
  const readBody = async (q: Req): Promise<Body> => { const t = await q.body(16384).catch(() => { throw new Http(413, 'El mensaje es demasiado grande.'); }); if (!t) return {}; if (!String(q.headers['content-type']).startsWith('application/json')) throw new Http(415, 'Formato no admitido.'); try { const v = JSON.parse(t); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch { /* abajo */ } throw new Http(400, 'El mensaje no se entiende.'); };
  const cookie = (v: string, age: number) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${https ? '; Secure' : ''}`;
  function enter(res: Res, id: string) { const t = token(), csrf = token(); db.addSession(mark(t), id, csrf, Date.now() + SESSION); res.setHeader('Set-Cookie', cookie(t, SESSION / 1000)); res.setHeader('X-CSRF-Token', csrf); return engine(db.store(id)).me(); }
  async function auth(path: string, q: Req, res: Res, who: Who | null) {
    const ip = q.ip, b = await readBody(q);
    if (path === '/auth/logout') { if (who) db.endSession(who.hash); res.setHeader('Set-Cookie', cookie('', 0)); return undefined; }
    if (path === '/auth/reset') throw new Http(501, 'La recuperación por correo todavía no está activada. Escribe a soporte.');
    const email = str(b, 'email').trim().toLowerCase(), pass = str(b, 'password', 200);
    if (path === '/auth/register') {
      const name = str(b, 'name').trim(); if (!okName(name)) throw new Http(400, 'El nombre lleva de 3 a 20 letras o números.'); if (!okMail(email)) throw new Http(400, 'Revisa el correo.'); if (pass.length < 8) throw new Http(400, 'La contraseña necesita al menos 8 caracteres.'); if (!signups.hit(ip)) throw new Http(429, 'Se crearon muchas cuentas desde esta conexión. Espera una hora.');
      const h = await hashPass(pass); if (db.credentials(email)) throw new Http(409, 'Ya existe una cuenta con ese correo.'); const a = newAccount(name, email, false); db.create(a, h); if (who) db.endSession(who.hash); return enter(res, a.user.id);
    }
    if (path === '/auth/login') { const k = ip + email; if (!byIp.hit(ip) || !tries.hit(k)) throw new Http(429, 'Demasiados intentos. Espera 15 minutos.'); const c = db.credentials(email); if (!await checkPass(pass, c?.clave)) throw new Http(401, 'El correo o la contraseña no coinciden.'); tries.clear(k); if (who) db.endSession(who.hash); return enter(res, c!.id); }
    throw new Http(404, 'No existe.');
  }
  async function brokerCall(who: Who, method: string, b: Body) {
    const me = await engine(db.store(who.id)).me(); if (me?.role !== 'admin' || me.blocked) throw new Http(403, 'Necesitas permiso de administrador.'); if (method === 'GET') return broker.view();
    const d = { symbol: str(b, 'symbol').trim().toUpperCase(), side: str(b, 'side') as 'compra', qty: num(b, 'qty') }, reason = str(b, 'reason').trim(); if (reason.length < 5) throw new Http(400, 'Escribe el motivo (mínimo 5 letras).'); await broker.order(d);
    db.audit({ id: crypto.randomUUID(), at: Date.now(), who: me.user.name, action: `Envió a la cuenta de práctica de Alpaca: ${d.side} de ${d.qty} ${d.symbol}`, reason }); return broker.view();
  }
  /** Cambio que involucra a otras cuentas. Se guarda completo o no se guarda. */
  const change = (who: string, others: string[], module: Parameters<typeof allow>[2], f: (me: Account, get: (x: string) => Account | undefined, d: Db) => void) => { const s = db.store(who, others), d = structuredClone(s.load()), get = (x: string) => d.accounts.find(a => a.user.id === x), me = get(who); if (!me) throw new Http(401, 'Tu sesión terminó. Entra de nuevo.'); allow(d, me, module); f(me, get, d); s.save(d); };
  /** Pone al día a una persona que copia a otras. Se guarda junto con sus traders, porque pueden cobrar su parte. */
  const sync = (x: string) => { const s = db.store(x, db.account(x)?.follows.map(f => f.trader)), d = structuredClone(s.load()), get = (y: string) => d.accounts.find(z => z.user.id === y), a = get(x); if (a && !a.blocked && a.follows.length && mirror(a, get, d.closed.includes('copy'))) s.save(d); };
  const syncAll = (ids: string[]) => { for (const x of ids) try { sync(x); } catch (e) { console.error('No se pudo actualizar una copia:', e); } };
  async function social(who: Who, method: string, path: string, b: Body) {
    if (path === '/traders' && method === 'GET') return db.publics().map(({ a, n }) => traderCard(a, n)).sort((x, y) => y.total - x.total);
    if (path === '/traders/me' && method === 'POST') { const on = bool(b, 'on'), bio = str(b, 'bio'), fee = opt(b, 'fee'); change(who.id, [], on ? 'copy' : undefined, a => setTrader(a, on, bio, fee)); if (!on) syncAll(db.followers(who.id)); return true; }
    const f = /^\/traders\/([\w-]+)\/follow$/.exec(path); if (f && method === 'POST') { const amount = num(b, 'amount'), stop = opt(b, 'stop'), fee = opt(b, 'fee'); change(who.id, [f[1]], 'copy', (a, get) => follow(a, get(f[1]), amount, stop, fee)); return true; }
    if (f && method === 'DELETE') { for (const s of new Set(db.account(who.id)?.positions.filter(p => p.copy?.trader === f[1]).map(p => p.symbol))) await ensureFresh(s); change(who.id, [f[1]], undefined, (a, get) => unfollow(a, f[1], undefined, get(f[1]))); return true; }
    const o = /^\/market\/listings\/([\w-]+)\/purchase$/.exec(path); if (o && method === 'POST') { const seller = db.seller(o[1]); if (!seller || seller === who.id) throw new Http(409, 'Esa oferta ya no está disponible.'); change(who.id, [seller], 'tienda', (a, get) => trade(a, get(seller)!, o[1])); return true; }
    return false;
  }
  /** Agrega las ofertas de los demás jugadores a lo que ve cada uno. */
  const shown = (x: unknown) => { const a = x as Account | null; return a && typeof a === 'object' && 'user' in a && 'listings' in a ? { ...a, listings: [...a.listings, ...db.offers(a.user.id)] } : x; };
  async function api(q: Req, res: Res, path: string) {
    const method = q.method || 'GET', who = whoIs(q), write = method !== 'GET'; if (who) res.setHeader('X-CSRF-Token', who.csrf); if (path === '/health') return { ok: true }; if (path === '/ranking' && !write) { if (Date.now() - rank.at > 15000) rank = { at: Date.now(), list: db.ranking() }; return rank.list; }
    if (write) { const o = q.headers.origin; if (o && o !== `${https ? 'https' : 'http'}://${q.headers.host}` || q.headers['sec-fetch-site'] === 'cross-site') throw new Http(403, 'Solicitud de otro sitio rechazada.'); if (!writes.hit(who?.id || q.ip)) throw new Http(429, 'Vas muy rápido. Espera un momento.'); }
    if (path.startsWith('/auth/') && method === 'POST') return shown(await auth(path, q, res, who)); if (path === '/me' && !write) return who ? shown(await engine(db.store(who.id)).me()) : null; if (!who) throw new Http(401, 'Tu sesión terminó. Entra de nuevo.');
    if (write && q.headers['x-csrf-token'] !== who.csrf) throw new Http(403, 'La página quedó desactualizada. Recárgala.'); const b = write ? await readBody(q) : {}, admin = path.startsWith('/admin');
    const job = async () => {
      if (path === '/admin/broker' && !write || path === '/admin/broker/orders' && method === 'POST') return brokerCall(who, method, b);
      if (!admin) { const r = await social(who, method, path, b); if (r) return r === true ? shown(await engine(db.store(who.id)).me()) : r; }
      for (const [m, re, f] of admin ? ADMIN : ROUTES) { const x = m === method && re.exec(path); if (x) { let p: string[]; try { p = x.slice(1).map(decodeURIComponent); } catch { throw new Http(400, 'Dirección no válida.'); } const out = shown(await f(engine(db.store(who.id, admin)), p, b)); if (path.startsWith('/sim/positions')) syncAll(db.followers(who.id)); return out; } } throw new Http(404, 'No existe.');
    };
    const key = String(q.headers['idempotency-key'] || ''); if (!write || !key) return job(); if (key.length > 80) throw new Http(400, 'Llave no válida.');   // la misma petición repetida no se ejecuta dos veces
    const now = Date.now(); for (const [k, v] of done) { if (now - v.at < 6e5) break; done.delete(k); } const full = who.id + key, sign = method + path + JSON.stringify(b), old = done.get(full); if (old && old.sign !== sign) throw new Http(409, 'Esa llave ya se usó en otra operación.');
    const run = old?.job ?? job().then(data => ({ code: 200, data }), e => { if (e instanceof ApiError) return { code: e instanceof Http ? e.code : 422, data: { message: e.message } }; done.delete(full); throw e; }); if (!old) done.set(full, { at: now, sign, job: run }); const r = await run; res.statusCode = r.code; return r.data;
  }
  /** Atiende una petición a /v1. */
  async function handle(q: Req): Promise<Reply> {
    const out: Reply = { status: 200, headers: { ...headers, ...(https && { 'Strict-Transport-Security': 'max-age=31536000' }), 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' } }, res: Res = { get statusCode() { return out.status; }, set statusCode(n) { out.status = n; }, setHeader: (k, v) => { out.headers[k] = v; } };
    try { const data = await api(q, res, q.path.slice(3)); if (data === undefined) out.status = 204; else out.body = JSON.stringify(data); }
    catch (e) { const known = e instanceof ApiError; if (!known) console.error('Error interno:', e); out.status = e instanceof Http ? e.code : known ? 422 : 500; out.body = JSON.stringify({ message: known ? e.message : 'El servidor no pudo completar la acción.' }); }
    return out;
  }
  /** Revisa órdenes, límites y alertas de todos, aunque nadie tenga la página abierta. */
  let busy = false; const tick = async () => { if (busy) return; busy = true; try { const ids = db.active(); if (ids.length) { await refreshLive(); for (const id of ids) try { await engine(db.store(id)).me(); } catch (e) { console.error('No se pudo revisar una cuenta:', e); } syncAll(db.copiers()); } } finally { busy = false; } };
  return { handle, tick };
}
