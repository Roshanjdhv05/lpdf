-- Helper function to increment views safely
create or replace function increment_views(doc_id text)
returns void
language sql
security definer
as $$
  update documents set views = views + 1 where id = doc_id;
$$;

-- Helper function to increment downloads safely
create or replace function increment_downloads(doc_id text)
returns void
language sql
security definer
as $$
  update documents set downloads = downloads + 1 where id = doc_id;
$$;
