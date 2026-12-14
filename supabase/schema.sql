-- ════════════════════════════════════════════════════════════════
--  ریاضی‌یار نهم — طرح پایگاه داده برای Supabase
--  اجرا: Supabase → SQL Editor → این فایل را کامل اجرا کن
--  ⚠️ این طرح، کنترل دسترسی را در سطح پایگاه داده انجام می‌دهد (RLS).
--     محافظت سمت کلاینت کافی نیست؛ همین فایل مرجع امنیت است.
-- ════════════════════════════════════════════════════════════════

-- ─────────────────────────── نقش‌ها ───────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type app_role as enum (
      'student', 'teacher', 'school_admin', 'parent', 'moderator', 'admin', 'super_admin'
    );
  end if;
end $$;

-- ─────────────────────────── جدول پروفایل ──────────────────────
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  alias         text not null default 'کاربر',
  real_name     text,                        -- اختیاری، هرگز عمومی نمی‌شود
  role          app_role not null default 'student',
  grade         text default 'نهم',
  school_id     uuid,
  avatar        text default '🦉',
  xp            int  not null default 0,
  is_public     boolean not null default false,
  is_restricted boolean not null default false,
  created_at    timestamptz not null default now(),
  -- ⛔ هیچ ستون رمز عبوری وجود ندارد و نباید اضافه شود.
  constraint alias_len check (char_length(alias) between 2 and 40)
);

comment on table public.profiles is 'پروفایل کاربران. بدون هیچ ستون رمز یا کلید.';

-- ─────────────────────── پاسخ‌ها و تسلط ────────────────────────
create table if not exists public.answers (
  id          bigserial primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  question_id text not null,
  topic_id    text not null,
  skill       text not null,
  is_correct  boolean not null,
  error_label text,
  context     text not null check (context in ('practice','exam','diagnostic','national')),
  created_at  timestamptz not null default now()
);
create index if not exists answers_user_idx on public.answers(user_id, created_at desc);
create index if not exists answers_topic_idx on public.answers(topic_id);

-- ─────────────────────── یادداشت / نکته ────────────────────────
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  title      text not null,
  body       text not null default '',
  tags       text[] not null default '{}',
  topic_id   text,
  updated_at timestamptz not null default now()
);
create index if not exists notes_user_idx on public.notes(user_id, updated_at desc);

