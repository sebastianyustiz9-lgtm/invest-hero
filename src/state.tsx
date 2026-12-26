import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from './api';
import { asset } from './api/catalog';
import { watchLive } from './api/live';
import { ApiError, type Account } from './api/types';
interface Ctx { acc: Account | null; loading: boolean; busy: boolean; run: (f: () => Promise<Account | void>, ok?: string) => Promise<boolean>; toast: { text: string; bad: boolean } | null }
const C = createContext<Ctx | null>(null);
export const useApp = () => useContext(C)!;
/** Solo para páginas privadas: App garantiza que hay sesión. */
export const useAccount = () => useApp().acc!;
export function AppState({ children }: { children: ReactNode }) {
  const [acc, setAcc] = useState<Account | null>(null), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [toast, setToast] = useState<Ctx['toast']>(null), lock = useRef(false), timer = useRef(0);
  const say = useCallback((text: string, bad = false) => { setToast({ text, bad }); clearTimeout(timer.current); timer.current = window.setTimeout(() => setToast(null), 3600); }, []);
  const run = useCallback<Ctx['run']>(async (f, ok) => {
    if (lock.current) return false; lock.current = true; setBusy(true);          // evita el doble clic
    try { const a = await f(); setAcc(a ?? await api.me()); if (ok) say(ok); return true; } catch (e) { say(e instanceof ApiError ? e.message : 'Algo falló. Inténtalo de nuevo.', true); if (!(e instanceof ApiError)) console.error(e); return false; }
    finally { lock.current = false; setBusy(false); }
  }, [say]);
  useEffect(() => { api.me().then(setAcc).catch(() => say('No hay conexión con el servidor.', true)).finally(() => setLoading(false)); }, [say]);
  const open = (acc?.positions.length || 0) + (acc?.pending.length || 0) + (acc?.alerts.filter(x => !x.hit).length || 0) + (acc?.follows.length || 0), real = !!acc && [...acc.positions, ...acc.pending, ...acc.alerts].some(p => asset(p.symbol)?.live);
  useEffect(() => real ? watchLive(() => {}) : undefined, [real]);
  useEffect(() => { if (!open) return; const t = setInterval(() => { if (!lock.current && !document.hidden) api.me().then(a => { if (!lock.current) setAcc(a); }).catch(() => {}); }, api.demo ? 4000 : 10000); return () => clearInterval(t); }, [open]);
  const hits = acc?.alerts.filter(x => x.hit) || [], seen = useRef<{ id?: string; n: number }>({ n: 0 });
  useEffect(() => { if (acc && seen.current.id === acc.user.id && hits.length > seen.current.n) say(`Alerta: ${hits[0].symbol} llegó a tu precio`); seen.current = { id: acc?.user.id, n: hits.length }; }, [acc, hits.length, say]);
  const v = useMemo(() => ({ acc, loading, busy, run, toast }), [acc, loading, busy, run, toast]); return <C.Provider value={v}>{children}</C.Provider>;
}
export function useNow(ms = 2500) { const [t, set] = useState(Date.now); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]); return t; }
/** Vuelve a dibujar cuando llegan precios reales. */
export function useLive() { const [, set] = useState(0); useEffect(() => watchLive(() => set(n => n + 1)), []); }
export function useRoute() { const get = () => location.hash.slice(1) || 'inicio', [r, set] = useState(get); useEffect(() => { const f = () => { set(get()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return r; }
export const go = (r: string) => { location.hash = r; };
