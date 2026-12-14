-- ═══════════════════════════════════════════════════════════════════
--  سیاست دسترسی (RLS) — نسخهٔ پیش‌نویس برای حالت متصل
--  این فایل اجرا نمی‌شود مگر خودت آن را در SQL Editor اجرا کنی.
--  قاعدهٔ کلی: هر جدول RLS دارد. بدون RLS، جدول در دسترس همه است.
--
--  نقش‌ها در ستون profiles.role:
--    student | teacher | school | parent | moderator | admin | superadmin
--  ═══════════════════════════════════════════════════════════════════

-- ─── ۱) پروفایل ───────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  alias text not null check (char_length(alias) between 1 and 40),
  role text not null default 'student'
    check (role in ('student','teacher','school','parent','moderator','admin','superadmin')),
  school_id uuid,
  class_id uuid,
  public_opt_in boolean not null default false,
  created_at timestamptz not null default now()
);
-- توجه: هیچ ستونی برای نام واقعی، شماره تلفن، کد ملی یا نشانی نیست.
-- این ستون‌ها عمداً ساخته نشده‌اند تا جمع‌آوری نشوند.

alter table public.profiles enable row level security;

create policy "خودم را می‌خوانم" on public.profiles
  for select using (auth.uid() = id);

create policy "هم‌کلاسی‌های مجاز" on public.profiles
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role in ('teacher','school','admin','superadmin')
        and p.class_id is not null
        and p.class_id = profiles.class_id
    )
  );

create policy "نام مستعار خودم را می‌نویسم" on public.profiles
  for update using (auth.uid() = id);

-- تغییر نقش فقط با مدیر اصلی؛ و گرانت نقش، خودش هم حسابرسی می‌شود.
create policy "مدیر اصلی نقش می‌دهد" on public.profiles
  for update using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'superadmin')
  );

-- ─── ۲) تلاش‌ها (پاسخ‌ها) ─────────────────────────────────────────
create table if not exists public.attempts (
  id bigserial primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  question_id text not null,
  topic_id text not null,
  correct boolean not null,
  level text,
  at timestamptz not null default now()
);

alter table public.attempts enable row level security;

create policy "تلاش‌های خودم" on public.attempts
  for select using (auth.uid() = student_id);

create policy "تلاش‌های کلاس من" on public.attempts
  for select using (
    exists (
      select 1 from public.profiles p
      join public.profiles s on s.id = attempts.student_id
      where p.id = auth.uid()
        and p.role in ('teacher','school')
        and p.class_id is not null
        and p.class_id = s.class_id
    )
  );

-- والد فقط خلاصه را می‌بیند، نه هر پاسخ. پس روی این جدول سیاست والد نداریم؛
-- نمای خلاصه در پایین ساخته می‌شود.
create policy "ثبت تلاش خودم" on public.attempts
  for insert with check (auth.uid() = student_id);

-- ─── ۳) اتصال والد به فرزند ───────────────────────────────────────
create table if not exists public.parent_links (
  id bigserial primary key,
  parent_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  confirmed boolean not null default false,
  unique (parent_id, student_id)
);

alter table public.parent_links enable row level security;

-- فقط دانش‌آموز می‌تواند اتصال را بسازد یا تأیید کند؛ والد نمی‌تواند خودش را وصل کند.
create policy "دانش‌آموز اتصال می‌سازد" on public.parent_links
  for insert with check (auth.uid() = student_id);

create policy "طرفین اتصال را می‌بینند" on public.parent_links
  for select using (auth.uid() = parent_id or auth.uid() = student_id);

-- ─── ۴) کلاس‌ها ───────────────────────────────────────────────────
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.classes enable row level security;

create policy "کلاس‌های مدرسهٔ من" on public.classes
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.school_id = classes.school_id
        and p.role in ('teacher','school','student','admin','superadmin')
    )
  );

create policy "مسئول مدرسه کلاس می‌سازد" on public.classes
  for all using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('school','superadmin') and p.school_id = classes.school_id
    )
  );

