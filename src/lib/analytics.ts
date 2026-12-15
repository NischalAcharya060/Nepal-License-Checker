'use client'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export type AnalyticsEventName =
  | 'license_check_started'
  | 'license_check_completed'
  | 'license_check_failed'
  | 'tutorial_viewed'

export type AnalyticsEventParams = Record<string, string | number | boolean>

/**
 * Dispatches a GA4 custom event via the already-installed Google Tag (`gtag`).
 * Never include PII (such as license numbers or holder names) in `params`.
 */
export function trackEvent(
  eventName: AnalyticsEventName,
  params?: AnalyticsEventParams
): void {
  if (typeof window === 'undefined') return

  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params ?? {})
      return
    }

    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(['event', eventName, params ?? {}])
    }
  } catch {
    // Ignore analytics errors so user flows are never interrupted
  }
}
