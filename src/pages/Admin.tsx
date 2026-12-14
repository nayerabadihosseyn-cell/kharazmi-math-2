import { useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, StatCard, Tabs } from '../components/Surfaces'
import { Button } from '../components/Button'
import { Select } from '../components/Field'
import { toFaDigits } from '../components/Num'
import { SAMPLE_NOTICE, SAMPLE_REPORTS, SAMPLE_USERS } from '../data/samples'
import { modulesByGroup, GROUP_LABEL, STATUS_LABEL, statusCounts } from '../data/modules'
import type { ModuleGroup } from '../data/modules'
import { useStored, STORAGE, todayKey } from '../lib/storage'
import './lab.css'

/**
 * ─────────────────── پنل مدیریت ───────────────────
 * این صفحه دو کار می‌کند:
 *   ۱) وضعیت واقعی ماژول‌ها را نشان می‌دهد (از رجیستری، نه فهرست دستی)
 *   ۲) حسابرسی واقعی دارد: هر اقدام در همین مرورگر با زمان ثبت می‌شود و
 *      قابل حذف نیست. اگر حذف هم لازم شد، خودِ حذف هم ثبت می‌شود.
 *
 * قاعدهٔ امنیتی نمایش‌داده‌شده در همین صفحه: هیچ رمز، کلید یا توکنی —
 * نه نمایش، نه ویرایش، نه بازیابی. نقش مدیر اصلی هم «رمز کلید» ندارد.
 * ──────────────────────────────────────────────────
 */

type Tab = 'status' | 'users' | 'reports' | 'audit'

const TABS: { id: Tab; label: string }[] = [
  { id: 'status', label: 'وضعیت سامانه' },
  { id: 'users', label: 'کاربران (نمونه)' },
  { id: 'reports', label: 'صف بررسی' },
  { id: 'audit', label: 'گزارش حسابرسی' },
]

type AuditRow = { id: string; at: string; actor: string; action: string; detail: string }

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

export function Admin() {
  const [tab, setTab] = useState<Tab>('status')
  const [audit, setAudit] = useStored<AuditRow[]>(STORAGE.profile.replace('profile', 'audit'), [])

  function log(action: string, detail: string) {
    setAudit((prev) => [
      { id: `a-${Date.now()}`, at: new Date().toISOString(), actor: 'مدیر (نمایشی)', action, detail },
      ...prev,
    ])
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پنل مدیریت' }]} />
      <div className="page-head">
        <div>
          <h1>پنل مدیریت</h1>
          <p>
            وضعیت واقعی هر ماژول از رجیستری سامانه خوانده می‌شود، و هر اقدام مدیریتی در گزارش حسابرسی ثبت می‌شود. هیچ
            رمز یا کلیدی در این پنل وجود ندارد — نه حتی برای مدیر اصلی.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.needs.tone} icon={STATUS_LABEL.needs.icon}>
          {STATUS_LABEL.needs.text}
        </Badge>
      </div>

      <p className="notice notice--info">
        این پنل در حالت نمایشی کار می‌کند: دادهٔ کاربران و گزارش‌ها نمونه است، ولی حسابرسی واقعی است و روی همین دستگاه
        ذخیره می‌شود.
      </p>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="بخش‌های مدیریت" panelId="admin" />
      {tab === 'status' && <StatusTab />}
      {tab === 'users' && <UsersTab onLog={log} />}
      {tab === 'reports' && <ReportsTab onLog={log} />}
      {tab === 'audit' && <AuditTab rows={audit} />}
    </div>
  )
}

