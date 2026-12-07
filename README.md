# SwiftBasket — independent Next.js commerce

Frontend and backend run as standard Next.js on a **separate Vercel project**. The target data platform is a **new, isolated Supabase project** for PostgreSQL, Auth and product-image storage. No existing Neerva, AuroTap or SmarterTeens project should be reused, changed or deleted.

**Status:** deployment-ready source with a read-only preview catalogue when environment configuration is missing. A Vercel `READY` build does not prove that Supabase, sign-in, checkout or fulfilment is operational.

## Included

- 25 supported categories (12 enabled by default) and dedicated clothes, electronics and beauty collections
- 66 explicitly illustrative sample products; approved merchant products come from PostgreSQL once connected
- Customer accounts, saved addresses, database basket/wishlist, order history and per-shop fulfilment tracking
- Shop registration/approval, product moderation, inventory version checks and product-photo upload to Supabase
- Admin shop/product review, orders, coupons, support conversations, activity log and COD collection recording
- Transactional server pricing, stock reservation, rollback, per-customer idempotency and cancellation/restocking
- COD for approved non-sample merchant products; sample products can only use demo checkout
- UPI QR asset and manual verification implementation preserved, **online payments disabled at launch**
- Gateway integration interface preserved and disabled; no gateway SDK or paid API is enabled

## Isolation and cost requirements

Provision a new Supabase project only after selecting its account and organization and confirming it is on the Free plan with a free slot. Do not pause, delete or downgrade another project to create capacity. Do not enable Pro trials, paid compute, custom-domain add-ons, paid email/SMS, AI APIs or paid background jobs.

The Vercel Hobby plan is limited to personal/non-commercial use in Vercel's terms. A working deployment, COD method or manual UPI method does not establish commercial-use permission. No hosting plan should be upgraded automatically. Actual account billing and launch suitability must be verified separately.

Cloudflare is not used by the active app. Previous platform wrappers are archived under `legacy/cloudflare/` and excluded from TypeScript/build inputs. Its existing managed deployment/data are preserved until migration is verified.

## Environment configuration

Configure `.env.example` values **only on the new SwiftBasket project**:

- `NEXT_PUBLIC_SUPABASE_URL`: URL of the isolated project
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: its publishable key; not a service-role key
- `DATABASE_URL`: server-only Supabase transaction-pooler connection string; URL-encode the password
- `DATABASE_CA_CERT`: optional provider CA, if required; production certificate verification remains enabled
- `COMMERCE_OWNER_EMAIL`: verified owner email used for admin authorization

Never paste database passwords or secret keys into chat or commit them. Set them through the hosting provider's secure environment-variable interface. The database connection is used only server-side. Identity comes from a validated Supabase Auth user with a confirmed email, never from caller-supplied identity headers or user-editable role metadata.

## New Supabase setup

1. Create a dedicated Free project without modifying existing projects. Region close to customers is preferable.
2. Inspect that the new project is empty. Apply `supabase/schema.sql` only to that project. It creates the private `swiftbasket` schema, enables RLS and denies browser roles direct access. Business writes go through the authenticated backend and PostgreSQL transactions/triggers.
3. Apply `supabase/storage.sql` to create the dedicated `swiftbasket-product-media` bucket and per-user upload policies. It accepts JPEG/PNG/WebP, maximum 2 MB. This public bucket is for product photographs only; never upload KYC, bank or customer documents there.
4. Configure Supabase Auth site URL and allowed callback URLs for the new Vercel domain. Keep email confirmation enabled. Built-in email sending has provider limits; real customer onboarding needs a configured email-delivery option within the chosen free allowance.
5. Set environment variables on the new Vercel project, redeploy, confirm `/api/health`, sign in and verify owner access.
6. Register a test merchant, approve shop/product, then verify COD ordering and fulfilment with separate customer/seller accounts. Sample seeding is an explicit owner operation in `/admin`.

