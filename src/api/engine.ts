// REGLAS DE LA PLATAFORMA. Las usan el servidor real (server/) y la demostración del navegador (demo.ts).
// Aquí se validan todas las operaciones. Quien llama decide dónde se guardan los datos.
import { asset, classOf, feeOf, HEROES, RANKING, item, RULES, TRADERS } from './catalog';
import { ACC, balances, checkLegs, net, settleLegs, type Asset3, type Leg, type Module } from './ledger';
import { miningDay, PLANS, productMonth, PRODUCTS, U } from './plans';
import { ensureFresh, fresh as recent } from './live';
import { pctAt } from './lots';
import { price, traderIndex } from './prices';
import { ApiError, type Account, type AdminView, type Api, type Audit, type Follow, type Movement, type Slot, type TraderCard, type Trigger } from './types';
export const START_SIM = 1_000_000;                       // US$ 10.000 de práctica, en centavos
const ONLY = 'Esta función necesita el servidor.';
const need = (ok: unknown, m: string) => { if (!ok) throw new ApiError(m); };
const id = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join('');
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;
/** Día en hora universal: igual en el servidor y en todos los países. */
export const today = () => new Date().toISOString().slice(0, 10);
const int = (n: number, min: number, max: number, m: string) => need(Number.isInteger(n) && n >= min && n <= max, m);
/** Módulos que un administrador puede cerrar. */
export const MODULES: [Module, string][] = [['tienda', 'Marketplace'], ['recompensas', 'Recompensas'], ['bolsa', 'Bolsa'], ['trading', 'Trading'], ['copy', 'Copy trading'], ['mineria', 'Minería'], ['inversiones', 'Inversiones'], ['billetera', 'Depósitos y retiros de prueba']];
export type Db = { accounts: Account[]; current: string | null; closed: string[]; audit: Audit[] };
export interface Store { load(): Db; save(d: Db): void }
/** Cuentas creadas antes del libro de doble partida: se conservan y se les abre el libro. */
export function upgrade(d: Partial<Db>): Db {
  const accounts = (d.accounts || []).map(a => {
    if (a.v === 2) return { ...a, pending: a.pending || [], alerts: a.alerts || [], follows: a.follows || [] }; const old = a as unknown as Record<string, unknown>;
    const b = { ...a, v: 2, role: 'jugador', blocked: false, usdt: 0, transfers: [], mining: [], investments: [], pending: [], alerts: [], follows: [], closedModules: [], movements: (old.movements as Movement[]).map(m => ({ ...m, module: 'sistema', state: 'completada', legs: [m.amount >= 0 ? { from: ACC.anterior, to: ACC.libre, amount: m.amount } : { from: ACC.libre, to: ACC.anterior, amount: -m.amount }] })) } as Account;
    const c = committed(b).SIM; if (c) post(b, 'SIM', 'sistema', 'Apertura del libro: fondos ya comprometidos', [{ from: ACC.anterior, to: ACC.comprometido, amount: c }]); return b;
  });
  return { accounts, current: d.current ?? null, closed: d.closed || [], audit: d.audit || [] };
}
export function newAccount(name: string, email: string, demo = true): Account {
  const now = Date.now(), a: Account = {
    user: { id: id(), name, email, hero: 0, bio: '', createdAt: now }, v: 2, role: 'jugador', blocked: false, vlk: 0, sim: 0, usdt: 0, transfers: [], mining: [], investments: [], closedModules: [], hero: { level: 6, xp: 340, next: 700, energy: 82 },
    items: { 'espada-guardia': 1, 'peto-acero': 1, 'hacha-roble': 1, 'pico-hierro': 1 }, equip: { arma: 'espada-guardia', armadura: 'peto-acero' }, resources: { hierro: 86, madera: 124, cristal: 7, pescado: 19, pociones: 3 },
    movements: [], holdings: {}, orders: [], watch: ['BTC', 'XAU/USD', 'AAPL', 'SPY'], positions: [], pending: [], alerts: [], closed: [], copies: [], follows: [], copyLog: [], activity: [], rewardDay: '',
    listings: !demo ? [] : [['arco-elfo', 'Selene', 465], ['escudo-real', 'Tarek', 590], ['cana-plata', 'Ondina', 310], ['capa-carmesi', 'Milo', 380]].map(([itemId, seller, p]) => ({ id: id(), itemId: itemId as string, seller: seller as string, price: p as number, mine: false })),
    missions: [{ id: 'compra', text: 'Consigue un objeto en el marketplace', done: 0, goal: 1, prize: 60, claimed: false }, { id: 'bolsa', text: 'Haz 2 órdenes en la bolsa de práctica', done: 0, goal: 2, prize: 80, claimed: false }, { id: 'equipo', text: 'Cambia una pieza de tu equipo', done: 0, goal: 1, prize: 40, claimed: false }]
  };
  post(a, 'VLK', 'sistema', 'Saldo inicial de prueba', [{ from: ACC.recompensas, to: ACC.libre, amount: 1500 }]); post(a, 'SIM', 'sistema', 'Fondos de práctica iniciales', [{ from: ACC.entrada, to: ACC.libre, amount: START_SIM }]); log(a, demo ? 'Creaste tu cuenta de demostración' : 'Creaste tu cuenta'); return a;
}
// Único lugar donde cambian los saldos: siempre deja registro y nunca permite quedar en negativo.
function post(a: Account, wallet: Asset3, module: Module, text: string, legs: Leg[], ref?: string, state: Movement['state'] = 'completada') {
  legs = legs.filter(l => l.amount !== 0); checkLegs(legs); const amount = net(legs, ACC.libre), k = wallet === 'VLK' ? 'vlk' : wallet === 'SIM' ? 'sim' : 'usdt';
  need(a[k] + amount >= 0, { VLK: 'No tienes suficientes VELKARYS.', SIM: 'No tienes suficientes fondos de práctica.', USDT: 'No tienes suficientes USDT de prueba.' }[wallet]); a[k] += amount; a.movements.unshift({ id: id(), at: Date.now(), wallet, amount, text, module, state, legs, ...(ref && { ref }) });
}
const pay = (to: string, amount: number): Leg => ({ from: ACC.libre, to, amount }), get = (from: string, amount: number): Leg => ({ from, to: ACC.libre, amount });
/** Lo que debería estar comprometido según las posiciones abiertas. */
const committed = (a: Account) => ({ VLK: 0, SIM: Object.values(a.holdings).reduce((t, h) => t + h.cost, 0) + a.positions.reduce((t, p) => t + p.amount, 0) + a.pending.reduce((t, p) => t + p.amount + (p.fee || 0), 0) + a.copies.reduce((t, c) => t + c.amount, 0) + a.follows.reduce((t, f) => t + f.cash, 0), USDT: a.investments.reduce((t, i) => t + (i.closed ? 0 : i.amount), 0) });
/** Conciliación: compara el libro con los saldos y las posiciones. Vacío = todo cuadra. */
export function reconcile(a: Account) {
  const b = balances(a.movements), c = committed(a), out: string[] = [], held = a.transfers.reduce((t, x) => t + (x.side === 'retiro' && x.state === 'pendiente' ? x.amount : 0), 0);
  for (const [w, v] of [['VLK', a.vlk], ['SIM', a.sim], ['USDT', a.usdt]] as [Asset3, number][]) { if ((b[w][ACC.libre] || 0) !== v) out.push(`${w}: el saldo no coincide con el libro`); if ((b[w][ACC.comprometido] || 0) !== c[w]) out.push(`${w}: lo comprometido no coincide con las posiciones`); if (Object.values(b[w]).reduce((x, y) => x + y, 0) !== 0) out.push(`${w}: el libro no suma cero`); }
  if ((b.USDT[ACC.pendiente] || 0) !== held) out.push('USDT: lo pendiente no coincide con los retiros'); return out;
}
const log = (a: Account, text: string) => { a.activity.unshift({ at: Date.now(), text }); a.activity.length = Math.min(a.activity.length, 40); };
const mission = (a: Account, k: string) => { const m = a.missions.find(m => m.id === k); if (m) m.done = Math.min(m.goal, m.done + 1); };
/** Resultado de una operación. Con apalancamiento se multiplica, pero nunca se pierde más de lo puesto. */
export const positionResult = (p: { side: 'alza' | 'baja'; amount: number; entry: number; lev?: number }, now: number) => Math.max(-p.amount, Math.round(p.amount * (p.lev || 1) * (now / p.entry - 1) * (p.side === 'alza' ? 1 : -1)));
/** Con apalancamiento, la operación se cierra sola al perder este % de lo puesto. */
export const LIQ = 80;
function close(a: Account, pid: string, why: string) { const i = a.positions.findIndex(p => p.id === pid); need(i >= 0, 'Esa operación ya está cerrada.'); const [p] = a.positions.splice(i, 1), exit = price(p.symbol), result = positionResult(p, exit), f = p.copy && a.follows.find(f => f.trader === p.copy!.trader);
  if (f) { f.cash += p.amount + result; if (result) post(a, 'SIM', 'copy', `Resultado copiado de ${f.name}: ${p.symbol} (simulado)`, [result > 0 ? { from: ACC.mercado, to: ACC.comprometido, amount: result } : { from: ACC.comprometido, to: ACC.mercado, amount: -result }], p.id); } else post(a, 'SIM', 'trading', `Cierre ${p.symbol} (simulado)`, settleLegs(p.amount, result), p.id); a.closed.unshift({ ...p, exit, result, why, closedAt: Date.now() }); log(a, `Cerraste ${p.symbol} en trading simulado`); }
