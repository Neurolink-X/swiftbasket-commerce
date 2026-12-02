# SwiftBasket

An original responsive commerce storefront combining quick essentials with broad marketplace discovery. No affiliation with Zepto or Flipkart.

## Run locally

Requires Python 3 (or any static web server):

```sh
python3 -m http.server 3000 --directory dist
```

Open http://localhost:3000. No build, package installation, or secret keys required.

## Implemented

- 16 illustrative products across 8 categories
- Grocery / general-shopping discovery modes, search, sorting, product details
- Persistent browser-local basket and wishlist, capped quantities
- Basket totals and delivery calculation
- Validated simulated checkout and local demo order history
- Responsive layout, keyboard-accessible controls, native accessible dialogs

## Demo boundary

All product data, ratings, discounts and availability are illustrative. Photos are representative Unsplash images loaded from their CDN; Google Fonts is optional with system fallbacks. Checkout does not collect payment or dispatch orders. Sample address fields are reset and never stored or transmitted. Only product IDs, quantities, saved IDs and non-personal simulated order summaries persist in browser storage.

## Production roadmap

Real authentication, database, seller/admin workflows, stock reservations, server-side price validation, payment gateway with signed idempotent webhooks, refunds, delivery serviceability, shipping integrations, customer support and security testing must be implemented before accepting real orders. Fast delivery requires actual local stock and delivery operations; the UI does not guarantee a time.

## Source structure

- `dist/index.html` — storefront and dialogs
- `dist/style.css` — responsive styles
- `dist/app.js` — catalogue and demo interactions
- `.openai/hosting.json` — preview hosting manifest

Brand name is provisional; check trademark/domain availability before commercial launch.
