# SIGMA STORE — Qamify reseller storefront

Design follows qamify.co (light slate + emerald). The catalogue shown in the
demo is a live snapshot of the real Qamify reseller catalogue (60 products,
reseller prices in USD), loaded from `products.js`.

## Files
- `index.html` — the storefront (catalogue, search/filters, auth, checkout UI)
- `products.js` — catalogue snapshot (`window.PRODUCTS`); refresh by re-calling
  `GET https://api.qamify.co/v1/products` with the reseller key
- `assets/logo-store.jpg` — SIGMA STORE channel logo
- `api/products.js`, `api/balance.js`, `api/orders.js` — Vercel serverless
  proxies for LIVE mode

## Going live (Vercel)
1. Deploy this folder as a Vercel project.
2. Add the environment variable `QAMIFY_API_KEY` (the reseller key) in
   Project Settings → Environment Variables. **Never put the key in
   frontend code** — the Qamify docs require server-side storage, and a
   browser-visible key lets anyone spend the reseller balance.
3. Point the frontend at `/api/products` for live catalogue/stock and
   `/api/orders` for real orders (demo checkout currently runs locally).
4. Top up the reseller balance first — orders fail while balance is $0.
5. Real customer accounts need a database (the demo auth is browser-local
   only); reuse the Neon setup from the Nexus store when launching.

Auth in this build is a front-end demo (localStorage). Do not collect real
customer passwords until the backend auth is wired.
