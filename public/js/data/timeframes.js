// Timeframe ni badhi vaat: parse (7m, 2h, 3D), Yahoo na kayu interval thi data levu, resample.
import { RANGE } from '../config.js';

// ----- Timeframes: preset + user defined (7m, 2h, 3D, 2W, 3M ...) -----
export const PRESETS = [['Minutes', ['1m', '2m', '3m', '5m', '10m', '15m', '30m', '45m']], ['Hours', ['60m', '120m', '180m', '240m']], ['Days', ['1D', '2D', '3D']], ['Weeks', ['1W']], ['Months', ['1M', '3M']]];
export function parseTF(v) {
  const m = String(v).trim().match(/^(\d+)\s*([a-zA-Z]*)$/); if (!m) return null;
  const n = +m[1], u = m[2]; if (!n) return null;
  if (u === '' || u === 'm' || u === 'min') return n <= 1440 ? { id: n + 'm', kind: 'min', n, minutes: n } : null;
  if (u === 'h' || u === 'H') return n <= 24 ? { id: n * 60 + 'm', kind: 'min', n: n * 60, minutes: n * 60 } : null;
  if (u === 'd' || u === 'D') return n <= 30 ? { id: n + 'D', kind: 'D', n, minutes: 1440 * n } : null;
  if (u === 'w' || u === 'W') return n <= 12 ? { id: n + 'W', kind: 'W', n, minutes: 10080 * n } : null;
  if (u === 'M') return n <= 12 ? { id: n + 'M', kind: 'M', n, minutes: 43200 * n } : null;
  return null;
}
export const tfLabel = t => t.kind === 'min' ? (t.minutes % 60 === 0 ? t.minutes / 60 + 'h' : t.minutes + 'm') : t.id;
export const tfName = t => { const x = t.kind === 'min' && t.minutes % 60 === 0 ? [t.minutes / 60, 'hour'] : t.kind === 'min' ? [t.minutes, 'minute'] : [t.n, { D: 'day', W: 'week', M: 'month' }[t.kind]]; return x[0] + ' ' + x[1] + (x[0] > 1 ? 's' : ''); };
export function tfInfo(t) { // Yahoo na kayu interval thi data lai ne ketla ma resample karvu
  if (t.kind === 'min') { const b = [60, 30, 15, 5, 1].find(x => t.minutes % x === 0), iv = b === 60 ? '60m' : b + 'm'; return { ...t, iv, range: RANGE[iv], resample: t.minutes !== b }; }
  return { ...t, iv: t.kind === 'D' ? '1d' : t.kind === 'W' ? '1wk' : '1mo', range: t.kind === 'M' ? 'max' : '10y', resample: t.n > 1 };
}
export function resampleMin(b, m) { // har din ni session start thi bucket
  const out = []; let day = null, start = 0, cur = null;
  for (const x of b) {
    const d = Math.floor(x.time / 86400); if (d !== day) { day = d; start = x.time; cur = null; }
    const t = start + Math.floor((x.time - start) / (m * 60)) * m * 60;
    if (cur && cur.time === t) { cur.high = Math.max(cur.high, x.high); cur.low = Math.min(cur.low, x.low); cur.close = x.close; cur.volume = (cur.volume || 0) + (x.volume || 0); }
    else { cur = { ...x, time: t }; out.push(cur); }
  }
  return out;
}
export function groupN(b, n) { const o = []; for (let i = 0; i < b.length; i += n) { const g = b.slice(i, i + n); o.push({ time: g[0].time, open: g[0].open, high: Math.max(...g.map(x => x.high)), low: Math.min(...g.map(x => x.low)), close: g[g.length - 1].close, volume: g.reduce((a, x) => a + (x.volume || 0), 0) }); } return o; }
