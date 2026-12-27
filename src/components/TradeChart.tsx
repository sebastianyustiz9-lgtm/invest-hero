import { CandlestickSeries, createChart, createSeriesMarkers, HistogramSeries, LineSeries, LineStyle, type IChartApi, type IPriceLine, type ISeriesApi, type ISeriesMarkersPluginApi, type Time, type UTCTimestamp } from 'lightweight-charts';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { asset } from '../api/catalog';
import { FRAMES, tradeCandles, type Frame } from '../api/live';
import { price, type Candle } from '../api/prices';
import { num } from '../format';
import { statusOf } from './Live';
import { barOf, type Line, type Mark } from './marks';
import { Empty, Tabs } from './ui';
const UP = '#22ab94', DOWN = '#f7525f', COLOR: Record<Line['kind'], string> = { entrada: '#ffcf5c', perdida: DOWN, objetivo: UP, orden: '#8db4ff' };
const FRAME = 'invest-hero-velas', savedFrame = (): Frame => { try { const v = localStorage.getItem(FRAME) as Frame; return v in FRAMES ? v : '15m'; } catch { return '15m'; } };
const spot = (v: number) => ({ precision: v < .001 ? 8 : v < .1 ? 6 : v < 10 ? 4 : 2, minMove: v < .001 ? 1e-8 : v < .1 ? 1e-6 : v < 10 ? 1e-4 : .01 });
/** Gráfica con el motor libre de TradingView: velas reales más tus entradas, cierres y límites. Los datos y las operaciones no salen de esta página. */
export default function TradeChart({ s, now, lines, marks, panel }: { panel?: ReactNode; s: string; now: number; lines: Line[]; marks: Mark[] }) {
  const daily = asset(s)!.live === 'frankfurter', [pick, setPick] = useState<Frame>(savedFrame), f: Frame = daily ? '1D' : pick, key = s + f, st = statusOf(s), p = price(s, now), box = useRef<HTMLDivElement>(null);
  const chart = useRef<{ api: IChartApi; main: ISeriesApi<'Candlestick'> | ISeriesApi<'Line'>; vol: ISeriesApi<'Histogram'>; pins: ISeriesMarkersPluginApi<Time>; rows: Map<string, IPriceLine>; shown: string } | null>(null);
  const [d, set] = useState<{ key: string; data: Candle[] } | null>(null), [bad, setBad] = useState(''), data = d?.key === key ? d.data : null;
  useEffect(() => { let on = true; const go = () => void tradeCandles(s, f).then(x => { if (on && x.length) { set({ key, data: x }); setBad(''); } else if (on) setBad(key); }).catch(() => { if (on) setBad(key); }); go(); const t = setInterval(go, daily ? 6e5 : 15000); return () => { on = false; clearInterval(t); }; }, [s, f, key, daily, st]);
  // El motor escribe las horas en UTC: se corren a la hora de cada persona. Las velas diarias se dejan en su fecha.
  const at = (t: number) => (f === '1D' ? t / 1000 : t / 1000 - new Date(t).getTimezoneOffset() * 60) as UTCTimestamp;
  useEffect(() => {
    const api = createChart(box.current!, { autoSize: true, layout: { background: { color: '#0b0f1a' }, textColor: '#c3cbe0', fontFamily: "'Noto Sans',sans-serif", fontSize: 12, attributionLogo: true }, grid: { vertLines: { color: '#1b2236' }, horzLines: { color: '#1b2236' } }, rightPriceScale: { borderColor: '#2a3350', scaleMargins: { top: .2, bottom: .22 } }, timeScale: { borderColor: '#2a3350', timeVisible: f !== '1D', secondsVisible: false, rightOffset: 6 }, localization: { locale: 'es-CL', priceFormatter: (v: number) => num(v) }, handleScroll: { vertTouchDrag: false } });
    const main = daily ? api.addSeries(LineSeries, { color: '#8db4ff', lineWidth: 2 }) : api.addSeries(CandlestickSeries, { upColor: UP, downColor: DOWN, wickUpColor: UP, wickDownColor: DOWN, borderVisible: false }), vol = api.addSeries(HistogramSeries, { priceScaleId: 'v', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false }); vol.priceScale().applyOptions({ scaleMargins: { top: .84, bottom: 0 } });
    chart.current = { api, main, vol, pins: createSeriesMarkers<Time>(main, []), rows: new Map(), shown: '' }; return () => { chart.current = null; api.remove(); };
  }, [key, daily, f]);
  useEffect(() => {
    const c = chart.current; if (!c || !data) return; const last = data.length - 1, live = (x: Candle, i: number) => i === last && st === 'vivo' && !daily && p > 0 ? { ...x, c: p, h: Math.max(x.h, p), l: Math.min(x.l, p) } : x;
    c.main.applyOptions({ priceFormat: { type: 'price', ...spot(data[last].c) } });
    if (daily) (c.main as ISeriesApi<'Line'>).setData(data.map(x => ({ time: at(x.t), value: x.c }))); else { (c.main as ISeriesApi<'Candlestick'>).setData(data.map((x, i) => { const y = live(x, i); return { time: at(y.t), open: y.o, high: y.h, low: y.l, close: y.c }; })); c.vol.setData(data.map(x => ({ time: at(x.t), value: x.v || 0, color: x.c >= x.o ? UP + '66' : DOWN + '66' }))); }
    if (c.shown !== key) { c.shown = key; const n = Math.min(data.length, Math.round(box.current!.clientWidth / 9)), room = Math.round(n * .55); c.api.timeScale().applyOptions({ rightOffset: room }); c.api.timeScale().setVisibleLogicalRange({ from: data.length - n, to: data.length + room });  /* espacio a la derecha para los letreros */ }
  }, [data, p, st, daily, key]);
  const look = JSON.stringify(lines), pins = JSON.stringify(marks);
  useEffect(() => { const c = chart.current; if (!c) return; const keep = new Set<string>(); for (const l of lines) { keep.add(l.id); const o = { price: l.v, title: l.text, color: COLOR[l.kind], lineWidth: 1 as const, lineStyle: l.kind === 'entrada' ? LineStyle.Solid : LineStyle.Dashed, axisLabelVisible: true }, had = c.rows.get(l.id); if (had) had.applyOptions(o); else c.rows.set(l.id, c.main.createPriceLine(o)); } for (const [id, x] of c.rows) if (!keep.has(id)) { c.main.removePriceLine(x); c.rows.delete(id); } }, [look, key]);
  useEffect(() => { const c = chart.current; if (!c || !data) return; const times = data.map(x => x.t); const outs = marks.filter(m => m.exit).map(m => barOf(times, m.at)); let k = 0;
    // El resultado se escribe solo si el siguiente cierre está lejos; si no, los textos se tapan. Las entradas llevan flecha.
    c.pins.setMarkers(marks.flatMap(m => { const i = barOf(times, m.at), next = m.exit ? outs[++k] : 0, clear = m.exit && (next === undefined || next - i > 14); return i < 0 ? [] : [{ time: at(times[i]), price: m.v, position: m.up ? 'atPriceBottom' as const : 'atPriceTop' as const, shape: m.exit ? 'circle' as const : m.up ? 'arrowUp' as const : 'arrowDown' as const, color: m.good ? UP : DOWN, text: clear ? m.text : '', size: 1.4 }]; })); }, [pins, data, key]);
  return <><div className="chartbar">{!daily && <Tabs label="Tiempo de cada vela" list={(Object.keys(FRAMES) as Frame[]).map(x => [x, x] as const)} value={pick} set={v => { setPick(v); try { localStorage.setItem(FRAME, v); } catch { /* sin almacenamiento */ } }} />}</div>
    <div className="tchart"><div ref={box} role="img" aria-label={`Gráfica de ${s} con tus operaciones: ${[...lines.map(l => `${l.text} en ${num(l.v)}`)].join(', ') || 'ninguna abierta'}`} />{!data && <Empty>{bad === key ? 'Esta gráfica necesita conexión con el mercado.' : 'Cargando gráfica…'}</Empty>}{panel && <div className="corner">{panel}</div>}</div>
    <p className="hint">Flecha: dónde entraste. Punto: dónde cerraste. Líneas: tu entrada, tu límite de pérdida y tu objetivo.{daily && ' Este mercado tiene un solo precio por día.'} Gráfica hecha con <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">TradingView</a> Lightweight Charts.</p></>;
}
