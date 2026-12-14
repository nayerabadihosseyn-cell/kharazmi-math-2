/**
 * ───────────────────────── دفترچهٔ نکته — T-105 ─────────────────────────
 * نکته‌ها فقط روی همین دستگاه در localStorage می‌مانند.
 * ذخیره در «فایل» نیست؛ در حافظهٔ مرورگر است و با پاک‌کردن دادهٔ مرورگر
 * از بین می‌رود — این را در رابط کاربر صریح می‌گوییم.
 * ────────────────────────────────────────────────────────────────────────
 */

const KEY = 'ryn:notes:v1'

export type Note = {
  id: string
  title: string
  body: string
  /** برچسب‌های آزاد؛ با # شروع نمی‌شوند */
  tags: string[]
  /** مبحث مرتبط، یا null */
  topic: string | null
  favorite: boolean
  createdAt: number
  updatedAt: number
}

export type NotesState = { notes: Note[] }

const EMPTY: NotesState = { notes: [] }

function isNote(v: unknown): v is Note {
  if (!v || typeof v !== 'object') return false
  const n = v as Record<string, unknown>
  return (
    typeof n.id === 'string' &&
    typeof n.title === 'string' &&
    typeof n.body === 'string' &&
    Array.isArray(n.tags) &&
    n.tags.every((t) => typeof t === 'string') &&
    (n.topic === null || typeof n.topic === 'string') &&
    typeof n.favorite === 'boolean' &&
    typeof n.createdAt === 'number' &&
    typeof n.updatedAt === 'number'
  )
}

export function readNotes(): NotesState {
  try {
    if (typeof localStorage === 'undefined') return EMPTY
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return EMPTY
    const list = (parsed as { notes?: unknown }).notes
    if (!Array.isArray(list)) return EMPTY
    return { notes: list.filter(isNote) }
  } catch {
    return EMPTY
  }
}

type Listener = () => void
const listeners = new Set<Listener>()
let cache: NotesState = readNotes()

export function getNotes(): NotesState {
  return cache
}

/** آخرین پیام خطای ذخیره‌سازی؛ null یعنی سالم. */
let lastError: string | null = null

export function getStorageError(): string | null {
  return lastError
}

/** true یعنی روی دیسک نوشته شد؛ false یعنی فقط در حافظهٔ صفحه ماند. */
function commit(next: NotesState): boolean {
  cache = next
  let ok = true
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
    lastError = null
  } catch {
    ok = false
    lastError =
      'حافظهٔ مرورگر پر است یا اجازهٔ نوشتن ندارد. تغییرها فقط تا بستن صفحه می‌مانند — از فایل پشتیبان استفاده کن.'
  }
  listeners.forEach((l) => l())
  return ok
}

/** همگام‌سازی بین زبانه‌های باز؛ تا دو زبانه روی هم ننویسند. */
export function attachStorageSync(): () => void {
  if (typeof window === 'undefined') return () => {}
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    cache = readNotes()
    listeners.forEach((l) => l())
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

export function subscribeNotes(l: Listener) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/* ───────────────────────── عملیات ───────────────────────── */

export function createNote(): Note {
  const now = Date.now()
  const note: Note = {
    id: `n-${now}-${Math.floor(Math.random() * 1000)}`,
    title: '',
    body: '',
    tags: [],
    topic: null,
    favorite: false,
    createdAt: now,
    updatedAt: now,
  }
  commit({ notes: [note, ...cache.notes] })
  return note
}

export function saveNote(
  id: string,
  patch: Partial<Pick<Note, 'title' | 'body' | 'tags' | 'topic' | 'favorite'>>,
): boolean {
  return commit({
    notes: cache.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
  })
}

export function deleteNote(id: string) {
  commit({ notes: cache.notes.filter((n) => n.id !== id) })
}

export function toggleFavorite(id: string) {
  const n = cache.notes.find((x) => x.id === id)
  if (!n) return
  saveNote(id, { favorite: !n.favorite })
}

/* ───────────────────────── جست‌وجو ───────────────────────── */

/** ارقام فارسی/عربی را برای جست‌وجو یکسان می‌کند. */
function normalize(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[ىي]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ') // نیم‌فاصله
    .toLowerCase()
    .trim()
}

export type SortMode = 'updated' | 'created' | 'title'

export function searchNotes(
  notes: Note[],
  opts: { query?: string; tag?: string | null; onlyFav?: boolean; sort?: SortMode } = {},
): Note[] {
  const q = normalize(opts.query ?? '')
  const words = q ? q.split(/\s+/).filter(Boolean) : []

  let out = notes.filter((n) => {
    if (opts.onlyFav && !n.favorite) return false
    if (opts.tag && !n.tags.includes(opts.tag)) return false
    if (words.length === 0) return true
    const hay = normalize([n.title, n.body, n.tags.join(' ')].join(' '))
    return words.every((w) => hay.includes(w))
  })

  switch (opts.sort ?? 'updated') {
    case 'created':
      out = [...out].sort((a, b) => b.createdAt - a.createdAt)
      break
    case 'title':
      out = [...out].sort((a, b) => a.title.localeCompare(b.title, 'fa'))
      break
    default:
      out = [...out].sort((a, b) => b.updatedAt - a.updatedAt)
  }
  return out
}

export function allTags(notes: Note[]): { tag: string; count: number }[] {
  const m = new Map<string, number>()
  for (const n of notes) for (const t of n.tags) m.set(t, (m.get(t) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count }))
}

/** برچسب‌ها را از رشتهٔ ورودی («کسر، رادیکال  مجموعه») می‌سازد. */
export function parseTags(input: string): string[] {
  return [
    ...new Set(
      input
        .split(/[,،\s]+/)
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 8),
    ),
  ]
}

/** صدور همهٔ نکته‌ها به‌صورت JSON — برای پشتیبان‌گیری دستی. */
export function exportNotes(): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), notes: cache.notes }, null, 2)
}

export function importNotes(json: string): { added: number; error?: string } {
  try {
    const parsed = JSON.parse(json) as unknown
    const list = (parsed as { notes?: unknown }).notes
    if (!Array.isArray(list)) return { added: 0, error: 'فایل معتبر نیست: کلید notes پیدا نشد.' }
    const incoming = list.filter(isNote)
    if (incoming.length === 0) return { added: 0, error: 'هیچ نکتهٔ معتبری در فایل نبود.' }
    const existing = new Set(cache.notes.map((n) => n.id))
    const fresh = incoming.filter((n) => !existing.has(n.id))
    commit({ notes: [...fresh, ...cache.notes] })
    return { added: fresh.length }
  } catch {
    return { added: 0, error: 'فایل JSON خوانده نشد. مطمئن شوید خروجی همین دفترچه است.' }
  }
}
