import { beforeEach, expect, test, vi } from 'vitest';
import { demoApi as api, positionResult, START_SIM } from './demo';
import { candles, price } from './prices';
import { LIVE } from './live';
const box = new Map<string, string>();
beforeEach(() => { box.clear(); vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => u.includes('ticker') ? LIVE.filter(a => a.pair).map(a => ({ symbol: a.pair, lastPrice: '100', openPrice: '99' })) : [] })); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }); });
const start = async () => { box.set('invest-hero-demo-v1', '{"accounts":[],"current":null}'); return api.register({ name: 'Luna', email: 'luna@demo.local', password: 'secreto-123' }); };
const sum = (a: { movements: { wallet: string; amount: number }[] }, w: string) => a.movements.filter(m => m.wallet === w).reduce((s, m) => s + m.amount, 0);
test('la contraseña nunca se guarda', async () => { await start(); expect([...box.values()].join()).not.toContain('secreto-123'); });
test('los saldos siempre cuadran con el historial y no se mezclan', async () => {
  await start(); await api.buyItem('pico-hierro'); await api.orderStock('AAPL', 'compra', 3); await api.openPosition({ symbol: 'XAU/USD', side: 'baja', amount: 50000 }); await api.copyTrader('kaia', 20000); let a = await api.stopCopy('kaia'); a = await api.closePosition(a.positions[0].id); a = await api.orderStock('AAPL', 'venta', 3);
  expect(a.vlk).toBe(1500 - 120); expect(sum(a, 'VLK')).toBe(a.vlk); expect(sum(a, 'SIM')).toBe(a.sim); expect(a.holdings.AAPL).toBeUndefined(); expect(Math.abs(a.sim - START_SIM)).toBeLessThan(5000);
  expect(sum(a, 'SIM')).toBeLessThan(START_SIM);   // con comisión y sin movimiento de precio, se pierde la comisión
});
test('rechaza trampas y no cambia nada', async () => {
  await start(); for (const f of [() => api.orderStock('AAPL', 'compra', -5), () => api.orderStock('AAPL', 'venta', 1), () => api.orderStock('AAPL', 'compra', 99999), () => api.buyItem('filo-dragon'), () => api.buyItem('nada'), () => api.sellItem('pico-hierro', -1), () => api.sellItem('espada-guardia', 5), () => api.openPosition({ symbol: 'XAU/USD', side: 'alza', amount: NaN }), () => api.claimMission('bolsa')]) await expect(f()).rejects.toThrow();
  const a = (await api.me())!; expect(a.vlk).toBe(1500); expect(a.sim).toBe(START_SIM); expect(a.movements).toHaveLength(2);
});
test('recompensa diaria una sola vez', async () => { await start(); await api.claimDaily(); await expect(api.claimDaily()).rejects.toThrow('hoy'); });
test('sin sesión no se opera', async () => { await start(); await api.logout(); await expect(api.buyItem('pico-hierro')).rejects.toThrow('sesión'); });
test('una posición a la baja gana si el precio cae y nunca pierde más de lo puesto', () => { expect(positionResult({ side: 'baja', amount: 1000, entry: 100 }, 90)).toBe(100); expect(positionResult({ side: 'baja', amount: 1000, entry: 100 }, 900)).toBe(-1000); });
test('los precios son estables y las velas coherentes', () => { const t = 1.8e12; expect(price('RUNA', t)).toBe(price('RUNA', t)); for (const c of candles('RUNA', '1M', 40, t)) { expect(c.h).toBeGreaterThanOrEqual(Math.max(c.o, c.c)); expect(c.l).toBeLessThanOrEqual(Math.min(c.o, c.c)); } });
