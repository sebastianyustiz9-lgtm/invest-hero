import type { Asset3, Leg, Module, State } from './ledger';
import type { DayResult, Scenario } from './plans';
// Contrato entre el sitio y el servidor. El videojuego en Godot usará los mismos datos.
export type Slot = 'arma' | 'armadura' | 'herramienta' | 'cosmetico';
export type Kind = Slot | 'paquete';
export interface Item { id: string; name: string; kind: Kind; rarity: 'común' | 'raro' | 'épico' | 'legendario'; price: number; level: number; text: string; icon: string; color: string; bonus?: string; gives?: Record<string, number> }
export interface Asset { symbol: string; name: string; sector: string; market: 'bolsa' | 'trading'; base: number; vol: number; text: string; /** Fuente de precio real; sin ella el activo es inventado. */ live?: 'binance' | 'frankfurter'; /** Nombre del par en la fuente. */ pair?: string; /** Activo inventado de la primera demo: ya no se ofrece, pero se puede vender o cerrar. */ old?: boolean }
export interface Trader { id: string; name: string; style: string; risk: 1 | 2 | 3 | 4 | 5; symbol: string; vol: number; text: string }

/** Enteros siempre. SIM: centavos de práctica. USDT: millonésimas de USDT de prueba. VLK: unidades.
 *  `amount` es el efecto en el saldo disponible; `legs` dice de qué cuenta a qué cuenta fue cada parte. */
export interface Movement { id: string; at: number; wallet: Asset3; amount: number; text: string; module: Module; state: State; ref?: string; legs: Leg[] }
export interface Transfer { id: string; at: number; side: 'deposito' | 'retiro'; amount: number; state: State; note?: string }
export interface Mining { id: string; plan: string; th: number; days: number; paid: number; scenario: Scenario; since: number; day: number; total: Omit<DayResult, 'stopped'>; stopped: number; last: (DayResult & { day: number })[] }
export interface Investment { id: string; product: string; amount: number; value: number; fees: number; month: number; since: number; history: number[]; closed?: number }
export interface Audit { id: string; at: number; who: string; action: string; reason: string }
export interface AdminUser { id: string; name: string; email: string; role: Role; blocked: boolean; createdAt: number; vlk: number; sim: number; usdt: number; problems: string[] }
export interface AdminView { users: AdminUser[]; totals: Record<Asset3, Record<string, number>>; entries: (Movement & { user: string })[]; withdrawals: (Transfer & { userId: string; user: string })[]; modules: Record<string, boolean>; audit: Audit[] }
export type Role = 'jugador' | 'admin';
export interface Order { id: string; at: number; symbol: string; side: 'compra' | 'venta'; qty: number; price: number; total: number; result?: number; fee?: number }
export interface Position { id: string; at: number; symbol: string; side: 'alza' | 'baja'; amount: number; entry: number; /** Pérdida en % que cierra. 0 = en la entrada; negativo = con ganancia. */ stop?: number; take?: number; /** Apalancamiento. Sin valor = 1. */ lev?: number; /** Stop móvil, en % desde el mejor resultado. */ trail?: number; best?: number; fee?: number; /** Parte del capital que usó: sirve para copiarla en proporción. */ part?: number; /** Operación copiada de otro usuario. */ copy?: { trader: string; master: string } }
export type Trigger = 'limite' | 'stop';
export interface PriceAlert { id: string; symbol: string; price: number; above: boolean; at: number; hit?: number }
/** Orden que espera un precio. El monto y la comisión quedan reservados. Límite: a mejor precio. Stop: si el precio rompe un nivel. */
export interface Pending { id: string; at: number; symbol: string; side: 'alza' | 'baja'; amount: number; limit: number; trigger?: Trigger; stop?: number; take?: number; lev?: number; trail?: number; fee?: number }
export interface ClosedPosition extends Position { exit: number; closedAt: number; result: number; why: string }
export interface Copy { traderId: string; amount: number; since: number; index: number }
/** Copia de un usuario real. `cash` es lo reservado que aún no está en operaciones. */
export interface Follow { trader: string; name: string; amount: number; cash: number; since: number; stop?: number; done: string[]; /** % de la ganancia para el trader, fijado al empezar. `paid`: ya pagado; `top`: ganancia más alta por la que ya se pagó. */ fee?: number; paid?: number; top?: number }
export interface TraderCard { id: string; name: string; hero: number; bio: string; since: number; trades: number; wins: number; total: number; drawdown: number; open: number; followers: number; /** % que cobra de la ganancia de quien lo copia. */ fee: number; curve: number[] }
export interface Rank { name: string; hero: number; level: number; vlk: number }
export interface Listing { id: string; itemId: string; seller: string; price: number; mine: boolean }
export interface User { id: string; name: string; email: string; hero: number; bio: string; createdAt: number }
export interface Account {
  v: 2; user: User; role: Role; blocked: boolean; vlk: number; sim: number; usdt: number;
  transfers: Transfer[]; mining: Mining[]; investments: Investment[]; closedModules: string[];
  hero: { level: number; xp: number; next: number; energy: number };
  items: Record<string, number>; equip: Partial<Record<Slot, string>>; resources: Record<string, number>;
  movements: Movement[]; holdings: Record<string, { qty: number; cost: number }>; orders: Order[]; watch: string[];
  positions: Position[]; pending: Pending[]; alerts: PriceAlert[]; closed: ClosedPosition[]; copies: Copy[]; follows: Follow[]; /** Si está, otros usuarios pueden copiarlo. */ trader?: { bio: string; since: number; fee?: number }; /** Total cobrado por ser copiado, en centavos de práctica. */ earned?: number; copyLog: { at: number; text: string; result?: number }[];
  listings: Listing[]; activity: { at: number; text: string }[];
  rewardDay: string; missions: { id: string; text: string; done: number; goal: number; prize: number; claimed: boolean }[];
}
export interface BrokerView { configured: boolean; status?: string; cash?: string; equity?: string; marketOpen?: boolean; positions?: { symbol: string; qty: string; value: string; result: string }[]; orders?: { id: string; at: string; symbol: string; side: string; qty: string; state: string; price: string | null }[] }
export class ApiError extends Error {}

