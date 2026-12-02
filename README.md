# SwiftBasket commerce

An original commerce pilot with a storefront, customer account, shopkeeper portal, admin panel and a persistent Cloudflare D1 database. Inspired by the convenience of quick-commerce and broad marketplace discovery; no affiliation with Blinkit, Zepto or Flipkart.

**This is a sandbox platform, not full Blinkit/Flipkart feature parity and not ready for real-money orders.** No payment collection, merchant payouts or actual courier dispatch is enabled.

## Workspaces

| Route | Features |
| --- | --- |
| `/` | Database catalogue, paginated search/filter/sort, product details, real review data, stock availability, wishlist, saved basket, server quote, coupon and sandbox checkout |
| `/account` | Customer orders, per-shop fulfilment tracking, timeline, cancellation, saved addresses, verified-purchase reviews, wishlist and support tickets |
| `/seller` | Shop registration, approval state, product submission/editing, stock updates with concurrency checks, shop-specific orders and fulfilment workflow |
| `/admin` | Shop approval/rejection/suspension, product moderation/archive, all-order inspection and fulfilment intervention, support replies, fixed-value coupons, activity log and sample catalogue initialization |

## Authentication and permissions

Hosted sign-in is managed by the Sites platform using ChatGPT identity. Authenticated identity headers are trusted only behind that platform. Do not expose this Worker directly on another public origin without replacing this boundary with a verified authentication gateway.

Customer ownership and shop ownership are checked server-side for every private operation. Admin access requires a verified identity email matching the server-only `COMMERCE_OWNER_EMAIL` runtime setting. Neither the client nor a registration form can assign admin access. There is no “first visitor becomes admin” behavior.

The current deployment is private to its owner. Multiple real shopkeepers/customers require an explicit access/audience decision and invitation setup; UI routes alone do not grant Site access. A public GitHub repository does not make the hosted pilot public.

## Database

Cloudflare D1 (`DB`) is provisioned through `.openai/hosting.json`. Drizzle schema and committed SQL migration cover 14 tables:

`accounts`, `shops`, `products`, `carts`, `wishlists`, `addresses`, `coupons`, `orders`, `fulfilments`, `order_items`, `order_events`, `reviews`, `tickets`, `audit_log`.

- Money is stored as integer paise. The server recalculates all totals.
- Checkout uses an atomic D1 batch with database triggers to validate prices, shop status, inventory, coupon state, delivery PIN and final totals. Failed batches roll back all stock reservations and partial orders.
- Idempotency keys are unique per customer. A retried checkout returns the same order; changed payloads using the same key are rejected.
- Each order splits into shop-specific fulfilments. Shopkeepers only see their own items and required delivery information.
- Fulfilment progresses `placed → accepted → packing → shipped → delivered`. Cancellation is allowed before shipping, with stock restored once.
- Product/version checks protect concurrent catalogue and stock edits. Product edits go back through moderation; stock-only updates retain publication state.
- Quick essentials require an exact match to the shop’s PIN. No ten-minute or other delivery-time guarantee is displayed.
- Private API responses use `no-store`. JSON writes require a matching Origin. No real order/cart data is stored in browser localStorage.

## First owner session

1. Configure `COMMERCE_OWNER_EMAIL` as a secret runtime variable matching the verified owner’s ChatGPT email.
2. Deploy with the D1 binding and migration.
3. Sign in and open `/admin`. Select **Initialize sample catalogue** for an explicitly illustrative 16-product catalogue and `WELCOME50` coupon (₹50 off baskets from ₹499).
4. Register a test shop at `/seller`, approve it in `/admin`, add a product and approve the product.
5. Shop from `/`, review the server quote and confirm a sandbox order. Track it from `/account` and manage fulfilment from `/seller` or `/admin`.

Sample seeding is an explicit owner-only operation, idempotent and separate from schema migrations. Sample shop data is not a real merchant or KYC approval. Product images are representative external Unsplash/Pexels assets.

## Development

Node.js 24 recommended. Install once:

```sh
npm ci
npm run typecheck
npm test
npm run build
```

Hosted builds use the supplied Sites/Vinext build integration. Standalone server development uses `npm run dev`. Do not remove `sites()` from `vite.config.ts`.

Generate a new schema migration after changing `db/schema.ts`:

```sh
npm run db:generate
```

After building, apply each pending local migration in order (do not replay an already applied one):

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_flowery_violations.sql
```

Portable development simulates local-only ChatGPT identity through the starter. Production relies on platform identity. Never enable a test identity mechanism in a public production deployment.

## Verification

`npm test` runs SQLite-backed service integration tests covering authorization, approval gates, search, cross-shop isolation, price/quantity tampering, delivery PIN validation, atomic rollback, competing last-unit checkouts, duplicate checkout protection, cancellation/restocking, fulfilment transitions, verified reviews, coupons, support and address ownership.

`scripts/test-http.mjs` verifies the built Worker against local D1. It uses synthetic identity headers and a local-only owner setting; run only against the local runtime. It does not verify hosted sign-in or multi-user production behavior.

## Remaining work before a commercial launch

- Customer phone/email OTP or a customer identity provider for an independently hosted public marketplace
- Merchant KYC document collection and verified seller onboarding
- Variants/SKUs, brands, bulk CSV import, product-image upload/storage and catalogue quality controls
- Payment gateway, signed webhooks, refunds/returns, settlement, commission ledger and payouts
- Courier/rider integrations, live tracking, slots, inventory hubs and operating delivery capacity
- Tax/GST treatment and compliant invoices, policies and retention controls
- Advanced promotions, fraud/rate controls, notifications, product comparison and recommendation systems
- Database backup/restore drills, load tests and complete mobile/browser accessibility verification

The code and tests are a usable foundation; they do not replace real supplier data, financial integrations or fulfilment operations.
