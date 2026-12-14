import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import { Banner, Card, Empty, PageHead, Status } from '../components/ui'
import { toFa } from '../lib/format'

/* ------------------------------- مسابقه ------------------------------- */
const leagues = [
  { name: 'لیگ برنزی', min: 0, icon: '🥉' },
  { name: 'لیگ نقرهای', min: 300, icon: '🥈' },
  { name: 'لیگ طلایی', min: 800, icon: '🥇' },
  { name: 'لیگ الماس', min: 1500, icon: '💎' },
]

export function Compete() {
  const { state } = useApp()
  const xp = state.profile.xp
  const current = [...leagues].reverse().find((l) => xp >= l.min)!
  const next = leagues.find((l) => l.min > xp)
  const answers = state.answers
  const accuracy = answers.length ? (answers.filter((a) => a.correct).length / answers.length) * 100 : 0

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="رقابت و لیگ" desc="رتبه‌بندی بر پایهٔ دقت، استمرار و پیشرفت — نه سرعت کلیک." badge={<Status value="نیازمند اتصال پشتیبان" title="رتبه‌بندی واقعی به کاربران واقعی و پایگاه داده نیاز دارد." />} />

      <Banner kind="warn" title="رتبه‌بندی ملی فعال نیست">
        در این نسخه فقط «امتیاز شخصی و لیگ خودت» محاسبه می‌شود. رتبهٔ مدرسه/منطقه/کشور پس از اتصال پشتیبان و با
        کاربران واقعی فعال می‌شود — تا آن زمان هیچ جدول رتبهٔ نمونه‌ای به‌عنوان واقعیت نمایش داده نمی‌شود.
      </Banner>

      <div className="grid grid-3">
        <Card title="لیگ فعلی تو">
          <div className="league-hero">
            <span aria-hidden="true" style={{ fontSize: '2.4rem' }}>{current.icon}</span>
            <div>
              <strong style={{ fontSize: '1.1rem' }}>{current.name}</strong>
              <p className="muted small" style={{ margin: 0 }}>
                {toFa(xp)} XP
              </p>
            </div>
          </div>
          {next && (
            <div style={{ marginTop: 12 }}>
              <div className="progress">
                <i style={{ width: `${((xp - current.min) / (next.min - current.min)) * 100}%` }} />
              </div>
              <p className="muted small" style={{ margin: '6px 0 0' }}>
                {toFa(next.min - xp)} XP تا {next.name}
              </p>
            </div>
          )}
        </Card>
        <Card title="امتیاز از چه چیزی می‌آید؟">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>پاسخ درست: ۵ تا ۲۰ XP بر اساس دشواری</li>
            <li>تکمیل مبحث: ۴۰ XP</li>
            <li>دورهٔ تمرکز مطالعه: ۲۵ XP</li>
            <li>استمرار روزانه: پاداش اضافه</li>
          </ul>
        </Card>
        <Card title="دقت فعلی">
          <p style={{ fontSize: '2rem', fontWeight: 700, margin: 0 }}>{toFa(Math.round(accuracy))}٪</p>
          <p className="muted small" style={{ margin: 0 }}>
            از {toFa(answers.length)} پاسخ. امتیاز رقابت به دقت وزن بیشتری می‌دهد تا تعداد.
          </p>
        </Card>
      </div>

      <Card title="قواعد منصفانه">
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          <li>سرعت پاسخ امتیاز مستقیم ندارد؛ فقط زمان کل آزمون محدود است.</li>
          <li>هر سؤال دشوارتر وزن بیشتری دارد تا سؤال آسان تکراری.</li>
          <li>پاسخ‌های تکراری به یک سؤال، امتیاز کامل نمی‌دهند.</li>
          <li>پیشرفت شخصی (تفاوت با گذشتهٔ خودت) هم دیده می‌شود، نه فقط رتبهٔ مطلق.</li>
        </ul>
      </Card>
    </div>
  )
}

