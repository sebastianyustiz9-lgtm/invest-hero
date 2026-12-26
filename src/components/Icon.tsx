// Un solo juego de iconos: 24×24, relleno dorado, mismo grosor.
const P = {
  inicio: 'M12 2.500 1.500 11.500l1.700 2L4.500 12.400V21h5.500v-6h4v6h5.500v-8.600l1.300 1.100 1.700-2z',
  juego: 'M7.500 6h9a5.500 5.500 0 0 1 5.400 4.600l.9 5.200A2.700 2.700 0 0 1 18 17.700L16 15H8l-2 2.700a2.700 2.700 0 0 1-4.800-1.900l.9-5.200A5.500 5.500 0 0 1 7.500 6zM7 8.500V10H5.500v1.600H7v1.500h1.600v-1.500h1.500V10H8.600V8.500zM15 8.500a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zm2.500 2.400a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200z',
  vlk: 'M9 2c4 0 7 1.300 7 3s-3 3-7 3-7-1.300-7-3 3-3 7-3zM2 7.300C3.500 8.600 6 9.300 9 9.300c1.500 0 3-.2 4.200-.6A7 7 0 0 0 8.500 13C4.800 12.900 2 11.700 2 10zm0 5c1.300 1.200 3.500 1.900 6 2 0 1 .2 2 .6 2.900C4.900 17.100 2 15.800 2 14.200zM16 9.500a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zm-3.300 3.700 2.300 6h2l2.300-6h-2L16 17l-1.300-3.800z',
  trading: 'M4 9h1.300V5.500h1.400V9H8v8H6.700v3.500H5.300V17H4zM10.500 6h1.300V2.500h1.400V6h1.300v8h-1.300v3.500h-1.400V14h-1.300zM17 11h1.300V7.500h1.400V11H21v7h-1.300v3.500h-1.400V18H17z',
  copy: 'M9 3.500a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM1.500 20.500c0-4.500 3-7.500 7.500-7.500s7.500 3 7.500 7.500zM16.500 5a3.300 3.300 0 0 1 .4 6.600h-1.400A5.700 5.700 0 0 0 16 5zm1.700 15.500h4.300c0-4-2-6.700-5.300-7.200l-1.200.2c1.500 1.600 2.200 4 2.200 7z',
  bolsa: 'M12 2 22 7.500V9.500H2V7.500zM4 11h2.800v7H4zM8.700 11h2.500v7H8.700zM12.800 11h2.500v7h-2.500zM17.200 11H20v7h-2.800zM2 19.300h20V22H2z',
  tienda: 'M4 2.500h16l2 6a2.700 2.700 0 0 1-5 1.300 2.900 2.900 0 0 1-5 0 2.900 2.900 0 0 1-5 0A2.700 2.700 0 0 1 2 8.500zM3.500 12.700c1.200.3 2.400 0 3.500-.6v5.400h6v-5c1.400 1 3 1.100 4 .2 1 .5 2.300.6 3.500 0V21.500h-17zM15 14v7.500h3.500V14z',
  billetera: 'M4.500 4H18v3H5a1 1 0 0 0 0 1.500h15A2 2 0 0 1 22 10.500V13h-5a2.500 2.500 0 0 0 0 5h5v1.500a2 2 0 0 1-2 2H4.500A2.500 2.500 0 0 1 2 19V6.500A2.500 2.500 0 0 1 4.500 4zM17 14.200h5v2.600h-5a1.300 1.300 0 0 1 0-2.600z',
  noticias: 'M20 3v15l-7-3.500H9.500L11 21H7l-1.700-6.600A4.500 4.500 0 0 1 6 5.500h7zM21.200 8.500a3 3 0 0 1 0 4z',
  ranking: 'M6 2.500h12V5h3.500c0 4.500-1.500 7-4.500 7.500a5.500 5.500 0 0 1-3.700 2.800V18H17v3.500H7V18h3.700v-2.700A5.500 5.500 0 0 1 7 12.500C4 12 2.500 9.500 2.500 5H6zM6 7H4.700c.2 1.700.7 2.700 1.500 3.200zm12 0-.2 3.200c.8-.5 1.300-1.500 1.500-3.200z',
  mercados: 'M3 14h4v7H3zM10 10h4v11h-4zM17 6h4v15h-4zM3 9.500 9 5l3 2 5.500-5 1.300 1.500L12.200 9.500 9.100 7.400 4.200 11z',
  mineria: 'M2 8.500C6 3.500 12 2 18.500 4.500l1.200-1.200 1.500 1.500-1.200 1.200C22.500 12.500 21 18 16.500 22c1.500-5 1-9.500-1.300-12.200L5 20.500 3.500 19 14 8.600C11.500 6.700 7 6.800 2 8.500z',
  inversion: 'M11 21.500v-7C6 14.500 3 11.500 3 6.500c4.500 0 7.300 1.700 8.500 5C12.300 6.500 15.500 3 21 2.500c0 6.500-3 10.500-8 11v8zM5 21.500h14V23H5z',
  mas: 'M5 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z'
} as const;
export type IconName = keyof typeof P;
export const Icon = ({ n }: { n: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={P[n]} /></svg>;
/** Degradados compartidos; se dibuja una sola vez en App. */
export const Metals = () => <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs><linearGradient id="oro" x2="0" y2="1"><stop stopColor="#fff0bd" /><stop offset=".45" stopColor="#f6b73c" /><stop offset="1" stopColor="#b8741a" /></linearGradient><linearGradient id="acero" x2="0" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#8ea3cf" /></linearGradient></defs></svg>;
const CROWN = 'M8 40 2 13q8 6 13 6Q24 16 32 1q8 15 17 18 5 0 13-6l-6 27zM9 43h46l-1 6H10z';
/** Emblema: la corona sobre la H, como en la capa y el estandarte de la portada. */
export const Crest = () => <svg className="crest-svg" viewBox="0 0 64 100" aria-hidden="true"><g fill="url(#oro)"><path d={CROWN} /><path d="M4 53h22v5h-4v13h20V58h-4v-5h22v5h-5v32h5v6H38v-6h4V78H22v12h4v6H4v-6h5V58H4z" /></g></svg>;
/** Corona con filigrana que va sobre el título. */
export const Crown = () => <svg className="crown" viewBox="0 0 190 56" aria-hidden="true"><g fill="url(#oro)"><g transform="translate(63 2)"><path d={CROWN} /><circle cx="32" cy="1.500" r="2.500" /><circle cx="2" cy="12" r="2.500" /><circle cx="62" cy="12" r="2.500" /></g><path d="M58 38Q34 26 0 34q30-3 46 4-12 1-16 7 14-7 28-3zM132 38q24-12 58-4-30-3-46 4 12 1 16 7-14-7-28-3z" /></g><path fill="#1b2f6b" d="m95 26 5 7-5 7-5-7z" /></svg>;
