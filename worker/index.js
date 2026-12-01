// Devanshish worker: data proxy + symbol search.
//  /api/candles?symbol=^NSEI|upstox:NSE_FO|12345&interval=5m&range=60d   -> [{time,open,high,low,close,volume}]
//  /api/ltp?symbol=...                                                     -> {price, time}  (live price, polling mate)
//  /api/search?q=nifty&type=All|Stock|Index|Futures|Options|Crypto|Forex   -> {results:[...], notes:[...]}
// Yahoo: global (stocks, indices, futures like GC=F, crypto, forex). Upstox: Indian F&O (UPSTOX_TOKEN secret joiye).
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const UA = { 'User-Agent': 'Mozilla/5.0' };

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    try {
      if (u.pathname === '/api/candles') return J(await candles(u.searchParams, env));
      if (u.pathname === '/api/search') return J(await search(u.searchParams, env));
      if (u.pathname === '/api/ltp') return J(await ltp(u.searchParams, env));
    } catch (e) { return J({ error: e.message }, 500); }
    return env.ASSETS.fetch(req);
  }
};

async function candles(q, env) {
  const sym = q.get('symbol') || '^NSEI', iv = q.get('interval') || '5m', range = q.get('range') || '5d';
  return sym.startsWith('upstox:') ? upstoxCandles(sym.slice(7), iv, range, env) : yahooCandles(sym, iv, range);
}

async function yahooCandles(sym, iv, range) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${iv}&range=${range}`, { headers: UA });
  const j = await r.json().catch(() => ({})), err = j.chart && j.chart.error;
  if (!r.ok || err) throw new Error('Yahoo: ' + (err && err.description ? err.description : 'HTTP ' + r.status));
  const res = j.chart && j.chart.result && j.chart.result[0];
  if (!res) throw new Error('No data for symbol');
  const off = res.meta.gmtoffset || 0, t = res.timestamp || [], x = res.indicators.quote[0], out = [];
  for (let i = 0; i < t.length; i++) {
    if (x.open[i] == null || x.close[i] == null) continue;
    out.push({ time: t[i] + off, open: x.open[i], high: x.high[i], low: x.low[i], close: x.close[i], volume: x.volume[i] || 0 });
  }
  return out;
}

// Upstox Historical Candle V3: candle = [timestamp, o, h, l, c, volume, oi], newest first.
async function upstoxCandles(key, iv, range, env) {
  const MAP = { '1m': ['minutes', 1], '5m': ['minutes', 5], '15m': ['minutes', 15], '30m': ['minutes', 30], '60m': ['hours', 1], '1d': ['days', 1], '1wk': ['weeks', 1], '1mo': ['months', 1] };
  const [unit, n] = MAP[iv] || MAP['5m'], m = /^(\d+)(d|mo|y)$/.exec(range);
  const days = range === 'max' ? 9000 : m ? +m[1] * { d: 1, mo: 30, y: 365 }[m[2]] : 60;
  const chunk = unit === 'minutes' && n <= 15 ? 28 : unit === 'days' || unit === 'weeks' || unit === 'months' ? 3000 : 85;
  const hdr = { Accept: 'application/json', ...(env.UPSTOX_TOKEN ? { Authorization: 'Bearer ' + env.UPSTOX_TOKEN } : {}) };
  const base = 'https://api.upstox.com/v3/historical-candle/', k = encodeURIComponent(key), seen = new Map();
  const get = async url => {
    const r = await fetch(url, { headers: hdr }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 401 ? 'Upstox: token nathi ke expire thayo (UPSTOX_TOKEN secret set karo)' : 'Upstox ' + r.status + ': ' + ((j.errors && j.errors[0] && j.errors[0].message) || 'error'));
    for (const c of (j.data && j.data.candles) || []) {
      const t = Math.floor(Date.parse(c[0]) / 1000) + 19800; // IST ne "local as UTC" (chart ni convention)
      if (!isNaN(t) && c[1] != null && c[4] != null) seen.set(t, { time: t, open: c[1], high: c[2], low: c[3], close: c[4], volume: c[5] || 0 });
    }
  };
  const ist = d => new Date(d.getTime() + 19800000).toISOString().slice(0, 10);
  if (unit === 'minutes' || unit === 'hours') { try { await get(`${base}intraday/${k}/${unit}/${n}`); } catch (e) { if (/token/.test(e.message)) throw e; } }
  let to = new Date(), left = days, req = 0;
  while (left > 0 && req++ < 12) {
    const from = new Date(to.getTime() - Math.min(chunk, left) * 86400000);
    await get(`${base}${k}/${unit}/${n}/${ist(to)}/${ist(from)}`);
    to = new Date(from.getTime() - 86400000); left -= chunk + 1;
  }
  return [...seen.values()].sort((a, b) => a.time - b.time);
}

async function search(q, env) {
  const text = (q.get('q') || '').trim(), type = q.get('type') || 'All', out = [], notes = [];
  if (!text) return { results: [] };
  const YT = { EQUITY: 'Stock', ETF: 'ETF', INDEX: 'Index', FUTURE: 'Futures', OPTION: 'Options', CRYPTOCURRENCY: 'Crypto', CURRENCY: 'Forex', MUTUALFUND: 'Fund' };
  const yahoo = async () => {
    const r = await fetch(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(text)}&quotesCount=15&newsCount=0&listsCount=0`, { headers: UA });
    const j = await r.json().catch(() => ({}));
    for (const s of j.quotes || []) {
      const t = YT[s.quoteType] || s.quoteType || '';
      if (type === 'All' || type === t) out.push({ key: s.symbol, ys: [s.symbol], name: s.shortname || s.longname || s.symbol, sub: s.symbol + ' · ' + (s.exchDisp || s.exchange || ''), type: t });
    }
  };
  const UT = { EQ: 'Stock', INDEX: 'Index', FUT: 'Futures', CE: 'Options', PE: 'Options' };
  const upstox = async () => {
    const f = { Stock: '&exchanges=NSE,BSE&segments=EQ', Index: '&segments=INDEX', Futures: '&instrument_types=FUT&expiry=current_month,next_month', Options: '&instrument_types=CE,PE&expiry=current_week,current_month' }[type] || '';
    const hdr = { Accept: 'application/json', Authorization: 'Bearer ' + env.UPSTOX_TOKEN };
    const go = async extra => { const r = await fetch(`https://api.upstox.com/v2/instruments/search?query=${encodeURIComponent(text)}&records=15&page_number=1${extra}`, { headers: hdr }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(String(r.status)); return j; };
    let j; try { j = await go(f); } catch (e) { if (!f.includes('expiry')) throw e; j = await go(f.replace(/&expiry=[^&]*/, '')); }
    const arr = Array.isArray(j.data) ? j.data : (j.data && (j.data.instruments || j.data.items)) || [];
    for (const i of arr) {
      const ex = typeof i.expiry === 'number' ? new Date(i.expiry).toISOString().slice(0, 10) : i.expiry ? String(i.expiry).slice(0, 10) : '';
      const key = 'upstox:' + i.instrument_key;
      out.push({ key, ys: [key], name: i.trading_symbol || i.name, sub: [i.name, i.exchange, ex && 'exp ' + ex, i.lot_size && 'lot ' + i.lot_size].filter(Boolean).join(' · '), type: UT[i.instrument_type] || i.instrument_type || '', _u: 1 });
    }
  };
  const jobs = [yahoo().catch(e => notes.push('Yahoo search: ' + e.message))];
  if (['All', 'Stock', 'Index', 'Futures', 'Options'].includes(type)) {
    if (env.UPSTOX_TOKEN) jobs.push(upstox().catch(e => notes.push('Upstox search error ' + e.message)));
    else if (type === 'Futures' || type === 'Options') notes.push('Indian futures/options mate UPSTOX_TOKEN set karo (README juo).');
  }
  await Promise.all(jobs);
  const first = type === 'Futures' || type === 'Options' || type === 'Index';
  out.sort((a, b) => (first ? (b._u || 0) - (a._u || 0) : (a._u || 0) - (b._u || 0)));
  return { results: out.map(({ _u, ...r }) => r), notes };
}

