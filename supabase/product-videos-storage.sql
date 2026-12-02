-- Public, moderated product demonstrations only; never private customer files. API restricts publishing and upload endpoint to owner; storage permits authenticated own-folder insertion.
BEGIN;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('swiftbasket-product-videos','swiftbasket-product-videos',true,4194304,ARRAY['video/mp4']) ON CONFLICT(id) DO NOTHING;
DROP POLICY IF EXISTS swiftbasket_video_insert ON storage.objects;
CREATE POLICY swiftbasket_video_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='swiftbasket-product-videos' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text);
COMMIT;
