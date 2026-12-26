// Contraseñas y sesiones. Nunca se guarda la contraseña ni la llave de la sesión: solo su huella.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const derive = (pass: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pass.normalize('NFKC'), salt, 32, COST, (e, k) => e ? no(e) : ok(k)));
export async function hashPass(pass: string) { const salt = randomBytes(16); return `scrypt$${salt.toString('base64url')}$${(await derive(pass, salt)).toString('base64url')}`; }
export async function checkPass(pass: string, saved: string | undefined) {   // tarda lo mismo exista o no la cuenta
  const [, salt, key] = (saved ?? `scrypt$${'A'.repeat(22)}$${'A'.repeat(43)}`).split('$'), k = await derive(pass, Buffer.from(salt, 'base64url')); return timingSafeEqual(k, Buffer.from(key, 'base64url')) && !!saved;
}
export const token = () => randomBytes(32).toString('base64url');
export const mark = (t: string) => createHash('sha256').update(t).digest('hex');
/** Límite de intentos por ventana de tiempo. */
export function limiter(max: number, ms: number) { const m = new Map<string, { n: number; end: number }>(); return { hit(k: string) { const now = Date.now(); if (m.size > 5000) for (const [x, v] of m) if (v.end < now) m.delete(x); const v = m.get(k); if (!v || v.end < now) { m.set(k, { n: 1, end: now + ms }); return true; } return ++v.n <= max; }, clear: (k: string) => { m.delete(k); } }; }
