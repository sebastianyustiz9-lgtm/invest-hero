import { lazy, Suspense, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Item, Movement } from '../api/types';
import { Crest } from './Icon';
import { usd, vlk, when } from '../format';
export const Logo = ({ small }: { small?: boolean }) => <a href="#inicio" className={'logo' + (small ? ' small' : '')} aria-label="INVEST-HERO, inicio"><Crest /><span><b>Invest</b>-<em>Hero</em></span></a>;
export const Coin = () => <svg className="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#b8791c" /><circle cx="12" cy="12" r="9.500" fill="#ffcf5c" /><path fill="#8d5a12" d="M6.500 7.500h3.200L12 14l2.300-6.500h3.200L13.600 17h-3.200z" /></svg>;
export const Vlk = ({ n, sign }: { n: number; sign?: boolean }) => <span className="vlk"><Coin />{sign && n > 0 ? '+' : ''}{vlk(n)}<small> VLK</small></span>;
export const Demo = ({ children = 'Demo' }: { children?: ReactNode }) => <span className="demo">{children}</span>;
export const Card = ({ title, side, children, className = '' }: { title?: ReactNode; side?: ReactNode; children: ReactNode; className?: string }) => <section className={'card ' + className}>{title && <header><h3>{title}</h3>{side}</header>}{children}</section>;
export const Head = ({ title, children, side }: { title: string; children?: ReactNode; side?: ReactNode }) => <div className="head"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{side}</div>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;
export const Bar = ({ v, max, label }: { v: number; max: number; label: string }) => <div className="bar" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemax={max}><i style={{ width: Math.min(100, v / max * 100) + '%' }} /></div>;
export function Tabs<T extends string>({ list, value, set, label }: { list: readonly (readonly [T, string])[]; value: T; set: (v: T) => void; label: string }) { return <div className="tabs" role="group" aria-label={label}>{list.map(([k, n]) => <button type="button" key={k} aria-pressed={k === value} onClick={() => set(k)}>{n}</button>)}</div>; }
export function Field({ label, hint, ...p }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) { const id = useId(); return <div className="field"><label htmlFor={id}>{label}</label><input id={id} aria-describedby={hint ? id + 'h' : undefined} {...p} />{hint && <small id={id + 'h'}>{hint}</small>}</div>; }
export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) { const r = useRef<HTMLDialogElement>(null); useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close(); }, []); return <dialog ref={r} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === r.current) close(); }} aria-label={title}><div><h2>{title}</h2>{children}</div></dialog>; }
/** Tabla que en el teléfono se convierte en fichas. */
export function Table({ heads, rows, empty }: { heads: string[]; rows: { key: string; cells: ReactNode[] }[]; empty: string }) { return rows.length ? <table><thead><tr>{heads.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r.key}>{r.cells.map((c, i) => <td key={i} data-l={heads[i]}>{c}</td>)}</tr>)}</tbody></table> : <Empty>{empty}</Empty>; }
export function Movements({ list, max = 12 }: { list: Movement[]; max?: number }) { const [all, set] = useState(false), show = all ? list : list.slice(0, max); return <><ul className="moves">{show.map(m => <li key={m.id}><span>{m.text}<small>{when(m.at)}</small></span><b className={m.amount > 0 ? 'up' : ''}>{m.wallet === 'VLK' ? <Vlk n={m.amount} sign /> : usd(m.amount, true)}</b></li>)}</ul>{list.length > max && <button className="link" onClick={() => set(!all)}>{all ? 'Ver menos' : `Ver los ${list.length} movimientos`}</button>}</>; }

const Visor3D = lazy(() => import('./Visor3D'));
const Img = ({ i }: { i: Item }) => <img src={`./img/objetos/${i.id}.webp`} alt={i.name} loading="lazy" />, tone = (i: Item) => 'art r-' + i.rarity.slice(0, 2);
/** Imagen del objeto. Con `ver`, al tocarla se abre el modelo 3D. */
export function ItemArt({ i, ver }: { i: Item; ver?: boolean }) {
  const [open, set] = useState(false);
  if (!ver) return <div className={tone(i)}><Img i={i} /></div>;
  return <><button type="button" className={tone(i)} onClick={() => set(true)} aria-label={`Ver ${i.name} en 3D`}><Img i={i} /><span className="tag3d">Ver en 3D</span></button>{open && <Dialog title={i.name} close={() => set(false)}><Suspense fallback={<div className="visor"><Img i={i} /></div>}><Visor3D id={i.id} name={i.name} /></Suspense><p>{i.text}</p><button type="button" className="btn ghost" onClick={() => set(false)}>Cerrar</button></Dialog>}</>;
}
