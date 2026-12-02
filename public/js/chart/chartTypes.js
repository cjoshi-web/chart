// Chart types: Heikin Ashi (sirf display) ane Renko (bricks). Browser vagar chale.
import { atrSeries } from '../engine/index.js';

export function haBars(b) { // Heikin Ashi: indicators real price par j chale, sirf candles HA dekhay
  const o = []; return b.map((x, i) => { const c = (x.open + x.high + x.low + x.close) / 4, ho = i ? (o[i - 1].open + o[i - 1].close) / 2 : (x.open + x.close) / 2;
    const r = { time: x.time, open: ho, close: c, high: Math.max(x.high, ho, c), low: Math.min(x.low, ho, c), volume: x.volume }; o.push(r); return r; });
}
export function renkoBars(src, C, fixed) { // 2-box reversal, close par based (TradingView default jevu)
  if (src.length < 2) return { bars: src, box: 0 };
  const last = src[src.length - 1].close; let box;
  if (fixed > 0) box = fixed;
  else if (C.renkoMode === 'Traditional') box = +C.renkoSize;
  else if (C.renkoMode === 'Percentage') box = last * (+C.renkoSize / 100);
  else box = atrSeries(src, Math.max(1, C.renkoLen | 0)).filter(v => v != null).pop();
  if (!(box > 0)) box = last * 0.001;
  const out = []; let lo = src[0].close, lc = lo, dir = 0, lt = 0;
  for (const b of src) {
    let used = false;
    for (;;) {
      const upT = (dir === -1 ? lo : lc) + box, dnT = (dir === 1 ? lo : lc) - box; let o, c, d;
      if (b.close >= upT) { o = dir === -1 ? lo : lc; c = o + box; d = 1; }
      else if (b.close <= dnT) { o = dir === 1 ? lo : lc; c = o - box; d = -1; }
      else break;
      lo = o; lc = c; dir = d; const t = Math.max(b.time, lt + 1); lt = t;
      out.push({ time: t, open: o, close: c, high: Math.max(o, c), low: Math.min(o, c), volume: used ? 0 : b.volume }); used = true;
      if (out.length > 30000) return { bars: out, box };
    }
  }
  return { bars: out.length ? out : src, box };
}
