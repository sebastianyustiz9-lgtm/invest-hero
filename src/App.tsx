import { useEffect } from 'react';
import { api } from './api';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Metals } from './components/Icon';
import { Auth } from './pages/Auth';
import { Copy } from './pages/Copy';
import { Game, Market, Velkarys } from './pages/Game';
import { Panel, Profile, Wallet } from './pages/Account';
import { Home } from './pages/Home';
import { News, Status, World } from './pages/Public';
import { Stocks } from './pages/Finance';
import { Trading } from './pages/Trading';
import { FullMarket } from './pages/FullMarket';
import { Connections } from './pages/Connections';
import { Broker } from './pages/Broker';
import { Admin } from './pages/Admin';
import { FinancePanel } from './pages/FinancePanel';
import { Invest } from './pages/Invest';
import { Mining } from './pages/Mining';
import { Token } from './pages/Token';
import { PRIVATE, PUBLIC } from './routes';
import { AppState, go, useApp, useRoute } from './state';
const PAGES: Record<string, () => React.ReactNode> = { inicio: Home, mundo: World, noticias: News, estado: Status, panel: Panel, billetera: Wallet, perfil: Profile, juego: Game, velkarys: Velkarys, marketplace: Market, bolsa: Stocks, trading: Trading, mercado: FullMarket, copy: Copy, broker: Broker, conexiones: Connections, finanzas: FinancePanel, inversiones: Invest, mineria: Mining, admin: Admin, 'proyecto-vlk': Token };
const AUTH = ['registro', 'ingresar', 'recuperar'];
export const App = () => <AppState><Shell /></AppState>;
function Shell() {
  const { acc, loading, run, toast } = useApp(), r = useRoute(), priv = PRIVATE.some(p => p.id === r), auth = AUTH.includes(r), Page = PAGES[r] ?? Home;
  useEffect(() => { document.title = [...PRIVATE, ...PUBLIC].find(p => p.id === r && r !== 'inicio')?.name.concat(' | INVEST-HERO') ?? 'INVEST-HERO'; }, [r]);
  useEffect(() => { if (acc && auth) go('panel'); }, [acc, auth]);
  const link = (p: { id: string; name: string }) => <a key={p.id} href={'#' + p.id} aria-current={p.id === r ? 'page' : undefined}>{p.name}</a>, mine = PRIVATE.filter(p => p.id !== 'admin' || acc?.role === 'admin'), groups = [...new Set(mine.map(p => p.group))];
  return <><Metals /><p className="strip">{api.demo ? 'Versión de demostración: todas' : 'Versión de prueba: todas'} las operaciones son simuladas y sin dinero real.</p>
    <Header route={r} />
    {priv && acc ? <div className="app"><nav className="side" aria-label="Módulos">{groups.map(g => <div key={g}><h4>{g}</h4>{mine.filter(p => p.group === g).map(link)}</div>)}<button className="link" onClick={() => run(() => api.logout()).then(() => go('inicio'))}>Cerrar sesión</button></nav><main><Page /></main></div>
      : <main className="wide">{loading ? <p className="empty">Cargando…</p> : auth ? <Auth key={r} mode={r} /> : priv ? <Auth key={r} mode="ingresar" note="Entra para abrir este módulo." /> : <Page />}</main>}
    <Footer />
    <div className={'toast' + (toast ? ' on' : '') + (toast?.bad ? ' bad' : '')} role="status">{toast?.text}</div></>;
}
