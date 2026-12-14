import { Empty } from '../components/Surfaces'
import { ButtonLink } from '../components/Button'

export function NotFoundPageActions() {
  return (
    <>
      <ButtonLink to="/" variant="primary">
        بازگشت به خانه
      </ButtonLink>
      <ButtonLink to="/learn" variant="outline">
        دیدن درس‌نامه
      </ButtonLink>
    </>
  )
}

export function NotFound() {
  return (
    <div className="stack">
      <h1 className="sr-only">صفحه پیدا نشد</h1>
      <Empty icon="🧭" title="این صفحه پیدا نشد" action={<NotFoundPageActions />}>
        ممکن است نشانی تغییر کرده باشد یا اشتباه تایپ شده باشد.
      </Empty>
    </div>
  )
}
