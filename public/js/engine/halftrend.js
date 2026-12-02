// HalfTrend (trend array: 0 = up, 1 = down).
import { source } from './sources.js';

export function halfTrend(d, P) {
  const H = source(P.hSrc, P.hLen, 'high', d), L = source(P.hSrc, P.hLen, 'low', d), C = source(P.hSrc, P.hLen, 'close', d), amp = Math.max(1, P.hAmp | 0), out = [];
  const win = (a, i, f, z) => { if (i < amp - 1) return null; let m = z; for (let j = i - amp + 1; j <= i; j++) m = f(m, a[j]); return m; };
  const avg = (a, i) => { if (i < amp - 1) return null; let s = 0; for (let j = i - amp + 1; j <= i; j++) s += a[j]; return s / amp; };
  const mx = (x, y) => x == null || y == null ? null : Math.max(x, y), mn = (x, y) => x == null || y == null ? null : Math.min(x, y);
  let trend = 0, next = 0, maxLow = null, minHigh = null, up = 0, down = 0;
  for (let i = 0; i < H.length; i++) {
    const pT = i ? trend : null, pUp = i ? up : null, pDown = i ? down : null, pL = i ? L[i - 1] : L[i], pH = i ? H[i - 1] : H[i];
    if (maxLow == null) maxLow = pL; if (minHigh == null) minHigh = pH;
    const hp = win(H, i, Math.max, -Infinity), lp = win(L, i, Math.min, Infinity), hMA = avg(H, i), lMA = avg(L, i);
    if (next === 1) { maxLow = mx(lp, maxLow); if (hMA != null && maxLow != null && hMA < maxLow && C[i] < pL) { trend = 1; next = 0; minHigh = hp; } }
    else { minHigh = mn(hp, minHigh); if (lMA != null && minHigh != null && lMA > minHigh && C[i] > pH) { trend = 0; next = 1; maxLow = lp; } }
    if (trend === 0) { if (pT != null && pT !== 0) up = pDown; else up = pUp == null ? maxLow : mx(maxLow, pUp); }
    else { if (pT != null && pT !== 1) down = pUp; else down = pDown == null ? minHigh : mn(minHigh, pDown); }
    out.push(trend);
  }
  return out;
}
