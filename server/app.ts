// Servidor web de INVEST-HERO: entrega la página y la API /v1. Todas las operaciones siguen siendo de práctica.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { allow, engine, follow, mirror, newAccount, okMail, okName, setTrader, trade, traderCard, unfollow, type Db } from '../src/api/engine';
import { ensureFresh, refreshLive } from '../src/api/live';
import { ApiError, type Account, type Api } from '../src/api/types';
import { alpaca } from './alpaca';
import { checkPass, hashPass, limiter, mark, token } from './auth';
import type { DbApi } from './db';
class Http extends ApiError { constructor(readonly code: number, m: string) { super(m); } }
type Body = Record<string, unknown>; type Who = { id: string; csrf: string; hash: string };
const DAY = 864e5, SESSION = 14 * DAY, MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const str = (b: Body, k: string, max = 200) => { const v = b[k]; if (typeof v !== 'string' || v.length > max) throw new Http(400, 'Faltan datos o no son válidos.'); return v; }, num = (b: Body, k: string) => { const v = b[k]; if (typeof v !== 'number' || !Number.isFinite(v)) throw new Http(400, 'Escribe un número válido.'); return v; }, opt = (b: Body, k: string) => b[k] === undefined || b[k] === null ? undefined : num(b, k), bool = (b: Body, k: string) => { if (typeof b[k] !== 'boolean') throw new Http(400, 'Faltan datos o no son válidos.'); return b[k] as boolean; };
type Route = [string, RegExp, (api: Api, p: string[], b: Body) => Promise<unknown>];
const R = (m: string, path: string, f: Route[2]): Route => [m, new RegExp('^' + path.replace(/:x/g, '([^/]+)') + '$'), f];
const ROUTES: Route[] = [
  R('PATCH', '/me', (a, _, b) => a.updateProfile({ name: str(b, 'name'), bio: str(b, 'bio'), hero: num(b, 'hero') })), R('POST', '/inventory/:x/equip', (a, p) => a.equip(p[0])), R('POST', '/shop/purchases', (a, _, b) => a.buyItem(str(b, 'itemId'))), R('POST', '/market/listings', (a, _, b) => a.sellItem(str(b, 'itemId'), num(b, 'price'))), R('DELETE', '/market/listings/:x', (a, p) => a.cancelListing(p[0])),
  R('POST', '/velkarys/daily', a => a.claimDaily()), R('POST', '/missions/:x/claim', (a, p) => a.claimMission(p[0])), R('POST', '/watchlist/:x', (a, p) => a.toggleWatch(p[0])),
  R('POST', '/sim/orders', (a, _, b) => { const s = str(b, 'side'); if (s !== 'compra' && s !== 'venta') throw new Http(400, 'Elige compra o venta.'); return a.orderStock(str(b, 'symbol'), s, num(b, 'qty')); }),
  R('POST', '/sim/positions', (a, _, b) => a.openPosition({ symbol: str(b, 'symbol'), side: str(b, 'side') as 'alza', amount: num(b, 'amount'), limit: opt(b, 'limit'), trigger: b.trigger === undefined ? undefined : str(b, 'trigger') as 'stop', stop: opt(b, 'stop'), take: opt(b, 'take'), lev: opt(b, 'lev'), trail: opt(b, 'trail') })),
  R('POST', '/sim/positions/:x/close', (a, p) => a.closePosition(p[0])), R('DELETE', '/sim/orders/pending/:x', (a, p) => a.cancelPending(p[0])), R('POST', '/sim/alerts', (a, _, b) => a.addAlert(str(b, 'symbol'), num(b, 'price'))), R('DELETE', '/sim/alerts/:x', (a, p) => a.removeAlert(p[0])),
  R('DELETE', '/sim/copies/:x', (a, p) => a.stopCopy(p[0])), R('POST', '/test-usdt/transfers', (a, _, b) => { const s = str(b, 'side'); if (s !== 'deposito' && s !== 'retiro') throw new Http(400, 'Elige depósito o retiro.'); return a.requestTransfer(s, num(b, 'amount')); }),
  R('POST', '/sim/mining', (a, _, b) => a.startMining(str(b, 'planId'), str(b, 'scenario') as 'referencia')), R('POST', '/sim/mining/:x/advance', (a, p, b) => a.advanceMining(p[0], num(b, 'days'))), R('POST', '/sim/investments', (a, _, b) => a.invest(str(b, 'productId'), num(b, 'amount'))), R('POST', '/sim/investments/:x/advance', (a, p) => a.advanceInvestment(p[0]))
];
const ADMIN: Route[] = [R('GET', '/admin', a => a.admin()), R('PATCH', '/admin/modules/:x', (a, p, b) => a.setModule(p[0], bool(b, 'on'), str(b, 'reason'))), R('PATCH', '/admin/users/:x', (a, p, b) => a.blockUser(p[0], bool(b, 'blocked'), str(b, 'reason'))), R('POST', '/admin/users/:x/withdrawals/:x/review', (a, p, b) => a.reviewWithdrawal(p[0], p[1], bool(b, 'approve'), str(b, 'reason')))];
export interface Options { db: DbApi; web: string; https?: boolean; proxy?: boolean; env?: Record<string, string | undefined>; alpacaTest?: string }
export function createApp({ db, web, https = false, proxy = false, env = {}, alpacaTest }: Options) {
  const tries = limiter(10, 15 * 60e3), byIp = limiter(50, 15 * 60e3), signups = limiter(20, 36e5), writes = limiter(120, 60e3), broker = alpaca(env, alpacaTest), done = new Map<string, { at: number; sign: string; job: Promise<{ code: number; data: unknown }> }>(), root = normalize(web), COOKIE = https ? '__Host-ih' : 'ih';
  const ipOf = (q: IncomingMessage) => (proxy && String(q.headers['x-forwarded-for'] || '').split(',').pop()!.trim()) || q.socket.remoteAddress || '?';
  const whoIs = (q: IncomingMessage): Who | null => { const c = (q.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '=')); if (!c) return null; const hash = mark(c.slice(COOKIE.length + 1)), s = db.session(hash); return s ? { id: s.cuenta, csrf: s.csrf, hash } : null; };
  const readBody = async (q: IncomingMessage): Promise<Body> => { let n = 0; const parts: Buffer[] = []; for await (const c of q) { n += c.length; if (n > 16384) throw new Http(413, 'El mensaje es demasiado grande.'); parts.push(c); } if (!n) return {}; if (!String(q.headers['content-type']).startsWith('application/json')) throw new Http(415, 'Formato no admitido.'); try { const v = JSON.parse(Buffer.concat(parts).toString()); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch { /* abajo */ } throw new Http(400, 'El mensaje no se entiende.'); };
  const cookie = (v: string, age: number) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${https ? '; Secure' : ''}`;
  function enter(res: ServerResponse, id: string) { const t = token(), csrf = token(); db.addSession(mark(t), id, csrf, Date.now() + SESSION); res.setHeader('Set-Cookie', cookie(t, SESSION / 1000)); res.setHeader('X-CSRF-Token', csrf); return engine(db.store(id)).me(); }
  async function auth(path: string, q: IncomingMessage, res: ServerResponse, who: Who | null) {
    const ip = ipOf(q), b = await readBody(q);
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
  /** Pone al día a una persona que copia a otras. Los traders solo se leen. */
  const sync = (x: string) => { const s = db.store(x), d = structuredClone(s.load()), a = d.accounts[0]; if (a && !a.blocked && a.follows.length && mirror(a, db.account, d.closed.includes('copy'))) s.save(d); };
  const syncAll = (ids: string[]) => { for (const x of ids) try { sync(x); } catch (e) { console.error('No se pudo actualizar una copia:', e); } };
  async function social(who: Who, method: string, path: string, b: Body) {
    if (path === '/traders' && method === 'GET') return db.publics().map(({ a, n }) => traderCard(a, n)).sort((x, y) => y.total - x.total);
    if (path === '/traders/me' && method === 'POST') { const on = bool(b, 'on'), bio = str(b, 'bio'); change(who.id, [], on ? 'copy' : undefined, a => setTrader(a, on, bio)); if (!on) syncAll(db.followers(who.id)); return true; }
    const f = /^\/traders\/([\w-]+)\/follow$/.exec(path); if (f && method === 'POST') { const amount = num(b, 'amount'), stop = opt(b, 'stop'); change(who.id, [f[1]], 'copy', (a, get) => follow(a, get(f[1]), amount, stop)); return true; }
    if (f && method === 'DELETE') { for (const s of new Set(db.account(who.id)?.positions.filter(p => p.copy?.trader === f[1]).map(p => p.symbol))) await ensureFresh(s); change(who.id, [], undefined, a => unfollow(a, f[1])); return true; }
    const o = /^\/market\/listings\/([\w-]+)\/purchase$/.exec(path); if (o && method === 'POST') { const seller = db.seller(o[1]); if (!seller || seller === who.id) throw new Http(409, 'Esa oferta ya no está disponible.'); change(who.id, [seller], 'tienda', (a, get) => trade(a, get(seller)!, o[1])); return true; }
    return false;
  }
  /** Agrega las ofertas de los demás jugadores a lo que ve cada uno. */
  const shown = (x: unknown) => { const a = x as Account | null; return a && typeof a === 'object' && 'user' in a && 'listings' in a ? { ...a, listings: [...a.listings, ...db.offers(a.user.id)] } : x; };
  async function api(q: IncomingMessage, res: ServerResponse, path: string) {
    const method = q.method || 'GET', who = whoIs(q), write = method !== 'GET'; if (who) res.setHeader('X-CSRF-Token', who.csrf); if (path === '/health') return { ok: true }; if (path === '/ranking' && !write) return db.ranking();
    if (write) { const o = q.headers.origin; if (o && o !== `${https ? 'https' : 'http'}://${q.headers.host}` || q.headers['sec-fetch-site'] === 'cross-site') throw new Http(403, 'Solicitud de otro sitio rechazada.'); if (!writes.hit(who?.id || ipOf(q))) throw new Http(429, 'Vas muy rápido. Espera un momento.'); }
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
  function file(q: IncomingMessage, res: ServerResponse, path: string) {
    if (q.method !== 'GET' && q.method !== 'HEAD') { res.writeHead(405).end(); return; } let p: string; try { p = normalize(join(root, decodeURIComponent(path))); } catch { res.writeHead(400).end(); return; } if (p.includes('\0') || p !== root && !p.startsWith(root + sep)) { res.writeHead(404).end(); return; } if (p === root || path.endsWith('/')) p = join(p, 'index.html');
    if (!existsSync(p) || !statSync(p).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No existe.'); return; } res.setHeader('Content-Type', MIME[extname(p)] || 'application/octet-stream'); res.setHeader('Content-Length', statSync(p).size); res.setHeader('Cache-Control', path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'); if (q.method === 'HEAD') { res.end(); return; } createReadStream(p).on('error', () => res.destroy()).pipe(res);
  }
  const server = createServer(async (q, res) => {
    const path = (q.url || '/').split('?')[0];
    for (const [k, v] of Object.entries({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' blob: data: https://data-api.binance.vision https://api.frankfurter.dev; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'", ...(https && { 'Strict-Transport-Security': 'max-age=31536000' }) })) res.setHeader(k, v);
    if (!path.startsWith('/v1/')) return file(q, res, path); res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try { const data = await api(q, res, path.slice(3)); if (data === undefined) { res.statusCode = 204; res.end(); } else res.end(JSON.stringify(data)); }
    catch (e) { const known = e instanceof ApiError; if (!known) console.error('Error interno:', e); res.statusCode = e instanceof Http ? e.code : known ? 422 : 500; res.end(JSON.stringify({ message: known ? e.message : 'El servidor no pudo completar la acción.' })); }
  });
  server.requestTimeout = 20000; server.headersTimeout = 10000;
  /** Revisa órdenes, límites y alertas de todos, aunque nadie tenga la página abierta. */
  let busy = false; const tick = async () => { if (busy) return; busy = true; try { const ids = db.active(); if (ids.length) { await refreshLive(); for (const id of ids) try { await engine(db.store(id)).me(); } catch (e) { console.error('No se pudo revisar una cuenta:', e); } syncAll(db.copiers()); } } finally { busy = false; } };
  return { server, tick };
}