The source setup SQL is schema-only; it neither reads nor changes other projects. It has been exercised against embedded PostgreSQL but is not claimed to have run in hosted Supabase before it actually does.

## Payment behavior

COD starts as `due_on_delivery`. Marking an order delivered does not silently mark it paid. An admin must confirm the exact cash amount after all fulfilments are delivered before collection becomes `collected`. Mixed cancelled/delivered orders need manual reconciliation; this pilot does not invent a refund or settlement amount.

Manual UPI code retains order-specific amount/reference instructions, duplicate-reference protection, a pending review queue, bank-confirmed amount matching, prepayment fulfilment gates and refund-required flags. Production explicitly keeps its enable switch off. The supplied QR was decoded and its payee matched before being copied unchanged to `public/payments/upi-qr.png`. No payment transfer was made during implementation or testing.

## Run and validate

Node.js 24:

```sh
npm ci
npm run typecheck
npm test
npm run test:postgres
npm run build
node scripts/test-http.mjs
npm start
```

- `npm test`: service regression tests against SQLite, including checkout, authorization, payment policy and inventory edge cases
- `npm run test:postgres`: PostgreSQL schema/adapter, transaction, COD and private-schema permission tests
- `scripts/test-http.mjs`: built Next.js routes, public assets and explicit missing-configuration behavior

No browser data store substitutes for real orders. The preview catalogue is read-only and clearly labelled; configured database failures are not masked by demo data.

## Still required before real commerce

Verified merchants/catalogue, real delivery operations, full hosted multi-user E2E, email delivery setup, backup/restore drill, load testing, returns/refunds and settlement processes, variant/SKU management and compliant invoices. Source and tests do not prove real cash collection or real fulfilment.

## Manual UPI release
QR and amount-filled UPI links are shown after merchant checkout and in customer orders. The original supplied QR is static: customers must enter the exact order amount when scanning. Reference submission is not proof of receipt; only the owner can reconcile the exact bank amount. Fulfilment stays blocked until verification. Submitted payments received after cancellation are flagged for manual refund. No gateway or automatic refunds/payouts are enabled.

Production enables manual UPI only when COMMERCE_OWNER_EMAIL is configured. Confirm this email with the owner before enabling collection. Never use user-editable metadata for admin permissions. Sample products remain demo-only. The /help page explains delivery coverage, manual payments, cancellations and support. Batch release changes into one deployment after checks; avoid per-file deployments.

## Marketplace discovery release
The mobile storefront adds a department rail, marketplace/quick mode selection, price and in-stock filters, a delivery PIN selector, fixed navigation and a live basket summary. The browser stores only the chosen PIN locally; the server revalidates checkout coverage. Quick products can be filtered to matching shop PINs without hiding marketplace products. Buy-again reads only the signed-in customer's past orders and shows current approved products/prices; each add still passes stock and cart validation. No fabricated discounts, bank promotions, rankings or delivery-time guarantees are displayed. Category chips are keyword searches, not product variant inventory. Multi-size/colour SKU management, courier dispatch and automatic settlements remain future work.

## Admin platform configuration
Apply `supabase/platform.sql` once to the isolated project in addition to the base schema and storage SQL. `/admin?tab=platform` lets the configured owner select multipurpose or dedicated-industry mode, category checkboxes, quick/marketplace services, brand name, accent colour, headline and description. Presets cover grocery, clothing, electronics/mobile, beauty, home and corrugated boxes/packaging/disposable plates. Default remains the existing multipurpose catalogue. Saving configuration requires no deployment and uses optimistic versions to reject stale changes.

Public catalogue/detail, Buy Again, new cart additions, seller product submission/editing and checkout enforce active categories/services on the server. Disabling a category never deletes products or historical orders; customers can still remove inactive basket items and manage old orders. Re-enabling restores eligible approved products. Branding and collection sections use the stored configuration. Existing sessions refresh catalogue configuration during browsing; refresh the page to load a newly changed homepage/branding. This is one configurable deployment, not independently provisioned tenants or databases. Product-specific B2B RFQs/MOQs, variant SKU inventory, service bookings, courier dispatch and legal/return policies require dedicated subsequent implementation; selecting a preset does not invent those workflows.

