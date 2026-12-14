import { useState } from 'react'
import { Badge, Breadcrumb, Card, Tabs } from '../components/Surfaces'
import { TextInput } from '../components/Field'
import { Num, toFaDigits } from '../components/Num'
import { ROLE_LABEL } from '../data/modules'
import type { Role } from '../data/modules'
import type { BadgeTone } from '../components/Surfaces'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── حساب و پروفایل ───────────────────
 * در این نسخه حساب واقعی و ورود امن وجود ندارد. چیزی که هست:
 *   • پروفایل محلی با نام مستعار و هدف مطالعه (بدون هیچ دادهٔ شناسایی)
 *   • پیش‌نمایش دقیق نقش‌ها و محدودهٔ دسترسی هر نقش
 *   • نشان‌ها بر اساس فعالیت واقعی روی همین دستگاه
 *
 * صریح نوشته می‌شود: ورود واقعی، بازیابی رمز و انتشار عمومی پروفایل
 * نیازمند پشتیبان است. هیچ فرمی که رمز بگیرد در سایت نیست.
 * ──────────────────────────────────────────────────────
 */

type Tab = 'profile' | 'roles' | 'badges'

const TABS: { id: Tab; label: string }[] = [
  { id: 'profile', label: 'پروفایل من' },
  { id: 'roles', label: 'نقش‌ها و دسترسی' },
  { id: 'badges', label: 'نشان‌ها' },
]

type Profile = { alias: string; goal: string; grade: string; public: boolean }

const ROLE_ACCESS: { role: Role; can: string[]; cannot: string[] }[] = [
  {
    role: 'visitor',
    can: ['دیدن درس‌نامه', 'تمرین بدون ثبت پیشرفت', 'محاسبه‌گرها و آزمایشگاه'],
    cannot: ['ذخیرهٔ پیشرفت روی سرور', 'ارسال محتوا'],
  },
  {
    role: 'student',
    can: ['همهٔ درس‌نامه', 'تمرین با ثبت پیشرفت', 'آزمون و بانک سؤال', 'ارسال محتوا برای بررسی'],
    cannot: ['دیدن دادهٔ دانش‌آموز دیگر', 'تأیید محتوا', 'تغییر نمره'],
  },
  {
    role: 'teacher',
    can: ['دیدن کلاس‌های مجاز', 'ساخت آزمون', 'تأیید محتوای دانش‌آموزان کلاس خود'],
    cannot: ['دیدن کلاس مدرسهٔ دیگر', 'دسترسی به رمز کاربران', 'تغییر نقش'],
  },
  {
    role: 'school',
    can: ['مدیریت کلاس‌ها و معلمان همان مدرسه', 'ارسال اطلاعیه به کلاس‌های مجاز'],
    cannot: ['دیدن دادهٔ مدرسهٔ دیگر', 'حذف حساب بدون ثبت در حسابرسی'],
  },
  {
    role: 'parent',
    can: ['دیدن خلاصهٔ پیشرفت فرزند تأییدشده'],
    cannot: ['دیدن پاسخ‌های تک‌به‌تک', 'دیدن دفترچهٔ خصوصی', 'دیدن دادهٔ کودک دیگر'],
  },
  {
    role: 'moderator',
    can: ['بررسی گزارش‌ها', 'پنهان‌کردن محتوای نامناسب با ثبت دلیل'],
    cannot: ['تغییر نمره', 'دسترسی به دادهٔ شناسایی'],
  },
  {
    role: 'admin',
    can: ['مدیریت کاربران و محتوا', 'دیدن گزارش حسابرسی', 'ارسال اعلان'],
    cannot: ['دیدن رمز یا کلید هر کاربر', 'حذف رد حسابرسی'],
  },
  {
    role: 'superadmin',
    can: ['همهٔ اختیارات مدیر', 'تعریف نقش و سیاست دسترسی'],
    cannot: ['دیدن رمز کاربران', 'حذف رد حسابرسی', 'اقدام بی‌ثبت'],
  },
]

