import { useState } from 'react';
import { api } from '../api';
import { Card, Field } from '../components/ui';
import { go, useApp } from '../state';
export function Auth({ mode, note }: { mode: string; note?: string }) {
  const { run, busy } = useApp(), [f, set] = useState({ name: '', email: '', password: '' }), [sent, setSent] = useState(false), up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => set({ ...f, [k]: e.target.value }), reg = mode === 'registro', rec = mode === 'recuperar';
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (rec) { if (await run(() => api.requestReset(f.email))) setSent(true); return; } if (await run(() => reg ? api.register(f) : api.login(f)) && location.hash.slice(1) !== mode) return; };
  return <div className="auth"><Card><h1>{reg ? 'Crea tu cuenta' : rec ? 'Recupera tu contraseña' : 'Ingresa al reino'}</h1>{note && <p>{note}</p>}
    {api.demo && <p className="note">{rec ? 'En la demostración no se envían correos.' : 'Es una demostración: tu cuenta queda solo en este navegador. No uses una contraseña que ya tengas en otro sitio. No la comprobamos ni la guardamos.'}</p>}
    {rec && !api.demo ? <p className="note">La recuperación por correo todavía no está activada. Guarda bien tu contraseña.</p> : sent ? <><p>{api.demo ? 'Aquí llegaría un enlace de un solo uso a tu correo. Esa función necesita un servicio de correo.' : 'Si el correo tiene una cuenta, recibirás un enlace para crear una contraseña nueva.'}</p><a className="btn" href="#ingresar">Volver a ingresar</a></>
      : <form onSubmit={submit}>{reg && <Field label="Nombre de héroe" value={f.name} onChange={up('name')} autoComplete="nickname" minLength={3} maxLength={20} required />}<Field label="Correo" type="email" value={f.email} onChange={up('email')} autoComplete="email" required />{!rec && <Field label="Contraseña" type="password" value={f.password} onChange={up('password')} autoComplete={reg ? 'new-password' : 'current-password'} minLength={reg ? 8 : 1} hint={reg ? 'Al menos 8 caracteres.' : undefined} required />}<button className="btn" disabled={busy}>{reg ? 'Crear cuenta' : rec ? 'Enviar enlace' : 'Ingresar'}</button></form>}
    {api.demo && !rec && <button className="btn ghost" disabled={busy} onClick={async () => { if (await run(() => api.guest()) && ['registro', 'ingresar'].includes(location.hash.slice(1))) go('panel'); }}>Probar como invitado</button>}
    <p className="alt">{reg ? <>¿Ya tienes cuenta? <a href="#ingresar">Ingresa</a></> : <>¿Eres nuevo? <a href="#registro">Crea tu cuenta</a>{!rec && <> o <a href="#recuperar">recupera tu contraseña</a></>}</>}</p></Card></div>;
}