export interface Api {
  readonly demo: boolean;
  me(): Promise<Account | null>;
  register(d: { name: string; email: string; password: string }): Promise<Account>;
  login(d: { email: string; password: string }): Promise<Account>;
  guest(): Promise<Account>;
  logout(): Promise<void>;
  requestReset(email: string): Promise<void>;
  updateProfile(d: { name: string; bio: string; hero: number }): Promise<Account>;
  equip(itemId: string): Promise<Account>;
  buyItem(itemId: string): Promise<Account>;
  buyListing(id: string): Promise<Account>;
  sellItem(itemId: string, price: number): Promise<Account>;
  cancelListing(id: string): Promise<Account>;
  claimDaily(): Promise<Account>;
  claimMission(id: string): Promise<Account>;
  toggleWatch(symbol: string): Promise<Account>;
  orderStock(symbol: string, side: 'compra' | 'venta', qty: number): Promise<Account>;
  openPosition(d: { symbol: string; side: 'alza' | 'baja'; amount: number; limit?: number; trigger?: Trigger; stop?: number; take?: number; lev?: number; trail?: number }): Promise<Account>;
  addAlert(symbol: string, price: number): Promise<Account>;
  removeAlert(id: string): Promise<Account>;
  cancelPending(id: string): Promise<Account>;
  closePosition(id: string): Promise<Account>;
  /** Cambia el SL y el TP de una operación abierta, en precio. Sin valor = quitarlo. */
  editPosition(id: string, d: { sl?: number; tp?: number }): Promise<Account>;
  copyTrader(id: string, amount: number): Promise<Account>;
  stopCopy(id: string): Promise<Account>;
  /** Usuarios reales que aceptaron ser copiados. Solo existe en el servidor. */
  traders(): Promise<TraderCard[]>;
  setTrader(on: boolean, bio: string, fee?: number): Promise<Account>;
  /** `fee` es el % que la persona vio y aceptó. */
  follow(id: string, amount: number, stop?: number, fee?: number): Promise<Account>;
  unfollow(id: string): Promise<Account>;
  ranking(): Promise<Rank[]>;
  requestTransfer(side: 'deposito' | 'retiro', amount: number): Promise<Account>;
  startMining(planId: string, scenario: Scenario): Promise<Account>;
  advanceMining(id: string, days: number): Promise<Account>;
  invest(productId: string, amount: number): Promise<Account>;
  advanceInvestment(id: string): Promise<Account>;
  /** Solo existe en la demostración: en el servidor real, el rol lo asigna otro administrador. */
  demoRole(admin: boolean): Promise<Account>;
  admin(): Promise<AdminView>;
  setModule(id: string, on: boolean, reason: string): Promise<AdminView>;
  blockUser(id: string, on: boolean, reason: string): Promise<AdminView>;
  reviewWithdrawal(userId: string, id: string, approve: boolean, reason: string): Promise<AdminView>;
  /** Bróker conectado al servidor (cuenta de práctica de Alpaca). */
  broker(): Promise<BrokerView>;
  brokerOrder(d: { symbol: string; side: 'compra' | 'venta'; qty: number }, reason: string): Promise<BrokerView>;
}
