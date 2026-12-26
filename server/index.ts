import { existsSync, mkdirSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { createApp } from './app';
import { openDb } from './db';
if (existsSync('secretos.env')) loadEnvFile('secretos.env');
const env = process.env, port = Number(env.PUERTO || 8080), host = env.DIRECCION || '127.0.0.1'; mkdirSync('datos-servidor', { recursive: true }); const db = openDb('datos-servidor/invest-hero.db');
if (process.argv[2] === 'admin') { const ok = db.makeAdmin(process.argv[3] || ''); console.log(ok ? 'Listo: esa cuenta ya es administradora.' : 'No hay una cuenta con ese correo. Créala primero en la página.'); db.close(); process.exit(ok ? 0 : 1); }
const { server, tick } = createApp({ db, web: 'dist-servidor', https: env.HTTPS === 'si', proxy: env.DETRAS_DE_PROXY === 'si', env }), t = setInterval(() => void tick(), 5000);
server.on('error', (e: NodeJS.ErrnoException) => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${port} ya está ocupado. Cierra el otro programa.` : e.message); process.exit(1); });
server.listen(port, host, () => console.log(`INVEST-HERO está funcionando. Abre http://localhost:${port}\nPara apagarlo: Ctrl + C`));
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { clearInterval(t); server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 3000).unref(); });
