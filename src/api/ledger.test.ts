import { beforeEach, expect, test, vi } from 'vitest';
import { demoApi as api, reconcile } from './demo';
import { ACC, balances, checkLegs } from './ledger';
import { miningDay, PLANS, productMonth, PRODUCTS, project, U } from './plans';
import { LIVE } from './live';
const box = new Map<string, string>(), KEY = 'invest-hero-demo-v1';
beforeEach(() => { box.clear(); vi.stubGlobal('fetch', async (u: string) => ({ ok: true, json: async () => u.includes('ticker') ? LIVE.filter(a => a.pair).map(a => ({ symbol: a.pair, lastPrice: '100', openPrice: '99' })) : [] })); box.set(KEY, '{"accounts":[],"current":null}'); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }); });
const start = (name = 'Luna') => api.register({ name, email: name.toLowerCase() + '@demo.local', password: 'secreto-123' });
test('todo cuadra después de usar cada módulo, y cada activo suma cero', async () => {
  await start(); await api.buyItem('pico-hierro'); let a = (await api.me())!; await api.buyListing(a.listings[0].id); await api.claimDaily();
  await api.orderStock('AAPL', 'compra', 7); await api.orderStock('AAPL', 'venta', 3); await api.openPosition({ symbol: 'XAU/USD', side: 'alza', amount: 70000 }); a = await api.openPosition({ symbol: 'XAU/USD', side: 'baja', amount: 50000 }); await api.closePosition(a.positions[0].id); await api.copyTrader('kaia', 20000); await api.stopCopy('kaia'); await api.copyTrader('mirella', 30000);
  await api.requestTransfer('deposito', 5000 * U); for (const s of ['referencia', 'favorable', 'adverso'] as const) { a = await api.startMining('galeria', s); await api.advanceMining(a.mining[0].id, 45); await api.advanceMining(a.mining[0].id, 365); }
  for (const p of PRODUCTS) { a = await api.invest(p.id, 100 * U); const id = a.investments[0].id; for (let m = 0; m < p.months; m++) a = await api.advanceInvestment(id); expect(a.investments.find(i => i.id === id)!.closed).toBeTruthy(); await expect(api.advanceInvestment(id)).rejects.toThrow('terminó'); }
  await api.invest('cripto', 60 * U); a = await api.requestTransfer('retiro', 40 * U);
  expect(reconcile(a)).toEqual([]); for (const w of ['VLK', 'SIM', 'USDT'] as const) expect(Object.values(balances(a.movements)[w]).reduce((x, y) => x + y, 0)).toBe(0);
  expect(balances(a.movements).USDT[ACC.pendiente]).toBe(40 * U); expect(balances(a.movements).VLK[ACC.comisiones]).toBeGreaterThan(0);
});
test('la conciliación descubre un saldo alterado', async () => { await start(); const d = JSON.parse(box.get(KEY)!); d.accounts[0].vlk += 1000; box.set(KEY, JSON.stringify(d)); expect(reconcile((await api.me())!)).toHaveLength(1); });
test('las cuentas anteriores al libro se conservan y cuadran', async () => {
  const mv = [{ id: 'b', at: 2, wallet: 'SIM', amount: -5000, text: 'x' }, { id: 'a', at: 1, wallet: 'SIM', amount: 1000000, text: 'x' }, { id: 'c', at: 1, wallet: 'VLK', amount: 1500, text: 'x' }];
  box.set(KEY, JSON.stringify({ current: 'u', accounts: [{ user: { id: 'u', name: 'Vieja', email: 'v@d.l', hero: 0, bio: '', createdAt: 1 }, vlk: 1500, sim: 995000, hero: {}, items: {}, equip: {}, resources: {}, movements: mv, holdings: { RUNA: { qty: 1, cost: 5000 } }, orders: [], watch: [], positions: [], closed: [], copies: [], copyLog: [], activity: [], listings: [], rewardDay: '', missions: [] }] }));
  const a = (await api.me())!; expect(a.vlk).toBe(1500); expect(a.sim).toBe(995000); expect(reconcile(a)).toEqual([]); expect((await api.claimDaily()).vlk).toBe(1550);
});
test('retiros: quedan pendientes, solo un administrador los resuelve y nunca dos veces', async () => {
  await start(); await expect(api.requestTransfer('retiro', 10 * U)).rejects.toThrow('suficientes'); await api.requestTransfer('deposito', 100 * U); await api.requestTransfer('retiro', 30 * U); let a = await api.requestTransfer('retiro', 20 * U); expect(a.usdt).toBe(50 * U);
  const [t2, t1] = a.transfers; await expect(api.reviewWithdrawal(a.user.id, t1.id, true, 'revisado')).rejects.toThrow('permiso'); await expect(api.admin()).rejects.toThrow('permiso');
  await api.demoRole(true); await expect(api.reviewWithdrawal(a.user.id, t1.id, true, '')).rejects.toThrow('motivo'); await api.reviewWithdrawal(a.user.id, t1.id, true, 'revisado'); await expect(api.reviewWithdrawal(a.user.id, t1.id, false, 'otra vez')).rejects.toThrow('ya fue'); await api.reviewWithdrawal(a.user.id, t2.id, false, 'datos incompletos');
  a = (await api.me())!; expect(a.usdt).toBe(70 * U); expect(reconcile(a)).toEqual([]); expect((await api.admin()).audit).toHaveLength(3);
});
test('módulos cerrados y cuentas bloqueadas no operan, pero sí se puede salir', async () => {
  let a = await start(); await api.orderStock('AAPL', 'compra', 1); a = await api.openPosition({ symbol: 'XAU/USD', side: 'alza', amount: 5000 }); await api.demoRole(true); for (const m of ['bolsa', 'trading', 'tienda']) await api.setModule(m, false, 'mantenimiento');
  await expect(api.orderStock('AAPL', 'compra', 1)).rejects.toThrow('cerrado'); await expect(api.buyItem('pico-hierro')).rejects.toThrow('cerrado'); await api.orderStock('AAPL', 'venta', 1); await api.closePosition(a.positions[0].id); await expect(api.blockUser(a.user.id, true, 'prueba')).rejects.toThrow('propia');
  const b = await start('Otra'); await api.login({ email: 'luna@demo.local', password: 'x' }); await api.blockUser(b.user.id, true, 'conducta'); await api.login({ email: 'otra@demo.local', password: 'x' }); await expect(api.claimDaily()).rejects.toThrow('bloqueada'); await expect(api.demoRole(true)).rejects.toThrow();
});
test('montos absurdos no pasan', async () => { await start(); for (const n of [0, -5, NaN, 1.5, Infinity, 1e15]) await expect(api.requestTransfer('deposito', n)).rejects.toThrow(); await expect(api.startMining('veta', 'x' as never)).rejects.toThrow(); expect(() => checkLegs([{ from: 'a', to: 'b', amount: -1 }])).toThrow(); });
test('las simulaciones financieras pueden perder y no garantizan nada', () => {
  for (const p of PLANS) expect(project(p.th, p.days, 'referencia').net).toBeLessThan(p.price); expect(project(200, 365, 'favorable').net).toBeGreaterThan(0);
  for (let d = 0; d < 400; d++) { const r = miningDay('s', 50, 'favorable', d); if (!r.stopped) expect(Math.abs(r.gross - r.power - r.maintenance - r.fee - r.net)).toBeLessThanOrEqual(1); }
  for (const p of PRODUCTS) { const end = Array.from({ length: 400 }, (_, s) => { let v = 1; for (let m = 0; m < p.months; m++) { const r = productMonth(p, 's' + s, m); v *= 1 + (r > 0 ? r * (1 - p.fee) : r); } return v; }), lose = end.filter(v => v < 1).length / 400; console.log(p.id, 'pierde', lose, 'media', (end.reduce((a, b) => a + b) / 400 - 1).toFixed(3)); expect(lose).toBeGreaterThan(.1); }
});
