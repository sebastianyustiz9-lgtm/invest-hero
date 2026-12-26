import { useApp } from '../../state';
import { Crown, Icon } from '../Icon';
import { Coin, Demo, Vlk } from '../ui';
const down = (e: React.MouseEvent) => { e.preventDefault(); document.getElementById('plataforma')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
export function Hero() {
  const { acc } = useApp();
  return <section className="hero"><picture><source media="(max-width: 760px)" srcSet="./img/portada-movil.webp" /><img className="world" src="./img/portada.webp" width="3000" height="1148" alt="Un guerrero con capa azul y espada mira un castillo iluminado sobre un acantilado con cascadas" /></picture><i className="shade" aria-hidden="true" />
    {[8, 24, 37, 58, 71, 88].map((x, i) => <i key={x} className="spark-dot" aria-hidden="true" style={{ left: x + '%', animationDelay: -i * 2.3 + 's' }} />)}
    <div className="hero-text"><Crown /><h1><span>Invest</span>-<em>Hero</em></h1><p className="claim">Juega, Invierte y <b>Construye tu Imperio</b></p><p>Un ecosistema que une un mundo de juego épico con mercados simulados para aprender.</p><div className="row"><a className="btn big-btn" href={acc ? '#juego' : '#mundo'}><Icon n="juego" />Entrar al Juego</a><a className="btn outline big-btn" href="#plataforma" onClick={down}><Icon n="mercados" />Explorar la Plataforma</a></div></div>
    <aside className="purse"><Coin /><div><small>VELKARYS (VLK)</small><b><Vlk n={acc ? acc.vlk : 1500} /></b><Demo>{acc ? 'Saldo de prueba' : 'De prueba al registrarte'}</Demo></div><a href={acc ? '#billetera' : '#registro'}>{acc ? 'Ver mi billetera' : 'Crear mi billetera'}</a></aside></section>;
}