const reached = (o: { side: 'alza' | 'baja'; limit: number; trigger?: Trigger }, p: number) => (o.side === 'alza') === (o.trigger === 'stop') ? p >= o.limit : p <= o.limit;
/** Revisa órdenes en espera, límites, margen y alertas. El servidor lo hace siempre; la demo, solo con el sitio abierto. */
function settle(a: Account) {
  let n = 0; for (const o of [...a.pending]) { const p = price(o.symbol); if (!recent(o.symbol, 2) || !reached(o, p)) continue; a.pending = a.pending.filter(x => x.id !== o.id); if (o.fee) post(a, 'SIM', 'trading', `Comisión simulada: ${o.symbol}`, [{ from: ACC.comprometido, to: ACC.comisiones, amount: o.fee }], o.id); a.positions.unshift({ id: o.id, at: Date.now(), symbol: o.symbol, side: o.side, amount: o.amount, entry: p, stop: o.stop, take: o.take, lev: o.lev, trail: o.trail, fee: o.fee, part: partOf(a, o.amount) }); log(a, `Se ejecutó tu orden de ${o.symbol} a la ${o.side} (simulada)`); n++; }
  for (const p of [...a.positions]) {
    if (!recent(p.symbol, 2)) continue; const r = Math.max(-100, pctAt(p, price(p.symbol))), E = 1e-9; if (p.trail && r > (p.best || 0)) { p.best = r; n++; }
    const why = (p.lev || 1) > 1 && r <= -LIQ ? 'Margen agotado' : p.stop !== undefined && r <= -p.stop + E ? p.stop > 0 ? 'Límite de pérdida' : 'SL movido' : p.take !== undefined && r >= p.take - E ? 'Objetivo alcanzado' : p.trail && r <= (p.best || 0) - p.trail + E ? 'Stop móvil' : ''; if (why) { close(a, p.id, why); n++; }
  }
  for (const x of a.alerts) if (!x.hit && recent(x.symbol, 2) && (x.above ? price(x.symbol) >= x.price : price(x.symbol) <= x.price)) { x.hit = Date.now(); log(a, `Alerta: ${x.symbol} llegó a tu precio`); n++; } return n;
}
/** Capital de práctica a costo: disponible más comprometido. */
const capital = (a: Account) => a.sim + committed(a).SIM;
/** Parte del capital que usa una operación. Se llama cuando el dinero ya salió y la operación aún no figura: por eso se suma. */
const partOf = (a: Account, amount: number) => Math.min(1, amount / Math.max(1, capital(a) + amount));

