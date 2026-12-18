'use client'

import { useCallback, useSyncExternalStore } from 'react'
import type { Language } from '@/lib/i18n'

export const LANGUAGE_STORAGE_KEY = 'ui-language'
const LEGACY_LANGUAGE_STORAGE_KEY = 'nlc_language'
const LANGUAGE_CHANGE_EVENT = 'ui-language-change'

export function applyLanguageToDom(lang: Language): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.setAttribute('lang', lang === 'ne' ? 'ne-NP' : 'en-NP')
  root.setAttribute('data-lang', lang)
}

export function getResolvedLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  try {
    const params = new URLSearchParams(window.location.search)
    const urlLang = params.get('lang')
    if (urlLang === 'ne' || urlLang === 'en') return urlLang

    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (saved === 'ne' || saved === 'en') return saved

    const legacy = window.localStorage.getItem(LEGACY_LANGUAGE_STORAGE_KEY)
    if (legacy === 'ne' || legacy === 'en') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, legacy)
      return legacy
    }

    if (typeof navigator !== 'undefined' && navigator.language.startsWith('ne')) {
      return 'ne'
    }
  } catch {
    // Ignore storage or URL errors in restricted modes
  }
  return 'en'
}

function subscribeToLanguage(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {}

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === LANGUAGE_STORAGE_KEY) {
      applyLanguageToDom(getResolvedLanguage())
      onChange()
    }
  }

  window.addEventListener('storage', handleStorage)
  window.addEventListener(LANGUAGE_CHANGE_EVENT, onChange)

  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener(LANGUAGE_CHANGE_EVENT, onChange)
  }
}

export function setAppLanguage(lang: Language): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang)
    applyLanguageToDom(lang)
    const url = new URL(window.location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang')
      window.history.replaceState({}, '', url.toString())
    }
    window.dispatchEvent(new CustomEvent(LANGUAGE_CHANGE_EVENT, { detail: { lang } }))
  } catch {
    applyLanguageToDom(lang)
  }
}

export function useLanguage() {
  const language = useSyncExternalStore<Language>(
    subscribeToLanguage,
    getResolvedLanguage,
    () => 'en'
  )

  const setLanguage = useCallback((nextLang: Language) => {
    setAppLanguage(nextLang)
  }, [])

  return {
    language,
    setLanguage,
    isNe: language === 'ne',
  }
}
