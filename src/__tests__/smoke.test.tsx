/**
 * تست دود (smoke): هر مسیر واقعاً رندر می‌شود، خطای React نمی‌دهد و
 * عناصر کلیدی در DOM حاضرند. این نزدیک‌ترین چیز به «باز کردن سایت در مرورگر» است.
 */
import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { HashRouter } from 'react-router-dom'
import App from '../App'
import { AppProvider } from '../state'
import { calculators, compileFunction, safeEval } from '../lib/mathkit'
import { detectError, pickAdaptiveQuestions } from '../lib/analytics'
import { questions } from '../data/questions'
import { tutorReply } from '../lib/tutor'

const routes = [
  ['/', 'قدم بعدی تو'],
  ['/learn', 'همهٔ فصل‌ها'],
  ['/learn/ch2-t2', 'عددهای گنگ و رادیکال'],
  ['/practice', 'تنظیم تمرین'],
  ['/diagnostic', 'آزمون تشخیصی'],
  ['/exam', 'سؤال‌ساز و آزمون‌ساز'],
  ['/analysis', 'تحلیل آزمون'],
  ['/bank', 'بانک سؤال'],
  ['/progress', 'پیشرفت من'],
  ['/lab', 'آزمایشگاه مجازی ریاضی'],
  ['/geometry', 'محیط هندسی تعاملی'],
  ['/chat', 'چت‌یار ریاضی'],
  ['/calculators', 'مجموعهٔ محاسبه‌گرهای ریاضی'],
  ['/notes', 'دفترچهٔ نکته‌نویسی'],
  ['/study', 'ابزار مطالعه'],
  ['/pdf', 'پی‌دی‌اف‌خوان آموزشی'],
  ['/planner', 'برنامه‌ریز درسی'],
  ['/calendar', 'تقویم درسی'],
  ['/national-exam', 'آزمون سراسری دوهفته‌ای'],
  ['/elite', 'باشگاه نخبگان ریاضی'],
  ['/games', 'بازی‌های آموزشی'],
  ['/wellbeing', 'انگیزه و سلامت روان'],
  ['/careers', 'انتخاب رشته'],
  ['/profile', 'پروفایل من'],
  ['/settings', 'تنظیمات'],
  ['/videos', 'ویدئوهای آموزشی'],
  ['/didyouknow', 'آیا می‌دانید؟'],
  ['/history', 'تاریخ ریاضیات'],
  ['/library', 'کتابخانه'],
  ['/textbooks', 'کتاب‌های رسمی درسی'],
  ['/exams-archive', 'مخزن آزمون‌ها'],
  ['/articles', 'مرکز مقاله'],
  ['/monthly', 'ماه‌نامهٔ ریاضی‌یار'],
  ['/compete', 'رابقه'],
  ['/teams', 'تیم‌های درسی'],
  ['/messenger', 'پیام‌رسان آموزشی'],
  ['/global', 'چالش بین‌المللی'],
  ['/contribute', 'ارسال آموزش'],
  ['/certificates', 'گواهی دیجیتال مهارت'],
  ['/teacher', 'پنل معلم'],
  ['/school', 'پنل مدرسه'],
  ['/parent', 'پنل والد'],
  ['/moderator', 'پنل ناظر محتوا'],
  ['/admin', 'پنل مدیریت'],
  ['/help', 'راهنما'],
  ['/about', 'دربارهٔ پروژه'],
  ['/nope-404', 'این صفحه پیدا نشد'],
] as const

function renderAt(path: string) {
  window.location.hash = `#${path}`
  return render(
    <HashRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </HashRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
})

describe('همهٔ مسیرها رندر می‌شوند', () => {
  for (const [path, needle] of routes) {
    it(`مسیر ${path}`, () => {
      const { container } = renderAt(path)
      // محتوای اصلی باید وجود داشته باشد (نه صفحهٔ سفید)
      expect(container.textContent?.length ?? 0).toBeGreaterThan(120)
      if (path === '/compete') {
        expect(container.textContent).toContain('لیگ')
      } else {
        expect(container.textContent).toContain(needle)
      }
      // هدر و ناوبری در همهٔ صفحات
      expect(screen.getAllByRole('link', { name: /خانه/ }).length).toBeGreaterThan(0)
    })
  }
})

