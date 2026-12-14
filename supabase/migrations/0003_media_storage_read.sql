-- =====================================================================
--  0003: let signed-in staff read files in the "media" storage bucket
--  through the storage API.
--
--  Visitors already see pictures through their public web address. Staff
--  also need this so the website can check an uploaded file really is a
--  picture, and so files can be replaced and deleted (Supabase needs
--  read permission for both).
--
--  Safe to run more than once.
-- =====================================================================

drop policy if exists "Editors read files" on storage.objects;

create policy "Editors read files" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and public.has_role('editor'));
