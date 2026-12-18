'use client'

import { useCallback, useSyncExternalStore } from 'react'

export type ThemeMode = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'ui-theme'
const THEME_CHANGE_EVENT = 'nlc-theme-change'

function getDefaultTheme(): ThemeMode {
  return 'dark'
}

export function getResolvedTheme(): ThemeMode {
  if (typeof document === 'undefined') return getDefaultTheme()
  const attr = document.documentElement.getAttribute('data-theme')
  if (attr === 'dark' || attr === 'light') return attr
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return getDefaultTheme()
}

function subscribeToTheme(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {}

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      let next: ThemeMode = getDefaultTheme()
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
        if (saved === 'light' || saved === 'dark') next = saved
      } catch {
        // Ignore storage errors
      }
      applyThemeToDom(next)
      onChange()
    }
  }

  window.addEventListener(THEME_CHANGE_EVENT, onChange)
  window.addEventListener('storage', handleStorage)

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange)
    window.removeEventListener('storage', handleStorage)
  }
}

export function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  root.classList.toggle('dark', theme === 'dark')
}

export function persistAndApplyTheme(theme: ThemeMode): void {
  applyThemeToDom(theme)
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { theme } }))
}

interface ViewTransitionLike {
  ready: Promise<void>
  finished: Promise<void>
}

export function switchThemeWithRipple(
  nextTheme: ThemeMode,
  originElement?: HTMLElement | null,
  clickEvent?: { clientX?: number; clientY?: number }
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const docWithVT = document as Document & {
    startViewTransition?: (updateCallback: () => void) => ViewTransitionLike
  }

  if (prefersReducedMotion || typeof docWithVT.startViewTransition !== 'function') {
    persistAndApplyTheme(nextTheme)
    return
  }

  let x = window.innerWidth / 2
  let y = 24

  if (
    clickEvent &&
    typeof clickEvent.clientX === 'number' &&
    typeof clickEvent.clientY === 'number' &&
    (clickEvent.clientX !== 0 || clickEvent.clientY !== 0)
  ) {
    x = clickEvent.clientX
    y = clickEvent.clientY
  } else if (originElement) {
    const rect = originElement.getBoundingClientRect()
    x = rect.left + rect.width / 2
    y = rect.top + rect.height / 2
  }

  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  const root = document.documentElement
  root.style.setProperty('--theme-vt-x', `${x}px`)
  root.style.setProperty('--theme-vt-y', `${y}px`)
  root.style.setProperty('--theme-vt-r', `${Math.ceil(maxRadius)}px`)
  root.classList.add('theme-transitioning')

  const transition = docWithVT.startViewTransition(() => {
    persistAndApplyTheme(nextTheme)
  })

  transition.finished
    .catch(() => {
      // Ignore abort errors on rapid repeated clicks
    })
    .finally(() => {
      root.classList.remove('theme-transitioning')
    })
}

export function useTheme() {
  const theme = useSyncExternalStore<ThemeMode>(
    subscribeToTheme,
    getResolvedTheme,
    () => 'dark'
  )

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    persistAndApplyTheme(nextTheme)
  }, [])

  const toggleTheme = useCallback(
    (originElement?: HTMLElement | null, clickEvent?: { clientX?: number; clientY?: number }) => {
      const next: ThemeMode = getResolvedTheme() === 'dark' ? 'light' : 'dark'
      switchThemeWithRipple(next, originElement, clickEvent)
    },
    []
  )

  return { theme, setTheme, toggleTheme }
}
