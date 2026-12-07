-- Field test samples: a photo checked with the app in a field, the app's answer, and what other
-- people and AI models said about the same photo. Only the server (Vercel functions using the
-- project's secret key) reads or writes this table and the photo bucket.
create table public.field_samples (
  id uuid primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  checked_at timestamptz not null,
  tester text not null default '' check (char_length(tester) <= 80),
  place text not null default '' check (char_length(place) <= 200),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  crop text not null check (crop ~ '^[a-z_]{2,30}$'),
  photo_path text check (char_length(photo_path) <= 200),
  app_status text not null check (app_status in ('disease', 'healthy', 'unsure', 'not_this_crop', 'not_detected')),
  app_class text check (app_class ~ '^[a-z_]{2,60}$'),
  app_confidence real check (app_confidence between 0 and 1),
  app_alternatives jsonb not null default '[]'::jsonb check (jsonb_typeof(app_alternatives) = 'array'),
  model_version text not null default '' check (char_length(model_version) <= 80),
  language text not null default '' check (char_length(language) <= 10),
  -- {"farmer": {"class": "...", "text": "..."}, "expert": {...}, "chatgpt": {...}, "astra": {...},
  --  "claude": {...}, "claude_auto": {...}}
  opinions jsonb not null default '{}'::jsonb check (jsonb_typeof(opinions) = 'object'),
  confirmed_class text check (confirmed_class ~ '^[a-z_]{2,60}$'),
  confirmed_by text not null default '' check (char_length(confirmed_by) <= 200),
  notes text not null default '' check (char_length(notes) <= 4000)
);

create index field_samples_created_at_idx on public.field_samples (created_at desc);

alter table public.field_samples enable row level security;
-- No policies on purpose: the publishable key can neither read nor write this table.
revoke all on public.field_samples from anon, authenticated;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger field_samples_touch before update on public.field_samples
for each row execute function public.touch_updated_at();

-- Private bucket for the field photos (JPEG, at most 5 MB each). No storage policies either.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('field-photos', 'field-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;