### Dedicated brand storefronts
Admin → Platform setup supports multi-category marketplaces or a dedicated store for grocery, fashion, electronics, beauty, home, packaging, gifts, jewellery, sports, books, travel or pets. Enable all available categories or reset to the default assortment, then set brand name, headline, description and colour. Publishing changes the existing storefront and server-side product visibility without deleting inventory, customers or historical orders. This is one storefront per installation, not independent simultaneous tenant sites. New categories require real approved merchant products; no fake listings are generated. Category-specific structured attributes, variants, media, return rules and custom-domain setup remain separate follow-up work. No additional paid runtime service is introduced.

Industry experiences now change the catalogue order, responsive density, navigation, search hints, buying guides, seller specification labels, sign-in brand and generated monogram favicon. The default marketplace keeps quick commerce and regular shopping. All settings still use the same inventory and orders. Specification search includes the existing SKU size/description fields. Structured variants, uploadable logos, configurable customisation and bulk pricing are not implied by these experience changes.

### Selected-sector storefronts
Choose the default multipurpose store, an industry preset, or selected sectors (one or more). Within selected sectors, narrow to exact categories, including Corrugated boxes only. Server validation rejects categories outside the selected sectors; settings remain in the existing versioned JSON record, without migration. The focused storefront changes its catalogue, guides, navigation and search based on the selected assortment. Saved items are hidden, not deleted, while inactive. Checkout clients submit the store configuration version from their quote; stale configurations require a fresh quote. These are catalogue and experience controls, not bulk-order pricing, separate stock warehouses or independent merchant tenants.

### Structured product and wholesale upgrade
**Required additive migration:** apply `supabase/product-specifications.sql` after base schema and platform SQL, before deploying this release to an existing isolated SwiftBasket database. It preserves all current rows and adds defaulted specification, variant-group and trade-price fields plus database guards. SQLite CI uses `db/product-specifications.sqlite.sql`. Seller products can store category-specific structured specifications and link independently stocked SKUs using a shared group. Packaging categories support MOQ and a single volume price tier up to 1,000 units per line. The server and order-item trigger independently verify the accepted tier price and quantity. The rest of the catalogue retains a 20-unit per-line limit. No live metal-price feed, gift artwork upload, RFQ, dynamic freight or automatic supplier payouts are included.

### Advanced trade release
Run `supabase/advanced-trade.sql` after product-specifications.sql before production deployment. It adds three optional volume slabs (strictly decreasing prices), private versioned RFQ requests, seller quotations with expiry, buyer counteroffers/acceptance and business billing profiles. Accepted RFQs are commercial records only, not stock reservations or payable orders; negotiated checkout conversion, tax invoices, and GSTIN authority verification remain pending. No live database mutation or production deployment is performed by these code changes. SQLite and Postgres tests cover the new pricing and authorization paths.

### Sector launch audit
Industry merchandising links are generated only from enabled categories; fashion, jewellery and packaging get specialised collection navigation, product filters, admin SKU editing and a genuine active-coupon display. The storefront no longer presents seller-entered MRP as a strike-through saving. Active coupon terms are taken from the same records used at checkout. Preview offers are empty. Health checks verify release schema readiness. Production still requires a separate configured SwiftBasket database, migrations, auth/storage and authenticated browser testing.

### Order operations release
Apply `supabase/order-operations.sql` after advanced-trade.sql before deployment. Accepted unexpired trade quotations can convert once to an atomic COD or manually verified UPI order at negotiated price and freight, with stock reservation and database guards. Shipment tracking is manually entered by the seller. Returns/exchanges are private, versioned, per delivered line, with seller review and admin resolution. No automatic refund, courier pickup, replacement shipment, tax invoice or automatic restocking is implied. Existing order history is preserved.