/* ------------------------------ تیم‌ها ------------------------------- */
export function Teams() {
  const { state, setState, pushNotification } = useApp()
  const [name, setName] = useState('')
  const myTeams = state.teams

  const create = () => {
    if (!name.trim()) return
    setState((s) => ({ ...s, teams: [...s.teams, { id: `t-${Date.now()}`, name: name.trim(), members: [s.profile.alias] }] }))
    pushNotification({ kind: 'سیستم', title: 'تیم ساخته شد', body: `تیم «${name.trim()}» با تو به‌عنوان عضو اول ایجاد شد.` })
    setName('')
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="تیم‌های درسی" desc="تیم حداکثر چهارنفره برای فعالیت و چالش گروهی." badge={<Status value="آزمایشی" title="ساخت تیم محلی کار می‌کند؛ دعوت واقعی اعضا نیاز به پشتیبان دارد." />} />

      <Card title="ساخت تیم">
        <div className="row" style={{ gap: 8 }}>
          <input className="input" style={{ flex: 1, maxWidth: 380 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="نام تیم (مثلاً «ستارگان جبر»)" aria-label="نام تیم" />
          <button className="btn btn-primary" onClick={create} disabled={!name.trim()}>
            ساخت
          </button>
        </div>
      </Card>

      {myTeams.length === 0 ? (
        <Empty icon="👥" title="هنوز تیمی نداری">یک تیم بساز و بعد از اتصال پشتیبان، هم‌تیمی دعوت کن.</Empty>
      ) : (
        <div className="grid grid-2">
          {myTeams.map((t) => (
            <Card key={t.id} title={t.name} subtitle={`${toFa(t.members.length)} از ۴ عضو`}>
              <div className="stack">
                {t.members.map((m) => (
                  <div key={m} className="row-between">
                    <span>{m}</span>
                    <span className="badge">عضو</span>
                  </div>
                ))}
              </div>
              <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }} disabled title="نیازمند پشتیبان">
                + دعوت عضو (نیازمند اتصال پشتیبان)
              </button>
            </Card>
          ))}
        </div>
      )}

      <Card title="چالش گروهی پیشنهادی">
        <p className="muted" style={{ marginTop: 0 }}>
          سه مسئله از یک فصل انتخاب کنید و پاسخ‌ها را با هم مقایسه کنید. تیمی که راه‌حل کوتاه‌تر و درست‌تر ارائه دهد،
          امتیاز گروهی می‌گیرد.
        </p>
        <Link className="btn btn-sm btn-outline" to="/bank">
          انتخاب سؤال از بانک
        </Link>
      </Card>
    </div>
  )
}

/* ----------------------------- پیام‌رسان ---------------------------- */
type Thread = { id: string; title: string; messages: { from: string; text: string; at: number; reported?: boolean }[] }

