# Production recovery and commercial launch gates
- Apply supabase/price-history-transfers.sql before releasing this change.
- Recovery: export encrypted database backups, auth configuration and separate object storage exports using approved provider procedures. Protect encryption keys separately. Restore to an isolated environment, reconcile row counts and test representative orders before declaring recoverability.
- Transfer records document externally completed transfers only. No payable calculation, automated payout, GST/TDS/TCS, split transfers or reversal. One unique reference per fulfilment. Late returns and corrections need manual reconciliation.
- Benchmark representative data at 10k and 100k SKUs and concurrent checkout; report p95/p99 and browser Core Web Vitals. Never run destructive load tests on production.
- Pending: delegated staff access, statutory invoice and tax classification, actual courier contract and tracking, real inventory, verified production upload, restore drill and production load test. No claim of completion.

### Full UPI refund reconciliation
Reapply `supabase/price-history-transfers.sql` before deploying the refund ledger release. The additive `order_refund_records` table records only confirmed full bank refunds of fully cancelled, verified UPI orders. It is server-only (RLS enabled, public grants revoked). Partial refunds, gateway transfers and returns settlements are not automated. Do not deploy until the migration and health check pass.

Dynamic bundles: apply `supabase/dynamic-bundles.sql` after existing warehouse and refund migrations. Uses unassigned component stock only, no nested or cross-seller recipes, immutable composition, zero-stock unused listing conversion. Confirm PostgreSQL and SQLite reservation/cancellation tests before release.

Partial UPI refund reconciliation: reapply `supabase/price-history-transfers.sql` (adds shipment ledger), then `supabase/dynamic-bundles.sql`. Only cancelled shipments of verified UPI orders qualify (customer, seller and admin cancellation supported); proportional allocation of original paid total is deterministic in paise. Remaining shipments resume after outstanding refund reconciliation. COD partial cancellation and item-level return refunds are not automated. No money is sent by these endpoints.
