// Chhoti madadgar functions: din number, ATR, True Range. Browser vagar chale.

export const dayOf = t => Math.floor(t / 86400);

// Wilder ATR (ta.atr): TR, RMA seeded with SMA of first `len` values
export function atrSeries(bars, len) {
  const out = new Array(bars.length).fill(null);
  let rma = null, sum = 0;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i], pc = i > 0 ? bars[i - 1].close : null;
    const tr = pc == null ? b.high - b.low : Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));
    if (i < len) { sum += tr; if (i === len - 1) { rma = sum / len; out[i] = rma; } }
    else { rma = (rma * (len - 1) + tr) / len; out[i] = rma; }
  }
  return out;
}


export const trArr = bars => bars.map((b, i) => { const pc = i ? bars[i - 1].close : b.close; return Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc)); });
