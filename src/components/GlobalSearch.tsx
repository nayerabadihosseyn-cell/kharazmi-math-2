import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { chapters } from '../data/curriculum'

/** ایندکس جست‌وجوی سراسری — به‌صورت تنبل ساخته می‌شود. */
type Entry = { title: string; desc: string; href: string; group: string; keywords: string }

const staticEntries: Entry[] = [
  { title: 'آزمون تشخیصی', desc: 'شروع مسیر یادگیری', href: '/diagnostic', group: 'یادگیری', keywords: 'تشخیص سطح نقاط ضعف' },
  { title: 'آزمایشگاه مجازی', desc: 'فعالیت تعاملی ریاضی', href: '/lab', group: 'یادگیری', keywords: 'لابراتوار شبیه سازی' },
  { title: 'محیط هندسی تعاملی', desc: 'رسم، اندازه‌گیری و ساخت با دستور متنی', href: '/geometry', group: 'یادگیری', keywords: 'هندسه رسم geogebra شکل' },
  { title: 'چت‌یار ریاضی', desc: 'راهنمای مرحله‌به‌مرحله', href: '/chat', group: 'یادگیری', keywords: 'هوش مصنوعی کمک' },
  { title: 'سؤال‌ساز هوشمند', desc: 'ساخت آزمون سفارشی', href: '/exam', group: 'آزمون', keywords: 'آزمون ساز تست' },
  { title: 'بانک سؤال', desc: 'جست‌وجو در همهٔ سؤال‌ها', href: '/bank', group: 'آزمون', keywords: 'سوال تست' },
  { title: 'آزمون سراسری دوهفته‌ای', desc: 'زمان‌بندی و بازخورد', href: '/national-exam', group: 'آزمون', keywords: 'سراسری رقابت' },
  { title: 'تحلیل آزمون', desc: 'تشخیص خطا و نقطهٔ ضعف', href: '/analysis', group: 'آزمون', keywords: 'تحلیل خطا بازخورد' },
  { title: 'محاسبه‌گرها', desc: 'با مراحل حل و توضیح مفهوم', href: '/calculators', group: 'ابزار', keywords: 'ماشین حساب محاسبه' },
  { title: 'پی‌دی‌اف‌خوان آموزشی', desc: 'هایلایت، یادداشت و نشانک', href: '/pdf', group: 'ابزار', keywords: 'pdf حاشیه نویسی' },
  { title: 'دفترچهٔ نکته', desc: 'نوشتن و جست‌وجوی نکته', href: '/notes', group: 'ابزار', keywords: 'یادداشت نکته' },
  { title: 'ابزار مطالعه', desc: 'تایمر پومودورو و صدای تمرکز', href: '/study', group: 'ابزار', keywords: 'تایمر تمرکز مطالعه' },
  { title: 'برنامه‌ریز درسی', desc: 'برنامهٔ هفتگی هوشمند', href: '/planner', group: 'ابزار', keywords: 'برنامه ریزی' },
  { title: 'تقویم درسی', desc: 'تکلیف، آزمون و یادآور', href: '/calendar', group: 'ابزار', keywords: 'تقویم رویداد' },
  { title: 'تاریخ ریاضیات', desc: 'خط زمانی و ریاضی‌دانان', href: '/history', group: 'محتوا', keywords: 'خوارزمی تاریخ' },
  { title: 'آیا می‌دانید؟', desc: 'دانستنی‌های معتبر ریاضی', href: '/didyouknow', group: 'محتوا', keywords: 'دانستنی' },
  { title: 'ویدئوهای آموزشی', desc: 'با ذکر سازنده و منبع', href: '/videos', group: 'محتوا', keywords: 'فیلم آپارات' },
  { title: 'کتابخانه', desc: 'کتاب و کتاب صوتی مجاز', href: '/library', group: 'محتوا', keywords: 'کتاب صوتی' },
  { title: 'ماه‌نامه', desc: 'معما، مقاله و روش تدریس', href: '/monthly', group: 'محتوا', keywords: 'مجله' },
  { title: 'باشگاه نخبگان', desc: 'مسئله‌های پیشرفته', href: '/elite', group: 'جامعه', keywords: 'سمپاد المپیاد' },
  { title: 'رقابت و لیگ', desc: 'رتبه‌بندی منصفانه', href: '/compete', group: 'جامعه', keywords: 'لیگ رتبه' },
  { title: 'تیم‌های درسی', desc: 'تیم تا چهار نفر', href: '/teams', group: 'جامعه', keywords: 'گروه چالش' },
  { title: 'پیام‌رسان آموزشی', desc: 'پرسش‌وپاسخ نظارت‌شده', href: '/messenger', group: 'جامعه', keywords: 'چت پیام' },
  { title: 'ارسال آموزش', desc: 'محتوای دانش‌آموز و معلم', href: '/contribute', group: 'جامعه', keywords: 'تولید محتوا' },
  { title: 'چالش بین‌المللی', desc: 'وضعیت: آمادهٔ اجرای آزمایشی', href: '/global', group: 'جامعه', keywords: 'بین الملل' },
  { title: 'پنل معلم', desc: 'کلاس، حضور و تکلیف', href: '/teacher', group: 'پنل', keywords: 'معلم کلاس' },
  { title: 'پنل مدرسه', desc: 'اطلاعیه و پیگیری', href: '/school', group: 'پنل', keywords: 'مدرسه مدیر' },
  { title: 'پنل والد', desc: 'پیشرفت فرزند', href: '/parent', group: 'پنل', keywords: 'والدین' },
  { title: 'ناظر محتوا', desc: 'صف بررسی محتوا', href: '/moderator', group: 'پنل', keywords: 'بررسی تایید' },
  { title: 'پنل مدیریت', desc: 'کاربران، گزارش‌ها و حسابرسی', href: '/admin', group: 'پنل', keywords: 'مدیر ادمین' },
  { title: 'گواهی مهارت', desc: 'اعتبارسنجی گواهی', href: '/certificates', group: 'پنل', keywords: 'مدرک' },
  { title: 'انتخاب رشته', desc: 'ریاضی‌فیزیک و مسیر شغلی', href: '/careers', group: 'راهنما', keywords: 'رشته شغل' },
  { title: 'انگیزه و سلامت روان', desc: 'محتوای حمایتی', href: '/wellbeing', group: 'راهنما', keywords: 'اضطراب انگیزه' },
  { title: 'درباره و وضعیت', desc: 'شفافیت دربارهٔ آنچه ساخته شده', href: '/about', group: 'راهنما', keywords: 'وضعیت قابلیت' },
  { title: 'راهنما', desc: 'چطور از سامانه استفاده کنم', href: '/help', group: 'راهنما', keywords: 'کمک راهنما' },
  { title: 'تنظیمات', desc: 'نقش، ظاهر و داده‌ها', href: '/settings', group: 'راهنما', keywords: 'تنظیمات پروفایل' },
]

