// SERVIDOR DE DEMOSTRACIÓN. Vive en el navegador y ocupa el lugar del servidor real (carpeta server/).
// Usa las mismas reglas (engine.ts), pero NO es seguro: quien abra las herramientas del navegador
// puede cambiar sus datos. Por eso nada aquí tiene valor.
import { engine, upgrade, type Db } from './engine';
export { copyValue, followValue, LIQ, MODULES, positionResult, reconcile, START_SIM, today } from './engine';
const KEY = 'invest-hero-demo-v1';
let mem: Db = { accounts: [], current: null, closed: [], audit: [] };
export const demoApi = engine({
  load() { try { const s = localStorage.getItem(KEY); if (s) mem = upgrade(JSON.parse(s)); } catch { /* sin almacenamiento: se usa la memoria */ } return mem; },
  save(d) { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* igual */ } }
});