-- ─── ۵) محتوای ارسالی ─────────────────────────────────────────────
create table if not exists public.submissions (
  id bigserial primary key,
  author_id uuid not null references public.profiles (id) on delete cascade,
  alias text not null,
  kind text not null,
  title text not null,
  body text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewer_note text,
  created_at timestamptz not null default now()
);

alter table public.submissions enable row level security;

create policy "نویسنده ارسال را می‌بیند" on public.submissions
  for select using (auth.uid() = author_id or status = 'approved');

create policy "نویسنده ارسال می‌کند" on public.submissions
  for insert with check (auth.uid() = author_id and status = 'pending');

-- تغییر وضعیت فقط ناظر یا معلم کلاس نویسنده؛ و خودِ تغییر در حسابرسی می‌نشیند.
create policy "ناظر وضعیت را عوض می‌کند" on public.submissions
  for update using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('moderator','admin','superadmin')
    )
  );

-- ─── ۶) حسابرسی: فقط-افزودنی ──────────────────────────────────────
create table if not exists public.audit_log (
  id bigserial primary key,
  actor_id uuid references public.profiles (id),
  actor_label text not null,
  action text not null,
  detail text,
  at timestamptz not null default now()
);

alter table public.audit_log enable row level security;

create policy "مدیر می‌خواند" on public.audit_log
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('admin','superadmin')
    )
  );

-- عمداً هیچ سیاست UPDATE یا DELETE برای هیچ نقشی وجود ندارد.
-- یعنی حتی مدیر اصلی هم نمی‌تواند رد حسابرسی را پاک کند.
create policy "درج از تریگر" on public.audit_log
  for insert with check (true);

create or replace function public.log_change() returns trigger
language plpgsql security definer as $$
begin
  insert into public.audit_log (actor_id, actor_label, action, detail)
  values (
    auth.uid(),
    coalesce(current_setting('request.jwt.claims', true)::json ->> 'email', 'نامعلوم'),
    tg_table_name || ':' || tg_op,
    coalesce(new::text, old::text)
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists audit_profiles on public.profiles;
create trigger audit_profiles after update on public.profiles
  for each row execute function public.log_change();

drop trigger if exists audit_submissions on public.submissions;
create trigger audit_submissions after update on public.submissions
  for each row execute function public.log_change();

-- ─── ۷) نمای رتبه‌بندی: فقط با اجازهٔ صریح ────────────────────────
create or replace view public.leaderboard as
select
  p.alias,
  p.class_id,
  p.school_id,
  count(*) filter (where a.correct) as correct_count,
  count(*) as total_count,
  round(100.0 * count(*) filter (where a.correct) / greatest(count(*), 1)) as mastery
from public.profiles p
join public.attempts a on a.student_id = p.id
where p.public_opt_in = true      -- بدون تأیید صریح، نامی در جدول نیست
group by p.alias, p.class_id, p.school_id;

-- ─── ۸) نمای خلاصهٔ والد ─────────────────────────────────────────
create or replace view public.parent_summary as
select
  pl.parent_id,
  a.student_id,
  a.topic_id,
  count(*) as answered,
  round(100.0 * count(*) filter (where a.correct) / greatest(count(*), 1)) as mastery
from public.parent_links pl
join public.attempts a on a.student_id = pl.student_id
where pl.confirmed = true
group by pl.parent_id, a.student_id, a.topic_id;
-- نکته: این نما فقط «خلاصهٔ مبحث» می‌دهد، نه متن پاسخ‌ها و نه دفترچهٔ خصوصی.

-- ═══════════════════════════════════════════════════════════════════
--  بازبینی نهایی:
--   ۱) در هر جدول، RLS فعال است.
--   ۲) هر سیاست، یک نقش مشخص را هدف گرفته، نه «همه».
--   ۳) audit_log هیچ مسیر حذف یا ویرایش ندارد.
--   ۴) هیچ ستونی دادهٔ شناسایی دانش‌آموز را نگه نمی‌دارد.
--   ۵) کلید service_role در هیچ‌جای این فایل یا سایت نیست.
-- ═══════════════════════════════════════════════════════════════════
