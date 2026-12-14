import { useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, Tabs } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { Select, TextArea, TextInput } from '../components/Field'
import { Num, toFaDigits } from '../components/Num'
import { allTopics } from '../data/curriculum'
import { useStored, STORAGE, todayKey } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── سهم من: ارسال محتوا ───────────────────
 * دانش‌آموز یا معلم، محتوا پیشنهاد می‌دهد. قاعده‌های اجراشده:
 *   • نام واقعی، شماره و نشانی در فرم نیست و ذخیره نمی‌شود.
 *   • هر ارسال «در انتظار بررسی» می‌شود؛ هیچ محتوایی خودکار منتشر نمی‌شود.
 *   • برای انتشار، تأیید معلم/ناظر لازم است (وضعیت صریح).
 *   • فهرست ارسال‌ها روی همین دستگاه است؛ صف مشترک نیازمند پشتیبان.
 * ───────────────────────────────────────────────────────────
 */

type Kind = 'توضیح نوشتاری' | 'ویدئو' | 'اسلاید' | 'تمرین تازه' | 'پیشنهاد منبع' | 'درخواست حذف'

type Submission = {
  id: string
  kind: Kind
  title: string
  topic: string
  alias: string
  body: string
  status: 'در انتظار بررسی' | 'تأییدشده'
  day: string
}

type Tab = 'form' | 'mine' | 'queue'

const TABS: { id: Tab; label: string }[] = [
  { id: 'form', label: 'ارسال تازه' },
  { id: 'mine', label: 'ارسال‌های من' },
  { id: 'queue', label: 'صف بررسی' },
]

export function Submit() {
  const [tab, setTab] = useState<Tab>('form')
  const [items, setItems] = useStored<Submission[]>(STORAGE.submissions, [])

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'سهم من' }]} />
      <div className="page-head">
        <div>
          <h1>سهم من</h1>
          <p>
            اینجا دانش‌آموز و معلم می‌توانند توضیح، ویدئو، اسلاید یا تمرین پیشنهاد بدهند. هیچ چیزی بی‌بررسی منتشر
            نمی‌شود و هیچ داده‌ای برای شناسایی تو گرفته نمی‌شود.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.local.tone} icon={STATUS_LABEL.local.icon}>
          {STATUS_LABEL.local.text}
        </Badge>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="بخش‌های سهم من" panelId="submit" />
      {tab === 'form' && <Form items={items} onAdd={(s) => setItems((prev) => [s, ...prev])} />}
      {tab === 'mine' && <Mine items={items} setItems={setItems} />}
      {tab === 'queue' && <Queue items={items} setItems={setItems} />}
    </div>
  )
}

