import { useState } from 'react'
import { Badge, Breadcrumb, Card, Tabs } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'
import { RichText } from '../components/RichText'
import { toFaDigits } from '../components/Num'
import { ARTICLES, FACTOIDS, MATHEMATICIANS, MONTHLY_ISSUE, TIMELINE } from '../data/magazine'
import { allTopics } from '../data/curriculum'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * مجلهٔ ریاضی: ماه‌نامه، مقاله‌ها، «آیا می‌دانید؟» و تاریخ ریاضیات.
 * همهٔ محتوا در `data/magazine.ts` با منبع ثبت شده و به مبحث کتاب وصل است.
 */

type Tab = 'monthly' | 'articles' | 'factoids' | 'history'

const TABS: { id: Tab; label: string }[] = [
  { id: 'monthly', label: 'ماه‌نامه' },
  { id: 'articles', label: 'مقاله‌ها' },
  { id: 'factoids', label: 'آیا می‌دانید؟' },
  { id: 'history', label: 'تاریخ ریاضیات' },
]

export function Magazine() {
  const [tab, setTab] = useState<Tab>('monthly')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'مجله' }]} />
      <div className="page-head">
        <div>
          <h1>مجلهٔ ریاضی</h1>
          <p>
            ماه‌نامه، مقاله‌های کوتاه، دانستنی‌ها و تاریخ ریاضیات — هر بخش با منبع و با پیوند به مبحث کتاب. هدف این است
            که ریاضی فقط «تمرین» نباشد.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          {STATUS_LABEL.live.text}
        </Badge>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="بخش‌های مجله" panelId="magazine" />

      {tab === 'monthly' && <Monthly />}
      {tab === 'articles' && <Articles />}
      {tab === 'factoids' && <Factoids />}
      {tab === 'history' && <History />}
    </div>
  )
}

function Monthly() {
  return (
    <div className="stack">
      <Card title={`ماه‌نامهٔ ریاضی — شمارهٔ ${toFaDigits(MONTHLY_ISSUE.number)}`} subtitle={MONTHLY_ISSUE.monthLabel}>
        <p>{MONTHLY_ISSUE.intro}</p>
        <div className="mag-grid">
          {MONTHLY_ISSUE.features.map((f) => (
            <div key={f.title} className="mag-card">
              <h3>{f.title}</h3>
              <p className="text-sm">{f.text}</p>
              <ButtonLink to={f.to} variant="ghost" size="sm">
                رفتن
              </ButtonLink>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted">
          شمارهٔ ماه بعد با مقاله‌های تازه و آثار منتخب دانش‌آموزان (ماژول ۲۹) ساخته می‌شود. ارسال اثر از صفحهٔ «سهم من»
          ممکن است.
        </p>
      </Card>
    </div>
  )
}

function Articles() {
  const [openId, setOpenId] = useState<string | null>(ARTICLES[0]?.id ?? null)
  return (
    <div className="stack">
      {ARTICLES.map((a) => {
        const topic = allTopics.find((t) => t.id === a.topic)
        const open = openId === a.id
        return (
          <Card
            key={a.id}
            title={a.title}
            subtitle={`${toFaDigits(a.minutes)} دقیقه مطالعه · ${topic?.title ?? ''}`}
            actions={
              <button type="button" className="chip" onClick={() => setOpenId(open ? null : a.id)} aria-expanded={open}>
                {open ? 'بستن' : 'خواندن'}
              </button>
            }
          >
            <p className="text-sm">{a.dek}</p>
            {open && (
              <div className="article-body">
                {a.body.map((p, i) => (
                  <p key={i}>
                    <RichText text={p} />
                  </p>
                ))}
                <ButtonLink to={`/learn/${a.topic}`} variant="outline" size="sm">
                  درس‌نامهٔ مرتبط
                </ButtonLink>
              </div>
            )}
          </Card>
        )
      })}
    </div>
  )
}

function Factoids() {
  return (
    <div className="mag-grid">
      {FACTOIDS.map((f) => (
        <div key={f.id} className="mag-card">
          <p>
            <RichText text={f.text} />
          </p>
          <p className="text-xs text-muted">منبع: {f.source}</p>
        </div>
      ))}
    </div>
  )
}

function History() {
  return (
    <div className="stack-lg">
      <Card title="خط زمانی" subtitle="تاریخ‌های تقریبی با «حدود» علامت خورده‌اند">
        <ol className="timeline">
          {TIMELINE.map((t) => (
            <li key={t.year}>
              <span className="timeline__year">{t.year}</span>
              <div>
                <h3>{t.title}</h3>
                <p className="text-sm">{t.text}</p>
                <p className="text-xs text-muted">{t.place}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="ریاضی‌دانان" subtitle="زندگی‌نامهٔ کوتاه، بدون جملهٔ ساختگی">
        <div className="mag-grid">
          {MATHEMATICIANS.map((m) => (
            <div key={m.name} className="mag-card">
              <h3>{m.name}</h3>
              <p className="text-xs text-muted">
                {m.era} · {m.field}
              </p>
              <p className="text-sm">{m.text}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
