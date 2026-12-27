// Libro contable de doble partida. Cada tramo saca una cantidad de una cuenta y la pone en otra,
// por eso la suma de todas las cuentas de un mismo activo siempre es cero. No depende del navegador:
// el futuro servidor puede usar estas mismas reglas.
export type Asset3 = 'VLK' | 'SIM' | 'USDT';
export type Module = 'tienda' | 'recompensas' | 'bolsa' | 'trading' | 'copy' | 'mineria' | 'inversiones' | 'billetera' | 'sistema';
export type State = 'completada' | 'pendiente' | 'rechazada';
export interface Leg { from: string; to: string; amount: number }
export interface Entry { wallet: Asset3; legs: Leg[] }
/** Cuentas del usuario y cuentas del sistema. Ninguna representa dinero real. */
export const ACC = {
  libre: 'usuario:disponible', comprometido: 'usuario:comprometido', pendiente: 'usuario:pendiente',
  comisiones: 'empresa:comisiones', recompensas: 'juego:recompensas', consumo: 'juego:consumo', jugadores: 'juego:otros-jugadores', traders: 'copy:pago-a-traders',
  mercado: 'simulador:mercado', mineria: 'simulador:mineria', entrada: 'simulador:fondos-de-prueba', salida: 'simulador:retiros-de-prueba', anterior: 'sistema:saldo-anterior'
} as const;
export const ACC_NAMES: Record<string, string> = {
  [ACC.libre]: 'Usuarios: disponible', [ACC.comprometido]: 'Usuarios: comprometido', [ACC.pendiente]: 'Usuarios: operaciones pendientes', [ACC.comisiones]: 'Empresa: comisiones',
  [ACC.recompensas]: 'Juego: recompensas entregadas', [ACC.consumo]: 'Juego: consumo', [ACC.jugadores]: 'Juego: otros jugadores', [ACC.traders]: 'Copy trading: pago a traders', [ACC.mercado]: 'Simulador: resultado de mercado', [ACC.mineria]: 'Simulador: minería', [ACC.entrada]: 'Simulador: fondos de prueba', [ACC.salida]: 'Simulador: retiros de prueba', [ACC.anterior]: 'Sistema: saldo anterior'
};
export const checkLegs = (legs: Leg[]) => { for (const l of legs) if (!Number.isSafeInteger(l.amount) || l.amount < 0 || l.from === l.to) throw new Error('Asiento no válido'); };
export const net = (legs: Leg[], account: string) => legs.reduce((s, l) => s + (l.to === account ? l.amount : 0) - (l.from === account ? l.amount : 0), 0);
/** Saldo de cada cuenta, por activo. */
export function balances(entries: Entry[]) {
  const out: Record<Asset3, Record<string, number>> = { VLK: {}, SIM: {}, USDT: {} };
  for (const e of entries) for (const l of e.legs) { const b = out[e.wallet]; b[l.from] = (b[l.from] || 0) - l.amount; b[l.to] = (b[l.to] || 0) + l.amount; }
  return out;
}
/** Devuelve `principal` desde lo comprometido y reparte la ganancia o la pérdida contra el mercado. */
export const settleLegs = (principal: number, result: number): Leg[] => [
  { from: ACC.comprometido, to: ACC.libre, amount: principal + Math.min(0, result) },
  { from: ACC.comprometido, to: ACC.mercado, amount: Math.max(0, -result) }, { from: ACC.mercado, to: ACC.libre, amount: Math.max(0, result) }];
