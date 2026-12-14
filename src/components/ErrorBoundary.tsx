import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { Button } from './Button'

/**
 * ─────────────────── مرز خطا (Error Boundary) ───────────────────
 * اگر در رندر یک صفحه خطای پیش‌بینی‌نشده رخ دهد، به‌جای صفحهٔ سفید،
 * پیام فارسی روشن با دکمهٔ «تلاش دوباره» و «بازگشت به خانه» نشان داده
 * می‌شود و خطا در کنسول می‌ماند تا برای رفع اشکال پیدا باشد.
 *
 * چرا کلاس؟ React هنوز برای مرز خطا API قلاب (hook) ندارد؛ این تنها
 * جایی است که لازم است کلاس باشد.
 */

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    /* فقط برای پاسخ‌گویی به خطا؛ نه داده به جایی می‌رود. */
    console.error('خطای صفحه:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    const message = this.state.error.message || 'خطای ناشناخته'
    return (
      <div className="stack-lg" role="alert">
        <div className="card">
          <div className="card__head">
            <div className="card__titles">
              <h1 className="card__title">این صفحه با خطا روبه‌رو شد</h1>
              <p className="card__subtitle">
                داده‌های تو (پاسخ‌ها، نکته‌ها، شکل‌ها) روی همین دستگاه محفوظ‌اند. با «تلاش دوباره» یا بازگشت به خانه
                می‌توانی ادامه بدهی.
              </p>
            </div>
          </div>
          <pre className="error-trace" dir="ltr">
            {message}
          </pre>
          <div className="row" style={{ marginTop: 'var(--sp-4)' }}>
            <Button variant="primary" onClick={() => this.setState({ error: null })}>
              تلاش دوباره
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                window.location.hash = '#/'
                this.setState({ error: null })
              }}
            >
              بازگشت به خانه
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