export function Account() {
  const [tab, setTab] = useState<Tab>('profile')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'حساب من' }]} />
      <div className="page-head">
        <div>
          <h1>حساب و پروفایل</h1>
          <p>
            در این نسخه ورود واقعی وجود ندارد و هیچ رمزی گرفته نمی‌شود. پروفایل محلی با نام مستعار، پیش‌نمایش دسترسی
            نقش‌ها، و نشان‌هایی که از فعالیت واقعی همین دستگاه می‌آیند.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.needs.tone} icon={STATUS_LABEL.needs.icon}>
          {STATUS_LABEL.needs.text}
        </Badge>
      </div>

      <p className="notice notice--info">
        برای ورود واقعی، حسابرسی و همگام‌سازی بین دستگاه‌ها، یک سرویس پشتیبان لازم است. کلیدهای آن هرگز در مخزن یا
        مرورگر قرار نمی‌گیرند.
      </p>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="بخش‌های حساب" panelId="account" />
      {tab === 'profile' && <ProfileTab />}
      {tab === 'roles' && <RolesTab />}
      {tab === 'badges' && <BadgesTab />}
    </div>
  )
}

function ProfileTab() {
  const [profile, setProfile] = useStored<Profile>(STORAGE.profile, {
    alias: '',
    goal: 'تقویت پایه',
    grade: 'نهم',
    public: false,
  })

  const aliasSaved = profile.alias.trim().length > 0

  return (
    <div className="lab-grid">
      <Card title="پروفایل محلی" subtitle="روی همین دستگاه ذخیره می‌شود">
        <TextInput
          label="نام مستعار"
          hint="نام واقعی ننویس. این نام فقط برای نشان‌ها و گزارش‌های خودت است."
          value={profile.alias}
          onChange={(e) => setProfile({ ...profile, alias: e.target.value })}
        />
        <Select
          label="هدف"
          value={profile.goal}
          onChange={(e) => setProfile({ ...profile, goal: e.target.value })}
          options={['تقویت پایه', 'آمادگی آزمون', 'سطح پیشرفته', 'المپیاد']}
        />
        <label className="submit-agree">
          <input
            type="checkbox"
            checked={profile.public}
            onChange={(e) => setProfile({ ...profile, public: e.target.checked })}
          />
          <span>اجازه می‌دهم نام مستعارم در جدول رتبه‌بندی دیده شود (انتشار واقعی نیازمند پشتیبان است).</span>
        </label>
        <p className="text-sm">
          {aliasSaved ? `سلام ${profile.alias}؛ هدف تو: ${profile.goal}` : 'یک نام مستعار بنویس تا پروفایل کامل شود.'}
        </p>
      </Card>

      <Card title="ورود و امنیت" subtitle="وضعیت صادقانه">
        <ul className="rules-list">
          <li>رمز عبور در این سایت وجود ندارد؛ حتی یک فیلد رمز هم ساخته نشده است.</li>
          <li>ورود واقعی (ایمیل/کد یک‌بارمصرف) نیازمند سرویس پشتیبان است.</li>
          <li>نقش «مدیر اصلی» هرگز «رمز کلید» ندارد؛ فقط سیاست دسترسی تعریف می‌کند.</li>
          <li>همهٔ اقدام‌های مدیریتی باید در گزارش حسابرسی ثبت شوند.</li>
        </ul>
        <Badge tone="warn">ورود واقعی: نیازمند اتصال</Badge>
      </Card>
    </div>
  )
}

/** انتخاب‌گر سادهٔ متن برای فیلدهای بستهٔ پروفایل. */
function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (e: { target: { value: string } }) => void
  options: string[]
}) {
  const id = `sel-${label}`
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="select-wrap">
        <select id={id} className="input input--select" value={value} onChange={onChange}>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <span className="select-wrap__caret" aria-hidden="true">
          ▾
        </span>
      </div>
    </div>
  )
}

