export const vlk = (n: number) => n.toLocaleString('es-CL', { useGrouping: true });
export const usd = (cents: number, sign = false) => `${cents < 0 ? '-' : sign && cents > 0 ? '+' : ''}US$ ${(Math.abs(cents) / 100).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true })}`;
export const num = (n: number, d = n < .001 ? 8 : n < .1 ? 5 : n < 10 ? 4 : 2) => n.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
export const pct = (n: number) => Math.abs(n) < 5e-5 ? '0,00%' : `${n > 0 ? '+' : ''}${(n * 100).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
export const when = (t: number) => new Date(t).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const tone = (n: number) => n > 0 ? 'up' : n < 0 ? 'down' : '';
/** "125,50" o "125.50" a centavos; NaN si no se entiende. */
export const cents = (s: string) => /^\d+([.,]\d{1,2})?$/.test(s.trim()) ? Math.round(parseFloat(s.replace(',', '.')) * 100) : NaN;
/** Millonésimas de USDT de prueba. */
export const usdt = (micro: number, sign = false) => { const v = Math.abs(micro) / 1e6; return `${micro < 0 ? '-' : sign && micro > 0 ? '+' : ''}${v.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: v && v < 1 ? 4 : 2, useGrouping: true })} USDT`; };
/** "12,5" a millonésimas; NaN si no se entiende. */
export const micro = (s: string) => /^\d{1,9}([.,]\d{1,6})?$/.test(s.trim()) ? Math.round(parseFloat(s.replace(',', '.')) * 1e6) : NaN;
