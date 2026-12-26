import { useApp } from '../../state';
import { Crest } from '../Icon';
export const Join = () => { const { acc } = useApp(); return <section className="join"><img src="./img/castillo.webp" alt="" loading="lazy" /><Crest /><div><h2>Sé parte de la aventura</h2><p>Crea tu cuenta de prueba y recorre todo el reino.</p></div><a className="btn big-btn" href={acc ? '#panel' : '#registro'}>{acc ? 'Ir a mi panel' : 'Crear cuenta gratis'}</a></section>; };
