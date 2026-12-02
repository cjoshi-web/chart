// 37 prakar na moving averages (EMA, SMA, HMA, JMA, kernels ...). Pine Script na "MV Type" jeva.

// ---------- Moving averages: Pine "MV Type" list (37) ----------
const sq = x => x * x;
export const MV_TYPES = ['EMA', 'SMA', 'WMA', 'HMA', 'RMA', 'VWMA', 'LSMA', 'ALMA', 'DEMA', 'TEMA', 'ZLEMA', 'T3', 'KAMA', 'McGinley', 'TMA', 'SuperSmoother', 'JMA', 'FRAMA', 'VIDYA', 'Median', 'Triangular', 'Gaussian', 'Epanechnikov', 'Logistic', 'Log Logistic', 'Cosine', 'Sinc', 'Laplace', 'Quartic', 'Parabolic', 'Exponential', 'Silverman', 'Cauchy', 'Tent', 'Wave', 'Power', 'Morters'];
const K = { // kernel weights, x in 0..1, bandwidth 1
  Triangular: x => Math.abs(x) <= 1 ? 1 - Math.abs(x) : 0, Gaussian: x => Math.exp(-sq(x) / 2) / Math.sqrt(2 * Math.PI),
  Epanechnikov: x => Math.abs(x) <= 1 ? .75 * (1 - sq(x)) : 0, Logistic: x => 1 / (Math.exp(x) + 2 + Math.exp(-x)),
  'Log Logistic': x => 1 / sq(1 + Math.abs(x)), Cosine: x => Math.abs(x) <= 1 ? Math.PI / 4 * Math.cos(Math.PI / 2 * x) : 0,
  Sinc: x => x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x), Laplace: x => .5 * Math.exp(-Math.abs(x)),
  Quartic: x => Math.abs(x) <= 1 ? 15 / 16 * sq(1 - sq(x)) : 0, Parabolic: x => Math.abs(x) <= 1 ? 1 - sq(x) : 0,
  Exponential: x => Math.exp(-Math.abs(x)), Silverman: x => Math.abs(x) <= .5 ? .5 * Math.exp(-x / 2) * Math.sin(x / 2 + Math.PI / 4) : 0,
  Cauchy: x => 1 / (Math.PI * (1 + sq(x))), Tent: x => Math.abs(x) <= 1 ? 1 - Math.abs(x) : 0,
  Wave: x => Math.abs(x) <= 1 ? (1 - Math.abs(x)) * Math.cos(Math.PI * x) : 0, Power: x => Math.abs(x) <= 1 ? Math.pow(1 - Math.pow(Math.abs(x), 3), 3) : 0,
  Morters: x => Math.abs(x) <= Math.PI ? (1 + Math.cos(x)) / (2 * Math.PI) : 0 };
