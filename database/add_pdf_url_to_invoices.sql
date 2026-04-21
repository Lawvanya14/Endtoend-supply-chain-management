alter table public.invoices
add column if not exists pdf_url text;

insert into storage.buckets (id, name, public)
values ('invoices', 'invoices', true)
on conflict (id) do nothing;
