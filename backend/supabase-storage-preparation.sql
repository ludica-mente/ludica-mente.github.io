-- Apply ONLY to the dedicated Ludicamente project after reviewing Storage configuration.
-- Private quarantine; no direct browser grants or policy creation. Never make this bucket public.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ludi-private-materials','ludi-private-materials',false,5242880,array['application/pdf'])
on conflict (id) do nothing;
-- Verify existing bucket configuration and policies before enabling LUDI_UPLOAD_ENABLED.
