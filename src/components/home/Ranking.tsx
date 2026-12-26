import { RANKING } from '../../api/catalog';
import { vlk } from '../../format';
import { useApp } from '../../state';
import { Demo } from '../ui';
import { Block } from './Block';
export function Ranking() {
  const { acc } = useApp();
  return <Block icon="ranking" title="Ranking de jugadores" side={<Demo>De ejemplo</Demo>} className="rank"><ol>{RANKING.slice(0, 3).map((p, i) => <li key={p.name}><span className={'medal m' + (i + 1)}>{i + 1}</span><img src={`./img/heroe-${p.hero + 1}.webp`} alt="" loading="lazy" /><b>{p.name}<small>Nivel {p.level}</small></b><span className="xp">{vlk(p.vlk)}<em> VLK</em></span></li>)}</ol>{acc && <p className="mine">Tú: {acc.user.name}, nivel {acc.hero.level}. El ranking real llegará con el videojuego.</p>}</Block>;
}