export function Messenger() {
  const { state } = useApp()
  const [threads, setThreads] = useState<Thread[]>([
    {
      id: 'th1',
      title: 'پرسش‌وپاسخ فصل ۲ (عمومی، نظارت‌شده)',
      messages: [
        { from: 'ستارهٔ ریاضی', text: 'چرا √۲ گنگ است؟', at: Date.now() - 3600_000 },
        { from: 'معلم راهنما', text: 'فرض کن گویاست، یعنی √۲ = a/b با a و b صحیح و بدون عامل مشترک. با مربع‌کردن به تناقض می‌رسی. قدم اول را خودت امتحان کن.', at: Date.now() - 3500_000 },
      ],
    },
    {
      id: 'th2',
      title: 'اعلان مدرسه',
      messages: [{ from: 'مسئول مدرسه', text: 'آزمون آزمایشی هفتهٔ آینده از فصل ۱ و ۲ برگزار می‌شود.', at: Date.now() - 86400_000 }],
    },
  ])
  const [active, setActive] = useState('th1')
  const [text, setText] = useState('')
  const [reportMsg, setReportMsg] = useState<string | null>(null)
  const thread = threads.find((t) => t.id === active)!

  const send = () => {
    if (!text.trim()) return
    setThreads((ts) =>
      ts.map((t) => (t.id === active ? { ...t, messages: [...t.messages, { from: state.profile.alias, text: text.trim(), at: Date.now() }] } : t)),
    )
    setText('')
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="پیام‌رسان آموزشی" desc="پرسش‌وپاسخ درسی در گفت‌وگوهای نظارت‌شده. پیام خصوصی بی‌نظارت برای کاربران کم‌سن وجود ندارد." badge={<Status value="آزمایشی" title="در حالت نمایشی، پیام‌ها فقط در حافظهٔ همین صفحه‌اند." />} />

      <Banner kind="warn" title="سیاست ایمنی">
        همهٔ پیام‌ها قابل گزارش‌اند و توسط ناظر بررسی می‌شوند. گفت‌وگوی خصوصی یک‌به‌یک برای کاربران زیر سن قانونی فعال
        نیست؛ فقط گروه‌های درسی نظارت‌شده.
      </Banner>

      <div className="messenger">
        <aside className="threads" aria-label="گفت‌وگوها">
          {threads.map((t) => (
            <button key={t.id} className={`thread${t.id === active ? ' active' : ''}`} onClick={() => setActive(t.id)}>
              <strong>{t.title}</strong>
              <small>{t.messages.length} پیام</small>
            </button>
          ))}
        </aside>
        <div className="thread-view">
          <h3 style={{ marginTop: 0 }}>{thread.title}</h3>
          <div className="msg-scroll">
            {thread.messages.map((m, i) => (
              <div key={i} className={`bubble-row ${m.from === state.profile.alias ? 'mine' : ''}`}>
                <div className="bubble">
                  <strong className="small">{m.from}</strong>
                  <p style={{ margin: '2px 0 0' }}>{m.text}</p>
                  <button className="report-btn" onClick={() => setReportMsg(`پیام از «${m.from}» گزارش شد و در صف بررسی ناظر قرار گرفت.`)}>
                    گزارش تخلف
                  </button>
                </div>
              </div>
            ))}
          </div>
          {reportMsg && (
            <p className="badge badge-warn" style={{ display: 'block', margin: '8px 0' }} role="status">
              {reportMsg}
            </p>
          )}
          <div className="row" style={{ gap: 8 }}>
            <input className="input" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="پیام درسی…" aria-label="پیام" onKeyDown={(e) => e.key === 'Enter' && send()} />
            <button className="btn btn-primary" onClick={send}>
              ارسال
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* --------------------------- چالش بین‌المللی -------------------------- */
export function GlobalChallenge() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="چالش بین‌المللی" desc="تعامل واقعی و مدیریت‌شده با دانش‌آموزان کشورهای دیگر." badge={<Status value="آمادهٔ اجرای آزمایشی" />} />
      <Banner kind="warn" title="همکار خارجی وجود ندارد">
        هیچ مدرسه یا گروه خارجی همکاری در این پروژه تأیید نشده است. این بخش فقط ساختار آمادهٔ اجرای آزمایشی است. لیست
        مشارکت‌کننده یا نتیجهٔ مسابقهٔ ساختگی نمایش داده نمی‌شود.
      </Banner>
      <div className="grid grid-2">
        <Card title="طرح فعالیت آزمایشی" subtitle="قابل اجرا با یک کلاس درون‌مرزی">
          <ol style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>یک مسئلهٔ باز (بدون جواب یکتا) انتخاب می‌شود.</li>
            <li>هر تیم راه‌حل خود را به زبان فارسی و انگلیسی می‌نویسد.</li>
            <li>راه‌حل‌ها در صفحهٔ نمایش عمومی (با نام مستعار) منتشر می‌شوند.</li>
            <li>بهترین راه‌حل‌ها با معیار روشن انتخاب می‌شوند.</li>
          </ol>
        </Card>
        <Card title="برای شروع همکاری واقعی">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>یافتن مدرسه یا معلم همکار و گرفتن تأیید کتبی</li>
            <li>تعیین زمان‌بندی و زبان مشترک</li>
            <li>رعایت حفاظت دادهٔ دانش‌آموزان و اجازهٔ والدین</li>
            <li>ثبت نام واقعی مشارکت‌کنندگان در سامانه پس از اتصال پشتیبان</li>
          </ul>
        </Card>
      </div>
      <Card title="این بخش چه زمانی «فعال» می‌شود؟">
        <p className="muted" style={{ margin: 0 }}>
          وقتی دست‌کم یک همکار خارجی واقعی تأیید شود و داده‌ها در پایگاه داده ثبت شوند. تا آن زمان وضعیت همین صفحه
          «آمادهٔ اجرای آزمایشی» می‌ماند.
        </p>
      </Card>
    </div>
  )
}

