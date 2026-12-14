import { useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, ProgressBar, StatCard, Tabs } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { TextInput } from '../components/Field'
import { toFaDigits } from '../components/Num'
import { SAMPLE_CLASSES, SAMPLE_NOTICE } from '../data/samples'
import { allTopics } from '../data/curriculum'
import { useProgress } from '../lib/progress'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── مدرسه و خانواده ───────────────────
 * دو نقش با محدودیت صریح:
 *   • والد: فقط پیشرفت فرزندِ «تأییدشده». بدون کد تأیید، هیچ داده‌ای
 *     نمایش داده نمی‌شود — و کد نمونه هم هشدار دارد.
 *   • مدرسه: کلاس‌های مجاز، و فقط داده‌های نمونه در این نسخه.
 *
 * هیچ رمز، کلید یا دادهٔ شناسایی‌کننده در این صفحه نه گرفته می‌شود و نه
 * نمایش داده می‌شود.
 * ────────────────────────────────────────────────────────
 */

type Tab = 'parent' | 'school'

const TABS: { id: Tab; label: string }[] = [
  { id: 'parent', label: 'پنل والد' },
  { id: 'school', label: 'پنل مدرسه' },
]

/** کد نمایشی برای نشان‌دادن جریان تأیید؛ عمداً در متن نوشته شده. */
const DEMO_CODE = '1234'

export function School() {
  const [tab, setTab] = useState<Tab>('parent')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'مدرسه و خانواده' }]} />
      <div className="page-head">
        <div>
          <h1>مدرسه و خانواده</h1>
          <p>
            والد فقط پیشرفت فرزندی را می‌بیند که خودش اجازه داده، و مدرسه فقط کلاس‌های خودش را. این محدودیت در سطح رابط
            و در سند سیاست دسترسی (پوشهٔ docs) نوشته شده است.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.needs.tone} icon={STATUS_LABEL.needs.icon}>
          {STATUS_LABEL.needs.text}
        </Badge>
      </div>

      <p className="notice">{SAMPLE_NOTICE}</p>
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="نقش‌ها" panelId="school" />
      {tab === 'parent' && <ParentPanel />}
      {tab === 'school' && <SchoolPanel />}
    </div>
  )
}

function ParentPanel() {
  const [code, setCode] = useState('')
  const [linked, setLinked] = useState(false)
  const [error, setError] = useState('')
  const { attempts } = useProgress()

  const mastery = (() => {
    if (!attempts.length) return []
    return allTopics
      .map((t) => {
        const mine = attempts.filter((a) => a.topic === t.id)
        return {
          title: t.title,
          total: mine.length,
          rate: mine.length ? Math.round((mine.filter((a) => a.correct).length / mine.length) * 100) : 0,
        }
      })
      .filter((m) => m.total > 0)
      .sort((a, b) => a.rate - b.rate)
  })()

  function link() {
    if (code.trim() === DEMO_CODE) {
      setLinked(true)
      setError('')
    } else {
      setError('کد تأیید درست نیست. برای دیدن پیشرفت فرزند، کد تأیید لازم است.')
    }
  }

  return (
    <div className="lab-grid">
      <Card title="اتصال به فرزند" subtitle="بدون کد تأیید، هیچ داده‌ای نمایش داده نمی‌شود">
        {linked ? (
          <>
            <p className="text-sm">اتصال نمایشی برقرار شد. داده‌های زیر از پاسخ‌های ثبت‌شده روی همین دستگاه می‌آید.</p>
            <Button variant="ghost" size="sm" onClick={() => setLinked(false)}>
              قطع اتصال
            </Button>
          </>
        ) : (
          <>
            <TextInput
              label="کد تأیید فرزند"
              hint={`برای آزمایش، کد نمایشی ${DEMO_CODE} را وارد کن.`}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              error={error}
              ltr
            />
            <Button variant="primary" size="sm" onClick={link}>
              تأیید و اتصال
            </Button>
          </>
        )}
      </Card>

      <Card title="پیشرفت" subtitle={linked ? 'بر اساس پاسخ‌های همین دستگاه' : 'قفل است'}>
        {!linked ? (
          <Empty icon="🔒" title="ابتدا کد تأیید را وارد کن">
            حریم خصوصی فرزند: بدون تأیید، هیچ داده‌ای نشان داده نمی‌شود.
          </Empty>
        ) : mastery.length === 0 ? (
          <Empty icon="📈" title="هنوز پاسخی ثبت نشده">
            وقتی فرزندت تمرین کند، اینجا نمایش داده می‌شود.
          </Empty>
        ) : (
          <ul className="mastery-list">
            {mastery.map((m) => (
              <li key={m.title}>
                <span>{m.title}</span>
                <ProgressBar value={m.rate} label={m.title} showValue />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="چه چیزی والد نمی‌بیند؟" subtitle="محدودیت صریح، نه پنهان">
        <ul className="rules-list">
          <li>پاسخ‌های اشتباهِ تک‌به‌تک با متن، فقط خلاصهٔ مبحث.</li>
          <li>دفترچهٔ نکتهٔ خصوصی دانش‌آموز.</li>
          <li>داده‌های هیچ دانش‌آموز دیگری.</li>
          <li>هیچ دادهٔ شناسایی یا شماره‌ای؛ حتی برای والد.</li>
        </ul>
        <p className="text-xs text-muted">
          نمایش «کد تأیید» در این نسخه فقط جریان رابط است؛ احراز هویت واقعی نیازمند سرور و حساب کاربری است.
        </p>
      </Card>
    </div>
  )
}

function SchoolPanel() {
  return (
    <div className="stack">
      <div className="grid grid-3">
        <StatCard icon="🏫" value={toFaDigits(SAMPLE_CLASSES.length)} label="کلاس مجاز" tone="brand" />
        <StatCard
          icon="👩‍🎓"
          value={toFaDigits(SAMPLE_CLASSES.reduce((a, c) => a + c.students, 0))}
          label="دانش‌آموز نمونه"
          tone="brand"
        />
        <StatCard icon="📣" value="۳" label="اطلاعیهٔ نمونه" tone="warn" />
      </div>

      <Card title="کلاس‌ها" subtitle="مدرسه فقط کلاس‌های مجاز خودش را می‌بیند">
        <table className="rank-table">
          <caption className="sr-only">کلاس‌های نمونه</caption>
          <thead>
            <tr>
              <th scope="col">کلاس</th>
              <th scope="col">دانش‌آموز</th>
              <th scope="col">میانگین تسلط</th>
              <th scope="col">آخرین فعالیت</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_CLASSES.map((c) => (
              <tr key={c.name}>
                <td>{c.name}</td>
                <td className="math">{toFaDigits(c.students)}</td>
                <td className="math">{toFaDigits(c.avgMastery)}٪</td>
                <td>{c.lastActivity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="محدودیت‌های این نقش">
        <ul className="rules-list">
          <li>فقط کلاس‌های همان مدرسه؛ دسترسی به مدرسهٔ دیگر ممنوع.</li>
          <li>اطلاعیه فقط برای کلاس‌های مجاز ارسال می‌شود.</li>
          <li>حذف و ویرایش دادهٔ دانش‌آموز فقط با درخواست رسمی و ثبت در گزارش حسابرسی.</li>
          <li>هیچ دسترسی‌ای به رمز یا نشست کاربران وجود ندارد.</li>
        </ul>
        <ButtonLink to="/progress" variant="outline" size="sm">
          نمونهٔ پنل پیشرفت
        </ButtonLink>
      </Card>
    </div>
  )
}
