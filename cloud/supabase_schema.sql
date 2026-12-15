-- EquiCare Cloud Beta — Supabase Postgres Schema & Row-Level Security (RLS)
-- Paste this into Supabase Dashboard -> SQL Editor -> New Query -> Run.
-- Everything is isolated per user via auth.uid() so no user can ever access another user's horses or photos.

-- 1. Per-user EquiCare state (horses, care records, check-ins, gait/symptom logs, preferences)
create table if not exists public.user_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.user_states enable row level security;

create policy "Users can read own EquiCare state"
  on public.user_states for select
  using (auth.uid() = user_id);

create policy "Users can insert own EquiCare state"
  on public.user_states for insert
  with check (auth.uid() = user_id);

create policy "Users can update own EquiCare state"
  on public.user_states for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own EquiCare state"
  on public.user_states for delete
  using (auth.uid() = user_id);

-- 2. Server-side AI usage tracking (protects your Gemini API key from abuse / surprise bills)
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  text_requests integer not null default 0,
  video_requests integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

alter table public.ai_usage enable row level security;

create policy "Users can view own AI usage"
  on public.ai_usage for select
  using (auth.uid() = user_id);

-- Writes to ai_usage are performed exclusively by your server-side Cloudflare Function using the service_role key.

-- 3. In-app Beta Tester Feedback table
create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  rating integer check (rating between 1 and 5),
  page text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.beta_feedback enable row level security;

create policy "Authenticated users can submit beta feedback"
  on public.beta_feedback for insert
  with check (auth.uid() = user_id);

-- 4. Private Storage bucket for horse profile & wound tracking photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'equicare-media',
  'equicare-media',
  false,
  8388608, -- 8 MB max per image
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Users can read own media folder"
  on storage.objects for select
  using (
    bucket_id = 'equicare-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can upload to own media folder"
  on storage.objects for insert
  with check (
    bucket_id = 'equicare-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete from own media folder"
  on storage.objects for delete
  using (
    bucket_id = 'equicare-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
