// Base de datos del servidor (SQLite). Sirve igual en Node (db.ts) y en Cloudflare (nube.ts). Los saldos viven dentro de cada cuenta y solo cambian con las reglas de engine.ts.
// Los asientos y la auditoría son de solo agregar: la propia base de datos rechaza cambiarlos o borrarlos.
import { mark } from './auth';
import { reconcile, upgrade, type Db, type Store } from '../src/api/engine';
import type { Account, Audit, Listing } from '../src/api/types';
const parse = <T>(x: unknown) => JSON.parse(String(x)) as T;
type Value = string | number | null;
export interface Sql { exec(q: string): void; prepare(q: string): { get(...v: Value[]): Record<string, unknown> | undefined; all(...v: Value[]): Record<string, unknown>[]; run(...v: Value[]): void }; /** Todo o nada. */ tx(f: () => void): void }
export function makeDb(db: Sql) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cuentas(id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, clave TEXT NOT NULL, datos TEXT NOT NULL, activa INTEGER NOT NULL DEFAULT 0) STRICT;
    CREATE INDEX IF NOT EXISTS cuentas_activas ON cuentas(activa) WHERE activa=1;
    CREATE TABLE IF NOT EXISTS copias(cuenta TEXT NOT NULL REFERENCES cuentas(id), trader TEXT NOT NULL REFERENCES cuentas(id), PRIMARY KEY(cuenta,trader)) STRICT, WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS copias_trader ON copias(trader);
    CREATE TABLE IF NOT EXISTS publicos(cuenta TEXT PRIMARY KEY REFERENCES cuentas(id)) STRICT;
    CREATE TABLE IF NOT EXISTS ofertas(id TEXT PRIMARY KEY, cuenta TEXT NOT NULL REFERENCES cuentas(id), fecha INTEGER NOT NULL, datos TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS sesiones(huella TEXT PRIMARY KEY, cuenta TEXT NOT NULL REFERENCES cuentas(id), csrf TEXT NOT NULL, vence INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS asientos(n INTEGER PRIMARY KEY, cuenta TEXT NOT NULL REFERENCES cuentas(id), id TEXT NOT NULL, fecha INTEGER NOT NULL, activo TEXT NOT NULL, monto INTEGER NOT NULL, datos TEXT NOT NULL, UNIQUE(cuenta,id)) STRICT;
    CREATE TABLE IF NOT EXISTS auditoria(n INTEGER PRIMARY KEY, datos TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS ajustes(clave TEXT PRIMARY KEY, valor TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS intentos(clave TEXT PRIMARY KEY, n INTEGER NOT NULL, vence INTEGER NOT NULL) STRICT;`);
  for (const t of ['asientos', 'auditoria']) for (const op of ['UPDATE', 'DELETE']) db.exec(`CREATE TRIGGER IF NOT EXISTS ${t}_${op.toLowerCase()} BEFORE ${op} ON ${t} BEGIN SELECT RAISE(ABORT, '${t}: solo se puede agregar'); END;`);
  const q = {
    one: db.prepare('SELECT datos FROM cuentas WHERE id=?'), all: db.prepare('SELECT datos FROM cuentas'), put: db.prepare('UPDATE cuentas SET datos=?, activa=? WHERE id=?'), add: db.prepare('INSERT INTO cuentas(id,email,clave,datos) VALUES(?,?,?,?)'),
    entry: db.prepare('INSERT INTO asientos(cuenta,id,fecha,activo,monto,datos) VALUES(?,?,?,?,?,?)'), audit: db.prepare('SELECT datos FROM auditoria ORDER BY n DESC LIMIT 200'), addAudit: db.prepare('INSERT INTO auditoria(datos) VALUES(?)'),
    closed: db.prepare("SELECT valor FROM ajustes WHERE clave='cerrados'"), setClosed: db.prepare("INSERT INTO ajustes(clave,valor) VALUES('cerrados',?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor"),
    cred: db.prepare('SELECT id, clave FROM cuentas WHERE email=?'), active: db.prepare('SELECT id FROM cuentas WHERE activa=1'),
    delCopies: db.prepare('DELETE FROM copias WHERE cuenta=?'), addCopy: db.prepare('INSERT INTO copias(cuenta,trader) VALUES(?,?)'), followers: db.prepare('SELECT cuenta id FROM copias WHERE trader=?'), copiers: db.prepare('SELECT DISTINCT cuenta id FROM copias'), addPublic: db.prepare('INSERT OR IGNORE INTO publicos(cuenta) VALUES(?)'), delPublic: db.prepare('DELETE FROM publicos WHERE cuenta=?'), publics: db.prepare('SELECT c.datos, (SELECT COUNT(*) FROM copias k WHERE k.trader=c.id) n FROM publicos p JOIN cuentas c ON c.id=p.cuenta LIMIT 200'),
    offers: db.prepare('SELECT o.datos FROM ofertas o WHERE o.cuenta<>? ORDER BY o.fecha DESC LIMIT 60'), offer: db.prepare('SELECT cuenta FROM ofertas WHERE id=?'), delOffer: db.prepare('DELETE FROM ofertas WHERE id=?'), addOffer: db.prepare('INSERT INTO ofertas(id,cuenta,fecha,datos) VALUES(?,?,?,?)'),
    rank: db.prepare("SELECT datos->>'$.user.name' name, datos->>'$.user.hero' hero, datos->>'$.hero.level' level, datos->>'$.vlk' vlk FROM cuentas WHERE datos->>'$.blocked'=0 ORDER BY CAST(datos->>'$.vlk' AS INTEGER) DESC LIMIT 5"),
    tries: db.prepare('SELECT n, vence FROM intentos WHERE clave=?'), setTries: db.prepare('INSERT INTO intentos(clave,n,vence) VALUES(?,?,?) ON CONFLICT(clave) DO UPDATE SET n=excluded.n, vence=excluded.vence'), delTries: db.prepare('DELETE FROM intentos WHERE clave=?'), sweepTries: db.prepare('DELETE FROM intentos WHERE vence<=?'),
    session: db.prepare('SELECT cuenta, csrf FROM sesiones WHERE huella=? AND vence>?'), addSession: db.prepare('INSERT INTO sesiones(huella,cuenta,csrf,vence) VALUES(?,?,?,?)'), endSession: db.prepare('DELETE FROM sesiones WHERE huella=?'), sweep: db.prepare('DELETE FROM sesiones WHERE vence<=?')
  };
  const tx = db.tx;
  const busy = (a: Account) => a.positions.length || a.pending.length || a.alerts.some(x => !x.hit) || a.follows.length ? 1 : 0;
  const entries = (a: Account, from: number) => { for (const m of a.movements.slice(0, a.movements.length - from).reverse()) q.entry.run(a.user.id, m.id, m.at, m.wallet, m.amount, JSON.stringify(m)); };
  const check = (a: Account) => { const bad = reconcile(a); if (bad.length) throw new Error(`El libro no cuadra (${a.user.id}): ${bad.join('; ')}`); };
  /** Índices para buscar copias, traders públicos y ofertas sin leer todas las cuentas. */
  const index = (a: Account, old: Account) => {
    const f = (x: Account) => x.follows.map(y => y.trader).sort().join(); if (f(a) !== f(old)) { q.delCopies.run(a.user.id); for (const x of a.follows) q.addCopy.run(a.user.id, x.trader); }
    const on = !!a.trader && !a.blocked; if (on !== (!!old.trader && !old.blocked)) (on ? q.addPublic : q.delPublic).run(a.user.id);
    const show = (x: Account) => x.blocked ? [] : x.listings.filter(l => l.mine), now = new Set(show(a).map(l => l.id)), was = new Set(show(old).map(l => l.id)); for (const l of was) if (!now.has(l)) q.delOffer.run(l); for (const l of show(a)) if (!was.has(l.id)) q.addOffer.run(l.id, a.user.id, Date.now(), JSON.stringify({ ...l, mine: false }));
  };
  /** Datos para una petición. `all` solo lo usa administración; una lista agrega otras cuentas (por ejemplo, el vendedor). Todo se guarda en una sola transacción o no se guarda nada. */
  const store = (me: string, all: boolean | string[] = false): Store => {
    let was = new Map<string, { json: string; n: number }>(), nAudit = 0, wasClosed = '[]';
    return {
      load(): Db {
        const rows = (all === true ? q.all.all() : [...new Set([me, ...(all || [])])].map(x => q.one.get(x)).filter(Boolean)) as { datos: string }[], accounts = upgrade({ accounts: rows.map(r => parse<Account>(r.datos)) }).accounts, audit = all === true ? (q.audit.all() as { datos: string }[]).map(r => parse<Audit>(r.datos)) : [];
        wasClosed = String((q.closed.get() as { valor: string } | undefined)?.valor ?? '[]'); was = new Map(accounts.map((a, i) => [a.user.id, { json: rows[i].datos, n: a.movements.length }])); nAudit = audit.length; return { accounts, current: me, closed: parse(wasClosed), audit };
      },
      save(d) { tx(() => {
        for (const a of d.accounts) { const old = was.get(a.user.id), json = JSON.stringify(a); if (!old || old.json === json) continue; check(a); q.put.run(json, busy(a), a.user.id); entries(a, old.n); index(a, upgrade({ accounts: [parse<Account>(old.json)] }).accounts[0]); }
        for (const x of d.audit.slice(0, d.audit.length - nAudit).reverse()) q.addAudit.run(JSON.stringify(x)); const c = JSON.stringify(d.closed); if (c !== wasClosed) q.setClosed.run(c);
      }); }
    };
  };
  return {
    account(x: string) { const r = q.one.get(x) as { datos: string } | undefined; return r && upgrade({ accounts: [parse<Account>(r.datos)] }).accounts[0]; },
    followers: (x: string) => (q.followers.all(x) as { id: string }[]).map(r => r.id), copiers: () => (q.copiers.all() as { id: string }[]).map(r => r.id), publics: () => (q.publics.all() as { datos: string; n: number }[]).map(r => ({ a: upgrade({ accounts: [parse<Account>(r.datos)] }).accounts[0], n: r.n })),
    offers: (me: string) => (q.offers.all(me) as { datos: string }[]).map(r => parse<Listing>(r.datos)), seller: (x: string) => (q.offer.get(x) as { cuenta: string } | undefined)?.cuenta, ranking: () => q.rank.all().map(r => ({ name: String(r.name), hero: Number(r.hero), level: Number(r.level), vlk: Number(r.vlk) })),
    /** Límite de intentos guardado en la base: no se borra si el servidor se reinicia. La clave va como huella. */
    limit: (kind: string, max: number, ms: number) => ({
      hit(x: string) { const k = mark(kind + x), now = Date.now(), v = q.tries.get(k) as { n: number; vence: number } | undefined; if (!v || v.vence < now) { q.sweepTries.run(now); q.setTries.run(k, 1, now + ms); return true; } if (v.n >= max) return false; q.setTries.run(k, v.n + 1, v.vence); return true; },
      clear: (x: string) => { q.delTries.run(mark(kind + x)); }
    }),
    store, check,
    create(a: Account, hash: string) { check(a); tx(() => { q.add.run(a.user.id, a.user.email, hash, JSON.stringify(a)); entries(a, 0); }); },
    credentials: (email: string) => q.cred.get(email) as { id: string; clave: string } | undefined, active: () => (q.active.all() as { id: string }[]).map(x => x.id),
    session: (h: string) => q.session.get(h, Date.now()) as { cuenta: string; csrf: string } | undefined, addSession: (h: string, who: string, csrf: string, until: number) => { q.sweep.run(Date.now()); q.addSession.run(h, who, csrf, until); }, endSession: (h: string) => { q.endSession.run(h); },
    audit: (x: Audit) => { q.addAudit.run(JSON.stringify(x)); },
    isAdmin: (email: string) => { const c = q.cred.get(email.trim().toLowerCase()); return !!c && parse<Account>(q.one.get(String(c.id))!.datos).role === 'admin'; },
    /** Da el primer permiso de administrador desde la consola del servidor. */
    makeAdmin(email: string) { const c = q.cred.get(email.trim().toLowerCase()) as { id: string } | undefined; if (!c) return false; const s = store(c.id), d = structuredClone(s.load()); d.accounts[0].role = 'admin'; s.save(d); q.addAudit.run(JSON.stringify({ id: crypto.randomUUID(), at: Date.now(), who: 'Consola del servidor', action: `Dio permiso de administrador a ${d.accounts[0].user.name}`, reason: 'Comando admin' } satisfies Audit)); return true; }
  };
}
export type DbApi = ReturnType<typeof makeDb>;
