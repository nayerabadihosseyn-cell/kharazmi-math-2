import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { AnswerRecord } from './types'
import * as db from './lib/store'

/**
 * Store آفلاین (localStorage) + پل اختیاری Supabase.
 * همهٔ داده‌های خصوصی در همین دستگاه می‌مانند مگر اتصال پشتیبان فعال شود.
 */

export type Role = 'بازدیدکننده' | 'دانش‌آموز' | 'معلم' | 'مسئول مدرسه' | 'والد' | 'ناظر محتوا' | 'مدیر' | 'مدیر اصلی'

export type Profile = {
  id: string
  name: string
  alias: string
  role: Role
  publicProfile: boolean
  grade: string
  school: string
  region: string
  xp: number
  streak: number
  lastActive: string
  createdAt: number
  avatar: string
}

export type Note = {
  id: string
  topicId?: string
  title: string
  body: string
  tags: string[]
  updatedAt: number
  pinned: boolean
}

export type AppState = {
  version: number
  profile: Profile
  answers: AnswerRecord[]
  notes: Note[]
  bookmarks: { id: string; label: string; href: string; at: number }[]
  completedTopics: string[]
  savedQuestions: string[]
  studySessions: { id: string; startedAt: number; minutes: number; topicId?: string }[]
  settings: {
    theme: 'light' | 'dark'
    reducedMotion: boolean
    soundOn: boolean
    dailyGoalMinutes: number
    showPublicProfile: boolean
  }
  notifications: { id: string; title: string; body: string; at: number; read: boolean; kind: 'اطلاعیه' | 'یادآور' | 'سیستم' }[]
  achievements: string[]
  teams: { id: string; name: string; members: string[]; topicId?: string }[]
}

const STORAGE_KEY = 'riazi-yar-nohom:v1'

export const emptyState: AppState = {
  version: 1,
  profile: {
    id: 'local-demo-user',
    name: 'کاربر مهمان',
    alias: 'ستارهٔ ریاضی',
    role: 'دانش‌آموز',
    publicProfile: false,
    grade: 'نهم',
    school: 'مدرسهٔ نمونه',
    region: 'تهران',
    xp: 0,
    streak: 0,
    lastActive: new Date().toISOString().slice(0, 10),
    createdAt: Date.now(),
    avatar: '🦉',
  },
  answers: [],
  notes: [],
  bookmarks: [],
  completedTopics: [],
  savedQuestions: [],
  studySessions: [],
  settings: { theme: 'light', reducedMotion: false, soundOn: false, dailyGoalMinutes: 20, showPublicProfile: false },
  notifications: [
    {
      id: 'n-welcome',
      title: 'به ریاضی‌یار نهم خوش آمدی',
      body: 'از «آزمون تشخیصی» شروع کن تا نقطهٔ قوت و ضعفت مشخص شود.',
      at: Date.now(),
      read: false,
      kind: 'سیستم',
    },
  ],
  achievements: [],
  teams: [],
}

type Ctx = {
  state: AppState
  setState: (updater: (s: AppState) => AppState) => void
  addAnswer: (r: Omit<AnswerRecord, 'at'>) => void
  addXp: (n: number) => void
  addNote: (n: Omit<Note, 'id' | 'updatedAt'>) => void
  updateNote: (id: string, patch: Partial<Note>) => void
  removeNote: (id: string) => void
  toggleBookmark: (b: { label: string; href: string }) => void
  toggleSavedQuestion: (id: string) => void
  completeTopic: (id: string) => void
  pushNotification: (n: Omit<AppState['notifications'][number], 'id' | 'at' | 'read'>) => void
  markAllRead: () => void
  reset: () => void
  importState: (json: string) => boolean
  exportState: () => string
}

const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setRaw] = useState<AppState>(() => db.load(STORAGE_KEY, emptyState))

  useEffect(() => {
    db.save(STORAGE_KEY, state)
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.settings.theme
    document.documentElement.dataset.reducedMotion = String(state.settings.reducedMotion)
  }, [state.settings.theme, state.settings.reducedMotion])

  const setState = (updater: (s: AppState) => AppState) => setRaw((s) => updater(s))

  const value = useMemo<Ctx>(() => {
    return {
      state,
      setState,
      addAnswer: (r) =>
        setRaw((s) => ({
          ...s,
          answers: [...s.answers, { ...r, at: Date.now() }],
          profile: { ...s.profile, lastActive: new Date().toISOString().slice(0, 10) },
        })),
      addXp: (n) => setRaw((s) => ({ ...s, profile: { ...s.profile, xp: s.profile.xp + n } })),
      addNote: (n) =>
        setRaw((s) => ({
          ...s,
          notes: [{ ...n, id: `note-${Date.now()}`, updatedAt: Date.now() }, ...s.notes],
        })),
      updateNote: (id, patch) =>
        setRaw((s) => ({
          ...s,
          notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
        })),
      removeNote: (id) => setRaw((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) })),
      toggleBookmark: (b) =>
        setRaw((s) => {
          const exists = s.bookmarks.find((x) => x.href === b.href)
          return exists
            ? { ...s, bookmarks: s.bookmarks.filter((x) => x.href !== b.href) }
            : { ...s, bookmarks: [{ ...b, id: `bm-${Date.now()}`, at: Date.now() }, ...s.bookmarks] }
        }),
      toggleSavedQuestion: (id) =>
        setRaw((s) => ({
          ...s,
          savedQuestions: s.savedQuestions.includes(id) ? s.savedQuestions.filter((x) => x !== id) : [...s.savedQuestions, id],
        })),
      completeTopic: (id) =>
        setRaw((s) =>
          s.completedTopics.includes(id)
            ? s
            : { ...s, completedTopics: [...s.completedTopics, id], profile: { ...s.profile, xp: s.profile.xp + 40 } },
        ),
      pushNotification: (n) =>
        setRaw((s) => ({
          ...s,
          notifications: [{ ...n, id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), read: false }, ...s.notifications],
        })),
      markAllRead: () => setRaw((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      reset: () => setRaw({ ...emptyState, profile: { ...emptyState.profile, createdAt: Date.now() } }),
      importState: (json) => {
        try {
          const parsed = JSON.parse(json) as AppState
          if (!parsed || typeof parsed !== 'object' || !parsed.profile) return false
          setRaw({ ...emptyState, ...parsed })
          return true
        } catch {
          return false
        }
      },
      exportState: () => JSON.stringify(state, null, 2),
    }
  }, [state])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