// Live price. time = "local as UTC" (chart ni convention); null hoy to time khabar nathi.
async function ltp(q, env) {
  const sym = q.get('symbol') || '';
  if (sym.startsWith('upstox:')) {
    const r = await fetch('https://api.upstox.com/v2/market-quote/quotes?instrument_key=' + encodeURIComponent(sym.slice(7)), { headers: { Accept: 'application/json', ...(env.UPSTOX_TOKEN ? { Authorization: 'Bearer ' + env.UPSTOX_TOKEN } : {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 401 ? 'Upstox: token nathi ke expire thayo (UPSTOX_TOKEN)' : 'Upstox ' + r.status);
    const v = Object.values(j.data || {})[0];
    if (!v || !(v.last_price > 0)) throw new Error('Upstox quote nathi malyu');
    const t = v.last_trade_time != null ? v.last_trade_time : v.timestamp; let sec = null;
    if (t != null) { const n = Number(t); sec = !isNaN(n) ? (n > 1e12 ? Math.floor(n / 1000) : n) : Math.floor(Date.parse(t) / 1000); if (isNaN(sec)) sec = null; }
    return { price: v.last_price, time: sec == null ? null : sec + 19800 };
  }
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1m&range=1d`, { headers: UA });
  const j = await r.json().catch(() => ({})), res = j.chart && j.chart.result && j.chart.result[0];
  if (!res || !res.meta || !(res.meta.regularMarketPrice > 0)) throw new Error('Yahoo: live price nathi malyu');
  return { price: res.meta.regularMarketPrice, time: res.meta.regularMarketTime ? res.meta.regularMarketTime + (res.meta.gmtoffset || 0) : null };
}
