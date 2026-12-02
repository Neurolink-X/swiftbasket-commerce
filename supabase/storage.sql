-- Apply only to the NEW SwiftBasket Supabase project. Public bucket contains product photos, never KYC/bank/customer documents.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('swiftbasket-product-media','swiftbasket-product-media',true,2097152,ARRAY['image/jpeg','image/png','image/webp']) ON CONFLICT(id) DO NOTHING;
CREATE POLICY swiftbasket_media_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK(bucket_id='swiftbasket-product-media' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text);
CREATE POLICY swiftbasket_media_own_read ON storage.objects FOR SELECT TO authenticated
USING(bucket_id='swiftbasket-product-media' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text);
CREATE POLICY swiftbasket_media_own_delete ON storage.objects FOR DELETE TO authenticated
USING(bucket_id='swiftbasket-product-media' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text);
