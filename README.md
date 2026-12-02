# Devanshish

Potanu charting software. Koi framework nathi, koi npm nathi, koi build nathi.
Bas files GitHub ma muko ane Cloudflare chalavi de.

## Folder ma shu kya che

```
wrangler.jsonc        Cloudflare ne kehva ke site kem chalavvi (naam "chart" j rakhjo)
worker/index.js       Yahoo thi data lavi aape (chart ne "bars" aape)
public/
  index.html          Page nu dhancho (menu, buttons)
  css/style.css       Badhu design: rang, dark/light mode, mobile
  vendor/             Bahar ni library (lightweight-charts.js) ahiya muko
  js/
    main.js           App sharu kare, badhu jode (chart, popup, drawings)
    config.js         Symbols (Nifty, BTC ...) ane data ketla divas no
    engine/           CALCULATION: indicators. Browser vagar chale
      ma.js           37 moving averages
      sources.js      Heikin Ashi, SMA... data source
      stepLine.js     Dynamic Step Line
      supertrend.js   Supertrend + Buy/Sell signal
      halftrend.js, rsi.js, zones.js, candleColors.js
      compute.js      Badhu bhegu kari ne result aape
      index.js        Engine no ek j darvajo
    data/timeframes.js   7m, 2h, 3D jeva timeframes + resample
    chart/chartTypes.js  Heikin Ashi ane Renko
    ui/dom.js            Chhoti DOM madadgar ane icons
```

## Niyam (decoupling)

- `engine/`, `data/`, `chart/chartTypes.js` ma **browser nu kai nathi**. Sudhhu logic che.
  Etle koi pan file ne alag test kari shakay, ane badalo to bija ne asar nathi thato.
- Bahar ni library (Lightweight Charts) faqat `main.js` vape che.
- Data badalvo hoy (Yahoo ne badle broker API) to faqat `worker/index.js` badlo.

## Navu indicator umervu (jem ke Supertrend ni jem)

1. `public/js/engine/` ma navi file banavo: function `bars` leto ane result aapto.
2. `engine/index.js` ma ek `export` line umero.
3. `main.js` ma `SCHEMA` ma settings ni group umero (naam, default, min/max).
   Popup potani jate banay che.
4. `INDS` ma naam umero, ane `applyAll()` ma chart par draw karo.

## Deploy

1. `public/vendor/` ma `lightweight-charts.js` muko (link `vendor/README.txt` ma che).
2. GitHub ma badhi files upload karo, Cloudflare potani jate deploy kari dese.

## Symbol search ane Indian Futures / Options

- Upar symbol button dabavo, search karo (stock, index, futures, options, crypto, forex). List jate banay che.
- **Yahoo** (koi setup nahi): global stocks, indices, crypto, forex, global futures (GC=F, CL=F ...).
- **Indian F&O** (NIFTY/BANKNIFTY futures ane options) Yahoo par nathi. Mate **Upstox** vapryu che:
  1. Upstox account ane Upstox Developer portal ma app banavo, ane read-only market data no token meluvo.
  2. Cloudflare > Workers > chart > Settings > Variables and Secrets > **Secret** banavo:
     naam `UPSTOX_TOKEN`, value = tamaro token. Deploy karo.
  3. Search ma "NIFTY" pasand karo ane Futures ke Options chip dabavo.
- Expired contracts no history Upstox ni paid plan mange che. Chalu contracts no chart free ma.

## Live data

- Upar **LIVE** button (lili dot). Chalu hoy to darek 3 second e live price aave ane chhelli candle update thay.
- Darek 1 minute e puro data (zones, daily ATR vagere) fari lavay che. Navi candle no time aave to navi candle bane.
- Market bandh hoy to price badlato nathi, etle candle badlati nathi. Red dot = live error (hover karo to karan dekhay).
- Upstox mate `UPSTOX_TOKEN` joiye. Yahoo symbols token vagar chale (delay symbol par depend kare).
- Site ni link jene male e tamara token thi data jove. Site private rakhvi hoy to Cloudflare Access vapro.

## Renko Supertrend (be overlay indicators)

Banne Renko bricks upar Supertrend (10, 3) chalave che, ane line + Buy/Sell game te chart type (Candles / Heikin Ashi / Renko) par overlay thay che.
Calculation hamesha Renko ni j rahe che. Renko 1m data thi bane che: Yahoo par ~7 divas, Upstox par ~30 divas na bricks.

1. **Renko Supertrend**: Renko 1 minute par. Box size method: **ATR** (default: **Daily ATR**, length 5, chhello pura thayelo divas, ÷ 12; timeframe ane "ATR ne devide karo" badli shakay. Renko chart type jevi j brick joiye to ATR Timeframe = "Renko data timeframe" muko), **Percentage** ke **Traditional** (fixed points).
2. **Renko Supertrend Custom**: brick = Daily ATR (length 5, chhello pura thayelo divas) ÷ 6 (kalak) ÷ 2. Example: 200 ÷ 6 ÷ 2 = 16.67. Timeframe, length ane divisors badli shakay.

Overlay line Renko chart par je Supertrend dekhay e j rite (tirchhi line + fill) draw thay che.
