// Step line / HalfTrend mate data source (Real Price, Heikin Ashi, SMA ... T3).
import { ma } from './ma.js';

// ---------- Step Data Source (28 options) ----------
export const SRC_NAMES = ['Real Price', 'Chart Native', 'SMA', 'EMA', 'WMA', 'RMA', 'ALMA', 'DEMA', 'TMA', 'VWMA', 'ZLEMA', 'HMA', 'TEMA', 'SuperSmoother', 'Heikin Ashi', 'Linear Regression', 'Linear Regression Heikin Ashi', 'Kernel Regression', 'Epanechnikov', 'Triangular', 'McGinley Dynamic', 'JMA', 'KAMA', 'FRAMA', 'VIDYA', 'Median', 'Smoothed Heikin Ashi', 'T3'];
const SRC_MAP = { 'Linear Regression': 'LSMA', 'Kernel Regression': 'Gaussian', 'McGinley Dynamic': 'McGinley' };
export function heikin(s) {
  const c = s.close.map((_, i) => (s.open[i] + s.high[i] + s.low[i] + s.close[i]) / 4), o = [], h = [], l = [];
  c.forEach((v, i) => { o.push(i ? (o[i - 1] + c[i - 1]) / 2 : (s.open[i] + s.close[i]) / 2); h.push(Math.max(s.high[i], o[i], v)); l.push(Math.min(s.low[i], o[i], v)); });
  return { close: c, open: o, high: h, low: l };
}
export function source(name, len, fld, d) {
  const base = d.std[fld], ha = d.ha[fld];
  if (name === 'Real Price' || name === 'Chart Native') return base;
  if (name === 'Heikin Ashi') return ha;
  if (name === 'Smoothed Heikin Ashi') return ma.SuperSmoother(ha, len);
  if (name === 'Linear Regression Heikin Ashi') return ma.LSMA(ha, len);
  return (ma[SRC_MAP[name] || name] || ma.EMA)(base, len, d.std.volume);
}