### Sector-aware administration
Admin catalogue defaults to active categories, with server pagination, search, preserved inactive records and separate sample visibility. Exact active-category counts separate merchant listings from samples. Owners can create structured products for approved real merchants, upload product images, moderate and edit existing listings and adjust stock with optimistic version checks. New admin listings require category-specific specification fields; legacy listings are not invalidated. Existing orders remain accessible. Corrected PostgreSQL order-guard row/alias collision before production migration.

### Catalogue operations release
Apply supabase/catalogue-operations.sql after order-operations.sql. Adds up to four additional validated image URLs, optional HSN metadata, customer shipment receipt acknowledgment, per-sector custom hero images, internal IDs as stable SKU labels (not GS1 barcodes), atomic validated CSV import (25 rows per batch), CSV export (250 rows/page), and delivered merchant item analytics. Excel can open the UTF-8 CSV; native XLSX, import replay protection, legal GST invoices, metal-rate feeds, warehouse stock allocation and supplier purchases remain separate work. Receipt acknowledgment does not collect money or alter seller delivery status.

Additional hardening: bulk import exact-payload replay protection (per merchant), internal Code 39 SVG inventory labels, size × colour CSV expansion with zero initial stock, per-sector hero uploads and lightweight local illustrations. Product gallery accepts existing JSON-array records during edits. Barcode is for internal inventory, not a registered GTIN. No real-device scan verification has been completed.

Jewellery pricing now includes a manual, purity-specific metal-rate calculator with validated net weight, source/date, making/stone/other charges, server-side quote and version-controlled application to the pending listing. No live rate provider or GST calculation is connected.

### Customer and operations automation
Cart writes return server snapshots, independent of wishlist refresh; checkout quotes can validate the delivery PIN. Sign-in preserves one short-lived pending add intent with explicit confirmation. Recommendations show approved, in-stock real merchant products in enabled categories, filtered for quick-delivery PIN. Order history is paginated and searchable. Policy-based support uses no paid model and escalates to human tickets. Admin attention queue refreshes while visible. Existing request-driven UPI expiry avoids empty write transactions and also runs in seller/admin workspaces. No automatic payment approval, refund, email/SMS or external courier automation is implied.

Sector listing fixes: category-specific selling unit and mode defaults, optional MRP, stricter numeric jewellery/box fields, explicit merchant setup guidance, inactive listing edit controls. Checkout quotes bind the actual cart SKU/quantity/version and total, preventing same-value basket substitutions. Fulfilment updates return explicit payment-verification and stale-state errors; same-status retries are idempotent. Confirmation links open the specific order.

### Production resilience (next release)
Public catalogue, offers, settings and health reads skip unnecessary auth lookups; private reads and writes retain verified identity. JSON writes are streamed with a 64 KiB cap, pagination inputs are integer-bounded, uploaded JPEG/PNG/WebP files must match their signatures, baseline security headers and request IDs are added. Apply supabase/resilience-indexes.sql after catalogue-operations.sql once CI passes. Nine foreign-key and three workload indexes are additive; do not remove currently unused indexes on the empty pilot database. CSP, durable rate limiting, role permissions, actual load tests and business infrastructure remain separate release gates.

### Procurement and authenticated request controls
Apply supabase/procurement.sql after resilience-indexes.sql. Approved merchants and the owner can register suppliers, create single-SKU purchase drafts, record orders sent to suppliers and confirm receipt of the complete quantity. Database triggers add stock atomically once, with version checks and stock ceiling. Supplier records are private. No purchase payment, partial receipts or warehouse-level stock are implemented. Account-based fixed-window rate limits apply across serverless instances to authenticated writes (120/min), checkout (12/min) and media (15/min); public anonymous traffic still requires edge-level abuse protection. Rate-limit counters retain one row per actor and bucket. No cron or external paid service added.

