alter table public.cases add column key_learnings jsonb not null default '[]'::jsonb;
alter table public.cases alter column difficulty set default 'Medium';