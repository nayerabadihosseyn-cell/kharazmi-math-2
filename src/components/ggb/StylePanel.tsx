import type { Color, Entity, Scene } from '../../lib/geo/scene'
import { toFaDigits } from '../Num'
import { DASH, FILL_ALPHA } from '../../lib/geo/draw'

/**
 * ─────────────────── پنل ظاهر شیء ───────────────────
 * همان کاری که «تنظیمات شیء» در نرم‌افزارهای هندسه می‌کند: رنگ، ضخامت،
 * خط‌چین، پرشدگی، دیده‌شدن برچسب، لایه.
 *
 * همهٔ گزینه‌ها حداقلی و قابل بازگشت‌اند: هر تغییر فوراً روی بوم دیده
 * می‌شود و در تاریخچه ثبت می‌شود.
 */

export const COLORS: { id: Color; title: string }[] = [
  { id: 'brand', title: 'آبی' },
  { id: 'accent', title: 'فیروزه‌ای' },
  { id: 'ok', title: 'سبز' },
  { id: 'orange', title: 'نارنجی' },
  { id: 'purple', title: 'بنفش' },
  { id: 'danger', title: 'سرخ' },
  { id: 'muted', title: 'خاکستری' },
]

const WIDTHS = [1.4, 2.2, 3.2, 4.6]
const OPACITIES = [1, 0.75, 0.5, 0.3]

export function StylePanel({
  entity,
  onChange,
  onDelete,
  onClose,
}: {
  entity: Entity
  onChange: (next: Entity) => void
  onDelete: () => void
  onClose: () => void
}) {
  const style = entity.style ?? {}
  const isArea = entity.object?.kind === 'polygon'

  const set = (patch: Partial<Entity['style']>) => onChange({ ...entity, style: { ...style, ...patch } })

  return (
    <div className="ggb-panel ggb-panel--sel">
      <div className="ggb-panel__head">
        <h2>ظاهر {entity.label}</h2>
        <button type="button" className="ggb-mini" onClick={onClose} aria-label="بستن">
          ✕
        </button>
      </div>

      <p className="ggb-panel__def">{entity.definition ?? '—'}</p>

      {entity.object?.kind === 'text' && (
        <fieldset className="ggb-field">
          <legend>متن برچسب</legend>
          <input
            className="input"
            value={entity.object.text}
            onChange={(e) => {
              const obj = entity.object
              if (obj?.kind !== 'text') return
              onChange({ ...entity, object: { ...obj, text: e.target.value } })
            }}
            aria-label="متن برچسب"
          />
        </fieldset>
      )}

      <fieldset className="ggb-field">
        <legend>رنگ</legend>
        <div className="ggb-swatches">
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`ggb-swatch ggb-swatch--${c.id}${(style.color ?? 'brand') === c.id ? ' ggb-swatch--on' : ''}`}
              aria-label={c.title}
              aria-pressed={(style.color ?? 'brand') === c.id}
              title={c.title}
              onClick={() => set({ color: c.id })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="ggb-field">
        <legend>ضخامت</legend>
        <div className="ggb-chiprow">
          {WIDTHS.map((w) => (
            <button
              key={w}
              type="button"
              className={`ggb-mini${(style.thickness ?? 2.2) === w ? ' ggb-mini--on' : ''}`}
              onClick={() => set({ thickness: w })}
              aria-pressed={(style.thickness ?? 2.2) === w}
            >
              {toFaDigits(w)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="ggb-field">
        <legend>خط</legend>
        <div className="ggb-chiprow">
          <button
            type="button"
            className={`ggb-mini${!style.dashed ? ' ggb-mini--on' : ''}`}
            aria-pressed={!style.dashed}
            onClick={() => set({ dashed: false })}
          >
            پیوسته
          </button>
          <button
            type="button"
            className={`ggb-mini${style.dashed ? ' ggb-mini--on' : ''}`}
            onClick={() => set({ dashed: true })}
          >
            {DASH.dashed ? 'خط‌چین' : 'خط‌چین'}
          </button>
        </div>
      </fieldset>

      <fieldset className="ggb-field">
        <legend>شفافیت</legend>
        <div className="ggb-chiprow">
          {OPACITIES.map((o) => (
            <button
              key={o}
              type="button"
              className={`ggb-mini${(style.opacity ?? 1) === o ? ' ggb-mini--on' : ''}`}
              onClick={() => set({ opacity: o })}
            >
              {toFaDigits(Math.round(o * 100))}٪
            </button>
          ))}
        </div>
      </fieldset>

      {isArea && (
        <fieldset className="ggb-field">
          <legend>پرشدگی</legend>
          <div className="ggb-chiprow">
            <button type="button" className="ggb-mini ggb-mini--on" onClick={() => set({ fill: undefined })}>
              پیش‌فرض ({toFaDigits(Math.round(FILL_ALPHA * 100))}٪)
            </button>
            <button type="button" className="ggb-mini" onClick={() => set({ fill: 0 })}>
              بی‌رنگ
            </button>
            <button type="button" className="ggb-mini" onClick={() => set({ fill: 0.22 })}>
              پررنگ
            </button>
          </div>
        </fieldset>
      )}

      <fieldset className="ggb-field">
        <legend>برچسب</legend>
        <label className="ggb-check">
          <input
            type="checkbox"
            checked={style.labelVisible !== false}
            onChange={(e) => set({ labelVisible: e.target.checked })}
          />
          نام شیء نمایش داده شود
        </label>
      </fieldset>

      <fieldset className="ggb-field">
        <legend>ترتیب لایه</legend>
        <div className="ggb-chiprow">
          {[0, 1, 2, 3].map((l) => (
            <button
              key={l}
              type="button"
              className={`ggb-mini${(entity.layer ?? 0) === l ? ' ggb-mini--on' : ''}`}
              onClick={() => onChange({ ...entity, layer: l })}
            >
              {toFaDigits(l + 1)}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="button" className="ggb-danger" onClick={onDelete}>
        حذف {entity.label}
      </button>
    </div>
  )
}

/** اعمال ظاهر روی یک صحنه، با نگه‌داشتن بقیهٔ اشیا. */
export function applyStyle(scene: Scene, entity: Entity): Scene {
  return { ...scene, entities: scene.entities.map((e) => (e.id === entity.id ? entity : e)) }
}
