// Institution Zone: pehli red candle (opening pachi) na fib 0.44-0.56 nu zone.
import { dayOf } from './math.js';

// Institution Zone 1: first RED candle (zone timeframe) after the session's opening candle.
// Zone = fib band (bottom..top) of that candle's range, from that candle to the end of the day.
export function institutionZones(zbars, chart, o) {
  const dr = new Map(); // day -> [firstIdx, lastIdx] in chart bars
  chart.forEach((b, i) => { const d = dayOf(b.time), r = dr.get(d); if (r) r[1] = i; else dr.set(d, [i, i]); });
  const out = []; let curDay = null, sess = null, done = false;
  for (const z of zbars) {
    const d = dayOf(z.time);
    if (d !== curDay) { curDay = d; sess = z.time; done = false; }
    if (!done && z.time > sess && z.close < z.open) {
      done = true;
      const r = dr.get(d); if (!r) continue;
      let s = r[0]; for (let i = r[0]; i <= r[1] && chart[i].time <= z.time; i++) s = i;
      const rng = z.high - z.low;
      out.push({ t0: chart[s].time, t1: chart[r[1]].time, bot: z.low + rng * o.bottom, top: z.low + rng * o.top });
    }
  }
  return out;
}