### Warehouse allocation
Apply supabase/warehouses.sql after procurement.sql. Named warehouse balances partition existing aggregate available stock; unassigned stock remains sellable. Checkout atomically consumes named balances, matching delivery PIN first, then warehouse ID order, then unassigned stock. Original named allocations are restored on cancellation. Supplier receipts increase unassigned stock; assign after physically locating the goods. Direct stock reductions below assigned stock are rejected by a database guard. Admin and approved merchants can assign/release stock and view private location balances; seller order items show pick allocations. No actual courier routing, partial procurement receipt, bin-level tracking or automatic transfers are implied.

### Search visibility
Server-rendered /product/:id and /category/:slug with canonical URLs, HTML navigation, pagination, social metadata, WebSite/Product/Breadcrumb JSON-LD, dynamic robots and sharded sitemaps (5,000 product URLs each). Only approved real merchant listings in enabled categories are eligible; empty categories, preview and missing listings are noindex or 404. Product offers are emitted only for marketplace products with single-unit MOQ, not quick-delivery or bulk-only claims. Set SITE_URL to the final HTTPS domain or use Vercel's production-domain environment variable. Search Console verification, submission, rich-result validation and production Lighthouse measurements are external acceptance gates. No rank or score guarantee.

### Responsive and visual storefront release
All storefront, SEO landing pages, account, seller and admin styles use shrink-safe grids, locally scrolling rails/tables, contained images and touch targets. Mobile header restores visible delivery PIN. Sector-aware editorial photo hero and photo department cards reuse existing illustrative catalogue imagery, with admin-uploaded sector hero override and illustration fallback; these are not claims of actual merchant inventory. Home shopping shortcuts connect to existing PIN, marketplace, reorder, orders, wholesale and support workflows. Responsive image sizes and stable fallback are provided; external illustrative photos are not first-party cached assets yet. CI includes Chromium viewport checks at 320–1920px on eight public/unauthenticated paths; authenticated workspace states and real mobile devices remain a separate verification gate.

### Theme control
Owner-configured manual brand colour or deterministic weekly rotation using 2–8 validated hex colours, with Monday midnight IST boundaries. No scheduler, database schema migration or redeployment is needed for a weekly colour change. Existing settings JSON/versioning and audit apply. Theme tokens are resolved per fresh server request for public and workspace pages; open pages update on refresh. Semantic payment/order statuses are not recoloured.

### Campaign and recent browsing
Owner-configured collection banners activate/expire on inclusive IST dates and are hidden when their category is disabled. Swipeable carousel uses native scrolling; no timer, fake discounts or external links. Recent views retain up to eight product IDs locally for 30 days, with clear-history action and current server-approved stock/PIN filtering; no sample items or remote browsing profiles. No live coupon claim or delivery promise is manufactured.

Shopping discovery: browser voice search, internal Code 39 SKU lookup (manual/keyboard/native camera where supported), same-category comparison of up to three products, local viewing category ranking and a dismissible signed-in in-app saved-cart reminder after 30 minutes. No remote reminders or GS1 lookup. Browser compatibility and CI verification required.

Camera and microphone are permitted only to same-origin content, still requiring explicit browser permission; geolocation remains disabled. Browser regression checks exercise comparison and manual internal SKU lookup. Barcode camera detection is capability-gated.

### Category media and Watch & shop
Admin can upload per-category photography and up to eight approved real product demonstrations using a dedicated public MP4 bucket. Prepare and apply supabase/product-videos-storage.sql only after CI. The video API caps MP4 at 4 MiB, checks signature and owner authorization. Public video storage allows authenticated uploads only under the user's folder; only owner can attach clips to published products. No video downloads until explicit Play; shelf checks stock, sector and quick PIN. Actual merchant photos and clips must be supplied by authorized publishers; no invented merchandise.

