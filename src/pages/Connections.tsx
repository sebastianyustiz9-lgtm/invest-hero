import { Card, Demo, Head, Table } from '../components/ui';
import { CLASSES, classOf, SHOWN } from '../api/catalog';
import { liveStatus } from '../api/live';
import { useLive } from '../state';
const S = { vivo: 'En vivo', guardado: 'Precio guardado', cargando: 'Conectando…', sin: 'Sin conexión' };
const ROWS: [string, string, string][] = [['Acciones y ETF', 'Alpaca o DriveWealth', 'Cuenta de práctica, luego contrato de empresa'], ['Índices, materias primas y futuros', 'Interactive Brokers u otro bróker', 'Aprobación del bróker y registro ante autoridades'], ['Criptomonedas', 'OKX u otro exchange', 'Solicitud aprobada y permiso local'], ['Copy trading', 'La misma conexión del exchange o bróker', 'Revisión legal y autorización'], ['Minería', 'Un proveedor de potencia verificable', 'Contrato y costos comprobados'], ['Pagos y retiros', 'Los gestiona el bróker o exchange', 'Verificación de identidad']];
const STEPS: [string, string][] = [['Abres tu cuenta', 'En la empresa autorizada, con tu documento de identidad.'], ['La conectas', 'Das permiso para operar, nunca para retirar.'], ['Operas aquí', 'INVEST-HERO envía la orden y muestra el resultado.'], ['Tu dinero sigue allá', 'La empresa autorizada guarda los fondos y las acciones.']];
export function Connections() {
  useLive(); const b = liveStatus('binance'), f = liveStatus('frankfurter'), tag = (s: keyof typeof S) => <b className={s === 'vivo' ? 'up' : ''}>{S[s]}</b>;
  return <><Head title="Mercados conectados">Qué es real hoy y qué falta para operar con dinero.</Head>
    <Card title="Precios"><Table heads={['Mercado', 'Precio', 'Fuente', 'Estado']} empty="" rows={[...CLASSES.map(c => ({ key: c, cells: [`${SHOWN.filter(a => classOf(a) === c).length} en ${c}`, c === 'Divisas' ? 'Real, una vez al día' : c === 'Metales' ? 'Oro en vivo; el resto, una vez al día' : 'Real, en vivo', c === 'Divisas' ? 'Frankfurter' : c === 'Metales' ? 'Binance y Frankfurter' : 'Binance', tag(c === 'Divisas' ? f : c === 'Metales' && b === 'vivo' ? f : b)] })), { key: 'o', cells: ['Petróleo, bonos y futuros', 'No disponible', 'Ninguna todavía', 'Falta contratar datos'] }]} /><p>Las acciones y los ETF usan el precio de su versión digital en Binance, respaldada por acciones. El oro usa PAXG, un token respaldado por oro físico. Pueden diferir un poco del precio de la bolsa.</p></Card>
    <Card title="Operaciones con dinero real" side={<Demo>Ninguna conectada</Demo>}><Table heads={['Mercado', 'Proveedor en estudio', 'Qué falta']} empty="" rows={ROWS.map(r => ({ key: r[0], cells: r }))} /><p>Todavía no hay acuerdo con ninguna de estas empresas.</p></Card>
    <h2 className="sep">Cómo funcionará</h2><ol className="steps">{STEPS.map(([t, x], i) => <li key={t}><b>{i + 1}</b><div><h3>{t}</h3><p>{x}</p></div></li>)}</ol></>;
}
