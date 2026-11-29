-- PlateSnap AI — Supabase schema for accounts, cloud backup and Community.
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run once on a fresh project.

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '',
  avatar_emoji text,
  bio text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles: read" on public.profiles for select to authenticated using (true);
create policy "profiles: insert own" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles: update own" on public.profiles for update to authenticated using (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------ groups
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  emoji text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.groups enable row level security;
create policy "groups: read" on public.groups for select to authenticated using (true);
create policy "groups: create" on public.groups for insert to authenticated with check (created_by = auth.uid());
create policy "groups: edit own" on public.groups for update to authenticated using (created_by = auth.uid());
create policy "groups: delete own" on public.groups for delete to authenticated using (created_by = auth.uid());

create table if not exists public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
alter table public.group_members enable row level security;
create policy "members: read" on public.group_members for select to authenticated using (true);
create policy "members: join" on public.group_members for insert to authenticated with check (user_id = auth.uid());
create policy "members: leave" on public.group_members for delete to authenticated using (user_id = auth.uid());

-- ------------------------------------------------------------------- posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  body text not null default '',
  image_urls text[] not null default '{}',
  weight_kg numeric,
  created_at timestamptz not null default now()
);
alter table public.posts enable row level security;
create policy "posts: read" on public.posts for select to authenticated using (true);
create policy "posts: create" on public.posts for insert to authenticated with check (
  author_id = auth.uid()
  and (group_id is null or exists (select 1 from public.group_members m where m.group_id = posts.group_id and m.user_id = auth.uid()))
);
create policy "posts: edit own" on public.posts for update to authenticated using (author_id = auth.uid());
create policy "posts: delete own" on public.posts for delete to authenticated using (author_id = auth.uid());

create table if not exists public.post_likes (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.post_likes enable row level security;
create policy "likes: read" on public.post_likes for select to authenticated using (true);
create policy "likes: add" on public.post_likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes: remove" on public.post_likes for delete to authenticated using (user_id = auth.uid());

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  author_id uuid not null references public.profiles on delete cascade,
  parent_id uuid references public.comments on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.comments enable row level security;
create policy "comments: read" on public.comments for select to authenticated using (true);
create policy "comments: add" on public.comments for insert to authenticated with check (author_id = auth.uid());
create policy "comments: delete own" on public.comments for delete to authenticated using (author_id = auth.uid());

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_likes enable row level security;
create policy "clikes: read" on public.comment_likes for select to authenticated using (true);
create policy "clikes: add" on public.comment_likes for insert to authenticated with check (user_id = auth.uid());
create policy "clikes: remove" on public.comment_likes for delete to authenticated using (user_id = auth.uid());

create table if not exists public.favorites (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.favorites enable row level security;
create policy "favorites: own" on public.favorites for select to authenticated using (user_id = auth.uid());
create policy "favorites: add" on public.favorites for insert to authenticated with check (user_id = auth.uid());
create policy "favorites: remove" on public.favorites for delete to authenticated using (user_id = auth.uid());

-- ----------------------------------------------------------------- friends
create table if not exists public.friendships (
  requester uuid not null references public.profiles on delete cascade,
  addressee uuid not null references public.profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee)
);
alter table public.friendships enable row level security;
create policy "friends: read own" on public.friendships for select to authenticated using (auth.uid() in (requester, addressee));
create policy "friends: request" on public.friendships for insert to authenticated with check (requester = auth.uid());
create policy "friends: accept" on public.friendships for update to authenticated using (addressee = auth.uid());
create policy "friends: remove" on public.friendships for delete to authenticated using (auth.uid() in (requester, addressee));

-- ------------------------------------------------------------------- chats
create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles on delete cascade,
  user_b uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b)
);
alter table public.chats enable row level security;
create policy "chats: members" on public.chats for select to authenticated using (auth.uid() in (user_a, user_b));

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats on delete cascade,
  sender_id uuid not null references public.profiles on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
create policy "messages: read" on public.messages for select to authenticated using (
  exists (select 1 from public.chats c where c.id = messages.chat_id and auth.uid() in (c.user_a, c.user_b))
);
create policy "messages: send" on public.messages for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (select 1 from public.chats c where c.id = messages.chat_id and auth.uid() in (c.user_a, c.user_b))
);