const walk = (a, f) => { const o = []; for (let i = 0; i < a.length; i++) o.push(f(i)); return o; };
export const ma = {
  EMA(a, n) { const k = 2 / (n + 1), o = []; let p = null; for (const v of a) { if (v == null) { o.push(null); continue; } p = p == null ? v : k * v + (1 - k) * p; o.push(p); } return o; },
  SMA(a, n) { return walk(a, i => { if (i < n - 1) return null; let s = 0; for (let j = i - n + 1; j <= i; j++) { if (a[j] == null) return null; s += a[j]; } return s / n; }); },
  WMA(a, n) { const d = n * (n + 1) / 2; return walk(a, i => { if (i < n - 1) return null; let s = 0; for (let j = 0; j < n; j++) { const v = a[i - j]; if (v == null) return null; s += v * (n - j); } return s / d; }); },
  RMA(a, n) { const o = []; let p = null; a.forEach((v, i) => { if (v == null) { o.push(null); return; } if (p == null) { if (i < n - 1) { o.push(null); return; } let s = 0; for (let j = i - n + 1; j <= i; j++) { if (a[j] == null) { o.push(null); return; } s += a[j]; } p = s / n; } else p = (p * (n - 1) + v) / n; o.push(p); }); return o; },
  HMA(a, n) { const w1 = ma.WMA(a, Math.max(1, Math.floor(n / 2))), w2 = ma.WMA(a, n); return ma.WMA(a.map((_, i) => w1[i] == null || w2[i] == null ? null : 2 * w1[i] - w2[i]), Math.max(1, Math.round(Math.sqrt(n)))); },
  VWMA(a, n, vol) { return walk(a, i => { if (i < n - 1) return null; let s = 0, w = 0; for (let j = i - n + 1; j <= i; j++) { s += a[j] * vol[j]; w += vol[j]; } return w ? s / w : null; }); },
  LSMA(a, n) { return walk(a, i => { if (i < n - 1) return null; let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let x = 0; x < n; x++) { const y = a[i - n + 1 + x]; if (y == null) return null; sx += x; sy += y; sxy += x * y; sxx += x * x; } const d = n * sxx - sx * sx, b = d ? (n * sxy - sx * sy) / d : 0; return (sy - b * sx) / n + b * (n - 1); }); },
  ALMA(a, n) { const m = Math.floor(.85 * (n - 1)), s = n / 6, w = [];let nm = 0; for (let i = 0; i < n; i++) { const x = Math.exp(-sq(i - m) / (2 * sq(s))); w.push(x); nm += x; } return walk(a, i => { if (i < n - 1) return null; let t = 0; for (let j = 0; j < n; j++) { const v = a[i - n + 1 + j]; if (v == null) return null; t += v * w[j]; } return t / nm; }); },
  DEMA(a, n) { const e1 = ma.EMA(a, n), e2 = ma.EMA(e1, n); return e1.map((v, i) => v == null || e2[i] == null ? null : 2 * v - e2[i]); },
  TEMA(a, n) { const e1 = ma.EMA(a, n), e2 = ma.EMA(e1, n), e3 = ma.EMA(e2, n); return e1.map((v, i) => v == null || e2[i] == null || e3[i] == null ? null : 3 * v - 3 * e2[i] + e3[i]); },
  ZLEMA(a, n) { const lag = Math.floor((n - 1) / 2); return ma.EMA(a.map((v, i) => i >= lag ? v + (v - a[i - lag]) : null), n); },
  T3(a, n) { const b = .7, e = [a]; for (let i = 0; i < 6; i++) e.push(ma.EMA(e[i], n)); const c1 = -(b ** 3), c2 = 3 * b * b + 3 * b ** 3, c3 = -6 * b * b - 3 * b - 3 * b ** 3, c4 = 1 + 3 * b + b ** 3 + 3 * b * b; return walk(a, i => [3, 4, 5, 6].some(q => e[q][i] == null) ? null : c1 * e[6][i] + c2 * e[5][i] + c3 * e[4][i] + c4 * e[3][i]); },
  KAMA(a, n) { const o = []; let r = null; for (let i = 0; i < a.length; i++) { let v = null; if (i >= n) { let vol = 0; for (let j = 0; j < n; j++) vol += Math.abs(a[i - j] - a[i - j - 1]); const er = vol === 0 ? 0 : Math.abs(a[i] - a[i - n]) / vol, sc = sq(er * (2 / 3 - 2 / 31) + 2 / 31), p = r == null ? a[i] : r; v = p + sc * (a[i] - p); } r = v; o.push(v); } return o; },
  McGinley(a, n) { const o = []; let m = null; for (const v of a) { m = (m == null || m === 0) ? v : m + (v - m) / (.6 * n * Math.pow(v / m, 4)); o.push(m); } return o; },
  TMA(a, n) { return ma.SMA(ma.SMA(a, Math.ceil(n / 2)), Math.floor(n / 2) + 1); },
  SuperSmoother(a, n) { const a1 = Math.exp(-1.414 * Math.PI / n), b1 = 2 * a1 * Math.cos(1.414 * Math.PI / n), c3 = -a1 * a1, c1 = 1 - b1 - c3, o = []; for (let i = 0; i < a.length; i++) o.push(i === 0 ? a[0] : c1 * (a[i] + a[i - 1]) / 2 + b1 * o[i - 1] + c3 * (i > 1 ? o[i - 2] : 0)); return o; },
  JMA(a, n) { const be = .45 * (n - 1) / (.45 * (n - 1) + 2), al = be * be, o = []; let e0, e1, e2; for (let i = 0; i < a.length; i++) { if (i === 0) { e0 = a[0]; e1 = 0; e2 = 0; o.push(a[0]); } else { e0 = (1 - al) * a[i] + al * e0; e1 = (a[i] - e0) * (1 - be) + be * e1; e2 = (e0 + 1.5 * e1 - o[i - 1]) * sq(1 - al) + al * al * e2; o.push(e2 + o[i - 1]); } } return o; },
  FRAMA(a, n) { const n1 = Math.max(1, Math.floor(n / 2)), o = []; const ex = (i, k, f, z) => { if (i < k - 1) return null; let m = z; for (let j = i - k + 1; j <= i; j++) m = f(m, a[j]); return m; };
    const hi = (i, k) => ex(i, k, Math.max, -Infinity), lo = (i, k) => ex(i, k, Math.min, Infinity); let fr = null;
    for (let i = 0; i < a.length; i++) { const h1 = hi(i, n1), l1 = lo(i, n1), h2 = i - n1 >= 0 ? hi(i - n1, n1) : null, l2 = i - n1 >= 0 ? lo(i - n1, n1) : null, h3 = hi(i, n), l3 = lo(i, n); let D = 0;
      if (h1 != null && h2 != null && h3 != null) { const N1 = (h1 - l1) / n1, N2 = (h2 - l2) / n1, N3 = (h3 - l3) / n; if (N1 + N2 > 0 && N3 > 0) D = (Math.log(N1 + N2) - Math.log(N3)) / Math.log(2); }
      const al = Math.max(Math.min(Math.exp(-4.6 * (D - 1)), 1), .01); fr = fr == null ? a[i] : al * a[i] + (1 - al) * fr; o.push(fr); } return o; },
  VIDYA(a, n) { const k = 2 / (n + 1), o = []; let v = null; for (let i = 0; i < a.length; i++) { let cmo = 0; if (i >= n) { let vol = 0; for (let j = 0; j < n; j++) vol += Math.abs(a[i - j] - a[i - j - 1]); if (vol !== 0) cmo = 100 * Math.abs(a[i] - a[i - n]) / vol; } const al = k * cmo / 100; v = v == null ? a[i] : al * a[i] + (1 - al) * v; o.push(v); } return o; },
  Median(a, n) { return walk(a, i => { if (i < n - 1) return null; const w = a.slice(i - n + 1, i + 1); if (w.some(x => x == null)) return null; w.sort((x, y) => x - y); const m = w.length >> 1; return w.length % 2 ? w[m] : (w[m - 1] + w[m]) / 2; }); }
};
Object.keys(K).forEach(s => ma[s] = (a, n) => { const w = []; let sw = 0; for (let i = 0; i < n; i++) { const x = K[s](i / n); w.push(x); sw += x; }
  return walk(a, idx => { let t = 0; for (let i = 0; i < n; i++) { const v = idx - i >= 0 ? a[idx - i] : 0; t += (v == null ? 0 : v) * w[i]; } return sw !== 0 ? t / sw : a[idx]; }); });
export const maCalc = (type, a, n, vol) => (ma[ma[type] ? type : String(type).toUpperCase()] || ma.EMA)(a, n, vol);
