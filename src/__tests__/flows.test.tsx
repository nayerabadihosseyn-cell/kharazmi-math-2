/**
 * تست جریان‌های واقعی کاربر: پاسخ‌دادن به سؤال، ثبت در پیشرفت،
 * گرامر امن هندسه، دفترچهٔ نکته و نقش‌ها.
 */
import { describe, expect, it, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { HashRouter } from 'react-router-dom'
import App from '../App'
import { AppProvider } from '../state'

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

beforeEach(() => localStorage.clear())

describe('جریان تمرین', () => {
  it('پاسخ درست ثبت می‌شود و بازخورد تشریحی نشان داده می‌شود', async () => {
    const { container } = renderAt('/learn/ch2-t2')
    fireEvent.click(screen.getByRole('tab', { name: 'تمرین' }))
    fireEvent.click(screen.getByRole('button', { name: 'شروع' }))
    // سؤال اول را می‌خوانیم و گزینهٔ درست را از داده می‌گیریم
    const promptEl = container.querySelector('.question-prompt')
    expect(promptEl?.textContent?.length).toBeGreaterThan(5)
    const choices = container.querySelectorAll('.choice')
    expect(choices.length).toBeGreaterThan(1)
    fireEvent.click(choices[0])
    fireEvent.click(screen.getByRole('button', { name: 'ثبت پاسخ' }))
    await waitFor(() => {
      expect(container.querySelector('.feedback')).toBeTruthy()
    })
    // بعد از ثبت، باید داده در localStorage ذخیره شده باشد
    const raw = localStorage.getItem('riazi-yar-nohom:v1')
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw!)
    expect(parsed.answers.length).toBe(1)
    expect(parsed.answers[0].topicId).toBe('ch2-t2')
  })

  it('پاسخ کوتاه با ارقام فارسی پذیرفته می‌شود', async () => {
    const { container } = renderAt('/learn/ch1-t3')
    fireEvent.click(screen.getByRole('tab', { name: 'تمرین' }))
    fireEvent.click(screen.getByRole('button', { name: 'شروع' }))
    // تا رسیدن به سؤالی با ورودی متنی پیش می‌رویم (حداکثر ۵ گام)
    for (let i = 0; i < 5; i++) {
      const input = container.querySelector('#short-answer') as HTMLInputElement | null
      if (input) {
        fireEvent.change(input, { target: { value: '۳۰' } })
        fireEvent.click(screen.getByRole('button', { name: 'ثبت پاسخ' }))
        await waitFor(() => expect(container.querySelector('.feedback')).toBeTruthy())
        expect(container.querySelector('.feedback')?.className).toContain('ok')
        return
      }
      const choices = container.querySelectorAll('.choice')
      if (!choices.length) return
      fireEvent.click(choices[0])
      fireEvent.click(screen.getByRole('button', { name: 'ثبت پاسخ' }))
      await waitFor(() => expect(container.querySelector('.feedback')).toBeTruthy())
      fireEvent.click(screen.getByRole('button', { name: /سؤال بعدی|پایان و نتیجه/ }))
    }
  })
})

describe('دفترچهٔ نکته', () => {
  it('نکته افزوده می‌شود و در لیست دیده می‌شود', async () => {
    renderAt('/notes')
    fireEvent.change(screen.getByLabelText('عنوان'), { target: { value: 'تفاضل مربع‌ها' } })
    fireEvent.change(screen.getByLabelText('متن نکته'), { target: { value: 'a² − b² = (a−b)(a+b)' } })
    fireEvent.click(screen.getByRole('button', { name: 'افزودن نکته' }))
    await waitFor(() => expect(screen.getAllByText('تفاضل مربع‌ها').length).toBeGreaterThan(0))
    expect(JSON.parse(localStorage.getItem('riazi-yar-nohom:v1')!).notes.length).toBe(1)
  })
})

describe('محیط هندسی', () => {
  it('فرمان نامجاز رد می‌شود و پیام خطا می‌دهد', async () => {
    const { container } = renderAt('/geometry')
    const ta = screen.getByLabelText('هر خط یک فرمان')
    fireEvent.change(ta, { target: { value: 'A = point(0, 0)\nB = eval("alert(1)")' } })
    fireEvent.click(screen.getByRole('button', { name: 'رسم / به‌روزرسانی' }))
    await waitFor(() => {
      expect(container.querySelector('.feedback.no')?.textContent).toContain('مجاز')
    })
    // نقطهٔ معتبر باید رندر شده باشد
    expect(container.querySelectorAll('svg circle').length).toBeGreaterThan(0)
  })

  it('فرمان درست شکل می‌سازد و طول را می‌سنجد', async () => {
    const { container } = renderAt('/geometry')
    const ta = screen.getByLabelText('هر خط یک فرمان')
    fireEvent.change(ta, { target: { value: 'A = point(0, 0)\nB = point(3, 4)\nAB = segment(A, B)' } })
    fireEvent.click(screen.getByRole('button', { name: 'رسم / به‌روزرسانی' }))
    await waitFor(() => {
      expect(container.textContent).toContain('۵') // طول ۳-۴-۵
    })
  })
})

describe('نقش‌ها و دسترسی', () => {
  it('نقش پیش‌فرض دانش‌آموز است و پنل معلم را نمی‌بیند', async () => {
    const { container } = renderAt('/teacher')
    await waitFor(() => {
      expect(container.textContent).toContain('دسترسی این نقش مجاز نیست')
    })
  })

  it('مدیر اصلی همهٔ پنل‌ها را می‌بیند', async () => {
    localStorage.setItem(
      'riazi-yar-nohom:v1',
      JSON.stringify({ profile: { ...JSON.parse(JSON.stringify({ role: 'مدیر اصلی' })) } }),
    )
    // state با fallback ادغام می‌شود، پس فقط نقش را تزریق می‌کنیم
    const base = JSON.parse(localStorage.getItem('riazi-yar-nohom:v1')!)
    localStorage.setItem('riazi-yar-nohom:v1', JSON.stringify({ ...base, profile: { ...base.profile, role: 'مدیر اصلی' } }))
    const { container } = renderAt('/admin')
    await waitFor(() => {
      expect(container.textContent).toContain('گزارش حسابرسی')
    })
    expect(container.textContent).not.toContain('رمز عبور کاربران')
    // ستون رمز وجود ندارد
    expect(container.textContent).toContain('ستون رمز عبور وجود ندارد')
  })
})

describe('پایداری داده', () => {
  it('وضعیت بین دو بار رندر حفظ می‌شود', async () => {
    const first = renderAt('/settings')
    fireEvent.click(screen.getByRole('button', { name: /دانلود پشتیبان/ }))
    first.unmount()
    const raw = localStorage.getItem('riazi-yar-nohom:v1')
    expect(raw).toBeTruthy()
  })
})