create or replace function public.open_chat(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  a uuid := least(auth.uid(), other);
  b uuid := greatest(auth.uid(), other);
  cid uuid;
begin
  if auth.uid() is null or other is null or other = auth.uid() then
    raise exception 'invalid chat';
  end if;
  select id into cid from public.chats where user_a = a and user_b = b;
  if cid is null then
    insert into public.chats (user_a, user_b) values (a, b) returning id into cid;
  end if;
  return cid;
end; $$;

-- ----------------------------------------------------------------- backups
create table if not exists public.backups (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.backups enable row level security;
create policy "backups: own" on public.backups for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- --------------------------------------------------------- account deletion
-- Lets a signed-in user permanently delete their own account. Profiles,
-- posts, comments, likes, chats and backups go with it (on delete cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ------------------------------------------------------------------- views
create or replace view public.post_feed with (security_invoker = true) as
select p.*, pr.display_name, pr.avatar_emoji,
  (select count(*) from public.post_likes l where l.post_id = p.id)::int as like_count,
  (select count(*) from public.comments c where c.post_id = p.id)::int as comment_count,
  exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = auth.uid()) as liked_by_me,
  exists (select 1 from public.favorites f where f.post_id = p.id and f.user_id = auth.uid()) as favorited_by_me
from public.posts p
join public.profiles pr on pr.id = p.author_id;

create or replace view public.comment_feed with (security_invoker = true) as
select c.*, pr.display_name, pr.avatar_emoji,
  (select count(*) from public.comment_likes l where l.comment_id = c.id)::int as like_count,
  exists (select 1 from public.comment_likes l where l.comment_id = c.id and l.user_id = auth.uid()) as liked_by_me
from public.comments c
join public.profiles pr on pr.id = c.author_id;

create or replace view public.group_feed with (security_invoker = true) as
select g.id, g.name, g.description, g.emoji,
  (select count(*) from public.group_members m where m.group_id = g.id)::int as member_count,
  exists (select 1 from public.group_members m where m.group_id = g.id and m.user_id = auth.uid()) as is_member
from public.groups g;

create or replace view public.chat_list with (security_invoker = true) as
select c.id,
  case when c.user_a = auth.uid() then c.user_b else c.user_a end as other_id,
  pr.display_name as other_name,
  pr.avatar_emoji as other_emoji,
  lm.body as last_body,
  lm.created_at as last_at
from public.chats c
join public.profiles pr on pr.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
left join lateral (
  select m.body, m.created_at from public.messages m where m.chat_id = c.id order by m.created_at desc limit 1
) lm on true
where auth.uid() in (c.user_a, c.user_b);

create or replace view public.my_notifications with (security_invoker = true) as
select 'like'::text as kind, pr.display_name as actor_name, pr.avatar_emoji as actor_emoji, l.post_id, null::text as body, l.created_at
from public.post_likes l
join public.posts p on p.id = l.post_id
join public.profiles pr on pr.id = l.user_id
where p.author_id = auth.uid() and l.user_id <> auth.uid()
union all
select 'comment', pr.display_name, pr.avatar_emoji, c.post_id, c.body, c.created_at
from public.comments c
join public.posts p on p.id = c.post_id
join public.profiles pr on pr.id = c.author_id
where p.author_id = auth.uid() and c.author_id <> auth.uid()
union all
select 'friend', pr.display_name, pr.avatar_emoji, null, null, f.created_at
from public.friendships f
join public.profiles pr on pr.id = f.requester
where f.addressee = auth.uid() and f.status = 'pending';

-- ----------------------------------------------------------------- storage
insert into storage.buckets (id, name, public) values ('post-images', 'post-images', true) on conflict (id) do nothing;
create policy "post-images: read" on storage.objects for select using (bucket_id = 'post-images');
create policy "post-images: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "post-images: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- realtime
alter publication supabase_realtime add table public.messages;

-- ------------------------------------------------------------ starter groups
insert into public.groups (name, description, emoji) values
  ('Weight Loss Support', 'Share wins, setbacks and tips on the way to your goal weight.', '🏆'),
  ('Healthy Recipes', 'Post your favorite lighter recipes and meal ideas.', '🥗'),
  ('Fitness & Exercise', 'Workouts, steps, running and gym progress.', '💪'),
  ('Intermittent Fasting', 'Fasting schedules, tips and motivation.', '⏱️'),
  ('Keto & Low-Carb', 'Low-carb meals and support.', '🥑'),
  ('Srbija – mršavimo zajedno', 'Grupa za korisnike iz Srbije i regiona.', '🇷🇸');