Multi-vendor discovery exposes only public shop ID/name/city and eligible published product counts; storefront filtering uses merchant ID. Owner vendor and order directories and seller catalogue now have searchable 40-row server pagination. Existing seller ownership and moderation guards remain. Settlement ledger, staff roles, seller-specific delivery capacity and full authenticated browser testing remain separate gates.

Admin loads only the active dashboard view: exact aggregated overview counts, requested support/coupon/audit payloads, payment claims only on Payments, and catalogue summary only where needed. A request sequence guard rejects late admin tab responses. Existing legacy aggregate route remains available for compatibility. Actual production latency and load capacity remain unmeasured.

### Scheduled delivery capacity
Apply supabase/delivery-slots.sql after warehouses.sql. Owner and merchants can publish optional quick-delivery windows (IST input, UTC persistence), with 1–1,000 fulfilment reservations. Checkout offers currently eligible slots per merchant/PIN. Atomic DB guard reserves capacity and freezes window details in the fulfilment; cancellation releases the slot. Old orders and standard seller-arranged delivery remain supported. No courier routing or guaranteed arrival, automatic overlapping-window capacity pooling, or wholesale scheduling is implied. Migration must be verified before release.

Seller overview now uses exact merchant aggregates (delivered item value excludes sandbox orders; not payout or net revenue). Seller order view loads 40 scoped fulfilments per page, with status and product/order search; other seller tabs no longer download the full legacy dashboard. Existing legacy endpoint stays compatible. Delivery booking regression covers PostgreSQL trigger behavior as well as SQLite.

### Homepage promotion widgets and motion
Owner switches for current coupons, product discovery and motion. Cards below the hero reuse verified offers and the existing recommendation API response; empty cards and sample-only offers do not generate fake deals. Only up to four product highlights and three active coupons. CSS uses transform/opacity, brief one-shot entry and hover feedback. Local authored Lottie JSON contains an offer-tag rotation track, rendered via a tiny native Web Animations adapter for that specific track (not a general Lottie engine). The static SVG remains available; no large animation library, third-party script, autoplay loop or initial JSON request. IntersectionObserver gates motion; reduced-motion and Save-Data preferences avoid animated playback. Existing seller search syntax corrected.

Homepage highlights take the first four recommendation items; the lower recommendation shelf shows only additional results, avoiding duplicate promotional cards. PostgreSQL capacity regression uses an explicit result type.

### Sector-aware vector motion
24 distinct category icons plus All, six service shortcuts, offer, discovery and successful-order confirmation use locally authored Lottie shape documents in two compact JSON packs and matching inline SVG. Homepage rail, active-sector hero/campaign badges and service cards receive visibility-triggered one-shot motion; product photos remain unchanged. The same native transform-only adapter reads position/scale/rotation tracks, not arbitrary Lottie documents. At most two decorative animations run at once; no animation JSON for reduced motion, Save-Data, disabled motion or unsupported browsers. Category nodes stay mounted across catalogue refreshes. Order success icon appears only after successful checkout response; add-to-basket count feedback occurs only after successful positive quantity mutation. No database migration required for this feature.

### Performance pass
Collection reads request a bounded narrow projection without count/review subqueries; SEO cards use only required fields. Concurrent identical GETs coalesce in the browser and superseded catalogue reads abort. No shared stale price/stock cache. Clip API is skipped if no clips configured; merchant request sequence prevents stale response overwrite. Lottie source documents remain in repository, but a compact precompiled transform lookup replaces runtime pack downloads. Category rail remains static SVG with optional CSS hover; hero, service and successful checkout feedback retain meaningful motion. Owner/seller upload compresses photos to WebP using bounded canvas dimensions, releases bitmap and canvas, and retains original if small or compression unhelpful. Existing storage objects are not rewritten/deleted. Dedicated delivery, returns, payment and selling guides document actual implemented behavior. Responsive tests include all four guide routes.

