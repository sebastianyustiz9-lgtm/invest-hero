import { NEWS } from '../../news';
import { Block } from './Block';
export const NewsSection = ({ all }: { all?: boolean }) => <Block icon="noticias" title={all ? 'Noticias' : 'Últimas noticias'} side={!all && <a href="#noticias">Ver todas</a>} className={all ? 'news' : 'news one'}>{(all ? NEWS : NEWS.slice(0, 1)).map(n => <article key={n.title}><div className="pic"><img src={n.img} alt="" loading="lazy" style={{ objectPosition: n.at }} /></div><div><h3>{n.title}</h3><p>{n.text}</p><small>{n.tag}</small></div></article>)}</Block>;