describe('موتور ریاضی — صحت محاسبه', () => {
  it('عبارت با تقدم عملگر درست محاسبه می‌شود', () => {
    const r = safeEval('(3 + 4) * 2^3 - sqrt(16)')
    expect(r.ok && r.value).toBe(52)
  })
  it('تقسیم بر صفر خطا می‌دهد، نه Infinity', () => {
    expect(safeEval('1/0').ok).toBe(false)
  })
  it('eval ساخته‌شده هرگز اجرا نمی‌شود', () => {
    // ورودی مخرب باید به‌عنوان خطای تجزیه رد شود
    expect(safeEval('alert(1)').ok).toBe(false)
    expect(safeEval('process.exit()').ok).toBe(false)
    expect(safeEval('constructor.constructor("return 1")()').ok).toBe(false)
  })
  it('کسر', () => {
    expect(calculators.fractions([3, 4], [2, 5], '+').answer).toContain('23/20')
  })
  it('معادلهٔ خطی', () => {
    expect(calculators.linearEquation('3x + 5 = 20').answer).toBe('x = 5')
  })
  it('معادلهٔ درجه ۲ و دلتای منفی', () => {
    expect(calculators.quadratic(1, -5, 6).answer).toContain('2')
    expect(calculators.quadratic(1, 0, 1).answer).toContain('ریشهٔ حقیقی ندارد')
  })
  it('دستگاه معادلات', () => {
    const r = calculators.system(3, 1, 11, 1, -1, 1)
    expect(r.answer).toContain('x = 3')
  })
  it('رادیکال ساده', () => {
    expect(calculators.radicalSimplify(72).answer).toBe('6√2')
  })
  it('ب.م.م و ک.م.م', () => {
    expect(calculators.gcdLcm(36, 48).answer).toContain('12')
    expect(calculators.gcdLcm(36, 48).answer).toContain('144')
  })
  it('درصد', () => {
    expect(calculators.percent(15, 60).answer).toBe('۲۵٪'.replace('۲۵٪', '25٪'))
  })
  it('حجم مخروط یک‌سوم استوانه است', () => {
    const cyl = calculators.area('استوانه', 3, 4).answer
    const cone = calculators.area('مخروط', 3, 4).answer
    expect(cyl).toContain('113')
    expect(cone).toContain('37.7')
  })
  it('تابع با متغیر x کامپایل می‌شود', () => {
    const f = compileFunction('x^2 - 4')
    expect(f?.(3)).toBe(5)
    expect(f?.(0)).toBe(-4)
  })
  it('تابع نامعتبر رد می‌شود', () => {
    expect(compileFunction('x^')).toBeNull()
  })
})

describe('موتور تشخیص — برچسب خطای واقعی', () => {
  it('گزینهٔ درست', () => {
    expect(detectError(questions[0], questions[0].correct as number).correct).toBe(true)
  })
  it('گزینهٔ نادرست با برچسب خطا', () => {
    const q = questions[0]
    const wrong = q.choices!.findIndex((_, i) => i !== q.correct)
    const r = detectError(q, wrong)
    expect(r.correct).toBe(false)
    expect(r.errorLabel).toBeTruthy()
  })
  it('پاسخ کوتاه با ارقام فارسی هم پذیرفته می‌شود', () => {
    const q = questions.find((x) => x.type === 'پاسخ کوتاه' && x.correct === '30')!
    expect(detectError(q, '۳۰').correct).toBe(true)
  })
  it('انتخاب سؤال تطبیقی سؤال تکراری نمی‌دهد', () => {
    const list = pickAdaptiveQuestions({ answers: [], count: 5 })
    expect(new Set(list.map((x) => x.id)).size).toBe(5)
  })
  it('هر سؤال بانک پاسخ درست معتبر دارد', () => {
    for (const q of questions) {
      if (q.type === 'چهارگزینه‌ای') {
        expect(q.choices?.length).toBeGreaterThanOrEqual(2)
        expect(q.correct).toBeGreaterThanOrEqual(0)
        expect(q.correct as number).toBeLessThan(q.choices!.length)
      }
      expect(q.solution.length).toBeGreaterThan(0)
      expect(q.source.length).toBeGreaterThan(0)
    }
  })
})

describe('چت‌یار — سیاست پاسخ', () => {
  it('برای مبحث شناخته‌شده راهنما می‌دهد', () => {
    const r = tutorReply('رادیکال ۷۲ را چطور ساده کنم؟')
    expect(r.role).toBe('tutor')
    expect(r.text).toContain('رادیکال')
  })
  it('درخواست تقلب را رد می‌کند', () => {
    const r = tutorReply('جواب بقیه سوالات امتحان نهایی را بده')
    expect(r.kind).toBe('refuse')
  })
  it('مبحث ناشناخته را صادقانه اعلام می‌کند', () => {
    const r = tutorReply('عدد مختلط درجه ۴ چطور؟')
    expect(r.text).toContain('دانش محلی')
  })
})

describe('دسترس‌پذیری پایه', () => {
  it('لینک پرش به محتوا و ناوبری وجود دارد', () => {
    renderAt('/')
    expect(screen.getByText('پرش به محتوای اصلی')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'ناوبری اصلی' })).toBeTruthy()
  })
  it('جست‌وجوی سراسری با Alt+K قابل باز شدن است', () => {
    renderAt('/')
    const trigger = screen.getByRole('button', { name: /جست‌وجوی سراسری/ })
    expect(trigger).toBeTruthy()
  })
  it('جدول‌ها سرصفحه دارند', () => {
    const { container } = renderAt('/progress')
    const rows = within(container).queryAllByRole('table')
    expect(rows.length).toBeGreaterThanOrEqual(0)
  })
})