### Resource budgets and upload guard
Optional management panels and forms load through Next.js dynamic imports only when rendered. Image header preflight rejects malformed or oversized dimensions before client decoding; upload endpoint enforces 2048px / 4.19MP and existing 2 MiB cap. Header validation is not full image decoding or malware scanning. CI adds raw-source budgets, a 100 KiB preview HTML limit and exact compiled-motion parity checks. No claim of measured production Core Web Vitals. Existing media objects and source Lottie documents preserved.

### Dedicated bookstore
The Books preset defaults to the independent Books category and marketplace mode; legacy Books & toys and stationery remain optional and are never automatically reclassified. Physical book listings require seller-provided author, publisher, genre, format, language, condition and edition, with optional ISBN normalized to ISBN-13 using checksum validation, pages/year/series/course and condition notes. Existing SKU, merchant moderation, stock, checkout, returns and CSV fields apply. Genre filters, book bylines, ISBN search (manual or supported EAN-13 camera), crawlable genre pages and Book/Product structured data, open-book motion, existing illustrative reading photo and admin media overrides. Book cover rights, ISBN registry verification, ebook delivery, school procurement contracts and actual seller inventory are not supplied. The manual SKU pilot cap is raised to 10,000 per merchant, not a measured load-capacity guarantee.

### Combination stores
Active sector directory and API sector filter use the same enabled category groups. Overlapping categories are deduplicated in the unified catalogue. Selected-sector homepage highlights and lazy shelves are round-robin balanced (up to six shelves). Every active group remains accessible in the directory. Changing an unrelated setting does not fail solely because a previously configured product clip was archived; public clip eligibility still requires active approved in-stock products. No stock or history is deleted.

Admin configuration preview includes the actual active category grouping and current database snapshot of approved real listings hidden/restored by the draft, without changing inventory. Explicit presets can change branding; fine-tuning selected sectors/categories preserves custom copy and accent. Suggested copy/services can be reapplied manually. Tests cover all nonempty 12-sector combinations, a mixed-vendor quick/marketplace basket and scope changes preserving order history. No production load guarantee or data deletion.

### Email verification and accounts
Email/password, verified email-code sign-in (existing accounts only), signup confirmation, resend with 60-second UI cooldown, recovery and safe workspace redirects. Server verifies email and checks owner identity/merchant approval; no role assigned from client metadata. Seller mutations now centrally require approved merchant except initial registration. Profile name persists in accounts; email is read-only verified provider identity. Account tabs fetch only their required data, profile summary and address editing are user-scoped. No phone OTP. Branded templates in supabase/email-templates are installation assets only: configure custom SMTP in the isolated project, verified sender/domain and SPF/DKIM/DMARC; set Site URL https://swiftbasket-commerce.vercel.app and exact allowed callback URLs; confirm email on, disable phone provider. Install template HTML in Auth > Email Templates after SMTP is configured. Provider configuration is not changed by a Git commit. Test delivery to a real external address, code/link confirmation, reset and role isolation before production approval. Never commit SMTP secrets.

Account order and wishlist links open the exact product; signed-out workspace login preserves the requested tab. Checkout saved-address selection refreshes from the owned server records, pre-fills the saved profile name, and clears stale quote on address change while allowing delivery-slot selection without destroying the reviewed quote. Explicit session-missing is signed-out, temporary auth failures are not. Sign-out reports provider failure rather than pretending success.

### Catalogue and checkout isolation audit
Admin → Catalogue & inventory → Manage samples supports edit, stock, publication and bulk actions. Copying a sample creates a new pending merchant SKU with verified details; sample identity and order history never change. Default storefront enables 12 categories; the seed covers all 25. Seed initialization no longer creates a promotional coupon. Existing active coupons are preserved and require owner review. Production checkout rejects mixed demo/merchant baskets and disallows sandbox payment for real products, including direct API calls. Existing merchant sandbox orders cannot progress to dispatch and may be cancelled to restore stock. The test harness explicitly opts into sandbox for isolated test fixtures; the production API does not. Missing-database preview remains read-only.

