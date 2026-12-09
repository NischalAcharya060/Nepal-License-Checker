export type LogoThemePreference = 'auto' | 'light' | 'dark'

export const LOGO_THEME_STORAGE_KEY = 'ui-logo-theme'
export const LOGO_THEME_EVENT = 'ui-logo-theme-change'

export function readLogoThemePreference(): LogoThemePreference {
  if (typeof window === 'undefined') return 'auto'
  try {
    const saved = window.localStorage.getItem(LOGO_THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'auto') {
      return saved
    }
  } catch {
    // Ignore storage errors
  }
  return 'auto'
}

export function readDocumentTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light'
  const attr = document.documentElement.getAttribute('data-theme')
  if (attr === 'dark' || attr === 'light') return attr
  if (document.documentElement.classList.contains('dark')) return 'dark'
  return 'light'
}

export function resolveEffectiveLogoTheme(
  preference: LogoThemePreference,
  uiTheme: 'light' | 'dark' = readDocumentTheme()
): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') {
    return preference
  }
  return uiTheme
}

export function applyLogoThemePreference(preference: LogoThemePreference): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  try {
    if (preference === 'auto') {
      window.localStorage.removeItem(LOGO_THEME_STORAGE_KEY)
    } else {
      window.localStorage.setItem(LOGO_THEME_STORAGE_KEY, preference)
    }
  } catch {
    // Ignore storage errors
  }

  document.documentElement.setAttribute('data-logo-theme', preference)

  const effective = resolveEffectiveLogoTheme(preference)
  const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (manifestLink) {
    manifestLink.setAttribute(
      'href',
      effective === 'dark' ? '/site-dark.webmanifest' : '/site.webmanifest'
    )
  }

  window.dispatchEvent(new CustomEvent(LOGO_THEME_EVENT, { detail: { preference, effective } }))
}

export function getLogoAssetSrc(
  preference: LogoThemePreference,
  size: '192' | '512' = '192'
): string {
  if (preference === 'light') {
    return size === '512' ? '/maskable-icon-512x512.png' : '/maskable-icon-192x192.png'
  }
  if (preference === 'dark') {
    return size === '512' ? '/maskable-icon-dark-512x512.png' : '/maskable-icon-dark-192x192.png'
  }
  return '/License-Checker-Nepal-logo.png'
}
