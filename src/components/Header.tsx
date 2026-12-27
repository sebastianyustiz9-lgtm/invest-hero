import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { PRIVATE, PUBLIC } from '../routes';
import { go, useApp } from '../state';
import { Icon, type IconName } from './Icon';
import { Logo, Vlk } from './ui';
const MAIN: [string, string, IconName][] = [['inicio', 'Inicio', 'inicio'], ['mundo', 'Videojuego', 'juego'], ['bolsa', 'Bolsa', 'bolsa'], ['trading', 'Trading', 'trading'], ['copy', 'Copy Trading', 'copy'], ['marketplace', 'Tienda', 'tienda']];
const MORE: [string, string, IconName][] = [['broker', 'Mi bróker', 'billetera'], ['mercado', 'Mercado completo', 'mercados'], ['inversiones', 'Inversiones', 'inversion'], ['mineria', 'Minería', 'mineria'], ['finanzas', 'Panel financiero', 'mercados'], ['proyecto-vlk', 'Qué es VELKARYS', 'vlk'], ['billetera', 'Billetera', 'billetera'], ['noticias', 'Noticias', 'noticias'], ['estado', 'Estado del proyecto', 'mercados']];
export function Header({ route }: { route: string }) {
  const { acc, run } = useApp(), [menu, setMenu] = useState(false), [more, setMore] = useState(false), [solid, setSolid] = useState(false), box = useRef<HTMLDivElement>(null), cur = (id: string) => id === route ? 'page' as const : undefined;
  useEffect(() => { setMenu(false); setMore(false); }, [route]);
  useEffect(() => { const f = () => setSolid(scrollY > 40); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { if (!more) return; const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setMore(false); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMore(false); }; addEventListener('pointerdown', out); addEventListener('keydown', esc); return () => { removeEventListener('pointerdown', out); removeEventListener('keydown', esc); }; }, [more]);
  const mine = PRIVATE.filter(p => p.id !== 'admin' || acc?.role === 'admin'), groups = [...new Set(mine.map(p => p.group))];
  return <><header className={'top' + (route === 'inicio' && !solid && !menu ? ' clear' : '')}><Logo /><nav className="pub" aria-label="Principal">{MAIN.map(([id, n, i]) => <a key={id} href={'#' + id} aria-current={cur(id)}><Icon n={i} />{n}</a>)}<div className="more" ref={box}><button aria-expanded={more} aria-controls="mas" onClick={() => setMore(!more)}><Icon n="mas" />Más</button>{more && <div id="mas">{MORE.map(([id, n, i]) => <a key={id} href={'#' + id} aria-current={cur(id)} onClick={() => setMore(false)}><Icon n={i} />{n}</a>)}</div>}</div></nav>
    <div className="who">{acc ? <><a href="#velkarys" className="bal"><Vlk n={acc.vlk} /></a><a className="btn small" href="#panel">Mi panel</a></> : <><a className="btn ghost small" href="#ingresar">Iniciar sesión</a><a className="btn small" href="#registro">Registrarse</a></>}<button className="burger" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>Menú</button></div></header>
    {menu && <nav id="menu" className="drawer" aria-label="Menú"><div><h4>Sitio</h4>{PUBLIC.map(p => <a key={p.id} href={'#' + p.id} aria-current={cur(p.id)}>{p.name}</a>)}{!acc && <a href="#ingresar">Iniciar sesión</a>}</div>{groups.map(g => <div key={g}><h4>{g}</h4>{mine.filter(p => p.group === g).map(p => <a key={p.id} href={'#' + p.id} aria-current={cur(p.id)}>{p.name}</a>)}</div>)}{acc && <button className="link" onClick={() => run(() => api.logout()).then(() => go('inicio'))}>Cerrar sesión</button>}</nav>}</>;
}
