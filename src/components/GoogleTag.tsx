'use client'

import { usePathname } from 'next/navigation'

const GTM_ID = (process.env.NEXT_PUBLIC_GTM_ID ?? 'GTM-W5CN6XTJ').trim()

// Only tag high-value public pages; exclude auth, private dashboards, utility, legal, admin, and maintenance routes.
const TRACKED_PUBLIC_PATHS = new Set([
  '/',
  '/apply',
  '/updates',
  '/tutorial',
  '/developer',
  '/developer/docs',
  '/feedback',
])

export function isPublicAnalyticsPath(pathname: string | null): boolean {
  if (!pathname) return false
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  return TRACKED_PUBLIC_PATHS.has(normalized)
}

export default function GoogleTag() {
  const pathname = usePathname()

  if (!GTM_ID || !isPublicAnalyticsPath(pathname)) {
    return null
  }

  return (
    <>
      <script
        async
        src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`}
      />
      <script
        id="google-tag-init"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());`,
        }}
      />
    </>
  )
}
