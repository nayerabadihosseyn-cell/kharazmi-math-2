import { useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'
import { TextInput } from '../components/Field'
import { toFaDigits } from '../components/Num'
import { GROUP_LABEL, MODULES, ROLE_LABEL, STATUS_LABEL, searchModules, statusCounts } from '../data/modules'
import type { ModuleGroup, ModuleStatus } from '../data/modules'
import './modules.css'

/**
 * ─────────────────── نقشهٔ سامانه ───────────────────
 * تنها جای سایت که همهٔ ۴۵ ماژول با هم دیده می‌شوند. جست‌وجوی سراسری
 * و فیلتر وضعیت روی همین رجیستری کار می‌کند، پس اگر ماژولی عوض شود،
 * این صفحه خودبه‌خود عوض می‌شود — فهرست دستی جدا ندارد.
 * ────────────────────────────────────────────────────
 */

const GROUPS: ModuleGroup[] = [
  'learn',
  'practice',
  'tools',
  'content',
  'community',
  'school',
  'account',
  'admin',
  'support',
]

const STATUS_ORDER: (ModuleStatus | 'all')[] = ['all', 'live', 'local', 'needs']

export function ModulesMap() {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<ModuleStatus | 'all'>('all')
  const counts = statusCounts()

  const found = useMemo(() => {
    const base = q.trim() ? searchModules(q) : MODULES
    return status === 'all' ? base : base.filter((m) => m.status === status)
  }, [q, status])

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'نقشهٔ سامانه' }]} />
      <div className="page-head">
        <div>
          <h1>نقشهٔ سامانه</h1>
          <p>
            همهٔ {toFaDigits(MODULES.length)} بخش سامانه، با وضعیت واقعی هر کدام. «فعال» یعنی همین حالا کار می‌کند؛
            «آزمایشی» یعنی روی همین دستگاه ذخیره می‌شود یا داده‌اش نمونه است؛ «نیازمند پشتیبان» یعنی برای کار واقعی به
            سرویس وصل نیاز دارد. هیچ بخشی از این فهرست حذف نمی‌شود.
          </p>
        </div>
      </div>

      <div className="mod-stats">
        <div className="mod-stat mod-stat--ok">
          <span className="mod-stat__num">{toFaDigits(counts.live)}</span>
          <span>فعال</span>
        </div>
        <div className="mod-stat mod-stat--info">
          <span className="mod-stat__num">{toFaDigits(counts.local)}</span>
          <span>آزمایشی/محلی</span>
        </div>
        <div className="mod-stat mod-stat--warn">
          <span className="mod-stat__num">{toFaDigits(counts.needs)}</span>
          <span>نیازمند پشتیبان</span>
        </div>
      </div>

      <Card title="جست‌وجو و فیلتر">
        <TextInput
          label="جست‌وجو در بخش‌ها"
          placeholder="مثلاً: هندسه، لیگ، والد، ویدئو"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="lab-modes" role="group" aria-label="فیلتر وضعیت">
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              className={`chip${status === s ? ' chip--active' : ''}`}
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
            >
              {s === 'all' ? 'همه' : `${STATUS_LABEL[s].icon} ${STATUS_LABEL[s].text}`}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">{toFaDigits(found.length)} بخش نشان داده شد.</p>
      </Card>

      {found.length === 0 ? (
        <Empty icon="🔍" title="بخشی با این عبارت پیدا نشد">
          عبارت کوتاه‌تری امتحان کن یا فیلتر وضعیت را بردار.
        </Empty>
      ) : (
        GROUPS.map((g) => {
          const rows = found.filter((m) => m.group === g).sort((a, b) => a.idea - b.idea)
          if (!rows.length) return null
          return (
            <section key={g} className="mod-group" aria-labelledby={`g-${g}`}>
              <h2 id={`g-${g}`} className="mod-group__title">
                {GROUP_LABEL[g]} <span className="text-xs text-muted">({toFaDigits(rows.length)})</span>
              </h2>
              <ul className="mod-list">
                {rows.map((m) => (
                  <li key={m.slug} className={`mod mod--${m.status}`}>
                    <div className="mod__top">
                      <span className="mod__idea">{toFaDigits(m.idea)}</span>
                      <h3 className="mod__title">{m.title}</h3>
                      <Badge tone={STATUS_LABEL[m.status].tone} icon={STATUS_LABEL[m.status].icon}>
                        {STATUS_LABEL[m.status].text}
                      </Badge>
                    </div>
                    <p className="mod__summary">{m.summary}</p>
                    {m.note && <p className="mod__note">{m.note}</p>}
                    <div className="mod__foot">
                      <span className="mod__roles">
                        {m.roles.map((r) => (
                          <span key={r} className="mod__role">
                            {ROLE_LABEL[r]}
                          </span>
                        ))}
                      </span>
                      {m.to ? (
                        <ButtonLink to={m.to} variant="ghost" size="sm">
                          بازکردن
                        </ButtonLink>
                      ) : (
                        <span className="mod__closed">صفحه ندارد — فقط جایگاه ثبت‌شده</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )
}