function Form({ items, onAdd }: { items: Submission[]; onAdd: (s: Submission) => void }) {
  const [kind, setKind] = useState<Kind>('توضیح نوشتاری')
  const [title, setTitle] = useState('')
  const [topic, setTopic] = useState(allTopics[0]?.id ?? '')
  const [alias, setAlias] = useState('')
  const [body, setBody] = useState('')
  const [agree, setAgree] = useState(false)
  const [done, setDone] = useState(false)

  const tooPersonal = useMemo(() => /(\d{10})|(@|http:\/\/|تهران،|خیابان)/.test(body), [body])

  function submit() {
    if (!title.trim() || !body.trim() || !agree || tooPersonal) return
    onAdd({
      id: `s-${Date.now()}`,
      kind,
      title: title.trim(),
      topic,
      alias: alias.trim() || 'بی‌نام',
      body: body.trim(),
      status: 'در انتظار بررسی',
      day: todayKey(),
    })
    setTitle('')
    setBody('')
    setAlias('')
    setAgree(false)
    setDone(true)
  }

  return (
    <div className="lab-grid">
      <Card title="فرم ارسال" subtitle="همهٔ فیلدها لازم نیست؛ مهم متن و موضوع است">
        <Select label="نوع محتوا" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
          <option value="توضیح نوشتاری">توضیح نوشتاری</option>
          <option value="ویدئو">ویدئو</option>
          <option value="اسلاید">اسلاید</option>
          <option value="تمرین تازه">تمرین تازه</option>
          <option value="پیشنهاد منبع">پیشنهاد منبع</option>
          <option value="درخواست حذف">درخواست حذف محتوا</option>
        </Select>
        <TextInput label="عنوان" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <Select label="مبحث مرتبط" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {allTopics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </Select>
        <TextInput
          label="نام مستعار (اختیاری)"
          hint="نام واقعی ننویس. اگر خالی بماند «بی‌نام» ثبت می‌شود."
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
        />
        <TextArea
          label="متن یا توضیح"
          hint="اگر ویدئو یا اسلاید داری، پیوند رسمی و اجازهٔ سازنده را همین‌جا بنویس."
          rows={6}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />

        <label className="submit-agree">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>تأیید می‌کنم این محتوا از خودم است یا اجازهٔ استفاده دارم، و می‌دانم پیش از انتشار بررسی می‌شود.</span>
        </label>

        {tooPersonal && (
          <p className="notice notice--warn" role="alert">
            در متن شمارهٔ تلفن یا نشانی دیده می‌شود. این اطلاعات ذخیره و منتشر نمی‌شوند؛ لطفاً حذفشان کن.
          </p>
        )}

        <Button
          variant="primary"
          size="sm"
          onClick={submit}
          disabled={!title.trim() || !body.trim() || !agree || tooPersonal}
        >
          فرستادن برای بررسی
        </Button>
        {done && (
          <p className="text-sm" role="status">
            ثبت شد و در صف بررسی است. هیچ چیزی خودکار منتشر نشد.
          </p>
        )}
      </Card>

      <Card title="قاعده‌ها" subtitle="چیزهایی که همیشه اجرا می‌شوند">
        <ol className="rules-list">
          <li>هیچ ارسالی بدون بررسی و تأیید منتشر نمی‌شود.</li>
          <li>نام واقعی، شماره، نشانی و مدرسهٔ دقیق جمع‌آوری نمی‌شود.</li>
          <li>محتوا با نام مستعار منتشر می‌شود، مگر خودِ نویسنده اجازهٔ نام بدهد.</li>
          <li>محتوا باید از خودِ فرستنده باشد یا اجازه‌نامهٔ روشن داشته باشد.</li>
          <li>درخواست حذف، پیش از هر کار دیگری اجرا می‌شود.</li>
        </ol>
        <p className="text-xs text-muted">
          صف مشترک بررسی (برای اینکه معلم دیگری هم ببیند) نیازمند پشتیبان است. الان {toFaDigits(items.length)} ارسال روی
          همین دستگاه ثبت شده است.
        </p>
      </Card>
    </div>
  )
}

function Mine({
  items,
  setItems,
}: {
  items: Submission[]
  setItems: (fn: (prev: Submission[]) => Submission[]) => void
}) {
  if (items.length === 0) {
    return (
      <Empty icon="📝" title="هنوز چیزی نفرستاده‌ای">
        از بخش «ارسال تازه» شروع کن.
      </Empty>
    )
  }
  return (
    <div className="stack">
      {items.map((s) => (
        <Card
          key={s.id}
          title={s.title}
          subtitle={`${s.kind} · ${s.alias} · ${s.day}`}
          actions={<Badge tone={s.status === 'تأییدشده' ? 'ok' : 'warn'}>{s.status}</Badge>}
        >
          <p className="text-sm">{s.body}</p>
          <div className="row">
            <span className="text-xs text-muted">{allTopics.find((t) => t.id === s.topic)?.title}</span>
            <Button variant="ghost" size="sm" onClick={() => setItems((prev) => prev.filter((x) => x.id !== s.id))}>
              حذف
            </Button>
          </div>
        </Card>
      ))}
    </div>
  )
}

function Queue({
  items,
  setItems,
}: {
  items: Submission[]
  setItems: (fn: (prev: Submission[]) => Submission[]) => void
}) {
  const pending = items.filter((s) => s.status === 'در انتظار بررسی')
  const approved = items.filter((s) => s.status === 'تأییدشده')

  return (
    <div className="stack">
      <Card title="صف بررسی" subtitle="این بخش نقش ناظر محتوا و معلم را نشان می‌دهد">
        {pending.length === 0 ? (
          <Empty icon="✅" title="صف خالی است">
            ارسال تازه‌ای در انتظار بررسی نیست.
          </Empty>
        ) : (
          <ul className="queue-list">
            {pending.map((s) => (
              <li key={s.id}>
                <div>
                  <strong>{s.title}</strong>
                  <p className="text-xs text-muted">
                    {s.kind} · {allTopics.find((t) => t.id === s.topic)?.title}
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    setItems((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: 'تأییدشده' } : x)))
                  }
                >
                  تأیید
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setItems((prev) => prev.filter((x) => x.id !== s.id))}>
                  رد
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm">
          <Num value={approved.length} /> محتوا تأیید شده است. تأیید در این نسخه محلی است و به انتشار عمومی در جای دیگر
          سایت وصل نیست.
        </p>
        <ButtonLink to="/admin" variant="outline" size="sm">
          پنل مدیریت
        </ButtonLink>
      </Card>
    </div>
  )
}