### Corrugated box studio
When corrugated boxes and marketplace mode are enabled, /box-studio provides custom dimensions, local schematic previews, configurable cost/freight/tax estimates and requests to up to five approved suppliers. Supplier quotations must bind to an approved matching SKU and selling-pack quantity; accepted quotes are revalidated before conversion. Sample requests are enquiries, not automatic dispatch. No automatic freight tariff, legal invoice, CAD dieline or factory production status is claimed. No new migration required.

Production tracking requires applying supabase/box-production.sql to the isolated database. Approved sellers report sequential manufacturing stages on converted real custom orders; buyers and owner can view the history. This is not automated machine integration. Comparison tables normalize offer price per individual box and preserve seller terms. Tax estimate download is not a GST invoice. Do not activate production tracking until the migration and hosted access are verified.

Box API synchronization: repeat requests use an ownership-scoped detail endpoint, suppliers and matching SKU options are paginated, quotes revalidate SKU/pack data, and custom-order dispatch requires ready_for_dispatch (seller and owner). Estimation stays local and non-binding. The new production tables require the documented migration before dispatch can proceed for custom orders.

All-sector catalogue contract: GET /api/catalogue/schema exposes only active category fields, required metadata, shopping modes, filter keys and selling units. The storefront embeds the same schema to avoid an extra network request. Seller/admin new listings, edits and publication of real SKUs require category-specific metadata; existing published listings are not automatically removed. Sample listings remain demo-only. Exact-value filter inputs use seller-entered values; suggested values are not promises of availability. Regression coverage exercises listing, filters, purchase, edit, approval and archival across all 25 categories.

Checkout uses three explicit stages (address, server-confirmed details, payment), item images and selling-unit totals, active coupon choices, actual available delivery windows and a sticky total. The same checkout API and version/idempotency guards apply across sectors. It does not promise open-box delivery, fabricated arrival dates or phone-based verification.

## Workspace workflow audit — December 2, 2026

This release adds compact storefront and photo-management improvements plus customer/seller/admin threaded support and an eligible product picker for product requests. Existing real merchant approval and server inventory validation remain mandatory. Apply `supabase/support-conversations.sql` before releasing this code; the private messages table uses RLS and denies direct browser-role access. Legacy ticket replies remain readable, and new replies are append-only. Account export covers support messages and product requests. No external paid dependencies are introduced.

Remaining launch gates: actual verified seller inventory, real delivery operations, authenticated live end-to-end testing, legal/GST review and invoices, verified settlement reconciliation, production load and Core Web Vitals benchmarking, and backup/restore exercises. A small source diff does not indicate a missing page count; the repository includes existing routes and shared components. These changes are not a claim of feature parity with major marketplaces.

## Search and indexing

Apply `supabase/catalogue-performance.sql` and optionally `supabase/catalogue-trigram.sql` on hosted PostgreSQL. The latter uses the free pg_trgm extension on a combined catalogue expression; correctness does not require the extension. Verify query plans against representative data before claiming scale. Natural price phrases such as `haldi under 300` work with existing filters; explicit filters take precedence. Sitemap category pagination and real product return-policy metadata are kept consistent. React workspace routes are noindex; canonical public SSR catalogue routes remain separate. Google inclusion is not guaranteed.

### Customer authentication and onboarding
Apply `supabase/customer-onboarding.sql` to the dedicated production database before deploying this release. Google and verified email users resume through optional delivery setup; existing completed/skipped customers and owner/seller workspace flows are not forced to fill it. Mobile is contact-only (not OTP verified). Admin Customers shows masked contacts, provider, last sign-in, setup status, recent registration count and restrict/restore new ordering, not a global sign-in ban. Supabase hosted Google credentials and production redirect allowlist must still be configured in the dashboard.
