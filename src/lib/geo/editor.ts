/**
 * ─────────────────── تاریخچه و وضعیت ابزار ───────────────────
 * یک «کاهش‌دهنده» خالص برای نشست کارگاه: صحنه، ابزار، انتخاب، تاریخچه،
 * دید، و پیام‌ها.
 *
 * چرا کاهش‌دهنده و نه چند useState؟
 *   یک درخواست کاربر (مثلاً «این نقطه را بکش») باید *همهٔ* این‌ها را
 *   با هم و به‌صورت اتمی عوض کند. با useState جدا، بین دو رندر حالت
 *   نیمه‌کاره دیده می‌شود و تاریخچه ناهمخوان می‌شود.
 *
 * این فایل عمداً از React جدا است تا `scripts/geocheck.mjs` بتواند
 * بدون مرورگر، توالی کلیک‌ها و واگرد/ازنو را بیازماید.
 * ────────────────────────────────────────────────────────────────
 */

import type { Scene } from './scene'
import type { ToolId } from './tools'
import { applyClick } from './tools'
import type { ClickInput } from './tools'

/* ───────────────────── حالت ───────────────────── */

/**
 * وضعیت دید بوم.
 *
 * `span` اندازهٔ نیم‌پهنهٔ دید بر حسب واحد است (یعنی چند واحد از مبدأ
 * تا لبه). عمداً از «زوم» خالص استفاده می‌کنیم تا ذخیره و بازیابی‌اش
 * ساده و مستقل از اندازهٔ صفحه باشد.
 */
export type ViewState = { span: number; ox: number; oy: number }

export const DEFAULT_VIEW: ViewState = { span: 16, ox: 0, oy: 0 }

/** یک گام تاریخچه: صحنه، انتخاب و پیام. */
export type Snapshot = { scene: Scene; selected: string | null; message: string }

export type EditorState = {
  scene: Scene
  tool: ToolId
  picks: string[]
  selected: string | null
  /** تاریخچه؛ آخرین عضو، وضعیت پیش از آخرین تغییر است */
  past: Snapshot[]
  future: Snapshot[]
  view: ViewState
  grid: boolean
  axes: boolean
  labels: boolean
  /** پیام نوار پایین */
  message: string
  /** آیا از آخرین ذخیره تغییری کرده؟ */
  dirty: boolean
}

/** سقف تاریخچه. ۶۰ قدم برای یک کارگاه آموزشی بیش از کافی است و
 *  حافظهٔ نگه‌داری‌اش هم ناچیز (هر صحنه چند کیلوبایت). */
export const HISTORY_LIMIT = 60

/* ───────────────────── کنش‌ها ───────────────────── */

export type EditorAction =
  | { type: 'tool'; tool: ToolId }
  | { type: 'select'; id: string | null }
  | { type: 'click'; input: ClickInput }
  | { type: 'scene'; scene: Scene; message?: string; coalesce?: boolean }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'delete' }
  | { type: 'clear' }
  | { type: 'view'; view: Partial<ViewState> }
  | { type: 'toggle'; what: 'grid' | 'axes' | 'labels' }
  | { type: 'message'; message: string }
  | { type: 'load'; scene: Scene; view?: ViewState }
  | { type: 'saved' }

/* ───────────────────── سازنده ───────────────────── */

export function initialState(scene: Scene, message = 'آماده'): EditorState {
  return {
    scene,
    tool: 'move',
    picks: [],
    selected: null,
    past: [],
    future: [],
    view: DEFAULT_VIEW,
    grid: true,
    axes: true,
    labels: true,
    message,
    dirty: false,
  }
}

/* ───────────────────── کمکی‌ها ───────────────────── */

function snapshot(s: EditorState): Snapshot {
  return { scene: s.scene, selected: s.selected, message: s.message }
}

function pushHistory(s: EditorState, snap: Snapshot): Pick<EditorState, 'past' | 'future'> {
  return { past: [...s.past, snap].slice(-HISTORY_LIMIT), future: [] }
}

/**
 * آیا این تغییر باید در تاریخچه ثبت شود؟
 *
 * کشیدن نقطه ده‌ها تغییر پشت‌سرهم می‌دهد؛ اگر هر کدام یک قدم شود،
 * واگرد بی‌فایده می‌شود. پس تغییرهای ساختاری (شمار اشیا یا اسلایدرها)
 * همیشه ثبت می‌شوند و تغییرهای صرفاً مکانی با پرچم coalesce ادغام.
 */
export function isStructural(a: Scene, b: Scene): boolean {
  if (a.entities.length !== b.entities.length) return true
  if (a.sliders !== b.sliders) return true
  for (let i = 0; i < a.entities.length; i++) {
    const x = a.entities[i]
    const y = b.entities[i]
    if (x.id !== y.id || x.point?.kind !== y.point?.kind || x.object?.kind !== y.object?.kind) return true
  }
  return false
}

/* ───────────────────── کاهش‌دهنده ───────────────────── */