function RolesTab() {
  return (
    <div className="stack">
      <Card title="هفت نقش، محدودهٔ روشن" subtitle="قاعده‌ای که در سند سیاست دسترسی هم اجرا می‌شود">
        <ul className="role-list">
          {ROLE_ACCESS.map((r) => (
            <li key={r.role} className="role-card">
              <div className="role-card__head">
                <Badge tone={r.role === 'superadmin' ? 'danger' : r.role === 'admin' ? 'warn' : 'brand'}>
                  {ROLE_LABEL[r.role]}
                </Badge>
              </div>
              <div className="role-card__cols">
                <div>
                  <p className="text-xs role-card__title">می‌تواند</p>
                  <ul>
                    {r.can.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs role-card__title">نمی‌تواند</p>
                  <ul>
                    {r.cannot.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="مدیر اصلی: جامع، ولی حسابرسی‌شده">
        <p className="text-sm">
          نقش مدیر اصلی به همهٔ بخش‌ها دسترسی دارد، ولی هیچ دسترسی بدون ثبت ندارد. هیچ رمز، کلید یا توکنی در اختیار این
          نقش نیست؛ فقط می‌تواند سیاست دسترسی تعریف کند. حتی یک اقدام هم بدون ردی در گزارش حسابرسی نمی‌ماند.
        </p>
      </Card>
    </div>
  )
}

function BadgesTab() {
  const [games] = useStored(STORAGE.games, 0)
  const [sessions] = useStored<{ day: string; minutes: number }[]>(STORAGE.study, [])
  const [notes] = useStored<unknown[]>(STORAGE.notes, [])
  const [subs] = useStored<unknown[]>(STORAGE.submissions, [])

  const totalMinutes = sessions.reduce((a, s) => a + s.minutes, 0)

  const badges: { title: string; desc: string; earned: boolean; tone: BadgeTone }[] = [
    { title: 'قدم اول', desc: 'اولین جلسهٔ مطالعه', earned: sessions.length > 0, tone: 'ok' },
    {
      title: 'سه روز پیاپی',
      desc: 'سه روز متفاوت مطالعه',
      earned: new Set(sessions.map((s) => s.day)).size >= 3,
      tone: 'ok',
    },
    { title: 'ساعت‌شمار', desc: '۶۰ دقیقه مطالعهٔ ثبت‌شده', earned: totalMinutes >= 60, tone: 'ok' },
    { title: 'بازیکن', desc: 'اولین امتیاز در بازی', earned: games > 0, tone: 'brand' },
    { title: 'نکته‌نویس', desc: 'حداقل یک نکته در دفترچه', earned: notes.length > 0, tone: 'brand' },
    { title: 'سهم‌گذار', desc: 'ارسال یک محتوا برای بررسی', earned: subs.length > 0, tone: 'brand' },
  ]

  const earnedCount = badges.filter((b) => b.earned).length

  return (
    <div className="stack">
      <Card
        title="نشان‌ها"
        subtitle={`${toFaDigits(earnedCount)} از ${toFaDigits(badges.length)} — بر اساس فعالیت واقعی همین دستگاه`}
      >
        <div className="badge-grid">
          {badges.map((b) => (
            <div key={b.title} className={`badge-card${b.earned ? ' badge-card--earned' : ''}`}>
              <Badge tone={b.earned ? b.tone : 'neutral'}>{b.earned ? 'گرفته‌شده' : 'در انتظار'}</Badge>
              <h3>{b.title}</h3>
              <p className="text-xs text-muted">{b.desc}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card title="مجموع فعالیت" subtitle="همه محلی">
        <p className="text-sm">
          <Num value={Math.round(totalMinutes)} /> دقیقه مطالعه · <Num value={games} /> امتیاز بازی ·{' '}
          {toFaDigits(notes.length)} نکته · {toFaDigits(subs.length)} ارسال
        </p>
        <p className="text-xs text-muted">
          اگر مرورگر را پاک کنی، این داده‌ها هم پاک می‌شوند. برای همگام‌سازی، پشتیبان لازم است.
        </p>
      </Card>
    </div>
  )
}
