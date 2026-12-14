import { useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, Tabs } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'
import { toFaDigits } from '../components/Num'
import { BOOKS, LIBRARY_RULES, VIDEOS } from '../data/library'
import { allTopics } from '../data/curriculum'
import { SAMPLE_NOTICE } from '../data/samples'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * کتابخانه و ویدئو. هیچ فایلی اینجا نیست؛ فقط فهرست با منبع و مجوز.
 * طبق قاعده، ردیف بدون مجوز روشن دکمهٔ پخش ندارد.
 */

type Tab = 'books' | 'videos' | 'rules'

const TABS: { id: Tab; label: string }[] = [
  { id: 'books', label: 'کتاب‌ها' },
  { id: 'videos', label: 'ویدئوها' },
  { id: 'rules', label: 'قاعدهٔ مجوز' },
]

export function Library() {
  const [tab, setTab] = useState<Tab>('books')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'کتابخانه' }]} />
      <div className="page-head">
        <div>
          <h1>کتابخانه و ویدئو</h1>
          <p>
            فهرست منابع، نه آرشیو فایل. هیچ کتاب یا ویدئویی در این سایت ذخیره نمی‌شود؛ فقط پیوند رسمی و وضعیت مجوز ثبت
            می‌شود تا حق نشر رعایت شود.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.local.tone} icon={STATUS_LABEL.local.icon}>
          {STATUS_LABEL.local.text}
        </Badge>
      </div>

      <p className="notice notice--warn">{SAMPLE_NOTICE}</p>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="بخش‌های کتابخانه" panelId="library" />
      {tab === 'books' && <Books />}
      {tab === 'videos' && <Videos />}
      {tab === 'rules' && <Rules />}
    </div>
  )
}

function Books() {
  return (
    <div className="stack">
      {BOOKS.map((b) => (
        <Card
          key={b.id}
          title={b.title}
          subtitle={`${b.kind} · سال ${b.year} · ${b.source}`}
          actions={
            <Badge tone={b.license === 'پیوند رسمی' ? 'ok' : b.license === 'نیازمند تأیید' ? 'warn' : 'info'}>
              {b.license}
            </Badge>
          }
        >
          <p className="text-sm">{b.note}</p>
          {b.officialUrl ? (
            <a className="btn btn--outline btn--sm" href={b.officialUrl} target="_blank" rel="noreferrer noopener">
              صفحهٔ رسمی ناشر
            </a>
          ) : (
            <p className="text-xs text-muted">
              این ردیف تا وقتی مجوز و منبع روشن نشود، پیوند خارجی ندارد — طبق قاعدهٔ همین صفحه.
            </p>
          )}
        </Card>
      ))}
      <p className="text-xs text-muted">
        کتاب‌های درسی با ذکر سال چاپ ثبت می‌شوند. موجودی و چاپ تازه را از صفحهٔ رسمی سازمان بررسی کن، نه از این فهرست.
      </p>
    </div>
  )
}

function Videos() {
  const [topic, setTopic] = useState<string>('همه')
  const filtered = VIDEOS.filter((v) => topic === 'همه' || v.topic === topic)
  const usedTopics = Array.from(new Set(VIDEOS.map((v) => v.topic)))

  return (
    <div className="stack">
      <div className="lab-modes" role="group" aria-label="فیلتر مبحث">
        <button
          type="button"
          className={`chip${topic === 'همه' ? ' chip--active' : ''}`}
          aria-pressed={topic === 'همه'}
          onClick={() => setTopic('همه')}
        >
          همه
        </button>
        {usedTopics.map((t) => (
          <button
            key={t}
            type="button"
            className={`chip${topic === t ? ' chip--active' : ''}`}
            aria-pressed={topic === t}
            onClick={() => setTopic(t)}
          >
            {allTopics.find((x) => x.id === t)?.title ?? t}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Empty icon="🎬" title="ویدئویی برای این مبحث نیست" />
      ) : (
        <div className="mag-grid">
          {filtered.map((v) => (
            <div key={v.id} className="mag-card">
              <h3>{v.title}</h3>
              <p className="text-xs text-muted">
                {v.teacher} · {toFaDigits(v.minutes)} دقیقه · {v.platform}
              </p>
              <Badge tone={v.state === 'نمونه' ? 'warn' : 'ok'}>{v.state}</Badge>
              <p className="text-xs text-muted">
                {v.state === 'نمونه'
                  ? 'این ردیف ساختار فهرست را نشان می‌دهد؛ ویدئوی واقعی وصل نیست و دکمهٔ پخش هم ندارد.'
                  : 'از صفحهٔ رسمی سازنده پخش می‌شود.'}
              </p>
              {v.url ? (
                <a className="btn btn--outline btn--sm" href={v.url} target="_blank" rel="noreferrer noopener">
                  صفحهٔ سازنده
                </a>
              ) : (
                <ButtonLink to="/submit" variant="ghost" size="sm">
                  پیشنهاد ویدئو
                </ButtonLink>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-muted">
        برای تبدیل «نمونه» به ردیف واقعی: نام سازنده، پیوند رسمی و اجازهٔ او ثبت می‌شود. تا آن زمان هیچ ادعای همکاری با
        معلمی مطرح نمی‌شود.
      </p>
    </div>
  )
}

function Rules() {
  return (
    <Card title="قاعدهٔ انتشار منبع" subtitle="برای هر کتاب، ویدئو و آزمون یکسان">
      <ol className="rules-list">
        {LIBRARY_RULES.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ol>
      <p className="text-sm text-muted">
        اگر صاحب اثری چنین می‌خواهد، با همان ابزار «سهم من» اطلاع بده؛ حذف پیش از هر چیز انجام می‌شود.
      </p>
    </Card>
  )
}