export function reduce(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'tool': {
      if (action.tool === state.tool) return { ...state, picks: [], message: 'ابزار دوباره انتخاب شد' }
      return {
        ...state,
        tool: action.tool,
        picks: [],
        selected: null,
        message: '',
      }
    }

    case 'select': {
      return { ...state, selected: action.id, tool: action.id ? state.tool : state.tool }
    }

    case 'click': {
      const r = applyClick({ tool: state.tool, picks: state.picks }, state.scene, action.input)
      const changed = r.scene !== state.scene
      const base: EditorState = {
        ...state,
        scene: r.scene,
        picks: r.state.picks,
        message: r.message || state.message,
        dirty: changed ? true : state.dirty,
      }
      if (changed) {
        const hist = pushHistory(state, snapshot(state))
        return { ...base, ...hist }
      }
      return base
    }

    case 'scene': {
      if (action.scene === state.scene) return { ...state, message: action.message ?? state.message }
      const structural = isStructural(action.scene, state.scene)
      const record = structural || !action.coalesce
      const base: EditorState = {
        ...state,
        scene: action.scene,
        message: action.message ?? state.message,
        dirty: true,
        selected: action.scene.entities.some((e) => e.id === state.selected) ? state.selected : null,
      }
      return record ? { ...base, ...pushHistory(state, snapshot(state)) } : base
    }

    case 'undo': {
      const prev = state.past[state.past.length - 1]
      if (!prev) return { ...state, message: 'چیزی برای واگرد نیست' }
      return {
        ...state,
        scene: prev.scene,
        selected: prev.selected,
        past: state.past.slice(0, -1),
        future: [snapshot(state), ...state.future].slice(0, HISTORY_LIMIT),
        message: 'یک قدم عقب',
        dirty: true,
      }
    }

    case 'redo': {
      const next = state.future[0]
      if (!next) return { ...state, message: 'چیزی برای ازنو نیست' }
      return {
        ...state,
        scene: next.scene,
        selected: next.selected,
        past: [...state.past, snapshot(state)].slice(-HISTORY_LIMIT),
        future: state.future.slice(1),
        message: 'یک قدم جلو',
        dirty: true,
      }
    }

    case 'delete': {
      if (!state.selected) return { ...state, message: 'اول یک شیء را انتخاب کن' }
      const scene: Scene = {
        ...state.scene,
        entities: state.scene.entities.filter((e) => e.id !== state.selected),
      }
      return {
        ...state,
        scene,
        selected: null,
        dirty: true,
        message: 'شیء حذف شد',
        ...pushHistory(state, snapshot(state)),
      }
    }

    case 'clear': {
      const scene: Scene = { entities: [], sliders: {}, version: 1 }
      return {
        ...state,
        scene,
        selected: null,
        picks: [],
        dirty: true,
        message: 'بوم خالی شد',
        ...pushHistory(state, snapshot(state)),
      }
    }

    case 'view': {
      return { ...state, view: { ...state.view, ...action.view } }
    }

    case 'toggle': {
      return { ...state, [action.what]: !state[action.what] } as EditorState
    }

    case 'message': {
      return { ...state, message: action.message }
    }

    case 'load': {
      return {
        ...state,
        scene: action.scene,
        view: action.view ?? DEFAULT_VIEW,
        selected: null,
        picks: [],
        dirty: false,
        message: 'شکل بارگذاری شد',
        ...pushHistory(state, snapshot(state)),
      }
    }

    case 'saved': {
      return { ...state, dirty: false, message: 'ذخیره شد' }
    }
  }
}

/* ───────────────────── پرس‌وجوها ───────────────────── */

/** آیا می‌توان واگرد کرد؟ */
export function canUndo(s: EditorState): boolean {
  return s.past.length > 0
}

/** آیا می‌توان ازنو کرد؟ */
export function canRedo(s: EditorState): boolean {
  return s.future.length > 0
}

/** متن راهنمای نوار پایین بر اساس ابزار و تعداد انتخاب‌ها. */
export function hintFor(s: EditorState, need: number, labels: string[]): string {
  if (s.picks.length === 0) return ''
  if (s.picks.length >= need) return ''
  return `${s.picks.length} از ${need}: ${labels.join('، ')}`
}

/** خلاصهٔ صحنه برای نوار وضعیت. */
export function summarize(scene: Scene): { points: number; objects: number; sliders: number; errors: number } {
  let points = 0
  let objects = 0
  for (const e of scene.entities) {
    if (e.point) points++
    else if (e.object) objects++
  }
  return { points, objects, sliders: Object.keys(scene.sliders).length, errors: 0 }
}

/** ذخیره‌سازی صحنه به JSON، فقط دادهٔ لازم (بدون تابع و چیز غیرقابل‌انتقال). */
export function serializeScene(scene: Scene): string {
  return JSON.stringify({ format: 'kharazmi-geo', version: scene.version, scene }, null, 2)
}

/** خواندن صحنه از JSON، با اعتبارسنجی ساختاری. */
export function deserializeScene(text: string): Scene | null {
  try {
    const data = JSON.parse(text) as { scene?: Scene; entities?: Scene['entities'] }
    const scene = data.scene ?? (data.entities ? ({ entities: data.entities, sliders: {}, version: 1 } as Scene) : null)
    if (!scene || !Array.isArray(scene.entities)) return null
    if (!scene.sliders || typeof scene.sliders !== 'object') return { ...scene, sliders: {} }
    return scene
  } catch {
    return null
  }
}

/**
 * نسخهٔ کمینهٔ صحنه برای «پیش‌نمایش» و اشتراک‌گذاری در URL.
 * عددها به دو رقم گرد می‌شوند تا متن کوتاه بماند.
 */
export function compactScene(scene: Scene): string {
  const round2 = (n: number) => Math.round(n * 100) / 100
  const slim: Scene = {
    version: scene.version,
    sliders: scene.sliders,
    entities: scene.entities.map((e) => ({
      ...e,
      point:
        e.point && e.point.kind === 'free'
          ? { kind: 'free', at: { x: round2(e.point.at.x), y: round2(e.point.at.y) } }
          : e.point,
    })),
  }
  return JSON.stringify(slim)
}
