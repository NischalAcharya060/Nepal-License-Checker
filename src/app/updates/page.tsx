'use client'

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import toast from 'react-hot-toast'
import { NepaliThemeToggle } from 'nepali-theme-toggle/react'
import {
  getAllTransportOffices,
  getTransportOfficeByOfficeName,
  aggregateOfficeStats,
  type TransportOffice,
} from '@/lib/offices'
import { formatNepalDateTime, formatTimeUntil } from '@/lib/cronHelper'
import ScrollProgressButton from '@/components/ScrollProgressButton'
import type { AppMetadata, SyncHistoryEntry } from '@/app/api/meta/route'

const BS_MONTHS_2083 = [
  { nameEn: 'Baisakh', nameNe: 'वैशाख', start: '2026-04-14', days: 31 },
  { nameEn: 'Jestha', nameNe: 'जेठ', start: '2026-05-15', days: 31 },
  { nameEn: 'Ashadh', nameNe: 'असार', start: '2026-06-15', days: 32 },
  { nameEn: 'Shrawan', nameNe: 'साउन', start: '2026-07-17', days: 32 },
  { nameEn: 'Bhadra', nameNe: 'भदौ', start: '2026-08-18', days: 30 },
  { nameEn: 'Ashwin', nameNe: 'असोज', start: '2026-09-17', days: 30 },
  { nameEn: 'Kartik', nameNe: 'कार्तिक', start: '2026-10-17', days: 30 },
  { nameEn: 'Mangsir', nameNe: 'मंसिर', start: '2026-11-16', days: 29 },
  { nameEn: 'Poush', nameNe: 'पुस', start: '2026-12-15', days: 30 },
  { nameEn: 'Magh', nameNe: 'माघ', start: '2027-01-14', days: 29 },
  { nameEn: 'Falgun', nameNe: 'फागुन', start: '2027-02-12', days: 30 },
  { nameEn: 'Chaitra', nameNe: 'चैत', start: '2027-03-14', days: 30 },
]

const NEPALI_AD_MONTHS = [
  'जनवरी',
  'फेब्रुअरी',
  'मार्च',
  'अप्रिल',
  'मे',
  'जुन',
  'जुलाई',
  'अगस्ट',
  'सेप्टेम्बर',
  'अक्टोबर',
  'नोभेम्बर',
  'डिसेम्बर',
]

const NEPALI_AD_MONTHS_SHORT = [
  'जन',
  'फेब',
  'मार्च',
  'अप्रि',
  'मे',
  'जुन',
  'जुल',
  'अग',
  'सेप्ट',
  'अक्टो',
  'नोभे',
  'डिसे',
]

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

function toNepaliDigits(input: string | number): string {
  return String(input)
    .split('')
    .map((c) => {
      const code = c.charCodeAt(0) - 48
      return code >= 0 && code <= 9 ? NEPALI_DIGITS[code] : c
    })
    .join('')
}

function formatLocalizedNumber(num: number, language: 'en' | 'ne'): string {
  const formatted = num.toLocaleString('en-US')
  return language === 'ne' ? toNepaliDigits(formatted) : formatted
}

function formatLocalizedDecimal(value: string, language: 'en' | 'ne'): string {
  return language === 'ne' ? toNepaliDigits(value) : value
}

function getBsDate(dateStr: string, timestamp?: number): { ne: string; en: string } | null {
  let ymd = dateStr
  if (timestamp) {
    try {
      const d = new Date(timestamp)
      ymd = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kathmandu',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(d)
    } catch {
      // fallback to dateStr
    }
  }

  const target = new Date(ymd + 'T00:00:00Z').getTime()
  if (isNaN(target)) return null

  for (const m of BS_MONTHS_2083) {
    const s = new Date(m.start + 'T00:00:00Z').getTime()
    const e = s + m.days * 86400000
    if (target >= s && target < e) {
      const day = Math.floor((target - s) / 86400000) + 1
      const dayStrNe = day < 10 ? '०' + toNepaliDigits(day) : toNepaliDigits(day)
      const dayStrEn = day < 10 ? '0' + day : String(day)
      return {
        ne: `२०८३ ${m.nameNe} ${dayStrNe}`,
        en: `${m.nameEn} ${dayStrEn}, 2083 BS`,
      }
    }
  }
  return null
}

function formatTrigger(trigger: string | undefined, language: 'en' | 'ne'): string {
  if (trigger === 'manual' || trigger === 'manual_github' || trigger === 'manual_cron') {
    return language === 'ne' ? 'म्यानुअल क्रोन सिङ्क' : 'Manual Sync'
  }
  if (trigger === 'initial') {
    return language === 'ne' ? 'प्रारम्भिक अभिलेख' : 'Initial Index'
  }
  return language === 'ne' ? 'तालिकाबद्ध दैनिक सिङ्क' : 'Automated Cron'
}

function formatSyncDate(
  dateStr: string,
  timestamp: number,
  language: 'en' | 'ne',
  short = false
): string {
  const d = new Date(timestamp || dateStr)
  if (language === 'ne') {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kathmandu',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      }).formatToParts(d)
      const year = parts.find((p) => p.type === 'year')?.value || ''
      const monthIdx = Math.max(0, Number(parts.find((p) => p.type === 'month')?.value || 1) - 1)
      const day = parts.find((p) => p.type === 'day')?.value || ''
      const monthName = short ? NEPALI_AD_MONTHS_SHORT[monthIdx] : NEPALI_AD_MONTHS[monthIdx]
      return short
        ? `${monthName} ${toNepaliDigits(day)}`
        : `${toNepaliDigits(year)} ${monthName} ${toNepaliDigits(day)}`
    } catch {
      return toNepaliDigits(dateStr)
    }
  }

  return d.toLocaleDateString('en-US', {
    timeZone: 'Asia/Kathmandu',
    year: short ? undefined : 'numeric',
    month: short ? 'short' : 'long',
    day: 'numeric',
  })
}

const ENGLISH_MONTH_ABBR_TO_NE: Record<string, string> = {
  Jan: 'जन',
  Feb: 'फेब',
  Mar: 'मार्च',
  Apr: 'अप्रि',
  May: 'मे',
  Jun: 'जुन',
  Jul: 'जुल',
  Aug: 'अग',
  Sep: 'सेप्ट',
  Oct: 'अक्टो',
  Nov: 'नोभे',
  Dec: 'डिसे',
}

function formatNepalTimestamp(value: string | number, language: 'en' | 'ne'): string {
  const raw = formatNepalDateTime(value, language)
  if (language !== 'ne') return `${raw} NPT`
  const withNepaliMonth = raw.replace(
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,
    (m) => ENGLISH_MONTH_ABBR_TO_NE[m] ?? m
  )
  return toNepaliDigits(withNepaliMonth)
}

function formatCountdown(value: string, language: 'en' | 'ne'): string {
  const raw = formatTimeUntil(value, language)
  return language === 'ne' ? toNepaliDigits(raw) : raw
}

function formatWebsiteHost(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
}

function normalizeWebsiteHref(url: string): string {
  return url.startsWith('http') ? url : `https://${url}`
}

