// Servidor web de INVEST-HERO para Node: entrega la página y pasa /v1 al núcleo (core.ts).
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import headers from './cabeceras.json';
import { createCore, type CoreOptions } from './core';
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
export interface Options extends CoreOptions { web: string; proxy?: boolean }
export function createApp({ web, proxy = false, ...rest }: Options) {
  const core = createCore(rest), root = normalize(web);
  const ipOf = (q: IncomingMessage) => (proxy && String(q.headers['x-forwarded-for'] || '').split(',').pop()!.trim()) || q.socket.remoteAddress || '?';
  const read = (q: IncomingMessage) => async (max: number) => { let n = 0; const parts: Buffer[] = []; for await (const c of q) { n += c.length; if (n > max) throw new Error('grande'); parts.push(c); } return Buffer.concat(parts).toString('utf8'); };
  function file(q: IncomingMessage, res: ServerResponse, path: string) {
    if (q.method !== 'GET' && q.method !== 'HEAD') { res.writeHead(405).end(); return; } let p: string; try { p = normalize(join(root, decodeURIComponent(path))); } catch { res.writeHead(400).end(); return; } if (p.includes('\0') || p !== root && !p.startsWith(root + sep)) { res.writeHead(404).end(); return; } if (p === root || path.endsWith('/')) p = join(p, 'index.html');
    if (!existsSync(p) || !statSync(p).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No existe.'); return; } res.setHeader('Content-Type', MIME[extname(p)] || 'application/octet-stream'); res.setHeader('Content-Length', statSync(p).size); res.setHeader('Cache-Control', path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'); if (q.method === 'HEAD') { res.end(); return; } createReadStream(p).on('error', () => res.destroy()).pipe(res);
  }
  const server = createServer(async (q, res) => {
    const path = (q.url || '/').split('?')[0];
    if (!path.startsWith('/v1/')) { for (const [k, v] of Object.entries(headers)) res.setHeader(k, v); if (rest.https) res.setHeader('Strict-Transport-Security', 'max-age=31536000'); return file(q, res, path); }
    const r = await core.handle({ method: q.method || 'GET', path, headers: q.headers, ip: ipOf(q), body: read(q) }); res.writeHead(r.status, r.headers).end(r.body);
  });
  server.requestTimeout = 20000; server.headersTimeout = 10000;
  return { server, tick: core.tick };
}