/* ------------------------------ ارسال محتوا -------------------------- */
export function Contribute() {
  const { state, pushNotification } = useApp()
  const [form, setForm] = useState({ type: 'ویدئو', title: '', topic: '', body: '', consent: false })
  const [sent, setSent] = useState(false)

  const valid = form.title.trim() && form.topic && form.consent && (form.type !== 'توضیح نوشتاری' || form.body.trim())

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="ارسال آموزش" desc="دانش‌آموز و معلم می‌توانند محتوا بفرستند. هیچ محتوایی بدون بررسی منتشر نمی‌شود." badge={<Status value="آزمایشی" />} />

      <Banner kind="info" title="فرایند">
        ارسال → بررسی ناظر علمی → بررسی نگارشی → تأیید مجوز → انتشار. ممکن است محتوا رد شود؛ دلیلش ثبت می‌شود.
      </Banner>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(280px,340px)', alignItems: 'start' }}>
        <Card title="فرم ارسال">
          <div className="field">
            <label htmlFor="ct">نوع محتوا</label>
            <select id="ct" className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option>ویدئو</option>
              <option>اسلاید</option>
              <option>توضیح نوشتاری</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="ctitle">عنوان *</label>
            <input id="ctitle" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="ctopic">مبحث مرتبط *</label>
            <select id="ctopic" className="input" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
              <option value="">انتخاب کن</option>
              {['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8'].map((c) => (
                <option key={c} value={c}>
                  فصل {toFa(c.replace('ch', ''))}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="cbody">
              متن یا پیوند {form.type === 'توضیح نوشتاری' ? '*' : ''}
            </label>
            <textarea id="cbody" className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={form.type === 'توضیح نوشتاری' ? 'توضیح خود را بنویس…' : 'نشانی فایل یا پیوند (اختیاری)'} />
          </div>
          <label className="row" style={{ cursor: 'pointer', alignItems: 'flex-start' }}>
            <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
            <span className="small">
              تأیید می‌کنم این محتوا اثر خودم است یا اجازهٔ انتشار دارم، و با نام مستعار منتشر شود.
            </span>
          </label>
          <button
            className="btn btn-primary"
            style={{ marginTop: 12 }}
            disabled={!valid}
            onClick={() => {
              setSent(true)
              pushNotification({ kind: 'سیستم', title: 'محتوا در صف بررسی قرار گرفت', body: `«${form.title}» توسط ${state.profile.alias} ارسال شد.` })
            }}
          >
            ارسال برای بررسی
          </button>
          {sent && (
            <div className="feedback ok" style={{ marginTop: 12 }}>
              <strong>ثبت شد ✓</strong>
              <p style={{ margin: '2px 0 0' }}>
                در حالت نمایشی، ارسال فقط در حافظهٔ همین صفحه ثبت شده است. برای ثبت دائمی به اتصال پشتیبان نیاز است.
              </p>
            </div>
          )}
        </Card>

        <Card title="حقوق و حریم خصوصی">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>نام واقعی منتشر نمی‌شود؛ فقط نام مستعار.</li>
            <li>محتوا باید اثر خودت باشد؛ کپی از ویدئو یا کتاب دیگران پذیرفته نیست.</li>
            <li>محتوای ارسالی می‌تواند گزارش یا حذف شود.</li>
            <li>پس از انتشار، نشان «بررسی‌شده» روی اثر ثبت می‌شود.</li>
          </ul>
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------ گواهی ------------------------------- */
export function Certificates() {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="گواهی دیجیتال مهارت" desc="گواهی داخلی با معیار روشن و امکان اعتبارسنجی. گواهی رسمی نیست." badge={<Status value="نیازمند اتصال پشتیبان" />} />
      <Banner kind="warn" title="رسمی نیست">
        این گواهی از سوی هیچ نهاد رسمی صادر نشده و ارزش قانونی ندارد. عنوان آن «گواهی مهارت داخلی» است.
      </Banner>
      <div className="grid grid-2">
        <Card title="معیار صدور">
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>تسلط تخمینی بالای ۸۰٪ در همهٔ مباحث یک فصل</li>
            <li>دست‌کم ۳۰ پاسخ درست در آن فصل</li>
            <li>گذراندن آزمون پایانی فصل با نمرهٔ بالای ۷۵٪</li>
          </ul>
        </Card>
        <Card title="اعتبارسنجی">
          <p className="muted" style={{ marginTop: 0 }}>
            هر گواهی یک کد یکتا خواهد داشت که با وارد کردنش وضعیت اعتبار بررسی می‌شود. این قابلیت پس از اتصال پشتیبان
            فعال می‌شود؛ در حالت فعلی هیچ گواهی‌ای صادر نمی‌شود.
          </p>
          <div className="field">
            <label htmlFor="code">کد اعتبارسنجی</label>
            <input id="code" className="input" placeholder="مثلاً RYN-9-2026-XXXX" dir="ltr" />
            <span className="hint">در حالت نمایشی، اعتبارسنجی غیرفعال است.</span>
          </div>
          <button className="btn btn-primary" disabled>
            بررسی اعتبار (نیازمند پشتیبان)
          </button>
        </Card>
      </div>
    </div>
  )
}