function StatusTab() {
  const counts = statusCounts()
  return (
    <div className="stack">
      <div className="grid grid-3">
        <StatCard icon="✓" value={toFaDigits(counts.live)} label="فعال" tone="ok" />
        <StatCard icon="◐" value={toFaDigits(counts.local)} label="آزمایشی/محلی" tone="brand" />
        <StatCard icon="⚑" value={toFaDigits(counts.needs)} label="نیازمند پشتیبان" tone="warn" />
      </div>

      {GROUPS.map((g) => (
        <Card key={g} title={GROUP_LABEL[g]} subtitle={`${toFaDigits(modulesByGroup(g).length)} ماژول`}>
          <ul className="admin-modlist">
            {modulesByGroup(g).map((m) => (
              <li key={m.slug}>
                <span className="admin-modlist__num">{toFaDigits(m.idea)}</span>
                <span className="admin-modlist__title">{m.title}</span>
                <Badge tone={STATUS_LABEL[m.status].tone}>{STATUS_LABEL[m.status].text}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  )
}

function UsersTab({ onLog }: { onLog: (a: string, d: string) => void }) {
  const [users, setUsers] = useState(SAMPLE_USERS)
  return (
    <Card title="کاربران" subtitle={SAMPLE_NOTICE}>
      <table className="rank-table">
        <caption className="sr-only">کاربران نمونه</caption>
        <thead>
          <tr>
            <th scope="col">نام مستعار</th>
            <th scope="col">نقش</th>
            <th scope="col">وضعیت</th>
            <th scope="col">آخرین فعالیت</th>
            <th scope="col">اقدام</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.alias}>
              <td>{u.alias}</td>
              <td>{u.role}</td>
              <td>
                <Badge tone={u.status === 'فعال' ? 'ok' : 'warn'}>{u.status}</Badge>
              </td>
              <td>{u.lastSeen}</td>
              <td>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const next = u.status === 'فعال' ? 'محدود' : 'فعال'
                    setUsers((prev) => prev.map((x) => (x.alias === u.alias ? { ...x, status: next } : x)))
                    onLog('تغییر وضعیت کاربر', `${u.alias} → ${next}`)
                  }}
                >
                  {u.status === 'فعال' ? 'محدودکردن' : 'فعال‌کردن'}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted">
        هیچ رمز یا نشستی برای بازیابی اینجا نیست، چون هیچ‌کدام جمع‌آوری نمی‌شوند. هر تغییر بالا در گزارش حسابرسی ثبت
        می‌شود؛ برای دیدنش به تب «گزارش حسابرسی» برو.
      </p>
    </Card>
  )
}

function ReportsTab({ onLog }: { onLog: (a: string, d: string) => void }) {
  const [rows, setRows] = useState(SAMPLE_REPORTS)
  const [reason, setReason] = useState('')
  const open = rows.filter((r) => r.status === 'باز')

  function resolve(id: string, decision: 'پنهان‌کردن' | 'بی‌اشکال') {
    if (!reason.trim()) return
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'بررسی‌شده' } : r)))
    onLog(`رسیدگی به گزارش (${decision})`, `${id}: ${reason.trim()}`)
    setReason('')
  }

  return (
    <div className="stack">
      <Card
        title="گزارش‌های باز"
        actions={<Badge tone={open.length ? 'warn' : 'ok'}>{toFaDigits(open.length)} باز</Badge>}
      >
        {open.length === 0 ? (
          <Empty icon="✅" title="گزارشی در انتظار نیست" />
        ) : (
          <ul className="queue-list">
            {open.map((r) => (
              <li key={r.id}>
                <div>
                  <strong>{r.target}</strong>
                  <p className="text-xs text-muted">
                    {r.kind} · دلیل: {r.reason}
                  </p>
                </div>
                <Badge tone="warn">باز</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="ثبت تصمیم" subtitle="بدون دلیل نوشته‌شده، تصمیمی ثبت نمی‌شود">
        <Select label="گزارش" value="" onChange={() => undefined}>
          <option value="">— یکی از گزارش‌های بالا —</option>
          {open.map((r) => (
            <option key={r.id} value={r.id}>
              {r.target}
            </option>
          ))}
        </Select>
        <label className="lab-range">
          <span>دلیل تصمیم</span>
          <input
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="مثلاً: منبع ذکر نشده؛ پنهان شد تا اصلاح شود."
            aria-label="دلیل تصمیم"
          />
        </label>
        <div className="row">
          {open.slice(0, 3).map((r) => (
            <span key={r.id} className="row">
              <Button variant="outline" size="sm" onClick={() => resolve(r.id, 'پنهان‌کردن')} disabled={!reason.trim()}>
                پنهان‌کردن «{r.target.slice(0, 18)}…»
              </Button>
            </span>
          ))}
        </div>
        <p className="text-xs text-muted">
          برای سادگی، دکمه‌های بالا به سه گزارش اول وصل‌اند؛ هر تصمیم در حسابرسی می‌نشیند.
        </p>
      </Card>
    </div>
  )
}

function AuditTab({ rows }: { rows: AuditRow[] }) {
  const sorted = useMemo(() => [...rows].sort((a, b) => (a.at < b.at ? 1 : -1)), [rows])
  return (
    <Card title="گزارش حسابرسی" subtitle="هر اقدام، با زمان؛ قابل حذف از رابط نیست">
      {sorted.length === 0 ? (
        <Empty icon="📋" title="هنوز اقدامی ثبت نشده">
          در تب «کاربران» یا «صف بررسی» یک اقدام انجام بده تا اینجا ثبت شود.
        </Empty>
      ) : (
        <table className="rank-table">
          <caption className="sr-only">رد اقدام‌های مدیریتی</caption>
          <thead>
            <tr>
              <th scope="col">زمان</th>
              <th scope="col">اقدام‌کننده</th>
              <th scope="col">اقدام</th>
              <th scope="col">جزئیات</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id}>
                <td className="math">{new Date(r.at).toLocaleTimeString('fa-IR')}</td>
                <td>{r.actor}</td>
                <td>{r.action}</td>
                <td>{r.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="text-xs text-muted">
        امروز: {todayKey()}. در نسخهٔ محلی، حسابرسی روی همین دستگاه است و با پاک‌کردن مرورگر از بین می‌رود؛ در نسخهٔ متصل،
        جدول حسابرسی روی سرور و فقط-افزودنی است.
      </p>
    </Card>
  )
}
