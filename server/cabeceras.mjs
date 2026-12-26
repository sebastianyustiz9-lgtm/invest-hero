// Escribe _headers para que Cloudflare entregue la página con las mismas protecciones que el servidor de Node.
import { readFileSync, writeFileSync } from 'node:fs';
const h = JSON.parse(readFileSync(new URL('./cabeceras.json', import.meta.url), 'utf8')), l = o => Object.entries(o).map(([k, v]) => `  ${k}: ${v}\n`).join('');
writeFileSync('dist-servidor/_headers', '/*\n' + l({ ...h, 'Strict-Transport-Security': 'max-age=31536000' }) + '/assets/*\n' + l({ 'Cache-Control': 'public, max-age=31536000, immutable' }));
