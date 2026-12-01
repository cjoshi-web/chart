// Supertrend: line + Buy/Sell signal. Direction 1 = uptrend (line price ni niche), -1 = downtrend.
import { trArr } from './math.js';
import { ma } from './ma.js';

export function superTrendCore(src, atr, f, conf) {
  let upper = null, lower = null, dir = 1; const D = [], line = [];
  for (let i = 0; i < src.length; i++) {
    if (atr[i] == null) { D.push(dir); line.push(null); continue; }
    const ub = src[i] + f * atr[i], lb = src[i] - f * atr[i], pu = upper, pl = lower, pc = i ? conf[i - 1] : null;
    upper = pu == null ? ub : (ub < pu || (pc != null && pc > pu) ? ub : pu);
    lower = pl == null ? lb : (lb > pl || (pc != null && pc < pl) ? lb : pl);
    if (pu != null && pl != null) { if (dir === -1 && conf[i] > pu) dir = 1; else if (dir === 1 && conf[i] < pl) dir = -1; }
    D.push(dir); line.push(dir === 1 ? lower : upper);
  }
  return { dir: D, line };
}

// Candle colours mate (direction array)
export function superTrend(src, atr, f, conf) { return superTrendCore(src, atr, f, conf).dir; }

// Supertrend indicator: o = { len, mult, src: 'HL2'|'Close'|'HLC3'|'OHLC4', method: 'RMA'|'SMA' }
export function supertrendSignals(bars, o) {
  const len = Math.max(1, o.len | 0), tr = trArr(bars), atr = o.method === 'SMA' ? ma.SMA(tr, len) : ma.RMA(tr, len);
  const pick = { HL2: b => (b.high + b.low) / 2, Close: b => b.close, HLC3: b => (b.high + b.low + b.close) / 3, OHLC4: b => (b.open + b.high + b.low + b.close) / 4 }[o.src] || (b => (b.high + b.low) / 2);
  const { dir, line } = superTrendCore(bars.map(pick), atr, +o.mult, bars.map(b => b.close));
  const up = [], dn = [], signals = [];
  bars.forEach((b, i) => {
    const v = line[i]; up.push(v != null && dir[i] === 1 ? { time: b.time, value: v } : { time: b.time }); dn.push(v != null && dir[i] === -1 ? { time: b.time, value: v } : { time: b.time });
    if (i && v != null && line[i - 1] != null && dir[i] !== dir[i - 1]) signals.push({ time: b.time, type: dir[i] === 1 ? 'buy' : 'sell', price: b.close });
  });
  const pts = bars.map((b, i) => ({ time: b.time, v: line[i], dir: dir[i], mid: (b.open + b.close) / 2 }));
  return { up, dn, pts, signals, last: { dir: dir[dir.length - 1], line: line[line.length - 1] } };
}

// Line ne "runs" ma toddo: trend badlay tyare line toote (TradingView jevi gap). Pehla/pachi na jode.
export function supertrendRuns(pts) {
  const runs = []; let cur = null;
  pts.forEach((p, i) => {
    if (p.v == null) { cur = null; return; }
    if (cur && cur.dir === p.dir) cur.i1 = i; else { cur = { dir: p.dir, i0: i, i1: i }; runs.push(cur); }
  });
  return runs;
}
