// Conexión con la base de datos en Node (SQLite incluida en Node).
import { DatabaseSync } from 'node:sqlite';
import { makeDb } from './base';
export type NodeDb = ReturnType<typeof openDb>;
export function openDb(file: string) {
  const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;');
  const api = makeDb({ exec: q => db.exec(q), prepare: q => { const s = db.prepare(q); return { get: (...v) => s.get(...v), all: (...v) => s.all(...v), run: (...v) => { s.run(...v); } }; }, tx: f => { db.exec('BEGIN IMMEDIATE'); try { f(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } });
  return { ...api, raw: db, close: () => db.close(), /** Copia completa y coherente de la base de datos, con el servidor encendido. */ backup: (file: string) => { db.prepare('VACUUM INTO ?').run(file); } };
}
