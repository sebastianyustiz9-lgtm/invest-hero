import { useEffect, useState } from 'react';
import { api } from '../../api';
import type { Rank } from '../../api/types';
import { vlk } from '../../format';
import { useApp } from '../../state';
import { Demo, Empty } from '../ui';
import { Block } from './Block';
export function Ranking() {
  const { acc } = useApp(), [list, set] = useState<Rank[]>([]); useEffect(() => { api.ranking().then(set).catch(() => {}); }, [acc?.vlk]);
  return <Block icon="ranking" title="Ranking de jugadores" side={<Demo>{api.demo ? 'De ejemplo' : 'Por VELKARYS'}</Demo>} className="rank">{list.length ? <ol>{list.slice(0, 3).map((p, i) => <li key={i + p.name}><span className={'medal m' + (i + 1)}>{i + 1}</span><img src={`./img/heroe-${p.hero + 1}.webp`} alt="" loading="lazy" /><b>{p.name}<small>Nivel {p.level}</small></b><span className="xp">{vlk(p.vlk)}<em> VLK</em></span></li>)}</ol> : <Empty>Todavía no hay jugadores.</Empty>}{acc && <p className="mine">Tú: {acc.user.name}, nivel {acc.hero.level}.{api.demo && ' El ranking real llegará con el servidor.'}</p>}</Block>;
}
