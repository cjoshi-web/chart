// Candle colour modes: Step Line, RSI, Supertrend, HalfTrend, Smart EMA.

// ---------- Candle colours (all 7 KIS modes) ----------
export function candleColors(bars, P, R) {
  const m = P.cMode; if (m === 'None') return null;
  const up = P.cUp, dn = P.cDn, ne = P.cNe;
  return bars.map((_, i) => {
    if (m === 'As Per Step Line') { const c = R.step.dirs[i]; return c === 1 ? P.sUp : c === -1 ? P.sDn : ne; }
    if (m === 'As Per Step Line Breakout/Breakdown') { const s = R.step.srcs[i], p = R.step.sps[i]; return s == null || p == null ? ne : s > p ? P.sUp : s < p ? P.sDn : ne; }
    if (m === 'RSI') { const r = R.rsi[i]; return r == null ? ne : r > 50 ? up : r < 50 ? dn : ne; }
    if (m === 'Smart EMA') { const e = R.ema.ema[i], s = R.ema.smart[i]; return e == null || s == null ? ne : e > s ? up : e < s ? dn : ne; }
    if (m === 'HalfTrend') return R.ht[i] === 0 ? up : dn;
    const a = R.st1[i], b = R.st2[i]; return a === 1 && b === 1 ? up : a === -1 && b === -1 ? dn : ne;
  });
}