const topicEntries: Entry[] = chapters.flatMap((c) =>
  c.topics.map((t) => ({
    title: t.title,
    desc: `فصل ${c.order} · ${t.level}`,
    href: `/learn/${t.id}`,
    group: 'درس‌نامه',
    keywords: `${c.title} ${t.skills.join(' ')} ${t.summary}`,
  })),
)

const index: Entry[] = [...staticEntries, ...topicEntries]

export function GlobalSearch() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return index.slice(0, 8)
    return index
      .map((e) => {
        const hay = `${e.title} ${e.desc} ${e.keywords} ${e.group}`.toLowerCase()
        const score = hay.includes(term) ? (e.title.toLowerCase().includes(term) ? 2 : 1) : 0
        return { e, score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.e)
  }, [q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
        setTimeout(() => inputRef.current?.focus(), 20)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => setActive(0), [q])

  const go = (href: string) => {
    setOpen(false)
    setQ('')
    navigate(href)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      go(results[active].href)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <>
      <button className="search-trigger" onClick={() => setOpen(true)} aria-label="جست‌وجوی سراسری (Ctrl+K)">
        <span aria-hidden="true">🔍</span>
        <span className="search-trigger-text">جست‌وجو…</span>
        <kbd>Ctrl K</kbd>
      </button>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div
            className="search-modal"
            role="dialog"
            aria-modal="true"
            aria-label="جست‌وجوی سراسری"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="search-input-row">
              <span aria-hidden="true">🔍</span>
              <input
                ref={inputRef}
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="جست‌وجوی درس، ابزار، پنل یا مبحث…"
                aria-label="عبارت جست‌وجو"
                aria-controls="search-results"
                aria-activedescendant={results[active] ? `sr-${active}` : undefined}
              />
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="بستن">
                ✕
              </button>
            </div>
            <ul id="search-results" role="listbox" className="search-results">
              {results.length === 0 && <li className="search-empty">چیزی پیدا نشد. عبارت دیگری امتحان کن.</li>}
              {results.map((r, i) => (
                <li key={r.href + r.title} id={`sr-${i}`} role="option" aria-selected={i === active}>
                  <button
                    className={`search-result${i === active ? ' active' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(r.href)}
                  >
                    <span className="search-result-main">
                      <strong>{r.title}</strong>
                      <small>{r.desc}</small>
                    </span>
                    <span className="badge">{r.group}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}
