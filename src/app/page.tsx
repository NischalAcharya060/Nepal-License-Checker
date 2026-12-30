'use client'

import { useState, useCallback, useEffect } from 'react'
import toast from 'react-hot-toast'
import Navbar from '@/components/Navbar'
import HeroHeader from '@/components/HeroHeader'
import LicenseForm from '@/components/LicenseForm'
import LicenseResult from '@/components/LicenseResult'
import EducationalSection from '@/components/EducationalSection'
import HowToSection from '@/components/HowToSection'
import FaqSection from '@/components/FaqSection'
import TestimonialSection from '@/components/TestimonialSection'
import TestimonialModal from '@/components/TestimonialModal'
import Footer from '@/components/Footer'
import SampleModal from '@/components/SampleModal'
import OfficesModal from '@/components/OfficesModal'
import SmsModal from '@/components/SmsModal'
import FeedbackModal from '@/components/FeedbackModal'
import ScrollProgressButton from '@/components/ScrollProgressButton'
import OfflineBanner from '@/components/OfflineBanner'
import PwaInstallPopup from '@/components/PwaInstallPopup'
import NpmModal from '@/components/NpmModal'
import SponsorModal from '@/components/SponsorModal'
import AnnouncementModal, { type AnnouncementModalData } from '@/components/AnnouncementModal'
import { translations } from '@/lib/i18n'
import { applyLanguageToDom, useLanguage } from '@/lib/language'
import { trackEvent } from '@/lib/analytics'

export type LicenseData = {
  license_number: string
  holder_name: string
  office: string
  category: string
  createdAt: Date | string | number
  updatedAt: Date | string | number
}

export type SearchState = 'idle' | 'loading' | 'found' | 'not_found' | 'error'

/** Reads `?view=` once, for PWA app shortcuts that deep-link into a modal. */
function readViewParam() {
  if (typeof window === 'undefined') return ''
  try {
    return new URLSearchParams(window.location.search).get('view') || ''
  } catch {
    return ''
  }
}

