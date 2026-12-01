// RSI (14).

export function rsi14(c) {
  const o = []; let ag = null, al = null, sg = 0, sl = 0;
  for (let i = 0; i < c.length; i++) {
    if (i === 0) { o.push(null); continue; }
    const ch = c[i] - c[i - 1], g = Math.max(ch, 0), l = Math.max(-ch, 0);
    if (i <= 14) { sg += g; sl += l; if (i === 14) { ag = sg / 14; al = sl / 14; } } else { ag = (ag * 13 + g) / 14; al = (al * 13 + l) / 14; }
    o.push(ag == null ? null : al === 0 ? 100 : ag === 0 ? 0 : 100 - 100 / (1 + ag / al));
  }
  return o;
}

