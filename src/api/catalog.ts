// Datos DEMOSTRATIVOS, salvo LIVE (mercados con precio real). Los activos `old` son los inventados de la primera demo: ya no se ofrecen.
import { LIVE } from './live';
import type { Asset, Item, Trader } from './types';
const I = (id: string, name: string, kind: Item['kind'], rarity: Item['rarity'], price: number, level: number, icon: string, color: string, text: string, bonus?: string, gives?: Item['gives']): Item => ({ id, name, kind, rarity, price, level, icon, color, text, bonus, gives });
export const ITEMS: Item[] = [
  I('pico-hierro', 'Pico de hierro', 'herramienta', 'común', 120, 1, 'pico', '#a9b7d6', 'Para las primeras vetas de los Montes de Cristal.', '+5% minería'),
  I('hacha-roble', 'Hacha de roble', 'herramienta', 'común', 110, 1, 'hacha', '#c98f55', 'Ligera y equilibrada para el Bosque Viejo.', '+5% tala'),
  I('cana-plata', 'Caña de plata', 'herramienta', 'raro', 340, 4, 'cana', '#9fd0ff', 'Los peces del Lago Sereno no la ven venir.', '+12% pesca'),
  I('pico-runico', 'Pico rúnico', 'herramienta', 'épico', 980, 9, 'pico', '#62b6ff', 'Resuena cuando hay cristal cerca.', '+22% minería'),
  I('espada-guardia', 'Espada de la guardia', 'arma', 'común', 180, 1, 'espada', '#cfd8ef', 'La reciben los defensores de la muralla.', '+8 ataque'),
  I('arco-elfo', 'Arco élfico', 'arma', 'raro', 520, 5, 'arco', '#5fd08a', 'Madera viva que se curva sola.', '+17 ataque'),
  I('baston-astral', 'Bastón astral', 'arma', 'épico', 1250, 10, 'baston', '#6fb4ff', 'Guarda la luz de una estrella caída.', '+31 ataque'),
  I('filo-dragon', 'Filo del dragón', 'arma', 'legendario', 3400, 18, 'espada', '#ff9a3d', 'Forjada en la guarida, nunca se enfría.', '+58 ataque'),
  I('peto-acero', 'Peto de acero', 'armadura', 'común', 210, 1, 'peto', '#a9b7d6', 'Abollado, pero de confianza.', '+10 defensa'),
  I('escudo-real', 'Escudo del reino', 'armadura', 'raro', 560, 6, 'escudo', '#d84a56', 'Lleva el emblema de la ciudad.', '+19 defensa'),
  I('coraza-aurea', 'Coraza áurea', 'armadura', 'legendario', 3600, 18, 'peto', '#ffc04a', 'Solo la viste quien venció al Dragón.', '+62 defensa'),
  I('capa-carmesi', 'Capa carmesí', 'cosmetico', 'raro', 420, 1, 'capa', '#c22f3c', 'Solo apariencia. No mejora atributos.'),
  I('corona-invierno', 'Corona de invierno', 'cosmetico', 'épico', 1100, 1, 'corona', '#8fd3ff', 'Solo apariencia. No mejora atributos.'),
  I('dragoncito', 'Dragón compañero', 'cosmetico', 'legendario', 2600, 1, 'dragon', '#ff6b5a', 'Te sigue por el mundo. No mejora atributos.'),
  I('paquete-inicio', 'Paquete del aventurero', 'paquete', 'común', 260, 1, 'cofre', '#d09a4a', 'Hierro, madera y pociones para empezar.', undefined, { hierro: 40, madera: 60, pociones: 5 }),
  I('paquete-forja', 'Paquete de la forja', 'paquete', 'raro', 640, 5, 'cofre', '#6fb4ff', 'Materiales para fabricar equipo.', undefined, { hierro: 140, cristal: 12, pociones: 6 })
];
export const item = (id: string) => ITEMS.find(i => i.id === id);
const A = (symbol: string, name: string, sector: string, market: Asset['market'], base: number, vol: number, text: string): Asset => ({ symbol, name, sector, market, base, vol, text, old: true });
export const ASSETS: Asset[] = [
  ...LIVE,
  A('FRJA', 'Forja Austral', 'Industria', 'bolsa', 84.2, .16, 'Fabrica herramientas y piezas metálicas.'), A('GRFO', 'Grifo Logística', 'Transporte', 'bolsa', 41.75, .2, 'Reparto aéreo y terrestre entre ciudades.'),
  A('RUNA', 'Runa Software', 'Tecnología', 'bolsa', 212.4, .3, 'Programas de gestión para comercios.'), A('ALQM', 'Alquimia Salud', 'Salud', 'bolsa', 128.9, .22, 'Investigación y venta de medicamentos.'),
  A('MLNO', 'Molino Real', 'Alimentos', 'bolsa', 36.1, .1, 'Harinas, panadería y distribución.'), A('FARO', 'Faro Energía', 'Energía', 'bolsa', 58.6, .18, 'Parques eólicos y solares.'),
  A('CSTL', 'Castillo Inmuebles', 'Inmobiliario', 'bolsa', 22.45, .13, 'Alquiler de oficinas y bodegas.'), A('DRKO', 'Drako Estudios', 'Entretenimiento', 'bolsa', 74.3, .36, 'Produce videojuegos y series.'),
  A('RNO50', 'Índice Reino 50', 'Índice', 'trading', 4820, .12, 'Conjunto inventado de 50 empresas.'), A('OROX', 'Oro enano', 'Materia prima', 'trading', 1935, .11, 'Metal precioso del mercado de práctica.'),
  A('CRST', 'Cristal azul', 'Materia prima', 'trading', 312, .34, 'Muy variable y de poco volumen.'), A('NRTE', 'Corona del Norte', 'Moneda inventada', 'trading', 1.084, .06, 'Divisa inventada frente al dólar de práctica.'),
  A('VNTO', 'Energía del viento', 'Energía', 'trading', 71.8, .28, 'Contrato de energía de práctica.'),
  A('TEC20', 'Índice Torre 20', 'Índice', 'trading', 1260, .24, 'Conjunto inventado de 20 empresas de tecnología.'), A('PLTA', 'Plata lunar', 'Materia prima', 'trading', 24.6, .2, 'Metal inventado.'), A('TRGO', 'Trigo del valle', 'Materia prima', 'trading', 212, .16, 'Cosecha inventada.'),
  A('F-RNO', 'Fondo Reino 50', 'ETF', 'trading', 96.4, .12, 'Fondo inventado que sigue al índice Reino 50.'), A('F-SOL', 'Fondo Energía Limpia', 'ETF', 'trading', 38.2, .24, 'Fondo inventado de empresas de energía.')
];
/** Lo que se ofrece hoy: solo mercados con precio real. */
export const SHOWN = ASSETS.filter(a => !a.old);
/** Mercados que muestra la pantalla de trading. */
export const CLASSES = ['Criptomonedas', 'Divisas', 'Metales', 'Acciones', 'ETF'] as const;
export type Class = typeof CLASSES[number];
export const classOf = (a: Asset): Class => a.sector === 'ETF' ? 'ETF' : a.market === 'bolsa' ? 'Acciones' : a.sector === 'Criptomoneda' ? 'Criptomonedas' : ['Divisa', 'Moneda inventada'].includes(a.sector) ? 'Divisas' : 'Metales';
/** Apalancamiento máximo y comisión simulada (parte del total operado). */
export const RULES: Record<Class, { lev: number; fee: number }> = { Criptomonedas: { lev: 2, fee: .001 }, Divisas: { lev: 20, fee: .0002 }, Metales: { lev: 20, fee: .0003 }, Acciones: { lev: 5, fee: .001 }, ETF: { lev: 5, fee: .001 } };
export const feeOf = (a: Asset, total: number) => Math.ceil(total * RULES[classOf(a)].fee);
export const asset = (s: string) => ASSETS.find(a => a.symbol === s);
export const TRADERS: Trader[] = [
  { id: 'mirella', name: 'Mirella Voss', style: 'Prudente, índices', risk: 2, symbol: 'T-MIR', vol: .1, text: 'Pocas operaciones y posiciones pequeñas.' }, { id: 'bruno', name: 'Bruno Cárdel', style: 'Tendencias', risk: 3, symbol: 'T-BRU', vol: .24, text: 'Sigue movimientos de varios días y corta las pérdidas.' },
  { id: 'kaia', name: 'Kaia Thorn', style: 'Muy activa, corto plazo', risk: 5, symbol: 'T-KAI', vol: .5, text: 'Muchas operaciones al día. Sus caídas son grandes.' }, { id: 'osric', name: 'Osric Vale', style: 'Materias primas', risk: 4, symbol: 'T-OSR', vol: .34, text: 'Opera metales y energía.' }
];
export const HEROES = [['Caballero Novato', 'Defensa'], ['Arquera Élite', 'Distancia'], ['Mago Supremo', 'Magia'], ['Rey Dragón', 'Fuego']] as const;
/** Jugadores inventados para mostrar cómo se verá el ranking. */
export const RANKING = [{ name: 'Lyra del Alba', hero: 1, level: 42, vlk: 125430 }, { name: 'Dorian Acero', hero: 0, level: 38, vlk: 98750 }, { name: 'Vesper Azul', hero: 2, level: 36, vlk: 87320 }, { name: 'Ignar', hero: 3, level: 33, vlk: 71905 }, { name: 'Nimue', hero: 1, level: 31, vlk: 64280 }];
