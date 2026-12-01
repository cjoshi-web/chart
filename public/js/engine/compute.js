// Indicator ni badhi calculation ek jagya e: settings P aapo, result malse.
import { trArr } from './math.js';
import { ma, maCalc } from './ma.js';
import { source, heikin } from './sources.js';
import { stepLine } from './stepLine.js';
import { superTrend } from './supertrend.js';
import { halfTrend } from './halftrend.js';
import { rsi14 } from './rsi.js';
import { candleColors } from './candleColors.js';

// Everything the indicator draws, from the settings P
export function compute(bars, daily, P, tfMin) {
  const std = { open: bars.map(b => b.open), high: bars.map(b => b.high), low: bars.map(b => b.low), close: bars.map(b => b.close), volume: bars.map(b => b.volume || 0) };
  const d = { std, ha: heikin(std) }, m = P.cMode, R = {};
  if (P.sShow || m === 'As Per Step Line' || m === 'As Per Step Line Breakout/Breakdown')
    R.step = stepLine(bars, daily, { mode: P.sMode, value: P.sVal, atrLen: Math.max(1, P.sLen | 0), hours: P.sHrs || 6.5, mult: P.sMult, protect: Math.max(0, P.sProt | 0), colorMode: P.sCol, up: P.sUp, down: P.sDn, src: source(P.sSrc, Math.max(1, P.sSrcLen | 0), 'close', d) });
  if (P.eSmart || P.eShow || P.eCloud || m === 'Smart EMA') {
    const base = +P.eBase, sl = tfMin >= base ? P.eSLen : Math.max(1, Math.round(P.eSLen * base / tfMin));
    const smart = ma.EMA(std.close, Math.max(1, sl | 0)), ev = maCalc(P.eType, std.close, Math.max(1, P.eLen | 0), std.volume), sPts = [], ePts = [], cloud = [];
    bars.forEach((b, i) => { if (smart[i] != null) sPts.push({ time: b.time, value: smart[i] }); if (ev[i] != null) ePts.push({ time: b.time, value: ev[i] });
      if (smart[i] != null && ev[i] != null) cloud.push({ time: b.time, a: smart[i], b: ev[i], up: ev[i] > smart[i] }); });
    R.ema = { smart, ema: ev, sPts, ePts, cloud };
  }
  if (m === 'HalfTrend') R.ht = halfTrend(d, P);
  if (m === 'Supertrend 1 & 2') { const tr = trArr(bars), hl2 = bars.map(b => (b.high + b.low) / 2);
    R.st1 = superTrend(hl2, ma.RMA(tr, Math.max(1, P.st1Len | 0)), P.st1Mul, std.close); R.st2 = superTrend(hl2, ma.RMA(tr, Math.max(1, P.st2Len | 0)), P.st2Mul, std.close); }
  if (m === 'RSI') R.rsi = rsi14(std.close);
  R.colors = candleColors(bars, P, R);
  return R;
}

