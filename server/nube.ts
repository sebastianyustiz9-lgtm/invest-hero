// INVEST-HERO en Cloudflare (plan gratis). La página la entrega Cloudflare; /v1 lo atiende un único objeto con su propia base SQLite.
// Es la misma API de siempre (core.ts). Todo sigue siendo de práctica.
import { makeDb, type DbApi, type Sql } from './base';
import { createCore } from './core';
import { DurableObject } from 'cloudflare:workers';
type Row = Record<string, string | number | null>;
interface State { storage: { sql: { exec(q: string, ...v: (string | number | null)[]): { toArray(): Row[] } }; transactionSync<T>(f: () => T): T; getAlarm(): Promise<number | null>; setAlarm(at: number): Promise<void> } }
interface Env { SERVIDOR: { idFromName(n: string): unknown; get(id: unknown): { fetch(r: Request): Promise<Response> } }; ASSETS: { fetch(r: Request): Promise<Response> }; ALPACA_KEY_ID?: string; ALPACA_SECRET_KEY?: string; ADMIN_EMAIL?: string; SOLO_LOCAL?: string }
/** Con gente conectada se revisan las operaciones cada 10 segundos; sin nadie, cada minuto si queda algo abierto. Así cabe en el plan gratis. */
const QUICK = 10e3, SLOW = 60e3, HERE = 120e3;
export class Servidor extends DurableObject {
  private db: DbApi; private core: ReturnType<typeof createCore>; private seen = 0; private due = 0; private store: State['storage'];
  constructor(ctx: State, env: Env) {
    super(ctx, env); this.store = ctx.storage; const { sql } = ctx.storage;
    const driver: Sql = { exec: q => { sql.exec(q); }, prepare: q => ({ get: (...v) => sql.exec(q, ...v).toArray()[0], all: (...v) => sql.exec(q, ...v).toArray(), run: (...v) => { sql.exec(q, ...v).toArray(); } }), tx: f => ctx.storage.transactionSync(f) };
    this.db = makeDb(driver); this.core = createCore({ db: this.db, https: env.SOLO_LOCAL !== 'si', env: { ALPACA_KEY_ID: env.ALPACA_KEY_ID, ALPACA_SECRET_KEY: env.ALPACA_SECRET_KEY } });
    if (env.ADMIN_EMAIL && !this.db.isAdmin(env.ADMIN_EMAIL)) this.db.makeAdmin(env.ADMIN_EMAIL);
  }
  async fetch(r: Request) {
    const now = Date.now(); this.seen = now;
    if (now > this.due || this.due > now + QUICK * 2) { this.due = now + QUICK; await this.store.setAlarm(this.due); }
    const body = async (max: number) => { if (!r.body) return ''; const parts: Uint8Array[] = []; let n = 0; const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { await rd.cancel(); throw new Error('grande'); } parts.push(value); } return Buffer.concat(parts).toString('utf8'); };
    const url = new URL(r.url), out = await this.core.handle({ method: r.method, path: url.pathname, headers: { ...Object.fromEntries(r.headers), host: url.host }, ip: r.headers.get('cf-connecting-ip') || '?', body });
    return new Response(out.body ?? null, { status: out.status, headers: out.headers });
  }
  async alarm() {
    try { await this.core.tick(); } catch (e) { console.error('Falló la revisión:', e); }
    const now = Date.now(), wait = now - this.seen < HERE ? QUICK : this.db.active().length ? SLOW : 0; this.due = wait ? now + wait : 0; if (wait) await this.store.setAlarm(this.due);
  }
}
export default { fetch(r: Request, env: Env) { return new URL(r.url).pathname.startsWith('/v1/') ? env.SERVIDOR.get(env.SERVIDOR.idFromName('invest-hero')).fetch(r) : env.ASSETS.fetch(r); } };
