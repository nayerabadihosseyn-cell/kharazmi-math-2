import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Theme = 'light' | 'dark'
export type Motion = 'full' | 'reduced'

type Ctx = {
  theme: Theme
  motion: Motion
  toggleTheme: () => void
  setTheme: (t: Theme) => void
  setMotion: (m: Motion) => void
}

const KEY = 'ryn:prefs:v1'
const ThemeCtx = createContext<Ctx | null>(null)

function readPrefs(): { theme: Theme; motion: Motion } {
  const fallback: { theme: Theme; motion: Motion } = {
    theme:
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    motion: 'full',
  }
  try {
    if (typeof localStorage === 'undefined') return fallback
    const raw = localStorage.getItem(KEY)
    if (!raw) return fallback
    const p = JSON.parse(raw) as Partial<{ theme: Theme; motion: Motion }>
    return {
      theme: p.theme === 'dark' ? 'dark' : p.theme === 'light' ? 'light' : fallback.theme,
      motion: p.motion === 'reduced' ? 'reduced' : 'full',
    }
  } catch {
    return fallback
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(readPrefs)

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.documentElement.dataset.motion = state.motion
    document.documentElement.style.colorScheme = state.theme
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* حافظه پر است — بی‌صدا رد شو */
    }
  }, [state])

  const value = useMemo<Ctx>(
    () => ({
      theme: state.theme,
      motion: state.motion,
      toggleTheme: () => setState((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setMotion: (motion) => setState((s) => ({ ...s, motion })),
    }),
    [state],
  )

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
}

export function useTheme(): Ctx {
  const c = useContext(ThemeCtx)
  if (!c) throw new Error('useTheme باید داخل ThemeProvider استفاده شود')
  return c
}
