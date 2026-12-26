import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnvFile } from 'node:process';
import { createApp } from './app';
import { openDb } from './db';
if (existsSync('secretos.env')) loadEnvFile('secretos.env');
const env = process.env, port = Number(env.PUERTO || env.PORT || 8080), host = env.DIRECCION || '127.0.0.1', dir = env.CARPETA_DATOS || 'datos-servidor', copies = join(dir, 'respaldos'); mkdirSync(copies, { recursive: true }); const db = openDb(join(dir, 'invest-hero.db'));
if (process.argv[2] === 'admin') { const ok = db.makeAdmin(process.argv[3] || ''); console.log(ok ? 'Listo: esa cuenta ya es administradora.' : 'No hay una cuenta con ese correo. Créala primero en la página.'); db.close(); process.exit(ok ? 0 : 1); }
const { server, tick } = createApp({ db, web: 'dist-servidor', https: env.HTTPS === 'si', proxy: env.DETRAS_DE_PROXY === 'si', env }), t = setInterval(() => void tick(), 5000);
/** Un respaldo por día; se conservan los últimos 7. */
function backup() { const f = join(copies, `invest-hero-${new Date().toISOString().slice(0, 10)}.db`); try { if (!existsSync(f)) db.backup(f); for (const x of readdirSync(copies).filter(x => /^invest-hero-\d{4}-\d\d-\d\d\.db$/.test(x)).sort().slice(0, -7)) rmSync(join(copies, x)); } catch (e) { console.error('No se pudo hacer el respaldo:', e); } }
backup(); setInterval(backup, 36e5).unref();
server.on('error', (e: NodeJS.ErrnoException) => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${port} ya está ocupado. Cierra el otro programa.` : e.message); process.exit(1); });
server.listen(port, host, () => console.log(`INVEST-HERO está funcionando. Abre http://localhost:${port}\nPara apagarlo: Ctrl + C`));
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { clearInterval(t); server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 3000).unref(); });
