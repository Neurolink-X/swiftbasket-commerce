-- Hosted PostgreSQL optional acceleration. The query works without this index.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
DO $$
DECLARE ext_schema text;
BEGIN
 SELECT n.nspname INTO ext_schema FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pg_trgm';
 EXECUTE format('CREATE INDEX IF NOT EXISTS products_search_document_trgm_idx ON swiftbasket.products USING gin ((lower(coalesce(name,'''') || '' '' || coalesce(category,'''') || '' '' || coalesce(size,'''') || '' '' || coalesce(description,'''') || '' '' || coalesce(specifications,''''))) %I.gin_trgm_ops) WHERE status=''approved''',ext_schema);
END $$;
