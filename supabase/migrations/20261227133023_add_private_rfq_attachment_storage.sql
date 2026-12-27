insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rfq-attachments',
  'rfq-attachments',
  false,
  8388608,
  array[
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'application/csv'
  ]::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists admin_read_rfq_attachments on storage.objects;
create policy admin_read_rfq_attachments
on storage.objects
for select
to authenticated
using (bucket_id = 'rfq-attachments' and is_admin());