// --- Copy trading entre usuarios reales. Lo usa el servidor: cada cuenta se guarda por separado. ---
/** Lo que vale hoy una copia: efectivo reservado más operaciones abiertas. */
export const followValue = (a: Account, f: Follow) => f.cash + a.positions.filter(p => p.copy?.trader === f.trader).reduce((t, p) => t + p.amount + positionResult(p, price(p.symbol)), 0);
export function setTrader(a: Account, on: boolean, bio: string, fee = a.trader?.fee ?? 0) { int(fee, 0, 50, 'Tu parte va de 0 a 50%, sin decimales.'); bio = bio.trim(); need(bio.length <= 160, 'La descripción admite 160 caracteres.'); if (on) a.trader = { bio, since: a.trader?.since ?? Date.now(), fee }; else delete a.trader; log(a, on ? 'Permites que otros copien tus operaciones' : 'Ya no permites que te copien'); }
export function follow(a: Account, t: Account | undefined, amount: number, stop?: number, seen = 0) {
  need(t?.trader && !t.blocked, 'Ese usuario no permite copias.'); need(t!.user.id !== a.user.id, 'No puedes copiarte a ti mismo.'); need(!a.follows.some(f => f.trader === t!.user.id), 'Ya copias a este usuario.'); const fee = t!.trader!.fee || 0; need(seen === fee, `Este trader ahora cobra ${fee}% de tu ganancia. Revisa y acepta de nuevo.`); need(a.follows.length < 10, 'Máximo 10 personas a la vez.'); int(amount, 1000, 1e9, 'El mínimo es US$ 10 de práctica.'); need(stop === undefined || (stop >= 5 && stop <= 95), 'El límite de pérdida va de 5 a 95%.');
  post(a, 'SIM', 'copy', `Copiar a ${t!.user.name} (simulado)`, [pay(ACC.comprometido, amount)], t!.user.id); a.follows.push({ trader: t!.user.id, name: t!.user.name, amount, cash: amount, since: Date.now(), stop, done: t!.positions.map(p => p.id), ...(fee && { fee }) }); a.copyLog.unshift({ at: Date.now(), text: `Empezaste a copiar a ${t!.user.name}` }); log(a, `Copias a ${t!.user.name} (simulado)`);
}
/** Paga al trader su parte. Solo de ganancias nuevas ya cerradas: si la copia pierde, primero debe recuperarse. Sale de quien copia y entra al trader por el mismo monto. */
function reward(a: Account, f: Follow, t?: Account) {
  if (!f.fee || !t || t.blocked) return 0; const open = a.positions.filter(p => p.copy?.trader === f.trader), gain = f.cash + open.reduce((s, p) => s + p.amount, 0) + (f.paid || 0) - f.amount + Math.min(0, open.reduce((s, p) => s + positionResult(p, price(p.symbol)), 0)), cut = Math.floor((gain - (f.top || 0)) * f.fee / 100);
  if (cut < 1 || cut > f.cash) return 0; f.top = gain; f.paid = (f.paid || 0) + cut; f.cash -= cut; t.earned = (t.earned || 0) + cut;
  post(a, 'SIM', 'copy', `Parte de ${f.name}: ${f.fee}% de tu ganancia (simulado)`, [{ from: ACC.comprometido, to: ACC.traders, amount: cut }], f.trader); post(t, 'SIM', 'copy', 'Ganancia por ser copiado (simulado)', [get(ACC.traders, cut)]);
  a.copyLog.unshift({ at: Date.now(), text: `Parte de ${f.name} por tu ganancia`, result: -cut }); t.copyLog.unshift({ at: Date.now(), text: 'Ganaste porque te copian', result: cut }); t.copyLog.length = Math.min(t.copyLog.length, 100); return cut;
}
/** Cierra lo copiado al precio actual y devuelve el dinero. Exige precios recientes. */
export function unfollow(a: Account, trader: string, why = 'Dejaste de copiar', t?: Account) {
  const f = a.follows.find(f => f.trader === trader); need(f, 'No copias a este usuario.'); const open = a.positions.filter(p => p.copy?.trader === trader); need(open.every(p => recent(p.symbol, 2)), 'No hay un precio reciente para cerrar todo. Inténtalo en un momento.'); for (const p of open) close(a, p.id, why); reward(a, f!, t);
  a.follows = a.follows.filter(x => x !== f); post(a, 'SIM', 'copy', `Fin de copia: ${f!.name} (simulado)`, [{ from: ACC.comprometido, to: ACC.libre, amount: f!.cash }], trader); a.copyLog.unshift({ at: Date.now(), text: `${why}: ${f!.name}`, result: f!.cash - f!.amount }); log(a, `${why}: ${f!.name} (simulado)`);
}
/** Pone al día lo copiado: abre lo que el trader abrió después de empezar y cierra lo que ya cerró. Repetirlo no cambia nada. */
export function mirror(a: Account, get: (id: string) => Account | undefined, off = false) {
  let n = 0; for (const f of [...a.follows]) {
    const t = get(f.trader), mine = () => a.positions.filter(p => p.copy?.trader === f.trader), ready = mine().every(p => recent(p.symbol, 2));
    if (!t?.trader || t.blocked) { if (ready) { unfollow(a, f.trader, 'El usuario ya no permite copias', t); n++; } continue; }
    for (const p of mine()) if (!t.positions.some(x => x.id === p.copy!.master) && recent(p.symbol, 2)) { close(a, p.id, `La cerró ${f.name}`); n++; }
    if (ready && reward(a, f, t)) n++;
    if (f.stop && ready && followValue(a, f) <= f.amount * (1 - f.stop / 100)) { unfollow(a, f.trader, 'Límite de pérdida de la copia', t); n++; continue; }
    for (const p of t.positions) {
      if (f.done.includes(p.id) || p.copy || off || !recent(p.symbol, 2)) continue; f.done.push(p.id); n++; const x = asset(p.symbol)!, lev = p.lev || 1; let amount = Math.floor((f.cash + mine().reduce((s, q) => s + q.amount, 0)) * (p.part ?? 0)), fee = feeOf(x, amount * lev); if (amount + fee > f.cash) { amount = Math.floor(f.cash / (1 + lev * RULES[classOf(x)].fee)) - 1; fee = feeOf(x, amount * lev); }
      if (amount < 100 || a.positions.length >= 100) { a.copyLog.unshift({ at: Date.now(), text: `No se copió ${p.symbol} de ${f.name}: monto muy pequeño o sin espacio` }); continue; }
      f.cash -= amount + fee; if (fee) post(a, 'SIM', 'copy', `Comisión simulada: ${p.symbol}`, [{ from: ACC.comprometido, to: ACC.comisiones, amount: fee }], p.id); a.positions.unshift({ id: id(), at: Date.now(), symbol: p.symbol, side: p.side, amount, entry: price(p.symbol), lev, fee, copy: { trader: f.trader, master: p.id } }); a.copyLog.unshift({ at: Date.now(), text: `Copiaste ${p.symbol} a la ${p.side} de ${f.name}` });
    }
    const keep = f.done.filter(x => t.positions.some(p => p.id === x)); if (keep.length !== f.done.length) { f.done = keep; n++; }
  }
  a.copyLog.length = Math.min(a.copyLog.length, 100); return n;
}
/** Resultados reales de un usuario, solo con sus propias operaciones cerradas. */
export function traderCard(a: Account, followers: number): TraderCard {
  const own = a.closed.filter(p => !p.copy).reverse(); let sum = 0, top = START_SIM, dd = 0; const curve = [1, ...own.map(p => { sum += p.result - (p.fee || 0); const v = START_SIM + sum; top = Math.max(top, v); dd = Math.min(dd, v / top - 1); return v / START_SIM; })];
  return { id: a.user.id, name: a.user.name, hero: a.user.hero, bio: a.trader?.bio || '', since: a.trader?.since || a.user.createdAt, trades: own.length, wins: own.filter(p => p.result > 0).length, total: sum / START_SIM, drawdown: dd, fee: a.trader?.fee || 0, open: a.positions.filter(p => !p.copy).length, followers, curve: curve.length > 1 ? curve.slice(-120) : [1, 1] };
}
/** Compra entre dos jugadores: el objeto y los VLK cambian de dueño en la misma operación. */
export function trade(buyer: Account, seller: Account, offer: string) {
  const k = seller.listings.findIndex(l => l.id === offer), l = seller.listings[k]; need(l && buyer !== seller && !seller.blocked, 'Esa oferta ya no está disponible.'); const fee = Math.ceil(l.price * .05), n = item(l.itemId)!.name;
  post(buyer, 'VLK', 'tienda', `Compra a ${seller.user.name}: ${n}`, [pay(ACC.jugadores, l.price - fee), pay(ACC.comisiones, fee)], l.id); post(seller, 'VLK', 'tienda', `Venta a ${buyer.user.name}: ${n}`, [get(ACC.jugadores, l.price - fee)], l.id); seller.listings.splice(k, 1); buyer.items[l.itemId] = (buyer.items[l.itemId] || 0) + 1; mission(buyer, 'compra'); log(buyer, `Compraste ${n} a ${seller.user.name}`); log(seller, `Vendiste ${n} a ${buyer.user.name}`);
}
/** Mismas revisiones que cualquier operación: cuenta activa y módulo abierto. */
export function allow(d: Db, a: Account, module?: Module) { need(!a.blocked, 'Tu cuenta está bloqueada. Contacta a soporte.'); need(!module || !d.closed.includes(module), 'Este módulo está cerrado por administración.'); }
const view = (d: Db, a: Account) => ({ ...structuredClone(a), closedModules: [...d.closed] });
export const okMail = (m: string) => m.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m), okName = (n: string) => /^[\p{L}\p{N}_ ]{3,20}$/u.test(n);

