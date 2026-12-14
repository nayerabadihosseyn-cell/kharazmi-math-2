import { Link } from 'react-router-dom'
import { Empty } from '../components/ui'

export default function NotFound() {
  return (
    <Empty
      icon="🧭"
      title="این صفحه پیدا نشد"
      action={
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn btn-primary" to="/">
            صفحهٔ اصلی
          </Link>
          <Link className="btn btn-outline" to="/learn">
            فهرست مباحث
          </Link>
        </div>
      }
    >
      ممکن است نشانی تغییر کرده باشد یا اشتباه تایپ شده باشد.
    </Empty>
  )
}
