import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import type { Role } from '../state'
import { RoleGate } from '../components/RoleGate'
import { Banner, Card, Empty, PageHead, ProgressBar, Stat, Status } from '../components/ui'
import { diagnose, overallMastery, topicMastery } from '../lib/analytics'
import { faDate, faDateTime, toFa } from '../lib/format'
import { roleAccess } from '../lib/roles'
import { isSupabaseConfigured } from '../lib/supabase'

function DemoNotice() {
  return (
    <Banner kind="warn" title="دادهٔ نمونه">
      نام‌ها و اعداد این پنل ساختگی و غیرشخصی‌اند و فقط برای نمایش قابلیت هستند. با اتصال Supabase به داده‌های واقعی
      کلاس متصل می‌شود.
    </Banner>
  )
}

/* ------------------------------- معلم ------------------------------- */
export function TeacherPanel() {
  const { state, pushNotification } = useApp()
  const [notice, setNotice] = useState('')
  const [assignTitle, setAssignTitle] = useState('')

  return (
    <RoleGate allow={['معلم']} title="پنل معلم">
      <div className="stack" style={{ gap: 18 }}>
        <PageHead
          title="پنل معلم"
          desc="فقط کلاس‌ها و دانش‌آموزانی که به تو تخصیص داده شده‌اند. معلم به دادهٔ کلاس‌های دیگر دسترسی ندارد."
          badge={<Status value="آزمایشی" />}
          actions={<Link to="/moderator" className="btn btn-outline btn-sm">صف بررسی محتوا</Link>}
        />
        <DemoNotice />

        <div className="grid grid-4">
          <Stat icon="🏫" value="۳" label="کلاس فعال (نمونه)" />
          <Stat icon="👥" value="۷۸" label="دانش‌آموز (نمونه)" />
          <Stat icon="📝" value="۴" label="تکلیف باز" tone="warn" />
          <Stat icon="✅" value="۱۲" label="محتوای تأییدشده" tone="ok" />
        </div>

        <Card title="وضعیت کلاس‌ها" subtitle="دادهٔ نمونه">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>کلاس</th>
                  <th>دانش‌آموز</th>
                  <th>میانگین تسلط</th>
                  <th>ضعیف‌ترین مبحث</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { name: 'نهم — الف', n: 28, m: 64, weak: 'رادیکال' },
                  { name: 'نهم — ب', n: 26, m: 51, weak: 'اتحادها' },
                  { name: 'نهم — ج', n: 24, m: 73, weak: 'دستگاه معادلات' },
                ].map((c) => (
                  <tr key={c.name}>
                    <td>{c.name}</td>
                    <td>{toFa(c.n)}</td>
                    <td>
                      <ProgressBar value={c.m} />
                    </td>
                    <td>{c.weak}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="تخصیص تکلیف">
          <div className="row" style={{ gap: 8 }}>
            <input className="input" style={{ flex: 1, maxWidth: 420 }} value={assignTitle} onChange={(e) => setAssignTitle(e.target.value)} placeholder="عنوان تکلیف (مثلاً: تمرین صفحهٔ ۳۲)" aria-label="عنوان تکلیف" />
            <button
              className="btn btn-primary"
              disabled={!assignTitle.trim()}
              onClick={() => {
                pushNotification({ kind: 'اطلاعیه', title: 'تکلیف جدید', body: assignTitle })
                setAssignTitle('')
              }}
            >
              ثبت تکلیف
            </button>
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            در حالت نمایشی، تکلیف فقط برای همین دستگاه ثبت می‌شود. ارسال واقعی به دانش‌آموزان به اتصال پشتیبان نیاز دارد.
          </p>
        </Card>

        <Card title="اطلاعیهٔ کلاس">
          <textarea className="input" value={notice} onChange={(e) => setNotice(e.target.value)} placeholder="متن اطلاعیه برای کلاس…" />
          <button
            className="btn btn-primary btn-sm"
            style={{ marginTop: 8 }}
            disabled={!notice.trim()}
            onClick={() => {
              pushNotification({ kind: 'اطلاعیه', title: 'اطلاعیهٔ معلم', body: notice })
              setNotice('')
            }}
          >
            ارسال اطلاعیه
          </button>
        </Card>

        <Card title="دسترسی‌های این نقش">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            {roleAccess['معلم'].can.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="muted small" style={{ margin: '8px 0 0' }}>
            محدودیت‌ها: {roleAccess['معلم'].cannot.join('؛ ')}
          </p>
          <p className="small muted" style={{ margin: 0 }}>
            نقش فعلی تو: {state.profile.role}
          </p>
        </Card>
      </div>
    </RoleGate>
  )
}

/* ------------------------------- مدرسه ------------------------------ */
export function SchoolPanel() {
  const { pushNotification } = useApp()
  const [text, setText] = useState('')
  return (
    <RoleGate allow={['مسئول مدرسه']} title="پنل مدرسه">
      <div className="stack" style={{ gap: 18 }}>
        <PageHead title="پنل مدرسه" desc="نمای کلی کلاس‌ها، لیگ مدرسه و ارسال اطلاعیه." badge={<Status value="آزمایشی" />} />
        <DemoNotice />
        <div className="grid grid-4">
          <Stat icon="🏫" value="۱۲" label="کلاس (نمونه)" />
          <Stat icon="👥" value="۳۱۰" label="دانش‌آموز (نمونه)" />
          <Stat icon="📈" value="۶۲٪" label="میانگین تسلط" />
          <Stat icon="⚠️" value="۴" label="کلاس نیازمند توجه" tone="warn" />
        </div>
        <Card title="مقایسهٔ کلاس‌ها (نمونه)">
          <div className="stack">
            {[
              ['نهم الف', 68],
              ['نهم ب', 54],
              ['نهم ج', 77],
              ['نهم د', 41],
            ].map(([n, v]) => (
              <ProgressBar key={String(n)} value={Number(v)} label={String(n)} />
            ))}
          </div>
        </Card>
        <Card title="ارسال اطلاعیه به مدرسه">
          <textarea className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="متن اطلاعیه…" />
          <button
            className="btn btn-primary btn-sm"
            style={{ marginTop: 8 }}
            disabled={!text.trim()}
            onClick={() => {
              pushNotification({ kind: 'اطلاعیه', title: 'اطلاعیهٔ مدرسه', body: text })
              setText('')
            }}
          >
            ارسال
          </button>
        </Card>
        <Banner kind="info" title="محدودیت دسترسی">
          مسئول مدرسه نمره یا دادهٔ شخصی را تغییر نمی‌دهد و به دادهٔ والدین دسترسی ندارد. این محدودیت در طراحی نقش‌ها
          اعمال شده است.
        </Banner>
      </div>
    </RoleGate>
  )
}

/* -------------------------------- والد ------------------------------ */
export function ParentPanel() {
  const { state } = useApp()
  const [childId, setChildId] = useState('local-demo-user')
  const diag = diagnose(state.answers)
  const overall = overallMastery(state.answers)
  const tm = topicMastery(state.answers).filter((t) => t.attempts > 0)

  return (
    <RoleGate allow={['والد']} title="پنل والد">
      <div className="stack" style={{ gap: 18 }}>
        <PageHead title="پنل والد" desc="فقط اطلاعات فرزندِ تأییدشدهٔ خودت نمایش داده می‌شود." badge={<Status value="آزمایشی" />} />

        <Card title="فرزند مرتبط">
          <div className="row" style={{ gap: 8 }}>
            <select className="input" style={{ maxWidth: 300 }} value={childId} onChange={(e) => setChildId(e.target.value)} aria-label="فرزند">
              <option value="local-demo-user">{state.profile.alias} (این دستگاه)</option>
            </select>
            <span className="badge badge-ok">تأییدشده</span>
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            ارتباط والد و فرزند پس از اتصال پشتیبان با تأیید هر دو طرف برقرار می‌شود. والد به دادهٔ سایر دانش‌آموزان
            دسترسی ندارد.
          </p>
        </Card>

        <div className="grid grid-3">
          <Stat icon="🎯" value={`${toFa(Math.round(overall))}٪`} label="تسلط کلی" />
          <Stat icon="✅" value={toFa(state.answers.filter((a) => a.correct).length)} label="پاسخ درست" tone="ok" />
          <Stat icon="📚" value={toFa(state.completedTopics.length)} label="مبحث تکمیل‌شده" tone="warn" />
        </div>

        <Card title="پیشنهاد برای خانه" subtitle={diag.headline}>
          {tm.length === 0 ? (
            <Empty icon="🌱" title="هنوز تمرینی ثبت نشده">از فرزندتان بخواهید آزمون تشخیصی را انجام دهد.</Empty>
          ) : (
            <div className="stack">
              {diag.recommended.map((r) => (
                <div key={r.topicId} className="rec-item">
                  <strong>{r.title}</strong>
                  <small>{r.reason}</small>
                  <span className="rec-action">{r.action}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="راهنمای گفت‌وگو در خانه">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>به‌جای نمره، دربارهٔ «چه چیزی امروز یاد گرفتی» بپرسید.</li>
            <li>یک مبحث ضعیف را با هم در آزمایشگاه ببینید؛ لمس کردن مفهوم کمک می‌کند.</li>
            <li>مقایسه با دیگران انگیزه را کم می‌کند؛ مقایسه با خودِ قبلی مفید است.</li>
          </ul>
        </Card>
      </div>
    </RoleGate>
  )
}

/* ------------------------------ ناظر محتوا ---------------------------- */
export function ModeratorPanel() {
  const { pushNotification } = useApp()
  const [items, setItems] = useState([
    { id: 'm1', title: 'چرا ۰٫۹۹۹… برابر ۱ است؟', type: 'مقاله', author: 'دانش‌آموز (نام مستعار)', status: 'در انتظار' },
    { id: 'm2', title: 'آموزش اتحادها با کاغذ و قیچی', type: 'ویدئو', author: 'معلم', status: 'در انتظار' },
    { id: 'm3', title: 'گزارش تخلف: پیام توهین‌آمیز', type: 'گزارش', author: 'سیستم', status: 'در انتظار' },
  ])
  const [reasons, setReasons] = useState<Record<string, string>>({})

  const act = (id: string, status: 'تأییدشده' | 'ردشده') => {
    const item = items.find((i) => i.id === id)!
    setItems((s) => s.map((i) => (i.id === id ? { ...i, status } : i)))
    pushNotification({
      kind: 'سیستم',
      title: `محتوای «${item.title}» ${status}`,
      body: status === 'ردشده' ? `دلیل: ${reasons[id] || 'ثبت نشده'}` : 'پس از تأیید نهایی در سایت منتشر می‌شود.',
    })
  }

  return (
    <RoleGate allow={['ناظر محتوا']} title="پنل ناظر محتوا">
      <div className="stack" style={{ gap: 18 }}>
        <PageHead title="پنل ناظر محتوا" desc="بررسی علمی، نگارشی و حقوقی محتوای ارسالی. هر تصمیم با دلیل ثبت می‌شود." badge={<Status value="آزمایشی" />} />

        {items.length === 0 ? (
          <Empty icon="✅" title="صف بررسی خالی است">همهٔ موارد رسیدگی شده‌اند.</Empty>
        ) : (
          items.map((i) => (
            <Card key={i.id} title={i.title} subtitle={`${i.type} · ${i.author}`} actions={<span className={`badge ${i.status === 'در انتظار' ? 'badge-warn' : i.status === 'تأییدشده' ? 'badge-ok' : 'badge-danger'}`}>{i.status}</span>}>
              {i.status === 'در انتظار' ? (
                <>
                  <div className="field">
                    <label htmlFor={`r-${i.id}`}>دلیل تصمیم (برای رد الزامی است)</label>
                    <input id={`r-${i.id}`} className="input" value={reasons[i.id] ?? ''} onChange={(e) => setReasons({ ...reasons, [i.id]: e.target.value })} placeholder="مثلاً: منبع ذکر نشده" />
                  </div>
                  <div className="row">
                    <button className="btn btn-accent btn-sm" onClick={() => act(i.id, 'تأییدشده')}>
                      تأیید
                    </button>
                    <button className="btn btn-danger btn-sm" disabled={!reasons[i.id]} onClick={() => act(i.id, 'ردشده')}>
                      رد
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => pushNotification({ kind: 'سیستم', title: 'نیاز به ویرایش', body: `برای «${i.title}» اصلاح خواسته شد.` })}>
                      درخواست اصلاح
                    </button>
                  </div>
                </>
              ) : (
                <p className="muted small" style={{ margin: 0 }}>
                  تصمیم ثبت شد. دلیل: {reasons[i.id] || '—'}
                </p>
              )}
            </Card>
          ))
        )}
      </div>
    </RoleGate>
  )
}

/* -------------------------------- مدیر ------------------------------ */
export function AdminPanel() {
  const { state, setState, pushNotification } = useApp()
  const [tab, setTab] = useState<'users' | 'audit' | 'content' | 'notices' | 'auth'>('users')
  const [broadcast, setBroadcast] = useState('')
  const [audit, setAudit] = useState<{ at: number; actor: string; action: string }[]>([
    { at: Date.now() - 7200_000, actor: 'سیستم', action: 'راه‌اندازی پایگاه دادهٔ نمونه' },
    { at: Date.now() - 3600_000, actor: 'مدیر اصلی', action: 'تعیین نقش معلم برای کاربر نمونه' },
  ])

  const log = (action: string) => setAudit((a) => [{ at: Date.now(), actor: state.profile.role, action }, ...a])

  const roles: Role[] = ['بازدیدکننده', 'دانش‌آموز', 'معلم', 'مسئول مدرسه', 'والد', 'ناظر محتوا', 'مدیر', 'مدیر اصلی']

  return (
    <RoleGate allow={['مدیر', 'مدیر اصلی']} title="پنل مدیریت">
      <div className="stack" style={{ gap: 18 }}>
        <PageHead
          title="پنل مدیریت"
          desc="مدیریت کاربران، محتوا، گزارش‌ها، نقش‌ها و اعلان‌ها — با ثبت کامل فعالیت‌ها."
          badge={<Status value="آزمایشی" title="مدیریت محلی کار می‌کند؛ مدیریت چندکاربره به پشتیبان نیاز دارد." />}
        />

        <Banner kind="info" title="قاعدهٔ سخت: رمز و کلید هرگز نمایش داده نمی‌شود">
          هیچ رمز عبور، کلید API یا اطلاعات محرمانه‌ای در این پنل قابل مشاهده نیست — حتی برای مدیر اصلی. رمزها فقط به
         ‌صورت هش در سرویس احراز هویت نگه‌داری می‌شوند.
        </Banner>

        <div className="tabs" role="tablist">
          {[
            ['users', 'کاربران و نقش‌ها'],
            ['content', 'محتوا و گزارش‌ها'],
            ['notices', 'اعلان‌ها'],
            ['audit', 'گزارش حسابرسی'],
            ['auth', 'احراز هویت و دسترسی'],
          ].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={`tab${tab === id ? ' active' : ''}`} onClick={() => setTab(id as typeof tab)}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'users' && (
          <Card title="کاربران (نمونه)">
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>نام نمایشی</th>
                    <th>نقش</th>
                    <th>وضعیت</th>
                    <th>آخرین فعالیت</th>
                    <th>اقدام</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { n: state.profile.alias, r: state.profile.role, s: 'فعال', l: faDate(Date.now()) },
                    { n: 'معلم نمونه', r: 'معلم' as Role, s: 'فعال', l: faDate(Date.now() - 864e5) },
                    { n: 'دانش‌آموز نمونه', r: 'دانش‌آموز' as Role, s: 'فعال', l: faDate(Date.now() - 2 * 864e5) },
                  ].map((u) => (
                    <tr key={u.n}>
                      <td>{u.n}</td>
                      <td>
                        <select
                          className="input"
                          style={{ minWidth: 130 }}
                          value={u.r}
                          onChange={(e) => {
                            log(`تغییر نقش «${u.n}» به ${e.target.value}`)
                            if (u.n === state.profile.alias) setState((s) => ({ ...s, profile: { ...s.profile, role: e.target.value as Role } }))
                          }}
                          aria-label={`نقش ${u.n}`}
                        >
                          {roles.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className="badge badge-ok">{u.s}</span>
                      </td>
                      <td className="small muted">{u.l}</td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => {
                            log(`محدودسازی حساب «${u.n}»`)
                            pushNotification({ kind: 'سیستم', title: 'حساب محدود شد', body: `${u.n} موقتاً محدود شد (نمایشی).` })
                          }}
                        >
                          محدودسازی
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small" style={{ margin: '8px 0 0' }}>
              ستون رمز عبور وجود ندارد — و نخواهد داشت.
            </p>
          </Card>
        )}

        {tab === 'content' && (
          <Card title="محتوا و گزارش‌ها">
            <div className="stack">
              {[
                ['صف بررسی محتوا', '۳ مورد در انتظار'],
                ['گزارش تخلف پیام‌رسان', '۱ مورد باز'],
                ['سؤال‌های گزارش‌شده توسط دانش‌آموزان', '۰ مورد'],
                ['محتوای حذف‌شده در ۳۰ روز', '۲ مورد'],
              ].map(([k, v]) => (
                <div key={String(k)} className="row-between">
                  <span>{k}</span>
                  <span className="badge">{v}</span>
                </div>
              ))}
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <Link to="/moderator" className="btn btn-sm btn-outline">
                رفتن به صف بررسی
              </Link>
            </div>
          </Card>
        )}

        {tab === 'notices' && (
          <Card title="اعلان سراسری">
            <textarea className="input" value={broadcast} onChange={(e) => setBroadcast(e.target.value)} placeholder="متن اعلان برای همهٔ کاربران…" />
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 8 }}
              disabled={!broadcast.trim()}
              onClick={() => {
                pushNotification({ kind: 'اطلاعیه', title: 'اعلان مدیریت', body: broadcast })
                log('ارسال اعلان سراسری')
                setBroadcast('')
              }}
            >
              ارسال
            </button>
            <p className="muted small" style={{ marginTop: 8 }}>
              ارسال واقعی به همهٔ کاربران پس از اتصال پشتیبان فعال می‌شود.
            </p>
          </Card>
        )}

        {tab === 'audit' && (
          <Card title="گزارش حسابرسی" subtitle="همهٔ فعالیت‌های مدیریتی ثبت می‌شوند و حذف‌شدنی نیستند">
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>زمان</th>
                    <th>انجام‌دهنده</th>
                    <th>اقدام</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.map((a, i) => (
                    <tr key={i}>
                      <td className="small muted">{faDateTime(a.at)}</td>
                      <td>{a.actor}</td>
                      <td className="small">{a.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Banner kind="warn" title="در حالت واقعی">
              این گزارش پس از اتصال پشتیبان در جدولی فقط-افزودنی (append-only) با سیاست RLS ذخیره می‌شود.
            </Banner>
          </Card>
        )}

        {tab === 'auth' && (
          <Card title="وضعیت احراز هویت و پشتیبان">
            <div className="stack">
              <div className="row-between">
                <span>Supabase</span>
                <span className={`badge ${isSupabaseConfigured() ? 'badge-ok' : 'badge-warn'}`}>{isSupabaseConfigured() ? 'تنظیم‌شده' : 'تنظیم نشده'}</span>
              </div>
              <div className="row-between">
                <span>احراز هویت واقعی</span>
                <span className="badge badge-warn">در حالت نمایشی غیرفعال</span>
              </div>
              <div className="row-between">
                <span>نمایش رمز عبور</span>
                <span className="badge badge-ok">غیرفعال (طراحی امن)</span>
              </div>
              <div className="row-between">
                <span>سیاست RLS</span>
                <span className="badge">{isSupabaseConfigured() ? 'نمونه آماده است' : 'نیازمند تنظیم'}</span>
              </div>
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>
              برای فعال‌سازی: متغیرهای VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY را تنظیم کن و فایل supabase/schema.sql را
              اجرا کن. راهنمای کامل در README است.
            </p>
          </Card>
        )}
      </div>
    </RoleGate>
  )
}

/* ---------------------------- کمک و درباره --------------------------- */
export function Help() {
  const sections = [
    { t: 'از کجا شروع کنم؟', d: 'آزمون تشخیصی ۱۲ سؤالی. بعد از آن، صفحهٔ «تحلیل» دقیقاً می‌گوید چه کاری کمک می‌کند.' },
    { t: 'چطور نقطهٔ ضعف را پیدا می‌کنم؟', d: 'صفحهٔ «پیشرفت» و «تحلیل» بر پایهٔ پاسخ‌های واقعی، مبحث و نوع خطا را نشان می‌دهند.' },
    { t: 'آزمایشگاه چه فرقی با تمرین دارد؟', d: 'در آزمایشگاه پارامتر را تغییر می‌دهی و اثر فوری‌اش را می‌بینی؛ برای ساختن شهود ریاضی است.' },
    { t: 'داده‌های من کجا ذخیره می‌شوند؟', d: 'در حالت نمایشی، همه‌چیز در localStorage همین مرورگر است. چیزی به هیچ سروری فرستاده نمی‌شود.' },
    { t: 'چطور داده‌ام را پاک کنم؟', d: 'از تنظیمات، دکمهٔ «بازنشانی همهٔ داده‌ها» را بزن؛ امکان خروجی گرفتن هم وجود دارد.' },
    { t: 'چرا برخی بخش‌ها «نیازمند اتصال پشتیبان» هستند؟', d: 'GitHub Pages فقط فایل ایستا سرو می‌کند؛ حساب کاربری، پیام‌رسان و رتبه‌بندی واقعی به پایگاه داده نیاز دارند.' },
    { t: 'آیا هوش مصنوعی واقعی متصل است؟', d: 'در این نسخه نه. چت‌یار قاعده‌محور است و همین را صریح اعلام می‌کند.' },
    { t: 'این سایت رایگان است؟', d: 'استفادهٔ پایه رایگان است و بخش پولی وجود ندارد. هزینهٔ سرویس‌های بیرونی (در صورت اتصال) بر عهدهٔ راه‌انداز است.' },
  ]
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="راهنما" desc="پاسخ پرسش‌های پرتکرار و توضیح صادقانهٔ محدودیت‌ها." />
      <div className="accordion">
        {sections.map((s) => (
          <details key={s.t} className="review-item">
            <summary>
              <span className="review-q">{s.t}</span>
            </summary>
            <div className="review-body">{s.d}</div>
          </details>
        ))}
      </div>
      <Card title="میان‌برهای صفحه‌کلید">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>
            <kbd>Ctrl</kbd> + <kbd>K</kbd> — جست‌وجوی سراسری
          </li>
          <li>
            <kbd>Esc</kbd> — بستن منوها و پنجره‌ها
          </li>
          <li>
            <kbd>Tab</kbd> — حرکت بین کنترل‌ها (همهٔ عناصر تعاملی قابل دسترسی با صفحه‌کلید هستند)
          </li>
        </ul>
      </Card>
    </div>
  )
}

export function About() {
  const rows = useMemo(
    () => [
      { group: 'یادگیری', items: [['آموزش و درس‌نامه', 'آزمایشی'], ['نمونهٔ حل‌شده', 'فعال'], ['آزمایشگاه مجازی (۶ فعالیت)', 'فعال'], ['محیط هندسی دستوری', 'آزمایشی'], ['آزمون تشخیصی', 'فعال'], ['تمرین تطبیقی', 'فعال'], ['آزمون‌ساز', 'آزمایشی'], ['بانک سؤال', 'آزمایشی'], ['تحلیل خطا', 'فعال'], ['چت‌یار', 'آزمایشی']] },
      { group: 'ابزار', items: [['محاسبه‌گرهای مرحله‌دار', 'فعال'], ['دفترچهٔ نکته', 'فعال'], ['تایمر مطالعه', 'فعال'], ['پی‌دی‌اف‌خوان', 'فعال'], ['برنامه‌ریز', 'فعال'], ['تقویم', 'فعال']] },
      { group: 'محتوا', items: [['تاریخ ریاضیات', 'آزمایشی'], ['آیا می‌دانید', 'فعال'], ['ویدئوها', 'آزمایشی'], ['کتابخانه', 'آزمایشی'], ['کتاب درسی', 'آزمایشی'], ['مخزن آزمون', 'نیازمند اتصال پشتیبان'], ['مقاله‌ها', 'آزمایشی'], ['ماه‌نامه', 'آمادهٔ اجرای آزمایشی']] },
      { group: 'اجتماع', items: [['پروفایل', 'آزمایشی'], ['پیام‌رسان', 'آزمایشی'], ['تیم‌ها', 'آزمایشی'], ['رقابت و لیگ', 'نیازمند اتصال پشتیبان'], ['آزمون سراسری', 'نیازمند اتصال پشتیبان'], ['چالش بین‌المللی', 'آمادهٔ اجرای آزمایشی'], ['گواهی مهارت', 'نیازمند اتصال پشتیبان']] },
      { group: 'پنل‌ها', items: [['معلم', 'آزمایشی'], ['مدرسه', 'آزمایشی'], ['والد', 'آزمایشی'], ['ناظر محتوا', 'آزمایشی'], ['مدیریت', 'آزمایشی']] },
      { group: 'موارد نامشخص', items: [['مورد شمارهٔ ۴۱ فهرست', 'در انتظار تعریف']] },
    ],
    [],
  )
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="دربارهٔ پروژه و وضعیت قابلیت‌ها" desc="شفاف، بدون اغراق: چه چیزی واقعاً ساخته شده و چه چیزی نه." />
      <Banner kind="warn" title="فلسفهٔ این صفحه">
        طبق درخواست صریح پروژه، هیچ قابلیت ناتمام کامل جلوه داده نمی‌شود. «فعال» یعنی کار می‌کند و آزمایش شده؛
        «آزمایشی» یعنی محدود است یا دادهٔ نمونه دارد؛ «نیازمند اتصال پشتیبان» یعنی تا تنظیم Supabase کار واقعی نمی‌کند.
      </Banner>
      {rows.map((g) => (
        <Card key={g.group} title={g.group}>
          <div className="status-grid">
            {g.items.map(([name, s]) => (
              <div key={name} className="status-row">
                <span>{name}</span>
                <Status value={s as never} />
              </div>
            ))}
          </div>
        </Card>
      ))}
      <Card title="معماری فنی">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>Vite + React + TypeScript، مسیر‌یابی هش‌محور برای سازگاری با GitHub Pages</li>
          <li>بدون وابستگی اجباری به سرویس پرداختی؛ حالت نمایشی کامل آفلاین</li>
          <li>ذخیره‌سازی پیش‌فرض localStorage؛ پل اختیاری Supabase برای چندکاربره</li>
          <li>هیچ کلید محرمانه‌ای در کد مرورگر نیست</li>
        </ul>
      </Card>
      <Card title="چه چیزهایی صریحاً ساخته نشده‌اند">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>ورود و حساب واقعی (نیازمند Supabase Auth)</li>
          <li>پایگاه دادهٔ چندکاربره، رتبه‌بندی ملی و آزمون سراسری واقعی</li>
          <li>مدل زبانی متصل برای چت‌یار و هندسه</li>
          <li>همکاری بین‌المللی واقعی (همکار تأییدشده وجود ندارد)</li>
          <li>مخزن آزمون‌های دارای مجوز و کتاب‌های بازنشرشدنی</li>
        </ul>
      </Card>
    </div>
  )
}