export function engine({ load, save }: Store): Api {
async function act(fn: (a: Account) => void, module?: Module): Promise<Account> {   // todo o nada: si algo falla no se guarda nada
  const d = structuredClone(load()), a = d.accounts.find(x => x.user.id === d.current); if (!a) throw new ApiError('Tu sesión terminó. Entra de nuevo.'); need(!a.blocked, 'Tu cuenta está bloqueada. Contacta a soporte.'); need(!module || !d.closed.includes(module), 'Este módulo está cerrado por administración.'); fn(a); save(d); return view(d, a);
}
async function admin(fn?: (d: Db, me: Account) => string, reason = ''): Promise<AdminView> {   // toda acción sensible exige rol y motivo, y queda en la auditoría
  const d = structuredClone(load()), me = d.accounts.find(x => x.user.id === d.current); need(me?.role === 'admin' && !me.blocked, 'Necesitas permiso de administrador.');
  if (fn) { need(reason.trim().length >= 5, 'Escribe el motivo (mínimo 5 letras).'); const action = fn(d, me!); d.audit.unshift({ id: id(), at: Date.now(), who: me!.user.name, action, reason: reason.trim() }); save(d); }
  const entries = d.accounts.flatMap(a => a.movements.map(m => ({ ...m, user: a.user.name }))).sort((x, y) => y.at - x.at);
  return { users: d.accounts.map(a => ({ id: a.user.id, name: a.user.name, email: a.user.email, role: a.role, blocked: a.blocked, createdAt: a.user.createdAt, vlk: a.vlk, sim: a.sim, usdt: a.usdt, problems: reconcile(a) })), totals: balances(entries), entries: entries.slice(0, 200), withdrawals: d.accounts.flatMap(a => a.transfers.filter(t => t.side === 'retiro').map(t => ({ ...t, userId: a.user.id, user: a.user.name }))).sort((x, y) => y.at - x.at), modules: Object.fromEntries(MODULES.map(([k]) => [k, !d.closed.includes(k)])), audit: d.audit };
}
return {
  demo: true,
  async me() { const d = structuredClone(load()), a = d.accounts.find(x => x.user.id === d.current); if (!a) return null; if (!a.blocked && settle(a)) save(d); return view(d, a); },
  async register({ name, email, password }) {
    name = name.trim(); email = email.trim().toLowerCase(); need(okName(name), 'El nombre lleva de 3 a 20 letras o números.'); need(okMail(email), 'Revisa el correo.'); need(password.length >= 8, 'La contraseña necesita al menos 8 caracteres.');
    const d = structuredClone(load()); need(!d.accounts.some(a => a.user.email === email), 'Ya existe una cuenta de demostración con ese correo.'); const a = newAccount(name, email); d.accounts.push(a); d.current = a.user.id; save(d); return view(d, a);   // la contraseña NO se guarda
  },
  async login({ email, password }) { email = email.trim().toLowerCase(); need(password, 'Escribe una contraseña.'); const d = structuredClone(load()), a = d.accounts.find(a => a.user.email === email); need(a, 'No hay una cuenta de demostración con ese correo en este navegador.'); d.current = a!.user.id; log(a!, 'Iniciaste sesión'); save(d); return view(d, a!); },
  async guest() { const d = structuredClone(load()); let a = d.accounts.find(a => a.user.email === 'invitado@demo.local'); if (!a) { a = newAccount('Aventurero', 'invitado@demo.local'); d.accounts.push(a); } d.current = a.user.id; save(d); return view(d, a); },
  async logout() { const d = structuredClone(load()); d.current = null; save(d); },
  async requestReset(email) { need(okMail(email.trim()), 'Revisa el correo.'); },
  updateProfile: ({ name, bio, hero }) => act(a => { name = name.trim(); need(okName(name), 'El nombre lleva de 3 a 20 letras o números.'); need(bio.length <= 160, 'La descripción admite 160 caracteres.'); int(hero, 0, HEROES.length - 1, 'Personaje no válido.'); Object.assign(a.user, { name, bio, hero }); log(a, 'Actualizaste tu perfil'); }),
  equip: x => act(a => { const i = item(x); need(i && i.kind !== 'paquete' && a.items[x] > 0, 'No tienes ese objeto.'); const s = i!.kind as Slot; need(i!.level <= a.hero.level, `Necesitas nivel ${i!.level}.`); if (a.equip[s] === x) delete a.equip[s]; else a.equip[s] = x; mission(a, 'equipo'); log(a, `Cambiaste tu equipo: ${i!.name}`); }),
  buyItem: x => act(a => { const i = item(x); need(i, 'Ese objeto no existe.'); post(a, 'VLK', 'tienda', `Compra: ${i!.name}`, [pay(ACC.consumo, i!.price)], x); if (i!.gives) for (const k in i!.gives) a.resources[k] = (a.resources[k] || 0) + i!.gives[k]; else a.items[x] = (a.items[x] || 0) + 1; mission(a, 'compra'); log(a, `Compraste ${i!.name}`); }, 'tienda'),
  buyListing: x => act(a => { const k = a.listings.findIndex(l => l.id === x), l = a.listings[k]; need(l && !l.mine, 'Esa oferta ya no está disponible.'); const fee = Math.ceil(l.price * .05); post(a, 'VLK', 'tienda', `Compra a ${l.seller}: ${item(l.itemId)!.name}`, [pay(ACC.jugadores, l.price - fee), pay(ACC.comisiones, fee)], l.id); a.items[l.itemId] = (a.items[l.itemId] || 0) + 1; a.listings.splice(k, 1); mission(a, 'compra'); log(a, `Compraste ${item(l.itemId)!.name} a ${l.seller}`); }, 'tienda'),
  sellItem: (x, p) => act(a => { const i = item(x); need(i && a.items[x] > 0, 'No tienes ese objeto.'); int(p, 1, 1e6, 'Escribe un precio entero entre 1 y 1.000.000.'); need(!(a.equip[i!.kind as Slot] === x && a.items[x] === 1), 'Quítate ese objeto antes de venderlo.'); need(a.listings.filter(l => l.mine).length < 10, 'Máximo 10 ofertas a la vez.'); if (!--a.items[x]) delete a.items[x]; a.listings.unshift({ id: id(), itemId: x, seller: a.user.name, price: p, mine: true }); log(a, `Publicaste ${i!.name}`); }, 'tienda'),
  cancelListing: x => act(a => { const k = a.listings.findIndex(l => l.id === x && l.mine); need(k >= 0, 'Esa oferta ya no existe.'); const [l] = a.listings.splice(k, 1); a.items[l.itemId] = (a.items[l.itemId] || 0) + 1; }),
  claimDaily: () => act(a => { need(a.rewardDay !== today(), 'Ya reclamaste la recompensa de hoy.'); a.rewardDay = today(); post(a, 'VLK', 'recompensas', 'Recompensa diaria', [get(ACC.recompensas, 50)]); }, 'recompensas'),
  claimMission: x => act(a => { const m = a.missions.find(m => m.id === x); need(m && m.done >= m.goal && !m.claimed, 'Esa misión no está lista.'); m!.claimed = true; post(a, 'VLK', 'recompensas', `Misión: ${m!.text}`, [get(ACC.recompensas, m!.prize)], x); }, 'recompensas'),
  toggleWatch: s => act(a => { need(asset(s), 'Ese activo no existe.'); a.watch = a.watch.includes(s) ? a.watch.filter(x => x !== s) : [...a.watch, s]; }),
  orderStock: async (s, side, qty) => { need(asset(s)?.market === 'bolsa', 'Esa empresa no existe.'); await ensureFresh(s); return act(a => {
    need(asset(s)?.market === 'bolsa', 'Esa empresa no existe.'); need(qty > 0 && qty <= 100000 && Math.abs(qty * 1e4 - Math.round(qty * 1e4)) < 1e-6, 'Escribe una cantidad con hasta 4 decimales.'); qty = r4(qty); need(side === 'venta' || !asset(s)!.old, 'Esa empresa inventada ya no se ofrece.'); const p = price(s), total = Math.round(p * qty * 100), fee = feeOf(asset(s)!, total), h = a.holdings[s] || { qty: 0, cost: 0 }; need(p > 0, 'No hay precio de esta empresa.'); need(side === 'venta' || total >= 100, 'El mínimo es US$ 1.'); let result: number | undefined;
    if (side === 'compra') { post(a, 'SIM', 'bolsa', `Compra simulada: ${qty} ${s}`, [pay(ACC.comprometido, total), pay(ACC.comisiones, fee)], s); a.holdings[s] = { qty: r4(h.qty + qty), cost: h.cost + total }; }
    else { need(h.qty >= qty, 'No tienes tantas acciones de práctica.'); const c = Math.round(h.cost * qty / h.qty); result = total - c; post(a, 'SIM', 'bolsa', `Venta simulada: ${qty} ${s}`, [...settleLegs(c, result), pay(ACC.comisiones, fee)], s); if (h.qty === qty) delete a.holdings[s]; else a.holdings[s] = { qty: r4(h.qty - qty), cost: h.cost - c }; }
    a.orders.unshift({ id: id(), at: Date.now(), symbol: s, side, qty, price: p, total, result, fee }); mission(a, 'bolsa'); log(a, `Orden simulada: ${side} de ${qty} ${s}`);
  }, side === 'compra' ? 'bolsa' : undefined); },   // cerrar el módulo nunca impide salir
  openPosition: async ({ symbol, side, amount, limit, trigger = 'limite', stop, take, lev = 1, trail }) => { need(asset(symbol), 'Ese activo no existe.'); await ensureFresh(symbol); return act(a => {
    const x = asset(symbol)!, max = RULES[classOf(x)].lev, pid = id(), now = price(symbol); need(!x.old, 'Ese mercado inventado ya no se ofrece.'); need(side === 'alza' || side === 'baja', 'Elige alza o baja.'); need(trigger === 'limite' || trigger === 'stop', 'Tipo de orden no válido.'); int(amount, 1000, 1e9, 'El mínimo es US$ 10 de práctica.'); int(lev, 1, max, `El apalancamiento de este mercado va de 1 a ${max}.`);
    for (const v of [stop, trail]) need(v === undefined || (v > 0 && v <= 100), 'Los límites van de 0 a 100%.'); need(take === undefined || (take > 0 && take <= 1000), 'El objetivo va de 0 a 1.000%.'); need(a.positions.length + a.pending.length < 50, 'Máximo 50 operaciones y órdenes a la vez.'); need(now > 0, 'No hay precio de este mercado.'); const fee = feeOf(x, amount * lev), more = { stop, take, lev, trail, fee };
    if (limit !== undefined) {
      need(limit > 0 && limit < 1e9, 'Escribe un precio válido.'); need(!reached({ side, limit, trigger }, now), (side === 'alza') === (trigger === 'stop') ? 'Para esta orden, el precio debe ser mayor que el actual.' : 'Para esta orden, el precio debe ser menor que el actual.');
      post(a, 'SIM', 'trading', `Reserva para orden de ${symbol} (simulada)`, [pay(ACC.comprometido, amount + fee)], pid); a.pending.unshift({ id: pid, at: Date.now(), symbol, side, amount, limit, trigger, ...more }); log(a, `Dejaste una orden de ${symbol} (simulada)`); return;
    }
    post(a, 'SIM', 'trading', `Apertura ${symbol} (simulado)`, [pay(ACC.comprometido, amount), pay(ACC.comisiones, fee)], pid); a.positions.unshift({ id: pid, at: Date.now(), symbol, side, amount, entry: now, part: partOf(a, amount), ...more }); log(a, `Abriste ${symbol} a la ${side} en trading simulado`); }, 'trading'); },
  addAlert: async (symbol, p) => { need(asset(symbol) && !asset(symbol)!.old, 'Ese activo no existe.'); await ensureFresh(symbol); return act(a => { need(p > 0 && p < 1e9, 'Escribe un precio válido.'); need(a.alerts.length < 30, 'Máximo 30 alertas.'); need(p !== price(symbol), 'El precio ya está ahí.'); a.alerts.unshift({ id: id(), symbol, price: p, above: p > price(symbol), at: Date.now() }); }); },
  removeAlert: x => act(a => { need(a.alerts.some(q => q.id === x), 'Esa alerta ya no existe.'); a.alerts = a.alerts.filter(q => q.id !== x); }),
  cancelPending: x => act(a => { const o = a.pending.find(p => p.id === x); need(o, 'Esa orden ya no está pendiente.'); a.pending = a.pending.filter(p => p.id !== x); post(a, 'SIM', 'trading', `Orden cancelada de ${o!.symbol} (simulada)`, settleLegs(o!.amount + (o!.fee || 0), 0), x); log(a, `Cancelaste una orden de ${o!.symbol}`); }),
  editPosition: async (x, { sl, tp }) => { const q = load().accounts.find(a => a.user.id === load().current)?.positions.find(p => p.id === x); if (q) await ensureFresh(q.symbol); return act(a => {
    const p = a.positions.find(p => p.id === x), now = p ? price(p.symbol) : 0; need(p, 'Esa operación ya está cerrada.'); const buy = p!.side === 'alza', ok = (v: number | undefined, below: boolean) => v === undefined || (v > 0 && v < 1e9 && (below ? v < now : v > now));
    need(ok(sl, buy), `El SL de una ${buy ? 'compra va debajo' : 'venta va encima'} del precio actual.`); need(ok(tp, !buy), `El TP de una ${buy ? 'compra va encima' : 'venta va debajo'} del precio actual.`);
    const stop = sl === undefined ? undefined : 0 - pctAt(p!, sl), take = tp === undefined ? undefined : pctAt(p!, tp); need(stop === undefined || stop <= 100, 'El SL está demasiado lejos: perderías más que el margen.'); need(take === undefined || take <= 1000, 'El TP está demasiado lejos.');
    if (stop === undefined) delete p!.stop; else p!.stop = stop; if (take === undefined) delete p!.take; else p!.take = take; log(a, `Cambiaste el SL y TP de ${p!.symbol} (simulado)`); }); },
  closePosition: async x => { const p = load().accounts.find(a => a.user.id === load().current)?.positions.find(p => p.id === x); if (p) await ensureFresh(p.symbol); return act(a => close(a, x, 'Cierre manual')); },
  copyTrader: (x, amount) => act(a => { const t = TRADERS.find(t => t.id === x); need(t, 'Ese trader no existe.'); need(!a.copies.some(c => c.traderId === x), 'Ya sigues a este trader.'); int(amount, 1000, 1e9, 'El mínimo es US$ 10 de práctica.'); post(a, 'SIM', 'copy', `Copiar a ${t!.name} (simulado)`, [pay(ACC.comprometido, amount)], x); a.copies.push({ traderId: x, amount, since: Date.now(), index: traderIndex(x) }); a.copyLog.unshift({ at: Date.now(), text: `Empezaste a copiar a ${t!.name}` }); log(a, `Copias a ${t!.name} (simulado)`); }, 'copy'),
  stopCopy: x => act(a => { const k = a.copies.findIndex(c => c.traderId === x); need(k >= 0, 'No sigues a este trader.'); const [c] = a.copies.splice(k, 1), v = copyValue(c), t = TRADERS.find(t => t.id === x)!; post(a, 'SIM', 'copy', `Fin de copia: ${t.name} (simulado)`, settleLegs(c.amount, v - c.amount), x); a.copyLog.unshift({ at: Date.now(), text: `Dejaste de copiar a ${t.name}`, result: v - c.amount }); log(a, `Dejaste de copiar a ${t.name}`); }),
  traders: async () => [], ranking: async () => RANKING, setTrader: async () => { throw new ApiError(ONLY); }, follow: async () => { throw new ApiError(ONLY); }, unfollow: async () => { throw new ApiError(ONLY); },
  // --- USDT de prueba ---
  requestTransfer: (side, amount) => act(a => {
    int(amount, U, 10_000 * U, 'Escribe entre 1 y 10.000 USDT de prueba.'); const t = { id: id(), at: Date.now(), side, amount, state: side === 'deposito' ? 'completada' as const : 'pendiente' as const };
    if (side === 'deposito') { need(a.usdt + amount <= 100_000 * U, 'El máximo de la demostración es 100.000 USDT de prueba.'); post(a, 'USDT', 'billetera', 'Depósito de prueba', [get(ACC.entrada, amount)], t.id); }
    else { need(a.transfers.filter(x => x.state === 'pendiente').length < 5, 'Ya tienes 5 retiros en revisión.'); post(a, 'USDT', 'billetera', 'Retiro de prueba en revisión', [pay(ACC.pendiente, amount)], t.id, 'pendiente'); }
    a.transfers.unshift(t); log(a, side === 'deposito' ? 'Agregaste USDT de prueba' : 'Pediste un retiro de prueba');
  }, 'billetera'),
  startMining: (planId, scenario) => act(a => { const p = PLANS.find(p => p.id === planId); need(p, 'Ese contrato no existe.'); need(['referencia', 'favorable', 'adverso'].includes(scenario), 'Elige un escenario.'); need(a.mining.filter(m => m.day < m.days).length < 10, 'Máximo 10 contratos activos.'); const c = id(); post(a, 'USDT', 'mineria', `Contrato simulado ${p!.name}`, [pay(ACC.mineria, p!.price)], c); a.mining.unshift({ id: c, plan: planId, th: p!.th, days: p!.days, paid: p!.price, scenario, since: Date.now(), day: 0, total: { gross: 0, power: 0, maintenance: 0, fee: 0, net: 0 }, stopped: 0, last: [] }); log(a, `Contrataste minería simulada: ${p!.name}`); }, 'mineria'),
  advanceMining: (x, days) => act(a => {
    const m = a.mining.find(m => m.id === x); need(m && m.day < m.days, 'Ese contrato ya terminó.'); int(days, 1, 365, 'Días no válidos.'); let fee = 0, won = 0; const from = m!.day + 1;
    for (let i = 0; i < days && m!.day < m!.days; i++) { const r = miningDay(m!.id, m!.th, m!.scenario, m!.day++); for (const k of ['gross', 'power', 'maintenance', 'fee', 'net'] as const) m!.total[k] += r[k]; if (r.stopped) m!.stopped++; fee += r.fee; won += r.net; m!.last.unshift({ ...r, day: m!.day }); }
    m!.last.length = Math.min(m!.last.length, 60); if (won + fee) post(a, 'USDT', 'mineria', `Producción simulada, días ${from} a ${m!.day}`, [get(ACC.mineria, won), { from: ACC.mineria, to: ACC.comisiones, amount: fee }], x); if (m!.day === m!.days) log(a, 'Terminó un contrato de minería simulada');
  }, 'mineria'),
  invest: (productId, amount) => act(a => { const p = PRODUCTS.find(p => p.id === productId); need(p, 'Ese producto no existe.'); int(amount, p!.min, 100_000 * U, `El mínimo es ${p!.min / U} USDT de prueba.`); need(a.investments.filter(i => !i.closed).length < 10, 'Máximo 10 inversiones activas.'); const c = id(); post(a, 'USDT', 'inversiones', `Inversión simulada: ${p!.name}`, [pay(ACC.comprometido, amount)], c); a.investments.unshift({ id: c, product: productId, amount, value: amount, fees: 0, month: 0, since: Date.now(), history: [1] }); log(a, `Invertiste en simulación: ${p!.name}`); }, 'inversiones'),
  advanceInvestment: x => act(a => {
    const i = a.investments.find(i => i.id === x); need(i && !i.closed, 'Esa inversión ya terminó.'); const p = PRODUCTS.find(p => p.id === i!.product)!, r = Math.round(i!.value * productMonth(p, i!.id, i!.month)), fee = r > 0 ? Math.round(r * p.fee) : 0; i!.value += r - fee; i!.fees += fee; i!.month++; i!.history.push(i!.value / i!.amount);
    if (fee) post(a, 'USDT', 'inversiones', `Comisión sobre ganancias: ${p.name}`, [{ from: ACC.mercado, to: ACC.comisiones, amount: fee }], x);
    if (i!.month >= p.months) { i!.closed = Date.now(); post(a, 'USDT', 'inversiones', `Fin de inversión simulada: ${p.name}`, settleLegs(i!.amount, i!.value - i!.amount), x); log(a, `Terminó tu inversión simulada: ${p.name}`); }
  }, 'inversiones'),
  // --- Administración ---
  async demoRole(on) { const d = structuredClone(load()), a = d.accounts.find(x => x.user.id === d.current); need(a && !a.blocked, 'Tu sesión terminó. Entra de nuevo.'); a!.role = on ? 'admin' : 'jugador'; d.audit.unshift({ id: id(), at: Date.now(), who: a!.user.name, action: on ? 'Activó el rol de administrador de prueba' : 'Dejó el rol de administrador', reason: 'Botón de la demostración' }); save(d); return view(d, a!); },
  admin: () => admin(),
  setModule: (k, on, reason) => admin(d => { const m = MODULES.find(m => m[0] === k); need(m, 'Ese módulo no existe.'); d.closed = d.closed.filter(x => x !== k); if (!on) d.closed.push(k); return `${on ? 'Abrió' : 'Cerró'} el módulo ${m![1]}`; }, reason),
  blockUser: (u, on, reason) => admin((d, me) => { const a = d.accounts.find(a => a.user.id === u); need(a, 'Esa cuenta no existe.'); need(a !== me, 'No puedes bloquear tu propia cuenta.'); a!.blocked = on; return `${on ? 'Bloqueó' : 'Desbloqueó'} la cuenta de ${a!.user.name}`; }, reason),
  reviewWithdrawal: (u, x, ok, reason) => admin(d => {
    const a = d.accounts.find(a => a.user.id === u), t = a?.transfers.find(t => t.id === x); need(t && t.side === 'retiro' && t.state === 'pendiente', 'Ese retiro ya fue revisado.');
    t!.state = ok ? 'completada' : 'rechazada'; t!.note = reason.trim(); const first = a!.movements.find(m => m.ref === x); if (first) first.state = t!.state;
    post(a!, 'USDT', 'billetera', ok ? 'Retiro de prueba aprobado' : 'Retiro de prueba rechazado: fondos devueltos', [{ from: ACC.pendiente, to: ok ? ACC.salida : ACC.libre, amount: t!.amount }], x); log(a!, ok ? 'Tu retiro de prueba fue aprobado' : 'Tu retiro de prueba fue rechazado'); return `${ok ? 'Aprobó' : 'Rechazó'} un retiro de prueba de ${a!.user.name}`;
  }, reason),
  broker: async () => { need(load().accounts.find(a => a.user.id === load().current)?.role === 'admin', 'Necesitas permiso de administrador.'); return { configured: false }; },
  brokerOrder: async () => { throw new ApiError('Esta función necesita el servidor.'); }
};
}
export const copyValue = (c: { traderId: string; amount: number; index: number }) => Math.round(c.amount * traderIndex(c.traderId) / c.index);
