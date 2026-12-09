'use client'

import { useSyncExternalStore } from 'react'
import Image from 'next/image'
import {
  LOGO_THEME_EVENT,
  getLogoAssetSrc,
  readLogoThemePreference,
  type LogoThemePreference,
} from '@/lib/logoTheme'

interface BrandLogoProps {
  alt?: string
  width?: number
  height?: number
  className?: string
  priority?: boolean
  sizeVariant?: '192' | '512'
}

function subscribeToLogoTheme(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === 'ui-logo-theme') {
      onChange()
    }
  }
  window.addEventListener(LOGO_THEME_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(LOGO_THEME_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

export default function BrandLogo({
  alt = 'Nepal License Checker Logo',
  width = 48,
  height = 48,
  className = '',
  priority = false,
  sizeVariant = '192',
}: BrandLogoProps) {
  const preference = useSyncExternalStore<LogoThemePreference>(
    subscribeToLogoTheme,
    readLogoThemePreference,
    () => 'auto'
  )

  const src = getLogoAssetSrc(preference, sizeVariant)
  const isBadge = preference === 'light' || preference === 'dark'

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      className={`${className} ${isBadge ? 'object-cover' : ''}`.trim()}
    />
  )
}