export default function Home() {
  const [searchState, setSearchState] = useState<SearchState>('idle')
  const [result, setResult] = useState<LicenseData | null>(null)
  const [lastSearched, setLastSearched] = useState<string>('')
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)
  const [nextScraperRun, setNextScraperRun] = useState<string | null>(null)
  const [indexedRecords, setIndexedRecords] = useState<number | null>(null)
  const [viewCount, setViewCount] = useState<number | null>(null)
  const [degradedNotice, setDegradedNotice] = useState<{ isDegraded: boolean; message?: string } | null>(null)
  const [announcementNotice, setAnnouncementNotice] = useState<AnnouncementModalData | null>(null)
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false)
  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false)
  // Modal deep-links from PWA shortcuts (/?view=offices|sms).
  const [isOfficesModalOpen, setIsOfficesModalOpen] = useState(() => readViewParam() === 'offices')
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(() => readViewParam() === 'sms')
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(() => readViewParam() === 'feedback')
  const [isTestimonialModalOpen, setIsTestimonialModalOpen] = useState(() => readViewParam() === 'testimonial')
  const [testimonialRefreshKey, setTestimonialRefreshKey] = useState(0)
  const [isNpmModalOpen, setIsNpmModalOpen] = useState(() => readViewParam() === 'npm')
  const [isSponsorModalOpen, setIsSponsorModalOpen] = useState(() => {
    const v = readViewParam()
    return v === 'sponsor' || v === 'support' || v === 'donate'
  })
  const { language, setLanguage } = useLanguage()
  const [externalNumber] = useState<string>(() => {
    if (typeof window === 'undefined') return ''
    try {
      const params = new URLSearchParams(window.location.search)
      return params.get('number') || ''
    } catch {
      return ''
    }
  })
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.sessionStorage.getItem('nepal_license_lockout_until')
        if (stored) {
          const parsed = parseInt(stored, 10)
          if (!isNaN(parsed) && parsed > Date.now()) {
            setLockoutUntil(parsed)
          }
        }
      } catch {
        // Ignore
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  // Clean up shortcut-only params so a refresh does not reopen a modal.
  useEffect(() => {
    try {
      const url = new URL(window.location.href)
      if (!url.searchParams.has('view') && !url.searchParams.has('source')) return
      url.searchParams.delete('view')
      url.searchParams.delete('source')
      window.history.replaceState({}, '', url.toString())
    } catch {
      // Ignore
    }
  }, [])

  const copy = translations[language]

  useEffect(() => {
    applyLanguageToDom(language)
  }, [language])

  useEffect(() => {
    let cancelled = false

    const hasMaintBypass =
      typeof document !== 'undefined' &&
      /(?:^|;\s*)nlc_maint_bypass=1(?:;|$)/.test(document.cookie)

    if (process.env.NEXT_PUBLIC_MAINTENANCE === '1' && !hasMaintBypass) {
      window.location.replace('/maintenance')
      return
    }

    const loadMetaAndViews = async () => {
      try {
        const VIEW_TTL_MS = 12 * 60 * 60 * 1000 // Count at most once per 12 hours per browser
        let hasCounted = false
        try {
          const countedAtRaw = window.localStorage.getItem('nlc_view_counted_at')
          const countedAt = countedAtRaw ? Number(countedAtRaw) : 0
          if (countedAt && Date.now() - countedAt < VIEW_TTL_MS) {
            hasCounted = true
          } else if (window.sessionStorage.getItem('nepal_license_view_counted') === '1') {
            hasCounted = true
          }
        } catch {
          hasCounted =
            typeof window !== 'undefined' &&
            window.sessionStorage.getItem('nepal_license_view_counted') === '1'
        }

        const isPrerender =
          typeof document !== 'undefined' &&
          (document as Document & { prerendering?: boolean }).prerendering === true
        const isLikelyBot =
          typeof navigator !== 'undefined' &&
          (navigator.webdriver || /bot|crawl|spider|slurp|headless/i.test(navigator.userAgent))

        const META_CACHE_KEY = 'nlc_meta_cache_v1'
        const META_CACHE_TTL_MS = 5 * 60 * 1000 // Reuse cached /api/meta for 5 min to cut CDN requests

        let metaUrl = '/api/meta'
        let metaInit: RequestInit | undefined
        let bypassMetaCache = false
        try {
          const updatedAtRaw = window.localStorage.getItem('nlc_meta_updated_at')
          const updatedAt = updatedAtRaw ? Number(updatedAtRaw) : 0
          if (updatedAt && Date.now() - updatedAt < META_CACHE_TTL_MS) {
            metaUrl = `/api/meta?_t=${updatedAt}`
            metaInit = { cache: 'no-store' }
            bypassMetaCache = true
          }
        } catch {
          // Ignore storage errors
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let cachedMetaPayload: any = null
        if (!bypassMetaCache) {
          try {
            const raw = window.localStorage.getItem(META_CACHE_KEY)
            if (raw) {
              const parsed = JSON.parse(raw)
              if (parsed?.ts && Date.now() - parsed.ts < META_CACHE_TTL_MS && parsed?.data) {
                cachedMetaPayload = { data: parsed.data }
              }
            }
          } catch {
            // Ignore storage errors
          }
        }

        // `/api/meta` already returns `totalViews`, so only call `POST /api/views` once per 12h per human browser.
        const [metaRes, viewRes] = await Promise.all([
          cachedMetaPayload ? Promise.resolve(null) : fetch(metaUrl, metaInit).catch(() => null),
          !hasCounted && !isLikelyBot && !isPrerender
            ? fetch('/api/views', { method: 'POST', cache: 'no-store' }).catch(() => null)
            : Promise.resolve(null),
        ])

        if (cancelled) return

        const metaPayload =
          cachedMetaPayload ||
          (metaRes && metaRes.ok ? await metaRes.json().catch(() => null) : null)

        if (metaPayload && !cachedMetaPayload && metaPayload?.data) {
          try {
            window.localStorage.setItem(
              META_CACHE_KEY,
              JSON.stringify({ ts: Date.now(), data: metaPayload.data })
            )
          } catch {
            // Ignore quota errors
          }
        }

        if (metaPayload) {
          if (!cancelled && metaPayload?.data) {
            if (metaPayload.data.systemMode?.mode === 'maintenance' && !hasMaintBypass) {
              window.location.replace('/maintenance')
              return
            }
            setLastUpdatedAt(metaPayload.data.lastUpdated ?? null)
            setNextScraperRun(
              metaPayload.data.nextScheduledRun ||
                metaPayload.data.scraper?.nextRun?.iso ||
                null
            )
            setIndexedRecords(
              typeof metaPayload.data.totalRecords === 'number'
                ? metaPayload.data.totalRecords
                : null
            )
            if (typeof metaPayload.data.totalViews === 'number') {
              setViewCount(metaPayload.data.totalViews)
            }
            if (metaPayload.data.systemMode?.mode === 'degraded') {
              setDegradedNotice({
                isDegraded: true,
                message: metaPayload.data.systemMode.message || undefined,
              })
            } else {
              setDegradedNotice(null)
            }

            const announcement = metaPayload.data.systemMode?.announcement
            if (announcement?.enabled && (announcement.messageEn || announcement.messageNe)) {
              const level: 'normal' | 'medium' | 'high' =
                announcement.level === 'medium' || announcement.level === 'high'
                  ? announcement.level
                  : 'normal'
              const data: AnnouncementModalData = {
                level,
                titleEn: announcement.titleEn || '',
                messageEn: announcement.messageEn || '',
                titleNe: announcement.titleNe || '',
                messageNe: announcement.messageNe || '',
              }
              setAnnouncementNotice(data)
              const noticeKey = `${level}|${data.titleEn}|${data.messageEn}|${data.titleNe}|${data.messageNe}`
              try {
                const dismissedKey = window.localStorage.getItem('nlc_dismissed_announcement_v2')
                setIsAnnouncementOpen(dismissedKey !== noticeKey)
              } catch {
                setIsAnnouncementOpen(true)
              }
            } else {
              setAnnouncementNotice(null)
              setIsAnnouncementOpen(false)
            }
          }
        }

        if (viewRes && viewRes.ok) {
          const viewPayload = await viewRes.json()
          if (!cancelled && typeof viewPayload?.data?.views === 'number') {
            if (!hasCounted && typeof window !== 'undefined') {
              try {
                window.localStorage.setItem('nlc_view_counted_at', String(Date.now()))
              } catch {
                // Ignore storage errors
              }
              try {
                window.sessionStorage.setItem('nepal_license_view_counted', '1')
              } catch {
                // Ignore storage errors
              }
            }
            setViewCount(viewPayload.data.views)
          }
        }
      } catch {
        if (!cancelled) {
          setLastUpdatedAt(null)
          setNextScraperRun(null)
          setIndexedRecords(null)
        }
      }
    }

    loadMetaAndViews()
    return () => {
      cancelled = true
    }
  }, [])

  const dateLocale = language === 'ne' ? 'ne-NP' : 'en-NP'

  const lastUpdatedDisplay = lastUpdatedAt
    ? new Date(lastUpdatedAt).toLocaleString(dateLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : copy.home.lastUpdatedFallback

  const checkLicense = useCallback(
    async (licenseNumber: string, source: 'manual' | 'scanner' = 'manual') => {
      const now = Date.now()

      // If currently locked out, prevent searching
      if (lockoutUntil && now < lockoutUntil) {
        return
      }

      // Client-side spam guard: prevents spamming searches even when Vercel Edge CDN caches duplicate queries
      try {
        const rawHistory = window.sessionStorage.getItem('nepal_license_client_searches')
        const history: number[] = rawHistory ? JSON.parse(rawHistory) : []
        const activeHistory = history.filter((ts) => now - ts < 60000)
        activeHistory.push(now)

        if (activeHistory.length > 15) {
          const lockoutDurationMs = 5 * 60 * 1000 // 5 minutes penalty
          const until = now + lockoutDurationMs
          setLockoutUntil(until)
          window.sessionStorage.setItem('nepal_license_lockout_until', String(until))
          window.sessionStorage.removeItem('nepal_license_client_searches')

          const rateMsg = copy.home.toasts.rateLimit
          toast.error(rateMsg, { duration: 6000 })
          setSearchState('error')
          trackEvent('license_check_failed', {
            source,
            reason: 'client_rate_limit',
            language,
          })
          return
        }

        window.sessionStorage.setItem('nepal_license_client_searches', JSON.stringify(activeHistory))
      } catch {
        // Ignore storage errors
      }

      setSearchState('loading')
      setResult(null)
      setLastSearched(licenseNumber)
      trackEvent('license_check_started', {
        source,
        language,
      })

      // Update URL search param for shareability without refresh
      try {
        const url = new URL(window.location.href)
        url.searchParams.set('number', licenseNumber)
        window.history.replaceState({}, '', url.toString())
      } catch {
        // Ignore
      }

      try {
        const sourceQuery = source === 'scanner' ? '&source=scanner' : ''
        const response = await fetch(`/api/license?number=${encodeURIComponent(licenseNumber)}${sourceQuery}`)
        const data = await response.json()

        if (response.status === 429) {
          const retryAfterSec = typeof data?.retryAfter === 'number' ? data.retryAfter : 300
          const until = Date.now() + retryAfterSec * 1000
          setLockoutUntil(until)
          try {
            window.sessionStorage.setItem('nepal_license_lockout_until', String(until))
          } catch {
            // Ignore
          }
          const rateMsg = data?.error || copy.home.toasts.rateLimit
          toast.error(rateMsg, { duration: 6000 })
          setSearchState('error')
          trackEvent('license_check_failed', {
            source,
            reason: 'rate_limit',
            language,
          })
          return
        }

        if (data?.offline) {
          toast.error(copy.pwa.offlineMessage)
          setSearchState('error')
          trackEvent('license_check_failed', {
            source,
            reason: 'offline',
            language,
          })
          return
        }

        if (response.status === 503) {
          trackEvent('license_check_failed', {
            source,
            reason: 'maintenance',
            language,
          })
          window.location.href = '/maintenance'
          return
        }

        // Served by the service worker from cache (offline or stale connection).
        const isFromCache = response.headers.get('X-From-Cache') === '1'

        if (!response.ok) {
          throw new Error(data.error || 'Server error')
        }

        if (isFromCache) {
          toast(copy.pwa.offlineCachedHint, {
            icon: (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500">
                <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                <line x1="12" y1="20" x2="12.01" y2="20" />
              </svg>
            ),
          })
        }

        if (data.status === 'success' && data.data) {
          setResult(data.data)
          setSearchState('found')
          toast.success(copy.home.toasts.found)
          trackEvent('license_check_completed', {
            source,
            result_status: 'found',
            from_cache: isFromCache,
            language,
          })
        } else {
          setSearchState('not_found')
          toast.error(copy.home.toasts.notFound)
          trackEvent('license_check_completed', {
            source,
            result_status: 'not_found',
            from_cache: isFromCache,
            language,
          })
        }
      } catch (error) {
        console.error('Error checking license:', error)
        setSearchState('error')
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine
        trackEvent('license_check_failed', {
          source,
          reason: isOffline ? 'offline' : 'server_error',
          language,
        })
        toast.error(
          isOffline
            ? copy.pwa.offlineMessage
            : copy.home.toasts.serverError
        )
      }
    },
    [copy, language, lockoutUntil]
  )

  const reset = useCallback(() => {
    setSearchState('idle')
    setResult(null)
    setLastSearched('')
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete('number')
      window.history.replaceState({}, '', url.toString())
    } catch {
      // Ignore
    }
  }, [])

  return (
    <main className="public-canvas relative min-h-screen overflow-x-clip print:bg-white print:bg-none print:min-h-0 print:overflow-visible print:static">
      {/* Offline / connection-lost notice */}
      <OfflineBanner language={language} />

      {/* Modular Navbar */}
      <Navbar
        language={language}
        setLanguage={setLanguage}
        lightLabel={copy.home.lightLabel}
        darkLabel={copy.home.darkLabel}
        onOpenOffices={() => setIsOfficesModalOpen(true)}
        onOpenSms={() => setIsSmsModalOpen(true)}
        onOpenSample={() => setIsSampleModalOpen(true)}
        onOpenFeedback={() => setIsFeedbackModalOpen(true)}
        onOpenNpm={() => setIsNpmModalOpen(true)}
        onOpenSponsor={() => setIsSponsorModalOpen(true)}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl lg:max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 sm:pt-10 print:p-0 print:m-0 print:max-w-none">
        {/* Degraded Performance / Slow Mode Informational Banner */}
        {degradedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto mb-4 w-full max-w-3xl lg:max-w-4xl rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 sm:p-3.5 text-xs shadow-xs animate-fade-in"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-400">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-900 dark:text-amber-300">
                    {language === 'ne' ? 'सूचना: प्रणाली सुस्त हुन सक्छ' : 'System Notice: High Latency Advisory'}
                  </span>
                  <span className="rounded-full bg-amber-500/20 border border-amber-500/30 px-2 py-0.2 text-[10px] font-bold text-amber-800 dark:text-amber-300 font-mono uppercase">
                    Degraded
                  </span>
                </div>
                <p className="mt-0.5 text-amber-900/90 dark:text-amber-200/90 leading-relaxed text-[11px]">
                  {degradedNotice.message ||
                    (language === 'ne'
                      ? 'यातायात व्यवस्था विभाग (DOTM) को सर्भरमा प्राविधिक ढिलाइ भइरहेको छ। खोज जारी छ तर केही सेकेन्ड लाग्न सक्छ।'
                      : 'Department of Transport Management (DOTM) servers are experiencing latency. Searches remain fully operational but may take a few moments.')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Top Hero & Search Section - Fills the initial viewport cleanly so subsequent sections start below the fold */}
        <div className="flex min-h-[calc(100vh-5rem)] flex-col justify-center pb-8 pt-2 sm:pb-12">
          {/* Modular Hero Header */}
          <HeroHeader
            language={language}
            badge={copy.home.badge}
            title={copy.home.title}
            titleAccent={copy.home.titleAccent}
            description={copy.home.description}
            viewsLabel={copy.home.viewsLabel}
            nextSyncLabel={copy.home.nextSyncLabel}
            nextScraperRun={nextScraperRun}
            indexedRecords={indexedRecords}
            viewCount={viewCount}
            lastUpdatedAt={lastUpdatedAt}
            dateLocale={dateLocale}
          />

          {/* License Query Form */}
          <div className="relative mx-auto w-full max-w-3xl lg:max-w-4xl print:hidden">
            <LicenseForm
              onSubmit={checkLicense}
              onReset={reset}
              loading={searchState === 'loading'}
              copy={copy.form}
              language={language}
              externalNumber={externalNumber}
              lockoutUntil={lockoutUntil}
            />
          </div>

          {/* Smart-Card Shimmer Skeleton during lookup */}
          {searchState === 'loading' && (
            <div
              className="mx-auto mt-5 w-full max-w-3xl lg:max-w-4xl animate-slide-up print:hidden"
              role="status"
              aria-live="polite"
              aria-label={language === 'ne' ? 'खोजिँदैछ...' : 'Checking DOTM index...'}
            >
              <div className="public-paper-card skeleton-shimmer overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between gap-3 bg-[var(--nepal-blue)]/10 px-4 py-4 sm:px-6 border-b border-[var(--border-default)]">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-[var(--nepal-blue)]/20 animate-pulse" />
                    <div className="space-y-2">
                      <div className="h-3.5 w-32 rounded-md bg-[var(--border-default)]/70" />
                      <div className="h-4 w-52 rounded-md bg-[var(--border-default)]/55" />
                    </div>
                  </div>
                  <div className="hidden sm:block h-8 w-24 rounded-full bg-[var(--border-default)]/60" />
                </div>
                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-6">
                  <div className="h-[74px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/80 sm:col-span-2" />
                  <div className="h-[74px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/80" />
                  <div className="h-[74px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/80" />
                  <div className="h-[78px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/80 sm:col-span-2" />
                </div>
              </div>
            </div>
          )}

          {/* Result Card */}
          {(searchState === 'found' || searchState === 'not_found' || searchState === 'error') && (
            <div className="mx-auto w-full max-w-3xl lg:max-w-4xl mt-5 animate-slide-up print:m-0 print:p-0">
              <LicenseResult
                state={searchState}
                result={result}
                licenseNumber={lastSearched}
                onCheckAnother={reset}
                copy={copy.result}
                dateLocale={dateLocale}
                language={language}
                nextScraperRun={nextScraperRun}
                notificationsCopy={copy.notifications}
                onFoundExisting={(foundData) => {
                  setResult(foundData)
                  setSearchState('found')
                }}
                onOpenFeedback={() => setIsFeedbackModalOpen(true)}
                onOpenSponsor={() => setIsSponsorModalOpen(true)}
              />
            </div>
          )}
        </div>

        {/* Educational Content & Help Sections */}
        {searchState === 'idle' && (
          <div className="pt-6 sm:pt-10">
            <EducationalSection
              language={language}
              tilesCopy={copy.home.tiles}
              lastUpdatedLabel={copy.home.lastUpdatedLabel}
              lastUpdatedDisplay={lastUpdatedDisplay}
              indexedRecords={indexedRecords}
              dateLocale={dateLocale}
              onOpenOffices={() => setIsOfficesModalOpen(true)}
              onOpenSms={() => setIsSmsModalOpen(true)}
              onOpenSample={() => setIsSampleModalOpen(true)}
              onOpenNpm={() => setIsNpmModalOpen(true)}
            />

            <HowToSection language={language} lastUpdatedAt={lastUpdatedAt} />

            <TestimonialSection
              language={language}
              onOpenTestimonialModal={() => setIsTestimonialModalOpen(true)}
              refreshTrigger={testimonialRefreshKey}
            />

            <FaqSection language={language} lastUpdatedAt={lastUpdatedAt} />
          </div>
        )}
      </div>

      {/* Modular Modern Footer - Landscape wide */}
      <Footer
        language={language}
        viewCount={viewCount}
        dateLocale={dateLocale}
        totalViewsLabel={copy.home.totalViewsLabel}
        developerCreditLabel={copy.home.developerCreditLabel}
        onOpenOffices={() => setIsOfficesModalOpen(true)}
        onOpenSms={() => setIsSmsModalOpen(true)}
        onOpenSample={() => setIsSampleModalOpen(true)}
        lastUpdatedAt={lastUpdatedAt}
        nextScraperRun={nextScraperRun}
        indexedRecords={indexedRecords}
        onReset={reset}
        onOpenFeedback={() => setIsFeedbackModalOpen(true)}
        onOpenNpm={() => setIsNpmModalOpen(true)}
        onOpenSponsor={() => setIsSponsorModalOpen(true)}
      />

      {/* Floating Dynamic Scroll Progress & Back-to-Top Button */}
      <ScrollProgressButton />

      {/* Sample License Image Guide Modal */}
      <SampleModal
        isOpen={isSampleModalOpen}
        onClose={() => setIsSampleModalOpen(false)}
        language={language}
      />

      {/* Transport Offices Directory Modal */}
      <OfficesModal
        isOpen={isOfficesModalOpen}
        onClose={() => setIsOfficesModalOpen(false)}
        copy={copy.officesModal}
        language={language}
      />

      {/* SMS Service Guide Modal */}
      <SmsModal
        isOpen={isSmsModalOpen}
        onClose={() => setIsSmsModalOpen(false)}
        copy={copy.smsGuide}
        language={language}
        initialNumber={lastSearched || externalNumber || ''}
      />

      {/* User Contact & Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        language={language}
        initialLicenseNumber={lastSearched || externalNumber || ''}
      />

      {/* Testimonials Submission Modal */}
      <TestimonialModal
        isOpen={isTestimonialModalOpen}
        onClose={() => setIsTestimonialModalOpen(false)}
        language={language}
        onSubmitted={() => setTestimonialRefreshKey((k) => k + 1)}
      />

      {/* Developer NPM Package SDK Modal */}
      <NpmModal
        isOpen={isNpmModalOpen}
        onClose={() => setIsNpmModalOpen(false)}
        language={language}
      />

      {/* Voluntary Community Sponsorship Modal */}
      <SponsorModal
        isOpen={isSponsorModalOpen}
        onClose={() => setIsSponsorModalOpen(false)}
        language={language}
      />

      {/* Mobile PWA Install Popup */}
      <PwaInstallPopup language={language} />

      {/* Public Bilingual Announcement Modal */}
      <AnnouncementModal
        isOpen={isAnnouncementOpen}
        announcement={announcementNotice}
        language={language}
        onClose={() => {
          setIsAnnouncementOpen(false)
          if (announcementNotice) {
            const noticeKey = `${announcementNotice.level}|${announcementNotice.titleEn}|${announcementNotice.messageEn}|${announcementNotice.titleNe}|${announcementNotice.messageNe}`
            try {
              window.localStorage.setItem('nlc_dismissed_announcement_v2', noticeKey)
            } catch {
              // Ignore storage errors
            }
          }
        }}
      />
    </main>
  )
}