function getStoredLanguageSnapshot(): 'en' | 'ne' {
  try {
    const savedLang = window.localStorage.getItem('ui-language')
    if (savedLang === 'ne' || savedLang === 'en') return savedLang
    if (navigator.language.startsWith('ne')) return 'ne'
  } catch {
    // Ignore storage errors
  }
  return 'en'
}

function subscribeToLanguage(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener('ui-language-change', onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener('ui-language-change', onChange)
  }
}

const REFRESH_COOLDOWN_MS = 24 * 60 * 60 * 1000
const REFRESH_STORAGE_KEY = 'nlc-updates-last-refresh-at'

function getStoredRefreshAtSnapshot(): number | null {
  try {
    const raw = window.localStorage.getItem(REFRESH_STORAGE_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null
  } catch {
    return null
  }
}

function subscribeToRefreshAt(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener('nlc-updates-refresh-change', onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener('nlc-updates-refresh-change', onChange)
  }
}

function formatRemainingCooldown(ms: number, language: 'en' | 'ne'): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60_000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (language === 'ne') {
    if (hours > 0 && minutes > 0) {
      return `${toNepaliDigits(hours)} घण्टा ${toNepaliDigits(minutes)} मिनेट`
    }
    if (hours > 0) return `${toNepaliDigits(hours)} घण्टा`
    return `${toNepaliDigits(minutes)} मिनेट`
  }
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`
  if (hours > 0) return `${hours}h`
  return `${minutes}m`
}

interface OfficeUpdateSummary {
  timestamp: number
  dateStr: string
  count: number
}

interface ResolvedOfficeItem {
  office: TransportOffice | null
  count: number
  rawName: string
}

const INITIAL_OFFICES_PREVIEW = 6

export default function UpdatesPage() {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguageSnapshot,
    () => 'en' as const
  )
  const lastManualRefreshAt = useSyncExternalStore(
    subscribeToRefreshAt,
    getStoredRefreshAtSnapshot,
    () => null
  )
  const [nowMs, setNowMs] = useState<number | null>(null)
  const [meta, setMeta] = useState<AppMetadata | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<'byDate' | 'byOffice'>('byDate')
  const [search, setSearch] = useState('')
  const [selectedProvince, setSelectedProvince] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'records' | 'recent' | 'code' | 'name'>('records')
  const [onlyWithAdditions, setOnlyWithAdditions] = useState(false)
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({})
  const tabsSectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.lang = language === 'ne' ? 'ne-NP' : 'en-NP'
  }, [language])

  useEffect(() => {
    if (!lastManualRefreshAt) return
    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0)
    const interval = window.setInterval(() => setNowMs(Date.now()), 60_000)
    return () => {
      window.clearTimeout(initTimer)
      window.clearInterval(interval)
    }
  }, [lastManualRefreshAt])

  const handleLanguageToggle = (lang: 'en' | 'ne') => {
    try {
      window.localStorage.setItem('ui-language', lang)
      document.documentElement.lang = lang === 'ne' ? 'ne-NP' : 'en-NP'
      window.dispatchEvent(new Event('ui-language-change'))
    } catch {
      // Ignore
    }
  }

  const fetchMeta = async (bypassCache = false): Promise<boolean> => {
    try {
      setLoadError(null)
      const url = bypassCache ? `/api/meta?_t=${Date.now()}` : '/api/meta'
      const res = await fetch(url, bypassCache ? { cache: 'no-store' } : undefined)
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`)
      }
      const payload = await res.json()
      if (payload?.data) {
        setMeta(payload.data)
      }
      return true
    } catch (err) {
      console.error('Failed to load updates metadata:', err)
      setLoadError(
        language === 'ne'
          ? 'अद्यावधिक विवरण लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।'
          : 'Could not load live sync metadata. Please try again.'
      )
      return false
    }
  }

  useEffect(() => {
    let isMounted = true
    fetch('/api/meta')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((payload) => {
        if (isMounted && payload?.data) {
          setMeta(payload.data)
        }
      })
      .catch((err) => {
        console.error('Failed to load updates metadata:', err)
        if (isMounted) {
          setLoadError('Could not load live sync metadata.')
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const refreshCooldownRemainingMs =
    lastManualRefreshAt && nowMs !== null
      ? Math.max(0, lastManualRefreshAt + REFRESH_COOLDOWN_MS - nowMs)
      : 0
  const isRefreshLimited = refreshCooldownRemainingMs > 0

  const handleManualRefresh = async () => {
    if (isRefreshing) return
    const now = Date.now()
    const storedAt = getStoredRefreshAtSnapshot()
    if (storedAt && now - storedAt < REFRESH_COOLDOWN_MS) {
      const remaining = storedAt + REFRESH_COOLDOWN_MS - now
      setNowMs(now)
      const label = formatRemainingCooldown(remaining, language)
      toast.error(
        language === 'ne'
          ? `रिफ्रेस २४ घण्टामा १ पटक मात्र गर्न मिल्छ। अर्को रिफ्रेस ${label} पछि उपलब्ध हुनेछ।`
          : `Refresh is limited to once every 24 hours. Next refresh in ${label}.`,
        { id: 'updates-refresh-limit' }
      )
      return
    }

    setIsRefreshing(true)
    const ok = await fetchMeta(true)
    if (ok) {
      const completedAt = Date.now()
      try {
        window.localStorage.setItem(REFRESH_STORAGE_KEY, String(completedAt))
        window.dispatchEvent(new Event('nlc-updates-refresh-change'))
      } catch {
        // Ignore storage errors
      }
      setNowMs(completedAt)
      toast.success(
        language === 'ne'
          ? 'ताजा विवरण लोड भयो। अर्को रिफ्रेस २४ घण्टापछि उपलब्ध हुनेछ।'
          : 'Live metrics refreshed. Next refresh available in 24h.',
        { id: 'updates-refresh-success' }
      )
    }
    setTimeout(() => setIsRefreshing(false), 350)
  }

  const handleRetryLoad = async () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    await fetchMeta(false)
    setTimeout(() => setIsRefreshing(false), 350)
  }

  const offices = useMemo(() => getAllTransportOffices(), [])
  const officeCounts = useMemo(() => aggregateOfficeStats(meta?.officeTotals), [meta?.officeTotals])
  const totalRecords =
    meta?.totalRecords || Object.values(officeCounts).reduce((a, b) => a + b, 0) || 1185710

  const activeOfficesWithData = useMemo(
    () => offices.filter((o) => (officeCounts[o.code] || 0) > 0).length,
    [offices, officeCounts]
  )

  const maxOfficeCount = useMemo(
    () => offices.reduce((max, o) => Math.max(max, officeCounts[o.code] || 0), 0),
    [offices, officeCounts]
  )

  const rawSyncHistory = meta?.syncHistory
  const syncHistory: SyncHistoryEntry[] = useMemo(() => {
    if (rawSyncHistory && rawSyncHistory.length > 0) {
      return rawSyncHistory.filter((item) => !item.hidden)
    }
    return []
  }, [rawSyncHistory])

  const latestAdditionEntry = useMemo(
    () => syncHistory.find((entry) => entry.saved > 0) || null,
    [syncHistory]
  )

  const lastSyncedTs = meta?.lastUpdated ? new Date(meta.lastUpdated).getTime() : NaN
  const lastSyncedBs = Number.isFinite(lastSyncedTs) ? getBsDate('', lastSyncedTs) : null

  const latestAdditionOfficesCount = useMemo(() => {
    if (!latestAdditionEntry?.officeBreakdown) return 0
    return Object.values(latestAdditionEntry.officeBreakdown).filter((v) => Number(v) > 0).length
  }, [latestAdditionEntry])

  const latestOfficeUpdateMap = useMemo(() => {
    const map: Record<string, OfficeUpdateSummary> = {}
    for (const entry of syncHistory) {
      if (entry.saved <= 0 || !entry.officeBreakdown) continue
      for (const [rawName, cnt] of Object.entries(entry.officeBreakdown)) {
        const count = Number(cnt) || 0
        if (count <= 0) continue
        const matched = getTransportOfficeByOfficeName(rawName)
        if (!matched) continue
        const prev = map[matched.code]
        if (!prev || entry.timestamp > prev.timestamp) {
          map[matched.code] = {
            timestamp: entry.timestamp,
            dateStr: entry.dateStr,
            count,
          }
        }
      }
    }
    return map
  }, [syncHistory])

  const provinceStats = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; officeCount: number; totalLicenses: number }
    >()
    for (const o of offices) {
      const key = o.provinceEn
      const label = language === 'ne' ? o.provinceNe : o.provinceEn
      const current = map.get(key) || { key, label, officeCount: 0, totalLicenses: 0 }
      current.officeCount += 1
      current.totalLicenses += officeCounts[o.code] || 0
      map.set(key, current)
    }
    return Array.from(map.values()).sort((a, b) => b.totalLicenses - a.totalLicenses)
  }, [offices, officeCounts, language])

  const filteredHistory = useMemo(() => {
    let list = [...syncHistory]

    if (onlyWithAdditions) {
      list = list.filter((item) => item.saved > 0)
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim()
      list = list.filter((item) => {
        if (item.dateStr.toLowerCase().includes(q)) return true
        const formatted = formatSyncDate(item.dateStr, item.timestamp, language).toLowerCase()
        if (formatted.includes(q)) return true

        const bs = getBsDate(item.dateStr, item.timestamp)
        if (bs && (bs.en.toLowerCase().includes(q) || bs.ne.includes(q))) return true

        const officesInDate = Object.keys(item.officeBreakdown || {})
        for (const rawName of officesInDate) {
          if (rawName.toLowerCase().includes(q)) return true
          const matched = getTransportOfficeByOfficeName(rawName)
          if (matched) {
            if (
              matched.code.includes(q) ||
              matched.nameEn.toLowerCase().includes(q) ||
              matched.nameNe.includes(q) ||
              matched.locationEn.toLowerCase().includes(q) ||
              matched.locationNe.includes(q) ||
              matched.provinceEn.toLowerCase().includes(q) ||
              matched.provinceNe.includes(q)
            ) {
              return true
            }
          }
        }
        return false
      })
    }

    return list
  }, [syncHistory, onlyWithAdditions, search, language])

  const filteredOffices = useMemo(() => {
    let list = [...offices]

    if (selectedProvince !== 'all') {
      list = list.filter((o) => o.provinceEn === selectedProvince)
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim()
      list = list.filter(
        (o) =>
          o.code.includes(q) ||
          o.nameEn.toLowerCase().includes(q) ||
          o.nameNe.includes(q) ||
          o.locationEn.toLowerCase().includes(q) ||
          o.locationNe.includes(q) ||
          o.provinceEn.toLowerCase().includes(q) ||
          o.provinceNe.includes(q) ||
          o.addressEn.toLowerCase().includes(q) ||
          o.addressNe.includes(q)
      )
    }

    list.sort((a, b) => {
      if (sortBy === 'records') {
        const countA = officeCounts[a.code] || 0
        const countB = officeCounts[b.code] || 0
        return countB - countA || Number(a.code) - Number(b.code)
      }
      if (sortBy === 'recent') {
        const tsA = latestOfficeUpdateMap[a.code]?.timestamp || 0
        const tsB = latestOfficeUpdateMap[b.code]?.timestamp || 0
        return tsB - tsA || (officeCounts[b.code] || 0) - (officeCounts[a.code] || 0)
      }
      if (sortBy === 'code') {
        return Number(a.code) - Number(b.code)
      }
      if (sortBy === 'name') {
        const nameA = language === 'ne' ? a.nameNe : a.nameEn
        const nameB = language === 'ne' ? b.nameNe : b.nameEn
        return nameA.localeCompare(nameB)
      }
      return 0
    })

    return list
  }, [offices, selectedProvince, search, sortBy, officeCounts, latestOfficeUpdateMap, language])

  const scrollToTabsSection = () => {
    if (tabsSectionRef.current) {
      tabsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const jumpToOfficeDirectory = (query: string) => {
    setActiveTab('byOffice')
    setSelectedProvince('all')
    setSearch(query)
    setTimeout(scrollToTabsSection, 40)
  }

  const toggleDateExpanded = (key: string) => {
    setExpandedDates((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const totalOfficesDisplay = formatLocalizedNumber(offices.length, language)
  const activeOfficesDisplay = formatLocalizedNumber(
    activeOfficesWithData || offices.length,
    language
  )

  return (
    <div className="public-canvas min-h-screen text-[var(--text-primary)]">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-default)] bg-[var(--surface-primary)]/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            prefetch={false}
            className="flex items-center gap-2 min-w-0 transition hover:opacity-90"
          >
            <Image
              src="/License-Checker-Nepal-logo.webp"
              alt="Nepal License Checker"
              width={36}
              height={36}
              unoptimized
              className="h-7 w-7 min-[400px]:h-8 min-[400px]:w-8 sm:h-9 sm:w-9 rounded-xl object-contain shadow-2xs shrink-0"
              priority
            />
            <div className="min-w-0">
              <span className="block text-[12.5px] min-[400px]:text-[13px] sm:text-sm font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                {language === 'ne' ? (
                  <>
                    <span className="hidden min-[410px]:inline">नेपाल </span>लाइसेन्स जाँच
                  </>
                ) : (
                  <>
                    <span className="hidden min-[410px]:inline">Nepal </span>License Checker
                  </>
                )}
              </span>
              <span className="hidden min-[480px]:block text-[11px] font-medium text-[var(--text-muted)] truncate">
                {language === 'ne' ? 'छपाइ अपडेट तथा सिङ्क लग' : 'Print Updates & Sync Log'}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Check License: icon-only on narrow mobile, pill on sm+ */}
            <Link
              href="/"
              prefetch={false}
              title={language === 'ne' ? 'लाइसेन्स जाँच' : 'Check License'}
              aria-label={language === 'ne' ? 'लाइसेन्स जाँच' : 'Check License'}
              className="inline-flex h-8 w-8 sm:h-auto sm:w-auto items-center justify-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] sm:px-3 sm:py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span className="hidden sm:inline">
                {language === 'ne' ? 'लाइसेन्स जाँच' : 'Check License'}
              </span>
            </Link>

            {/* Support: icon-only on mobile, pill on md+ */}
            <Link
              href="/feedback"
              prefetch={false}
              title={language === 'ne' ? 'सहायता तथा प्रतिक्रिया' : 'Support & Feedback'}
              aria-label={language === 'ne' ? 'सहायता तथा प्रतिक्रिया' : 'Support & Feedback'}
              className="inline-flex h-8 w-8 md:h-auto md:w-auto items-center justify-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] md:px-3 md:py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span className="hidden md:inline">
                {language === 'ne' ? 'सहायता' : 'Support'}
              </span>
            </Link>

            {/* Language Switcher */}
            <div
              className="inline-flex items-center rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5 text-xs font-semibold"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                aria-pressed={language === 'en'}
                onClick={() => handleLanguageToggle('en')}
                className={`rounded-full px-2 sm:px-2.5 py-1 text-[11px] transition cursor-pointer ${
                  language === 'en'
                    ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                aria-pressed={language === 'ne'}
                onClick={() => handleLanguageToggle('ne')}
                lang="ne"
                className={`rounded-full px-2 sm:px-2.5 py-1 text-[11px] transition cursor-pointer ${
                  language === 'ne'
                    ? 'bg-[var(--nepal-red)] text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                }`}
              >
                नेपाली
              </button>
            </div>

            {/* Theme Toggle (snappy circle transition + stable accessible labels) */}
            <div className="inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition-colors">
              <NepaliThemeToggle
                variant="switch"
                size="sm"
                transition="circle"
                duration={420}
                attribute="data-theme"
                storageKey="ui-theme"
                labels={{
                  light: language === 'ne' ? 'उज्यालो मोड' : 'Light Mode',
                  dark: language === 'ne' ? 'अँध्यारो मोड' : 'Dark Mode',
                }}
                onThemeChange={(state) => {
                  document.documentElement.classList.toggle('dark', state.resolved === 'dark')
                }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8 sm:pb-16 lg:px-8">
        {/* Docs-style Breadcrumb & Last Synced Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2.5 text-xs">
            <Link
              href="/"
              prefetch={false}
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition group"
            >
              <span className="transition-transform group-hover:-translate-x-0.5" aria-hidden="true">
                ←
              </span>
              <span>{language === 'ne' ? 'गृहपृष्ठ' : 'Home'}</span>
            </Link>
            <span className="text-[var(--border-default)]" aria-hidden="true">
              /
            </span>
            <span className="font-bold text-[var(--text-primary)]" aria-current="page">
              {language === 'ne' ? 'छपाइ अपडेट लग' : 'Print Updates'}
            </span>
          </nav>

          {meta?.lastUpdated && (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[var(--success)] shrink-0" />
              <span className="font-mono">
                {language === 'ne'
                  ? `पछिल्लो सिङ्क: ${formatNepalTimestamp(meta.lastUpdated, 'ne')}${
                      lastSyncedBs ? ` · ${lastSyncedBs.ne}` : ''
                    }`
                  : `Last synced: ${formatNepalTimestamp(meta.lastUpdated, 'en')}${
                      lastSyncedBs ? ` · ${lastSyncedBs.en}` : ''
                    }`}
              </span>
            </div>
          )}
        </div>

        {/* Hero Section */}
        <section className="public-paper-card mb-6 rounded-2xl p-5 sm:p-7 animate-rise-in">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="max-w-3xl">
              <div className="mb-3 flex items-center gap-2.5">
                <Image
                  src="/Nepal-flag.gif"
                  alt=""
                  aria-hidden
                  width={26}
                  height={36}
                  unoptimized
                  className="h-8 w-auto object-contain"
                />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nepal-blue-soft)] border border-[var(--nepal-blue)]/20 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nepal-blue)]">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <span>
                    {language === 'ne'
                      ? 'यातायात व्यवस्था विभाग · छपाइ अभिलेख'
                      : 'DOTM NEPAL · PRINT UPDATES LOG'}
                  </span>
                </span>
              </div>

              <h1 className="text-2xl font-black tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-4xl">
                {language === 'ne'
                  ? 'मिति अनुसार लाइसेन्स छपाइ अपडेट'
                  : 'License Print Updates by Date'}
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {language === 'ne'
                  ? 'यातायात व्यवस्था विभाग (DoTM) बाट कुन मितिमा कुन-कुन यातायात कार्यालयको कति संख्यामा स्मार्ट कार्ड सवारी चालक अनुमतिपत्र थपिए सोको क्रमबद्ध विवरण।'
                  : 'Chronological synchronization log of printed driving license additions from DoTM, showing when each transport office received newly indexed cards.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--nepal-blue-dark)] active:scale-95"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <span>{language === 'ne' ? 'लाइसेन्स जाँच्नुहोस्' : 'Check License Status'}</span>
              </Link>

              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                aria-disabled={isRefreshLimited}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition shadow-2xs ${
                  isRefreshLimited
                    ? 'border-[var(--border-default)] bg-[var(--bg-secondary)]/70 text-[var(--text-muted)] cursor-not-allowed'
                    : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95 cursor-pointer disabled:opacity-60'
                }`}
                title={
                  isRefreshLimited
                    ? language === 'ne'
                      ? `२४ घण्टामा १ पटक मात्र रिफ्रेस गर्न मिल्छ (${formatRemainingCooldown(refreshCooldownRemainingMs, 'ne')} बाँकी)`
                      : `Limited to 1 refresh per 24 hours (${formatRemainingCooldown(refreshCooldownRemainingMs, 'en')} remaining)`
                    : language === 'ne'
                    ? 'ताजा विवरण लोड गर्नुहोस् (२४ घण्टामा १ पटक)'
                    : 'Refresh live metrics (once per 24 hours)'
                }
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={isRefreshing ? 'animate-spin text-[var(--nepal-blue)]' : ''}
                  aria-hidden="true"
                >
                  <path d="M21 2v6h-6" />
                  <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                  <path d="M3 22v-6h6" />
                  <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
                </svg>
                <span>
                  {isRefreshing
                    ? language === 'ne'
                      ? 'ताजा हुँदैछ...'
                      : 'Refreshing...'
                    : isRefreshLimited
                    ? language === 'ne'
                      ? `ताजा गरियो · ${formatRemainingCooldown(refreshCooldownRemainingMs, 'ne')}`
                      : `Refreshed · ${formatRemainingCooldown(refreshCooldownRemainingMs, 'en')} left`
                    : language === 'ne'
                    ? 'ताजा गर्नुहोस्'
                    : 'Refresh'}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Error Banner */}
        {loadError && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--error-border)] bg-[var(--error-bg)] px-4 py-3 text-xs font-semibold text-[var(--error)]">
            <div className="flex items-center gap-2">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={handleRetryLoad}
              className="rounded-lg border border-current px-3 py-1 text-[11px] font-bold hover:opacity-80 transition cursor-pointer"
            >
              {language === 'ne' ? 'पुनः प्रयास' : 'Retry'}
            </button>
          </div>
        )}

        {/* 3-Card Executive KPI Strip */}
        <section
          aria-label="Summary metrics"
          className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3 animate-rise-in"
        >
          {/* KPI 1: Total Indexed Records */}
          <div className="public-paper-card rounded-2xl p-5 flex flex-col justify-between border-t-2 border-t-[var(--nepal-blue)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {language === 'ne' ? 'कुल दर्ता अभिलेख' : 'Total Printed Records'}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] border border-[var(--nepal-blue)]/20">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                  </svg>
                </span>
              </div>
              {isLoading ? (
                <div className="mt-3.5 h-9 w-40 rounded-lg bg-[var(--bg-secondary)] animate-pulse" />
              ) : (
                <div className="mt-3 font-mono tabular-nums text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)]">
                  {formatLocalizedNumber(totalRecords, language)}
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-default)]/50 pt-3 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex h-2 w-2 rounded-full bg-[var(--success)] shrink-0" />
              <span>
                {language === 'ne'
                  ? `${activeOfficesDisplay} / ${totalOfficesDisplay} कार्यालयको विवरण उपलब्ध`
                  : `Indexed across ${activeOfficesDisplay} of ${totalOfficesDisplay} transport offices`}
              </span>
            </div>
          </div>

          {/* KPI 2: Latest Print Batch */}
          <div className="public-paper-card rounded-2xl p-5 flex flex-col justify-between border-t-2 border-t-[var(--success)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {language === 'ne' ? 'पछिल्लो थपिएको ब्याच' : 'Latest Print Batch'}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success-border)]">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                </span>
              </div>
              {isLoading ? (
                <div className="mt-3.5 h-9 w-36 rounded-lg bg-[var(--bg-secondary)] animate-pulse" />
              ) : latestAdditionEntry ? (
                <>
                  <div className="mt-3 font-mono tabular-nums text-2xl sm:text-3xl font-black tracking-tight text-[var(--success)]">
                    +{formatLocalizedNumber(latestAdditionEntry.saved, language)}
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                    {formatSyncDate(latestAdditionEntry.dateStr, latestAdditionEntry.timestamp, language)}
                    {' · '}
                    {language === 'ne'
                      ? `${formatLocalizedNumber(latestAdditionOfficesCount, 'ne')} कार्यालय`
                      : `${latestAdditionOfficesCount} offices`}
                  </p>
                </>
              ) : (
                <div className="mt-3 text-sm font-semibold text-[var(--text-muted)]">
                  {language === 'ne' ? 'कुनै ब्याच उपलब्ध छैन' : 'No recent batch data'}
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-default)]/50 pt-3 text-xs text-[var(--text-secondary)]">
              <span>
                {latestAdditionEntry
                  ? getBsDate(latestAdditionEntry.dateStr, latestAdditionEntry.timestamp)?.[language] || ''
                  : ''}
              </span>
              {latestAdditionEntry && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('byDate')
                    setOnlyWithAdditions(true)
                    setSearch('')
                    setTimeout(scrollToTabsSection, 40)
                  }}
                  className="font-bold text-[var(--nepal-blue)] hover:underline cursor-pointer shrink-0"
                >
                  {language === 'ne' ? 'ब्याच हेर्नुहोस् →' : 'View batches →'}
                </button>
              )}
            </div>
          </div>

          {/* KPI 3: Next Automated Sync */}
          <div className="public-paper-card rounded-2xl p-5 flex flex-col justify-between border-t-2 border-t-[var(--nepal-red)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {language === 'ne' ? 'अर्को तालिकाबद्ध सिङ्क' : 'Next Automated Sync'}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info-border)]">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </span>
              </div>
              {isLoading ? (
                <div className="mt-3.5 h-8 w-40 rounded-lg bg-[var(--bg-secondary)] animate-pulse" />
              ) : (
                <>
                  <div className="mt-3 font-mono tabular-nums text-2xl sm:text-3xl font-black tracking-tight text-[var(--nepal-blue)]">
                    {meta?.nextScheduledRun
                      ? formatCountdown(meta.nextScheduledRun, language)
                      : language === 'ne'
                      ? 'आज राति ९:०० बजे'
                      : 'Tonight at 9:00 PM'}
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                    {meta?.nextScheduledRun
                      ? formatNepalTimestamp(meta.nextScheduledRun, language)
                      : language === 'ne'
                      ? 'प्रत्येक महिनाको १ र १५ गते · राति ९:०० बजे'
                      : '1st & 15th of each month · 9:00 PM NPT'}
                  </p>
                </>
              )}
            </div>
            <p className="mt-3 border-t border-[var(--border-default)]/50 pt-3 text-[11px] leading-snug text-[var(--text-muted)]">
              {language === 'ne'
                ? 'क्लाउड सर्भरको व्यस्तता अनुसार समय थोरै फरक पर्न सक्छ।'
                : 'Actual sync time may vary slightly depending on cloud queue load.'}
            </p>
          </div>
        </section>

        {/* View Switcher Tabs + Search Bar */}
        <div
          ref={tabsSectionRef}
          className="scroll-mt-20 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 border-b border-[var(--border-default)] pb-4"
        >
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2" role="tablist" aria-label="Updates view">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'byDate'}
              onClick={() => setActiveTab('byDate')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer ${
                activeTab === 'byDate'
                  ? 'bg-[var(--nepal-blue)] text-white shadow-xs'
                  : 'border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--text-primary)]'
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span className="sm:hidden">{language === 'ne' ? 'मिति लग' : 'By Date'}</span>
              <span className="hidden sm:inline">
                {language === 'ne' ? 'मिति अनुसार लग' : 'Updates by Date'}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold tabular-nums ${
                  activeTab === 'byDate'
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                }`}
              >
                {formatLocalizedNumber(filteredHistory.length, language)}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'byOffice'}
              onClick={() => setActiveTab('byOffice')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer ${
                activeTab === 'byOffice'
                  ? 'bg-[var(--nepal-blue)] text-white shadow-xs'
                  : 'border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--text-primary)]'
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
                <path d="M9 22v-4h6v4" />
                <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
              </svg>
              <span className="sm:hidden">{language === 'ne' ? 'कार्यालयहरू' : 'Offices'}</span>
              <span className="hidden sm:inline">
                {language === 'ne' ? 'कार्यालयगत विवरण' : 'All Offices Directory'}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold tabular-nums ${
                  activeTab === 'byOffice'
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                }`}
              >
                {totalOfficesDisplay}
              </span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'byDate'
                  ? language === 'ne'
                    ? 'कार्यालय, कोड वा मिति खोज्नुहोस्...'
                    : 'Search office, code, or date...'
                  : language === 'ne'
                  ? 'कार्यालय, प्रदेश वा कोड खोज्नुहोस्...'
                  : 'Search office, province, or code...'
              }
              className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] pl-9 pr-8 text-xs text-[var(--text-primary)] outline-none transition focus:border-[var(--nepal-blue)] focus:ring-2 focus:ring-[var(--nepal-blue)]/20 shadow-2xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: UPDATES BY DATE (TIMELINE) */}
        {activeTab === 'byDate' && (
          <div className="space-y-5">
            {/* Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {language === 'ne'
                  ? `देखाइएका सिङ्क अभिलेख: ${formatLocalizedNumber(filteredHistory.length, 'ne')}`
                  : `Showing ${filteredHistory.length} sync event${filteredHistory.length === 1 ? '' : 's'}`}
              </span>

              <div
                className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5 shadow-2xs"
                role="group"
                aria-label="Filter sync runs"
              >
                <button
                  type="button"
                  onClick={() => setOnlyWithAdditions(false)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    !onlyWithAdditions
                      ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {language === 'ne' ? 'सबै सिङ्क' : 'All Runs'}
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyWithAdditions(true)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    onlyWithAdditions
                      ? 'bg-[var(--success)] text-white shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {language === 'ne' ? 'नयाँ थपिएका मात्र' : 'With Additions Only'}
                </button>
              </div>
            </div>

            {/* Loading Skeletons */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="public-paper-card rounded-2xl p-6 space-y-4 animate-pulse"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="h-5 w-48 rounded bg-[var(--bg-secondary)]" />
                        <div className="h-3.5 w-64 rounded bg-[var(--bg-secondary)]" />
                      </div>
                      <div className="h-7 w-36 rounded-xl bg-[var(--bg-secondary)]" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="h-20 rounded-xl bg-[var(--bg-secondary)]" />
                      <div className="h-20 rounded-xl bg-[var(--bg-secondary)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="public-paper-card rounded-2xl p-12 text-center">
                <p className="text-sm font-semibold text-[var(--text-secondary)]">
                  {language === 'ne'
                    ? 'तपाईंको खोजी अनुसार कुनै सिङ्क रेकर्ड फेला परेन।'
                    : 'No sync history records match your search criteria.'}
                </p>
                {(search || onlyWithAdditions) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('')
                      setOnlyWithAdditions(false)
                    }}
                    className="mt-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-1.5 text-xs font-bold text-[var(--nepal-blue)] hover:border-[var(--nepal-blue)] transition cursor-pointer"
                  >
                    {language === 'ne' ? 'फिल्टर हटाउनुहोस्' : 'Reset filters'}
                  </button>
                )}
              </div>
            ) : (
              <div className="relative space-y-5 md:pl-8">
                {/* Vertical timeline spine on desktop */}
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute left-2.5 top-6 bottom-6 w-px bg-[var(--border-default)]"
                />

                {filteredHistory.map((entry) => {
                  const entryKey = String(entry.id || entry.dateStr)
                  const bsDateObj = getBsDate(entry.dateStr, entry.timestamp)
                  const bsLabel = bsDateObj ? (language === 'ne' ? bsDateObj.ne : bsDateObj.en) : ''
                  const formattedDate = formatSyncDate(entry.dateStr, entry.timestamp, language)

                  const breakdown = entry.officeBreakdown || {}
                  const officesList: ResolvedOfficeItem[] = []

                  for (const [rawName, cnt] of Object.entries(breakdown)) {
                    const num = Number(cnt) || 0
                    if (num <= 0) continue
                    officesList.push({
                      office: getTransportOfficeByOfficeName(rawName),
                      count: num,
                      rawName,
                    })
                  }
                  officesList.sort((a, b) => b.count - a.count)

                  const q = search.trim().toLowerCase()
                  const hasSearchMatchInOffices =
                    q.length > 0 &&
                    officesList.some(({ office, rawName }) => {
                      if (rawName.toLowerCase().includes(q)) return true
                      if (!office) return false
                      return (
                        office.code.includes(q) ||
                        office.nameEn.toLowerCase().includes(q) ||
                        office.nameNe.includes(q) ||
                        office.locationEn.toLowerCase().includes(q) ||
                        office.locationNe.includes(q) ||
                        office.provinceEn.toLowerCase().includes(q) ||
                        office.provinceNe.includes(q)
                      )
                    })

                  const isExpanded = Boolean(expandedDates[entryKey]) || hasSearchMatchInOffices
                  const displayedOffices = isExpanded
                    ? officesList
                    : officesList.slice(0, INITIAL_OFFICES_PREVIEW)
                  const hiddenCount = Math.max(0, officesList.length - displayedOffices.length)
                  const pdfCount = Number(entry.newPdfsCount || 0)

                  return (
                    <article key={entryKey} className="relative">
                      {/* Timeline Node */}
                      <span
                        aria-hidden="true"
                        className={`hidden md:flex absolute -left-8 top-6 h-5 w-5 items-center justify-center rounded-full border-2 shadow-2xs ${
                          entry.saved > 0
                            ? 'border-[var(--surface-primary)] bg-[var(--success)]'
                            : 'border-[var(--border-default)] bg-[var(--surface-primary)]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            entry.saved > 0 ? 'bg-white' : 'bg-[var(--text-muted)]/50'
                          }`}
                        />
                      </span>

                      <div className="public-paper-card overflow-hidden rounded-2xl">
                        {/* Date Card Header */}
                        <div className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/55 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3.5">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs ${
                                entry.saved > 0
                                  ? 'border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success)]'
                                  : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-muted)]'
                              }`}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                              </svg>
                            </span>

                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)]">
                                  {formattedDate}
                                </h2>
                                {bsLabel && (
                                  <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-primary)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-secondary)]">
                                    {bsLabel}
                                  </span>
                                )}
                              </div>

                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                                <span className="font-mono text-[11px]">
                                  {formatNepalTimestamp(entry.timestamp, language)}
                                </span>
                                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                                <span className="rounded-md bg-[var(--surface-primary)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--text-muted)] border border-[var(--border-default)]">
                                  {formatTrigger(entry.trigger, language)}
                                </span>
                                {pdfCount > 0 && (
                                  <>
                                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                      {language === 'ne'
                                        ? `${formatLocalizedNumber(pdfCount, 'ne')} पीडीएफ`
                                        : `${pdfCount} ${pdfCount === 1 ? 'PDF' : 'PDFs'}`}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Status Pill */}
                          <div className="flex items-center gap-2 shrink-0">
                            {entry.saved > 0 ? (
                              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--success)] tabular-nums">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <line x1="12" y1="5" x2="12" y2="19" />
                                  <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                <span>
                                  {formatLocalizedNumber(entry.saved, language)}{' '}
                                  {language === 'ne' ? 'नयाँ लाइसेन्स थपियो' : 'new licenses'}
                                </span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-bold text-[var(--text-muted)]">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--success)]" aria-hidden="true">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                <span>{language === 'ne' ? 'अद्यावधिक (० नयाँ)' : 'Up to date (0 added)'}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Date Card Body */}
                        {entry.saved === 0 ? (
                          <div className="px-4 py-4 sm:px-6 flex items-start gap-3 bg-[var(--bg-secondary)]/20">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)]">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="16" x2="12" y2="12" />
                                <line x1="12" y1="8" x2="12.01" y2="8" />
                              </svg>
                            </span>
                            <div>
                              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                                {language === 'ne'
                                  ? 'यस मितिमा नयाँ छपाइ सूची थपिएको छैन'
                                  : 'No new print batches published'}
                              </h3>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                                {language === 'ne'
                                  ? 'यातायात व्यवस्था विभागको पोर्टल जाँच गरियो। प्रकाशित सबै छपाइ सूचीहरू पहिले नै डाटाबेसमा अद्यावधिक छन्।'
                                  : 'DoTM portal was verified during this run; all published print notices were already indexed in the database.'}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 sm:p-6">
                            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)]/60 pb-3">
                              <div className="flex items-center gap-2">
                                <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                                  {language === 'ne'
                                    ? `अपडेट भएका कार्यालयहरू (${formatLocalizedNumber(officesList.length, 'ne')})`
                                    : `Offices updated in this batch (${officesList.length})`}
                                </span>
                                <span className="rounded-full bg-[var(--success-bg)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--success)] tabular-nums">
                                  +{formatLocalizedNumber(entry.saved, language)}
                                </span>
                              </div>
                              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                                {language === 'ne' ? 'संख्या अनुसार क्रमबद्ध' : 'Sorted by volume'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {displayedOffices.map(({ office, count, rawName }) => {
                                const share =
                                  entry.saved > 0 ? ((count / entry.saved) * 100).toFixed(1) : '0.0'
                                const isHighlighted =
                                  q.length > 0 &&
                                  (rawName.toLowerCase().includes(q) ||
                                    Boolean(
                                      office &&
                                        (office.code.includes(q) ||
                                          office.nameEn.toLowerCase().includes(q) ||
                                          office.nameNe.includes(q) ||
                                          office.locationEn.toLowerCase().includes(q) ||
                                          office.locationNe.includes(q))
                                    ))

                                return (
                                  <div
                                    key={office ? office.code : rawName}
                                    className={`rounded-xl border p-3.5 transition flex flex-col justify-between gap-2.5 ${
                                      isHighlighted
                                        ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue-soft)]/40'
                                        : 'border-[var(--border-default)] bg-[var(--surface-primary)] hover:border-[var(--nepal-blue)]/50'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="flex items-start gap-3 min-w-0 flex-1">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nepal-blue-soft)] font-mono text-xs font-black text-[var(--nepal-blue)] border border-[var(--nepal-blue)]/20">
                                          {office ? (language === 'ne' ? toNepaliDigits(office.code) : office.code) : '--'}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <h4 className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                                              {office
                                                ? language === 'ne'
                                                  ? office.nameNe
                                                  : office.nameEn
                                                : rawName}
                                            </h4>
                                            {office && (
                                              <span className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)] border border-[var(--border-default)]">
                                                {language === 'ne' ? office.provinceNe : office.provinceEn}
                                              </span>
                                            )}
                                          </div>
                                          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--text-muted)] truncate">
                                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                              <circle cx="12" cy="10" r="3" />
                                            </svg>
                                            <span className="truncate">
                                              {office
                                                ? language === 'ne'
                                                  ? office.addressNe
                                                  : office.addressEn
                                                : 'Nepal'}
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="text-right shrink-0">
                                        <div className="font-mono tabular-nums text-sm sm:text-base font-black text-[var(--success)]">
                                          +{formatLocalizedNumber(count, language)}
                                        </div>
                                        <div className="text-[10px] font-mono text-[var(--text-muted)]">
                                          {language === 'ne' ? 'थपिएको' : 'added'}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-default)]/50 text-[10.5px]">
                                      <div className="flex items-center gap-2 flex-1 max-w-[180px]">
                                        <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700/75 overflow-hidden">
                                          <div
                                            className="h-full rounded-full bg-[var(--success)]"
                                            style={{ width: `${Math.min(100, Math.max(4, Number(share)))}%` }}
                                          />
                                        </div>
                                        <span className="font-mono tabular-nums text-[10px] font-bold text-[var(--text-muted)]">
                                          {formatLocalizedDecimal(share, language)}%
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2.5 shrink-0">
                                        {office && (
                                          <button
                                            type="button"
                                            onClick={() => jumpToOfficeDirectory(office.code)}
                                            className="font-semibold text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer"
                                          >
                                            {language === 'ne' ? 'कुल विवरण' : 'Office total'}
                                          </button>
                                        )}
                                        {office?.website && (
                                          <a
                                            href={normalizeWebsiteHref(office.website)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="font-semibold text-[var(--nepal-blue)] hover:underline inline-flex items-center gap-1"
                                          >
                                            <span>{formatWebsiteHost(office.website)}</span>
                                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                              <polyline points="15 3 21 3 21 9" />
                                              <line x1="10" y1="14" x2="21" y2="3" />
                                            </svg>
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>

                            {officesList.length > INITIAL_OFFICES_PREVIEW && !hasSearchMatchInOffices && (
                              <div className="mt-4 flex justify-center">
                                <button
                                  type="button"
                                  onClick={() => toggleDateExpanded(entryKey)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/60 px-4 py-2 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] cursor-pointer"
                                >
                                  <span>
                                    {isExpanded
                                      ? language === 'ne'
                                        ? 'कम देखाउनुहोस्'
                                        : 'Show fewer offices'
                                      : language === 'ne'
                                      ? `बाँकी ${formatLocalizedNumber(hiddenCount, 'ne')} कार्यालयहरू देखाउनुहोस्`
                                      : `Show ${hiddenCount} more office${hiddenCount === 1 ? '' : 's'}`}
                                  </span>
                                  <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                  >
                                    <polyline points="6 9 12 15 18 9" />
                                  </svg>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ALL OFFICES DIRECTORY */}
        {activeTab === 'byOffice' && (
          <div className="space-y-4">
            {/* Province Quick-Filter Chips (scrollable strip on mobile, wrapped on desktop) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <button
                type="button"
                onClick={() => setSelectedProvince('all')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  selectedProvince === 'all'
                    ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                    : 'border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]'
                }`}
              >
                <span>{language === 'ne' ? 'सबै प्रदेश' : 'All Provinces'}</span>
                <span className="font-mono tabular-nums opacity-80">({totalOfficesDisplay})</span>
              </button>

              {provinceStats.map((prov) => {
                const isSelected = selectedProvince === prov.key
                return (
                  <button
                    key={prov.key}
                    type="button"
                    onClick={() => setSelectedProvince(isSelected ? 'all' : prov.key)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                        : 'border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]'
                    }`}
                  >
                    <span>{prov.label}</span>
                    <span className="font-mono text-[10.5px] tabular-nums opacity-80">
                      {prov.totalLicenses > 0
                        ? formatLocalizedNumber(prov.totalLicenses, language)
                        : formatLocalizedNumber(prov.officeCount, language)}
                    </span>
                  </button>
                )
              })}
            </div>

            <section className="public-paper-card rounded-2xl overflow-hidden">
              {/* Controls Header */}
              <div className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/55 p-4 sm:p-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)]">
                        {language === 'ne'
                          ? 'यातायात कार्यालयगत कुल छपाइ तथ्याङ्क'
                          : 'Cumulative Office-by-Office Totals'}
                      </h2>
                      <span className="rounded-full bg-[var(--nepal-blue-soft)] px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-[var(--nepal-blue)] border border-[var(--nepal-blue)]/20">
                        {formatLocalizedNumber(filteredOffices.length, language)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {language === 'ne'
                        ? `सबै ${totalOfficesDisplay} वटा यातायात कार्यालयहरूको कुल छापिएको लाइसेन्स संख्या, ठेगाना र सम्पर्क विवरण`
                        : `All ${offices.length} transport management offices with indexed card counts, contacts, and national share`}
                    </p>
                  </div>

                  {/* Segmented Sort Control (immune to native <select> arrow/alignment quirks) */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      {language === 'ne' ? 'क्रमबद्ध:' : 'Sort:'}
                    </span>
                    <div
                      className="inline-flex flex-wrap items-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5 shadow-2xs"
                      role="group"
                      aria-label={language === 'ne' ? 'कार्यालय क्रमबद्ध' : 'Sort offices'}
                    >
                      {([
                        { id: 'records', en: 'Most Licenses', ne: 'धेरै संख्या' },
                        { id: 'recent', en: 'Recent', ne: 'पछिल्लो' },
                        { id: 'code', en: 'Code', ne: 'कोड' },
                        { id: 'name', en: 'A–Z', ne: 'नाम' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSortBy(opt.id)}
                          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                            sortBy === opt.id
                              ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {language === 'ne' ? opt.ne : opt.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Office Rows */}
              <div className="divide-y divide-[var(--border-default)]/70">
                {filteredOffices.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-xs sm:text-sm font-medium text-[var(--text-muted)]">
                      {language === 'ne'
                        ? 'तपाईंको खोजी अनुसार कुनै कार्यालय फेला परेन।'
                        : 'No transport office matches your filter criteria.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('')
                        setSelectedProvince('all')
                      }}
                      className="mt-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-1.5 text-xs font-bold text-[var(--nepal-blue)] hover:border-[var(--nepal-blue)] transition cursor-pointer"
                    >
                      {language === 'ne' ? 'सबै कार्यालय देखाउनुहोस्' : 'Show all offices'}
                    </button>
                  </div>
                ) : (
                  filteredOffices.map((office) => {
                    const count = officeCounts[office.code] || 0
                    const nationalShare =
                      totalRecords > 0 ? ((count / totalRecords) * 100).toFixed(1) : '0.0'
                    const barWidth =
                      maxOfficeCount > 0 && count > 0
                        ? Math.max(3, Math.round((count / maxOfficeCount) * 100))
                        : 0
                    const latestBatch = latestOfficeUpdateMap[office.code]

                    return (
                      <div
                        key={office.code}
                        className="p-4 sm:px-6 transition hover:bg-[var(--bg-secondary)]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        {/* Left: Code, Name, Contacts */}
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--nepal-blue-soft)] font-mono text-sm font-black text-[var(--nepal-blue)] border border-[var(--nepal-blue)]/20">
                            {language === 'ne' ? toNepaliDigits(office.code) : office.code}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                                {language === 'ne' ? office.nameNe : office.nameEn}
                              </h3>
                              <span className="rounded-md bg-[var(--bg-secondary)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--text-muted)] border border-[var(--border-default)]">
                                {language === 'ne' ? office.provinceNe : office.provinceEn}
                              </span>
                              {latestBatch && (
                                <span className="rounded-md border border-[var(--success-border)] bg-[var(--success-bg)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--success)] tabular-nums">
                                  {language === 'ne'
                                    ? `पछिल्लो: ${formatSyncDate(latestBatch.dateStr, latestBatch.timestamp, 'ne', true)} (+${formatLocalizedNumber(latestBatch.count, 'ne')})`
                                    : `Last batch: ${formatSyncDate(latestBatch.dateStr, latestBatch.timestamp, 'en', true)} (+${formatLocalizedNumber(latestBatch.count, 'en')})`}
                                </span>
                              )}
                            </div>

                            <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[var(--text-muted)]" aria-hidden="true">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                <circle cx="12" cy="10" r="3" />
                              </svg>
                              <span>{language === 'ne' ? office.addressNe : office.addressEn}</span>
                            </div>

                            {/* Contacts & Website */}
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                              {office.phone && (
                                <a
                                  href={`tel:${office.phone.split('/')[0].replace(/[^+\d]/g, '')}`}
                                  className="inline-flex items-center gap-1 font-mono text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition"
                                >
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                  </svg>
                                  <span>{office.phone}</span>
                                </a>
                              )}
                              {office.website && (
                                <a
                                  href={normalizeWebsiteHref(office.website)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[var(--nepal-blue)] hover:underline"
                                >
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="2" y1="12" x2="22" y2="12" />
                                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                                  </svg>
                                  <span>{formatWebsiteHost(office.website)}</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Printed Count & Visible Proportional Track */}
                        <div className="flex flex-col sm:items-end justify-center sm:min-w-[210px] pt-1 sm:pt-0">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-mono tabular-nums text-xl sm:text-2xl font-black text-[var(--text-primary)]">
                              {formatLocalizedNumber(count, language)}
                            </span>
                            <span className="text-xs font-semibold text-[var(--text-muted)]">
                              {language === 'ne' ? 'लाइसेन्स' : 'licenses'}
                            </span>
                          </div>

                          <div className="mt-1.5 flex items-center gap-2 w-full sm:w-48">
                            <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700/75 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--nepal-blue)] transition-all duration-500"
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                            <span
                              className="text-[10.5px] font-mono tabular-nums font-bold text-[var(--text-muted)]"
                              title={language === 'ne' ? 'राष्ट्रिय हिस्सा' : 'Share of national total'}
                            >
                              {formatLocalizedDecimal(nationalShare, language)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </section>
          </div>
        )}

        {/* Bottom Closing CTA Card */}
        <section className="public-paper-card mt-12 overflow-hidden rounded-2xl p-6 sm:p-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--nepal-blue)] text-white shadow-xs">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)]">
            {language === 'ne'
              ? 'के तपाईंको स्मार्ट कार्ड लाइसेन्स छापियो?'
              : 'Looking for your printed smart card license?'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {language === 'ne'
              ? 'आफ्नो सवारी चालक अनुमतिपत्र नम्बर हाल्नुहोस् र आधिकारिक अभिलेखबाट छपाइ स्थिति तत्काल जाँच गर्नुहोस्।'
              : 'Enter your driving license number to search across indexed DoTM print records in milliseconds.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[var(--nepal-blue-dark)] active:scale-95"
            >
              <span>{language === 'ne' ? 'लाइसेन्स स्थिति खोजी गर्नुहोस्' : 'Search License Print Status'}</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/feedback"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]"
            >
              <span>{language === 'ne' ? 'सहायता तथा प्रतिक्रिया' : 'Feedback & Support'}</span>
            </Link>
          </div>
        </section>
      </main>

      <ScrollProgressButton />
    </div>
  )
}
