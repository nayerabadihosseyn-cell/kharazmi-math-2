import { Card } from '../components/Surfaces'
import { Checkbox, Radio, Select } from '../components/Field'
import { useTheme } from '../layout/theme'

export function Settings() {
  const { theme, setTheme, motion, setMotion } = useTheme()

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>تنظیمات</h1>
          <p>ظاهر و دسترس‌پذیری. همهٔ انتخاب‌ها روی همین دستگاه ذخیره می‌شوند.</p>
        </div>
      </div>

      <div className="grid grid-2">
        <Card title="ظاهر">
          <Select label="پوسته" value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}>
            <option value="light">روشن</option>
            <option value="dark">تیره</option>
          </Select>
          <div className="stack-sm">
            <Radio
              name="motion"
              label="حرکت کامل"
              hint="انیمیشن‌های معمول فعال"
              checked={motion === 'full'}
              onChange={() => setMotion('full')}
            />
            <Radio
              name="motion"
              label="کاهش حرکت"
              hint="انیمیشن‌ها تقریباً حذف می‌شوند"
              checked={motion === 'reduced'}
              onChange={() => setMotion('reduced')}
            />
          </div>
        </Card>

        <Card title="حریم خصوصی">
          <Checkbox label="ذخیرهٔ تنظیمات روی این دستگاه" defaultChecked disabled hint="در این مرحله همیشه روشن است" />
          <p className="text-sm text-muted" style={{ margin: 0 }}>
            هیچ داده‌ای به سرور فرستاده نمی‌شود و هیچ حساب کاربری ساخته نمی‌شود. اطلاعات حساس مانند شمارهٔ تماس یا کد
            ملی جمع‌آوری نمی‌شود.
          </p>
        </Card>
      </div>
    </div>
  )
}