-- ─────────────────────── کلاس و عضویت ──────────────────────────
create table if not exists public.classes (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  school_id  uuid,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.class_members (
  class_id  uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (class_id, student_id)
);

-- ─────────────────────── ارتباط والد و فرزند ───────────────────
create table if not exists public.guardianships (
  parent_id  uuid not null references public.profiles(id) on delete cascade,
  child_id   uuid not null references public.profiles(id) on delete cascade,
  approved   boolean not null default false,   -- باید هر دو طرف تأیید کنند
  primary key (parent_id, child_id)
);

-- ─────────────────────── تیم‌ها ────────────────────────────────
create table if not exists public.teams (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.team_members (
  team_id   uuid not null references public.teams(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  primary key (team_id, user_id)
);
-- قاعدهٔ حداکثر چهار عضو در تریگر اعمال می‌شود (پایین‌تر)

-- ─────────────────────── پیام‌رسان نظارت‌شده ───────────────────
create table if not exists public.threads (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  class_id   uuid references public.classes(id) on delete cascade,
  published  boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  thread_id  uuid not null references public.threads(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  hidden     boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages(thread_id, created_at);

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  message_id  uuid references public.messages(id) on delete cascade,
  reason      text not null,
  status      text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at  timestamptz not null default now()
);

-- ─────────────────────── محتوای ارسالی ────────────────────────
create table if not exists public.submissions (
  id           uuid primary key default gen_random_uuid(),
  author_id    uuid not null references public.profiles(id) on delete cascade,
  kind         text not null check (kind in ('video','slide','writing')),
  title        text not null,
  body         text,
  topic_id     text,
  consent      boolean not null default false,
  status       text not null default 'pending' check (status in ('pending','approved','rejected','needs_revision')),
  reviewer_id  uuid references public.profiles(id),
  review_note  text,
  created_at   timestamptz not null default now()
);

-- ─────────────────── گزارش حسابرسی فقط-افزودنی ─────────────────
create table if not exists public.audit_log (
  id         bigserial primary key,
  actor_id   uuid references public.profiles(id),
  actor_role app_role,
  action     text not null,
  target     text,
  meta       jsonb,
  created_at timestamptz not null default now()
);
-- جلوگیری از تغییر یا حذف سابقهٔ حسابرسی
create or replace rule audit_no_update as on update to public.audit_log do instead nothing;
create or replace rule audit_no_delete as on delete to public.audit_log do instead nothing;

-- ─────────────────────── اعلان‌ها ──────────────────────────────
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles(id) on delete cascade, -- null = سراسری
  title      text not null,
  body       text not null,
  kind       text not null default 'system',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

-- ═══════════════════════════ توابع کمکی ════════════════════════
create or replace function public.current_role()
returns app_role language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'student'::app_role);
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role() in ('admin','super_admin');
$$;

create or replace function public.is_reviewer()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role() in ('moderator','admin','super_admin');
$$;

-- معلم فقط کلاس‌هایی را می‌بیند که خودش دارد
create or replace function public.teaches_class(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.classes c where c.id = cid and c.teacher_id = auth.uid());
$$;

-- والد فقط فرزند تأییدشدهٔ خودش را
create or replace function public.is_guardian_of(child uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.guardianships g
    where g.parent_id = auth.uid() and g.child_id = child and g.approved = true
  );
$$;

-- ═══════════════════════ فعال‌سازی RLS ═════════════════════════
alter table public.profiles       enable row level security;
alter table public.answers        enable row level security;
alter table public.notes          enable row level security;
alter table public.classes        enable row level security;
alter table public.class_members  enable row level security;
alter table public.guardianships  enable row level security;
alter table public.teams          enable row level security;
alter table public.team_members   enable row level security;
alter table public.threads        enable row level security;
alter table public.messages       enable row level security;
alter table public.reports        enable row level security;
alter table public.submissions    enable row level security;
alter table public.audit_log      enable row level security;
alter table public.notifications  enable row level security;

-- ─────────────────────────── سیاست‌ها ─────────────────────────

-- پروفایل: هر کس پروفایل خودش را می‌بیند/ویرایش می‌کند
drop policy if exists profiles_self_select on public.profiles;
create policy profiles_self_select on public.profiles for select
  using (id = auth.uid() or is_public = true or public.is_staff()
         or public.is_guardian_of(id)
         or exists (select 1 from public.class_members m join public.classes c on c.id = m.class_id
                    where m.student_id = profiles.id and c.teacher_id = auth.uid()));

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
-- ⛔ کاربر نمی‌تواند نقش خودش را بالا ببرد؛ فقط مدیر نقش را تغییر می‌دهد:
drop policy if exists profiles_staff_update on public.profiles;
create policy profiles_staff_update on public.profiles for update
  using (public.is_staff()) with check (public.is_staff());

-- پاسخ‌ها: صاحب داده + والد تأییدشده + معلم کلاس + کارکنان
drop policy if exists answers_select on public.answers;
create policy answers_select on public.answers for select
  using (user_id = auth.uid() or public.is_guardian_of(user_id) or public.is_staff()
         or exists (select 1 from public.class_members m join public.classes c on c.id = m.class_id
                    where m.student_id = answers.user_id and c.teacher_id = auth.uid()));

drop policy if exists answers_insert on public.answers;
create policy answers_insert on public.answers for insert
  with check (user_id = auth.uid());

-- یادداشت‌ها: کاملاً خصوصی
drop policy if exists notes_own on public.notes;
create policy notes_own on public.notes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- کلاس‌ها
drop policy if exists classes_select on public.classes;
create policy classes_select on public.classes for select
  using (teacher_id = auth.uid() or public.is_staff()
         or exists (select 1 from public.class_members m where m.class_id = classes.id and m.student_id = auth.uid()));

drop policy if exists classes_teacher_write on public.classes;
create policy classes_teacher_write on public.classes for all
  using (teacher_id = auth.uid() or public.is_staff())
  with check (teacher_id = auth.uid() or public.is_staff());

-- اعضای کلاس
drop policy if exists members_select on public.class_members;
create policy members_select on public.class_members for select
  using (student_id = auth.uid() or public.teaches_class(class_id) or public.is_staff());

-- ارتباط والد و فرزند
drop policy if exists guardian_select on public.guardianships;
create policy guardian_select on public.guardianships for select
  using (parent_id = auth.uid() or child_id = auth.uid() or public.is_staff());

-- تیم‌ها: اعضا می‌بینند
drop policy if exists teams_select on public.teams;
create policy teams_select on public.teams for select
  using (created_by = auth.uid()
         or exists (select 1 from public.team_members m where m.team_id = teams.id and m.user_id = auth.uid()));

-- پیام‌ها: فقط کاربران واردشده در گفت‌وگوی کلاس خودشان
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select
  using (
    hidden = false and exists (
      select 1 from public.threads t
      where t.id = messages.thread_id and t.published = true
        and (t.class_id is null
             or exists (select 1 from public.class_members m where m.class_id = t.class_id and m.student_id = auth.uid())
             or exists (select 1 from public.classes c where c.id = t.class_id and c.teacher_id = auth.uid()))
    )
  );

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert
  with check (
    author_id = auth.uid() and exists (
      select 1 from public.threads t
      where t.id = thread_id and t.published = true
        and (t.class_id is null
             or exists (select 1 from public.class_members m where m.class_id = t.class_id and m.student_id = auth.uid())
             or exists (select 1 from public.classes c where c.id = t.class_id and c.teacher_id = auth.uid()))
    )
  );

-- گزارش تخلف: هر کس گزارش می‌دهد، فقط ناظر می‌خواند
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert with check (reporter_id = auth.uid());
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports for select
  using (reporter_id = auth.uid() or public.is_reviewer());

-- محتوای ارسالی
drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions for select
  using (author_id = auth.uid() or public.is_reviewer() or status = 'approved');
drop policy if exists submissions_insert on public.submissions;
create policy submissions_insert on public.submissions for insert
  with check (author_id = auth.uid() and consent = true);
drop policy if exists submissions_review on public.submissions;
create policy submissions_review on public.submissions for update
  using (public.is_reviewer()) with check (public.is_reviewer());

-- حسابرسی: فقط کارکنان می‌خوانند، نوشتن فقط از طریق تریگر/سرور
drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select using (public.is_staff());
drop policy if exists audit_insert on public.audit_log;
create policy audit_insert on public.audit_log for insert with check (actor_id = auth.uid() or auth.uid() is null);

-- اعلان‌ها
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select
  using (user_id = auth.uid() or (user_id is null and auth.uid() is not null));
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ═══════════════════ محدودیت‌های تجاری ════════════════════════
-- تیم حداکثر چهار عضو
create or replace function public.enforce_team_size()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.team_members where team_id = new.team_id) >= 4 then
    raise exception 'تیم نمی‌تواند بیش از چهار عضو داشته باشد';
  end if;
  return new;
end $$;

drop trigger if exists team_size_guard on public.team_members;
create trigger team_size_guard before insert on public.team_members
for each row execute function public.enforce_team_size();

-- تریگر ایجاد پروفایل پس از ثبت‌نام
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, alias)
  values (new.id, coalesce(new.raw_user_meta_data->>'alias', 'کاربر تازه'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ════════════════════════════════════════════════════════════════
--  یادآوری: نقش‌ها را فقط از طریق مدیر تنظیم کن:
--    update public.profiles set role = 'teacher' where id = '<uuid>';
--  برای دادن دسترسی مدیر اصلی:
--    update public.profiles set role = 'super_admin' where id = '<uuid>';
-- ════════════════════════════════════════════════════════════════
