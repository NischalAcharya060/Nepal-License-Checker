'use client'

import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import Link from 'next/link'
import { SdkCodeIcon } from '@/components/SdkLogos'
import { useSwipeDownToClose } from '@/hooks/useSwipeDownToClose'
import type { Language } from '@/lib/i18n'
import { VEHICLE_CATEGORIES } from '@/lib/categories'
import VehicleCategoryIcon from '@/components/VehicleCategoryIcon'
import { formatNepalDateTime, formatTimeUntil } from '@/lib/cronHelper'

interface FooterProps {
  language: Language
  viewCount?: number | null
  dateLocale: string
  totalViewsLabel?: string
  developerCreditLabel: string
  onOpenOffices: () => void
  onOpenSms: () => void
  onOpenSample: () => void
  lastUpdatedAt?: string | null
  nextScraperRun?: string | null
  indexedRecords?: number | null
  onReset?: () => void
  onOpenFeedback?: () => void
  onOpenNpm?: () => void
  onOpenSponsor?: () => void
}

export default function Footer({
  language,
  viewCount = null,
  dateLocale,
  totalViewsLabel = 'Total Views',
  developerCreditLabel,
  onOpenOffices,
  onOpenSms,
  onOpenSample,
  lastUpdatedAt,
  nextScraperRun,
  indexedRecords,
  onReset,
  onOpenFeedback,
  onOpenNpm,
  onOpenSponsor,
}: FooterProps) {
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false)
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false)
  const [categorySearch, setCategorySearch] = useState('')
  const [categoryGroup, setCategoryGroup] = useState<'all' | 'two-wheel' | 'light' | 'commercial' | 'heavy'>('all')
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  const docsSwipe = useSwipeDownToClose({
    isOpen: isDocsModalOpen,
    onClose: () => setIsDocsModalOpen(false),
  })

  const categoriesSwipe = useSwipeDownToClose({
    isOpen: isCategoriesModalOpen,
    onClose: () => setIsCategoriesModalOpen(false),
  })

  // Close modals on Escape key & lock body scroll
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDocsModalOpen) docsSwipe.triggerClose()
        if (isCategoriesModalOpen) categoriesSwipe.triggerClose()
      }
    }
    if (isDocsModalOpen || isCategoriesModalOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isDocsModalOpen, isCategoriesModalOpen, docsSwipe, categoriesSwipe])

  const scrollToSearch = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(() => {
      const input = document.getElementById('license-number')
      if (input) {
        input.focus()
      }
    }, 350)
  }

  const handleScrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    } else if (onReset) {
      onReset()
      setTimeout(() => {
        const target = document.getElementById(sectionId)
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' })
        }
      }, 150)
    }
  }

  const isNe = language === 'ne'
  const currentYear = 2026

  const allCategories = useMemo(() => Object.values(VEHICLE_CATEGORIES), [])

  const categoryGroups = useMemo(() => {
    const groups: Record<'two-wheel' | 'light' | 'commercial' | 'heavy', Set<string>> = {
      'two-wheel': new Set(['A', 'K']),
      light: new Set(['B', 'C', 'C1', 'D', 'E']),
      commercial: new Set(['F', 'G']),
      heavy: new Set(['H', 'H1', 'H2', 'I', 'I1', 'I2', 'I3', 'J', 'J1', 'J2', 'J3', 'J4', 'J5']),
    }
    return groups
  }, [])

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase()
    return allCategories.filter((cat) => {
      if (categoryGroup !== 'all' && !categoryGroups[categoryGroup].has(cat.code)) {
        return false
      }
      if (!q) return true
      return (
        cat.code.toLowerCase().includes(q) ||
        cat.nameEn.toLowerCase().includes(q) ||
        cat.nameNe.includes(q) ||
        cat.vehiclesEn.toLowerCase().includes(q) ||
        cat.vehiclesNe.includes(q) ||
        String(cat.minAge).includes(q)
      )
    })
  }, [allCategories, categoryGroup, categoryGroups, categorySearch])

  return (
    <footer className="w-full border-t border-[var(--border-default)] bg-[var(--surface-primary)] pt-10 pb-12 print:hidden text-xs text-[var(--text-secondary)]">
      <div className="mx-auto w-full max-w-7xl lg:max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Top Landscape Header: Brand Info + Operational Status + Action Buttons */}
        <div className="pb-8 border-b border-[var(--border-default)]/70 space-y-5">
          {/* Top Row: Brand Identity & Live Status */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <Image
                src="/License-Checker-Nepal-logo.webp"
                alt="Nepal License Checker Logo"
                width={48}
                height={48}
                className="h-12 w-12 rounded-2xl shadow-xs object-contain shrink-0 border border-[var(--border-default)]/60 bg-[var(--surface-primary)] p-0.5"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black text-[var(--text-primary)] tracking-tight whitespace-nowrap">
                    {isNe ? 'नेपाल लाइसेन्स जाँच' : 'Nepal License Checker'}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{isNe ? 'DOTM लाइभ सिङ्क' : 'DOTM Live Sync'}</span>
                  </span>
                  <span className="rounded-full bg-[var(--nepal-blue)]/15 px-2.5 py-0.5 text-[10px] font-bold text-[var(--nepal-blue)] border border-[var(--nepal-blue)]/25 shrink-0">
                    MIT Open Source
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                  {isNe
                    ? 'यातायात व्यवस्था विभाग (DOTM) को सार्वजनिक छपाइ सूची खोज्न बनाइएको खुला तथा स्वतन्त्र नागरिक सेवा।'
                    : 'Independent civic platform mirroring Department of Transport Management (DOTM) smart card print records.'}
                </p>
              </div>
            </div>

            {/* Operational Sync Status Chips */}
            <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5 shrink-0">
              {lastUpdatedAt && (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--text-secondary)] shadow-2xs">
                  <span className="text-[var(--text-muted)]">{isNe ? 'पछिल्लो अद्यावधिक:' : 'Last batch:'}</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {new Date(lastUpdatedAt).toLocaleDateString(dateLocale, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              )}
              {nextScraperRun && (
                <div
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 text-[10.5px] font-medium text-[var(--text-secondary)] shadow-2xs cursor-help"
                  title={`${isNe ? 'अर्को तालिकाबद्ध सिङ्क:' : 'Next scheduled sync:'} ${formatNepalDateTime(nextScraperRun, isNe ? 'ne' : 'en')} (NPT)`}
                >
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--nepal-blue)]" />
                  <span className="text-[var(--text-muted)]">{isNe ? 'अर्को सिङ्क:' : 'Next sync:'}</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {new Date(nextScraperRun).toLocaleDateString(dateLocale, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    <span className="text-[var(--nepal-blue)] font-bold">({formatTimeUntil(nextScraperRun, isNe ? 'ne' : 'en')})</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons Toolbar */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-default)]/50">
            <button
              type="button"
              onClick={scrollToSearch}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-bold transition active:scale-95 cursor-pointer shadow-xs shadow-blue-600/25"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>{isNe ? 'लाइसेन्स जाँच्नुहोस्' : 'Check a License'}</span>
            </button>

            <Link
              href="/apply"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 transition hover:bg-indigo-500/20 active:scale-95 shadow-2xs"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
              <span>{isNe ? 'अनलाइन आवेदन (eDLVRS)' : 'Apply Online (eDLVRS)'}</span>
            </Link>

            {onOpenNpm && (
              <button
                type="button"
                onClick={onOpenNpm}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95 shadow-2xs cursor-pointer group"
              >
                <SdkCodeIcon className="h-3.5 w-3.5 text-[var(--nepal-blue)] transition-transform group-hover:scale-110" />
                <span>{isNe ? 'विकासकर्ता SDKs' : 'Developer SDKs'}</span>
              </button>
            )}

            <a
              href="/developer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95 shadow-2xs cursor-pointer group"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              <span>{isNe ? 'विकासकर्ता पोर्टल (API Key)' : 'Developer Portal (API Key)'}</span>
            </a>

            <a
              href="https://github.com/NischalAcharya060/Nepal-License-Checker"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95 shadow-2xs"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
              <span>{isNe ? 'गिटहब रिपो' : 'Star on GitHub'}</span>
            </a>

            {onOpenSponsor && (
              <button
                type="button"
                onClick={onOpenSponsor}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 transition active:scale-95 shadow-2xs cursor-pointer group"
                title={
                  isNe
                    ? 'परियोजनालाई .com डोमेन र होस्टिङका लागि सहयोग गर्नुहोस् (eSewa / Khalti)'
                    : 'Help fund our .com domain and reliable hosting via eSewa or Khalti'
                }
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-rose-500 transition-transform group-hover:scale-125">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span>{isNe ? 'सहयोग (Sponsor)' : 'Sponsor Project'}</span>
              </button>
            )}

            {onOpenFeedback ? (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95 shadow-2xs cursor-pointer"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>{isNe ? 'प्रतिक्रिया' : 'Contact / Feedback'}</span>
              </button>
            ) : (
              <a
                href="/feedback"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95 shadow-2xs"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>{isNe ? 'प्रतिक्रिया' : 'Contact / Feedback'}</span>
              </a>
            )}

            <a
              href="https://github.com/NischalAcharya060/Nepal-License-Checker/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--nepal-red)] hover:text-[var(--nepal-red)] active:scale-95 shadow-2xs sm:ml-auto"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-red)]">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{isNe ? 'समस्या रिपोर्ट' : 'Report Bug'}</span>
            </a>
          </div>
        </div>

        {/* Flat Landscape Directory: 4 Wide Columns (No Boxes) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 py-8 border-b border-[var(--border-default)]/70">
          {/* Column 1: Services & Tools */}
          <div className="space-y-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--nepal-blue)]" />
              <span>{isNe ? 'सेवा तथा उपकरणहरू' : 'Services & Tools'}</span>
            </div>
            <ul className="space-y-2 text-xs">
              <Link
              href="/apply"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 transition hover:bg-indigo-500/20 active:scale-95 shadow-2xs"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
              <span>{isNe ? 'अनलाइन आवेदन (eDLVRS)' : 'Apply Online (eDLVRS)'}</span>
            </Link>

            {onOpenNpm && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenNpm}
                    className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                  >
                    <SdkCodeIcon className="h-3.5 w-3.5 text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110" />
                    <span>{isNe ? 'विकासकर्ता SDKs (TS, Python, PHP)' : 'Developer SDKs (TS, Python, PHP)'}</span>
                  </button>
                </li>
              )}
              <li>
                <Link
                  href="/apply"
                  prefetch={false}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-500 shrink-0 transition-transform group-hover:scale-110" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="12" y1="18" x2="12" y2="12" />
                    <line x1="9" y1="15" x2="15" y2="15" />
                  </svg>
                  <span>{isNe ? 'अनलाइन आवेदन गाइड (eDLVRS)' : 'Apply Online Guide (eDLVRS)'}</span>
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenOffices}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
                    <path d="M9 22v-4h6v4" />
                    <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
                  </svg>
                  <span>{isNe ? 'यातायात कार्यालयहरूको सूची' : 'Transport Offices Directory'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSms}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                    <line x1="12" y1="18" x2="12.01" y2="18" />
                  </svg>
                  <span>{isNe ? 'एसएमएस सेवा गाइड (३३००१)' : 'SMS Inquiry Guide (33001)'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSample}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <rect x="3" y="4" width="18" height="16" rx="3" />
                    <circle cx="9" cy="10" r="2" />
                    <path d="M15 8h2M15 12h2M7 16h10" />
                  </svg>
                  <span>{isNe ? 'लाइसेन्स नम्बर ढाँचा गाइड' : 'License Number Format Sample'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsDocsModalOpen(true)}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                  <span>{isNe ? 'लाइसेन्स लिन चाहिने कागजात' : 'Required Documents Checklist'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsCategoriesModalOpen(true)}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="2" x2="12" y2="22" />
                    <path d="M12 12 19.07 4.93M12 12 4.93 4.93" />
                  </svg>
                  <span>{isNe ? 'सवारी साधनका वर्गहरू (A, B, C...)' : 'Vehicle Categories Breakdown'}</span>
                </button>
              </li>
              {onOpenSponsor && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenSponsor}
                    className="group flex items-center gap-2 text-left font-medium text-rose-600 dark:text-rose-400 hover:underline transition cursor-pointer w-full"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" className="text-rose-500 shrink-0 transition-transform group-hover:scale-125">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                    <span>{isNe ? 'परियोजनालाई सहयोग (eSewa / Khalti)' : 'Support Portal (eSewa / Khalti)'}</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Column 2: Government & Official Links */}
          <div className="space-y-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--nepal-red)]" />
              <span>{isNe ? 'सरकारी तथा आधिकारिक पोर्टलहरू' : 'Official Portals'}</span>
            </div>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="https://edlvrs.dotm.gov.np/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition font-medium"
                >
                  <span className="truncate">{isNe ? 'eDLVRS (सबै प्रदेश आवेदन पोर्टल)' : 'eDLVRS (All Provinces Portal)'}</span>
                  <span className="text-[10px] text-[var(--text-muted)] group-hover:text-[var(--nepal-blue)] transition">↗</span>
                </a>
              </li>
              <li>
                <a
                  href="https://dotm.gov.np"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition font-medium"
                >
                  <span className="truncate">{isNe ? 'यातायात व्यवस्था विभाग (DOTM)' : 'DOTM Official Portal'}</span>
                  <span className="text-[10px] text-[var(--text-muted)] group-hover:text-[var(--nepal-blue)] transition">↗</span>
                </a>
              </li>
              <li>
                <a
                  href="https://dotm.gov.np/category/details-of-printed-licenses/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition font-medium"
                >
                  <span className="truncate">{isNe ? 'छपाइ भएका लाइसेन्सको सूची' : 'Printed License Notices (PDF)'}</span>
                  <span className="text-[10px] text-[var(--text-muted)] group-hover:text-[var(--nepal-blue)] transition">↗</span>
                </a>
              </li>
              <li>
                <a
                  href="https://nagarikapp.gov.np"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition font-medium"
                >
                  <span className="truncate">{isNe ? 'नागरिक एप (डिजिटल लाइसेन्स)' : 'Nagarik App (Digital License)'}</span>
                  <span className="text-[10px] text-[var(--text-muted)] group-hover:text-[var(--nepal-blue)] transition">↗</span>
                </a>
              </li>
              <li>
                <a
                  href="https://traffic.nepalpolice.gov.np"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition font-medium"
                >
                  <span className="truncate">{isNe ? 'ट्राफिक प्रहरी महाशाखा (E-Challan)' : 'Traffic Police Nepal'}</span>
                  <span className="text-[10px] text-[var(--text-muted)] group-hover:text-[var(--nepal-blue)] transition">↗</span>
                </a>
              </li>
              <li>
                <a
                  href="https://mopit.gov.np"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition font-medium"
                >
                  <span className="truncate">{isNe ? 'भौतिक पूर्वाधार तथा यातायात मन्त्रालय' : 'Ministry of Transport (MOPIT)'}</span>
                  <span className="text-[10px] text-[var(--text-muted)] group-hover:text-[var(--nepal-blue)] transition">↗</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Help & Verification Guide */}
          <div className="space-y-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--nepal-blue)]" />
              <span>{isNe ? 'सहयोग र निर्देशिका' : 'Help & Information'}</span>
            </div>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => handleScrollToSection('how-to-check')}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>{isNe ? 'चरणबद्ध जाँच विधि (भिडियो)' : 'How-to Check Video Guide'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleScrollToSection('faq')}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span>{isNe ? 'प्रायः सोधिने प्रश्नहरू (FAQs)' : 'Frequently Asked Questions'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleScrollToSection('testimonials')}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-amber-500 transition cursor-pointer w-full"
                >
                  <span className="text-amber-500 text-xs shrink-0">⭐</span>
                  <span>{isNe ? 'नागरिक समीक्षा तथा टेस्टिमोनियल' : 'Citizen Reviews & Testimonials'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={scrollToSearch}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <span>{isNe ? 'नयाँ नम्बर जाँच्नुहोस्' : 'Check Another Number'}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleScrollToSection('faq')}
                  className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>{isNe ? 'छपाइ हुन किन समय लाग्छ?' : 'Why is Printing Delayed?'}</span>
                </button>
              </li>
              <li>
                {onOpenFeedback ? (
                  <button
                    type="button"
                    onClick={onOpenFeedback}
                    className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer w-full"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>{isNe ? 'समस्या सोधपुछ / प्रतिक्रिया फारम' : 'Help & Feedback Form'}</span>
                  </button>
                ) : (
                  <a
                    href="/feedback"
                    className="group flex items-center gap-2 text-left font-medium text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] transition w-full"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] shrink-0 transition-transform group-hover:scale-110">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>{isNe ? 'समस्या सोधपुछ / प्रतिक्रिया फारम' : 'Help & Feedback Form'}</span>
                  </a>
                )}
              </li>
            </ul>
          </div>

          {/* Column 4: Civic Tech & Privacy */}
          <div className="space-y-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
              <span>{isNe ? 'पारदर्शिता र सुरक्षा' : 'Trust & Transparency'}</span>
            </div>
            <div className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              <div className="flex items-start gap-2">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--success)] mt-0.5 shrink-0">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>
                  {isNe
                    ? '१००% व्यक्तिगत गोपनीयता: कुनै पनि खोज इतिहास वा व्यक्तिगत विवरण भण्डारण हुँदैन।'
                    : '100% Privacy Focused: Queries are checked against public indices; no personal data is stored.'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)] mt-0.5 shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                  <line x1="9" y1="9" x2="9.01" y2="9" />
                  <line x1="15" y1="9" x2="15.01" y2="9" />
                </svg>
                <span>
                  {isNe
                    ? 'निःशुल्क नागरिक सेवा: विज्ञापनरहित र दर्ता बिना सिधै प्रयोग गर्न सकिने।'
                    : 'Zero Ads & Always Free: Built purely as a community civic service.'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-red)] mt-0.5 shrink-0">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span>
                  {isNe
                    ? 'नेपाली नागरिकहरूको समय र झन्झट बचाउने उद्देश्यले निर्माण गरिएको।'
                    : 'Developed for simplicity, reliability, and speed across devices.'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Flat Civic Notice & Legal Disclaimer (No Box) */}
        <div className="py-5 border-b border-[var(--border-default)]/60 text-[11px] leading-relaxed text-[var(--text-secondary)] flex items-start gap-2.5">
          <div className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[var(--nepal-red)]/10 text-[var(--nepal-red)]">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div>
            <span className="font-bold text-[var(--text-primary)]">
              {isNe ? 'सार्वजनिक सूचना तथा गैर-सरकारी घोषणा (Civic Disclaimer): ' : 'Official Notice & Non-Affiliation Disclaimer: '}
            </span>
            <span>
              {isNe
                ? 'यो वेबसाइट नेपाल सरकार, भौतिक पूर्वाधार तथा यातायात मन्त्रालय वा यातायात व्यवस्था विभाग (DOTM) को आधिकारिक वेबसाइट होइन। यो नागरिकहरूको सहजताका लागि विभागद्वारा सार्वजनिक रूपमा प्रकाशित छपाइ सूचीहरू (dotm.gov.np) लाई डिजिटल रूपमा खोजी गर्न बनाइएको एक स्वतन्त्र खुला-स्रोत नागरिक सेवा हो। कुनै पनि कानूनी वा आधिकारिक प्रमाणीकरणका लागि सम्बन्धित यातायात व्यवस्था कार्यालयमै सम्पर्क राख्नुहोस्।'
                : 'Nepal License Checker is an independent community project created to help citizens search publicly released print lists from the Department of Transport Management (DOTM), Government of Nepal. It is not affiliated with, authorized by, or endorsed by any government entity. For official inquiries or collection, please visit your local transport office.'}
            </span>
          </div>
        </div>

        {/* Bottom Landscape Attribution & Status Bar (Flat) */}
        <div className="pt-5 pb-14 sm:pb-4 lg:pr-14 flex flex-col items-center justify-between gap-4 sm:flex-row text-[11px] text-[var(--text-muted)] text-center sm:text-left">
          {/* Left: Copyright & Developer Link */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span className="font-semibold text-[var(--text-primary)]">
              © {currentYear} Nepal License Checker
            </span>
            <span>·</span>
            <span className="font-mono text-[10px] rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 border border-[var(--border-default)]">
              v2.0.0
            </span>
            <span>·</span>
            <span>{developerCreditLabel}</span>
            <a
              href="https://acharyanischal.com.np/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--nepal-blue)] hover:underline inline-flex items-center gap-0.5"
            >
              <span>Nischal Acharya</span>
            </a>
            <span>·</span>
            <Link href="/privacy" prefetch={false} className="hover:text-[var(--nepal-blue)] hover:underline">
              {isNe ? 'गोपनीयता नीति' : 'Privacy Policy'}
            </Link>
            <span>·</span>
            <Link href="/terms" prefetch={false} className="hover:text-[var(--nepal-blue)] hover:underline">
              {isNe ? 'सर्तहरू' : 'Terms'}
            </Link>
          </div>

          {/* Right: Live Stats Badges */}
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            {viewCount !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 font-medium text-[var(--text-secondary)] shadow-2xs">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>{viewCount.toLocaleString(dateLocale)} {totalViewsLabel}</span>
              </span>
            )}

            {typeof indexedRecords === 'number' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 font-medium text-[var(--text-secondary)] shadow-2xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                <span>
                  {indexedRecords.toLocaleString(dateLocale)} {isNe ? 'अभिलेख अनुक्रमणिकामा' : 'Records Indexed'}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Required Documents Modal */}
      {mounted && docsSwipe.isRendered && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNe ? 'लाइसेन्स लिन चाहिने कागजात' : 'Required Documents Checklist'}
        >
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-md"
            style={docsSwipe.backdropStyle}
            onClick={docsSwipe.triggerClose}
            aria-hidden="true"
          />
          <div
            style={docsSwipe.modalStyle}
            className="public-acrylic-modal relative flex flex-col w-full max-w-xl max-h-[83vh] sm:max-h-[85vh] overflow-hidden rounded-t-[24px] sm:rounded-2xl pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile handle indicator & Swipe Down zone */}
            <div
              className="w-full pt-3 pb-1 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none sm:hidden"
              {...docsSwipe.handleProps}
            >
              <div className="w-12 h-1.5 bg-[var(--border-default)] hover:bg-[var(--text-muted)] rounded-full transition-colors" />
              <span className="text-[10px] text-[var(--text-muted)] mt-1 font-medium opacity-65 tracking-tight">
                {isNe ? 'बन्द गर्न तल तान्नुहोस्' : 'Swipe down to close'}
              </span>
            </div>

            {/* Header */}
            <div
              className="flex items-center justify-between border-b border-[var(--border-default)] px-5 sm:px-6 py-3.5 sm:py-4 bg-[var(--bg-secondary)]/50 select-none"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nepal-blue)] text-white shadow-xs">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-tight">
                    {isNe ? 'लाइसेन्स लिन लैजानुपर्ने कागजातहरू' : 'Documents Required for Collection'}
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1">
                    {isNe ? 'यातायात कार्यालय जानुअघि यी सक्कल कागजातहरू साथमा राख्नुहोस्' : 'Ensure you carry these original documents to the transport office'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={docsSwipe.triggerClose}
                className="flex min-h-[40px] min-w-[40px] h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--border-default)]/50 transition cursor-pointer border border-[var(--border-default)] active:scale-95 shrink-0 ml-2"
                aria-label={isNe ? 'बन्द गर्नुहोस्' : 'Close'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Content List */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-3 sm:space-y-3.5 text-xs flex-1 overscroll-contain">
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3.5 flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--nepal-blue)] text-white font-bold text-xs">
                  1
                </span>
                <div>
                  <div className="font-bold text-[var(--text-primary)] text-sm mb-0.5">
                    {isNe ? 'सक्कल नेपाली नागरिकता प्रमाणपत्र' : 'Original Nepali Citizenship Card'}
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {isNe
                      ? 'तपाईंको पहिचान प्रमाणित गर्न सक्कल नागरिकता अनिवार्य चाहिन्छ। प्रतिलिपि वा फोटोकपी मात्र भएमा कार्ड दिइँदैन।'
                      : 'Physical citizenship card is strictly required to verify identity at the distribution counter. Photocopies are not accepted.'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3.5 flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--nepal-blue)] text-white font-bold text-xs">
                  2
                </span>
                <div>
                  <div className="font-bold text-[var(--text-primary)] text-sm mb-0.5">
                    {isNe ? 'राजस्व दस्तुर तिरेको सक्कल रसिद' : 'Original Revenue / Bank Voucher'}
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {isNe
                      ? 'लाइसेन्स परीक्षा उत्तीर्ण गर्दा वा नवीकरण गर्दा यातायात कार्यालय वा बैंकमा राजस्व बुझाएको सक्कल रसिद।'
                      : 'The physical payment receipt or bank voucher issued when paying license examination/renewal fees.'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3.5 flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--nepal-blue)] text-white font-bold text-xs">
                  3
                </span>
                <div>
                  <div className="font-bold text-[var(--text-primary)] text-sm mb-0.5">
                    {isNe ? 'पुरानो सवारी चालक अनुमतिपत्र (आवश्यक भएमा)' : 'Previous Driving License (If Applicable)'}
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {isNe
                      ? 'यदि तपाईंले पुरानो लाइसेन्स नवीकरण (Renewal) वा नयाँ वर्ग थप (Add Category) गर्नुभएको हो भने पुरानो कार्ड कार्यालयमा फिर्ता बुझाउनुपर्छ।'
                      : 'Required if you applied for license renewal or category addition; the old license card must be surrendered.'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3.5 flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--nepal-blue)] text-white font-bold text-xs">
                  4
                </span>
                <div>
                  <div className="font-bold text-[var(--text-primary)] text-sm mb-0.5">
                    {isNe ? 'बायोमेट्रिक टोकन वा आवेदन स्लिप' : 'Biometrics Slip / Application Token'}
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {isNe
                      ? 'बायोमेट्रिक दिँदा कार्यालयले प्रदान गरेको स्लिप। यसले कर्मचारीहरूलाई तपाईंको कार्ड भएको बाकस तुरुन्तै फेला पार्न मद्दत गर्छ।'
                      : 'Token slip provided during biometrics. Helps transport staff quickly locate your printed card packet.'}
                  </p>
                </div>
              </div>

              {/* Office hours tip */}
              <div className="rounded-xl bg-[var(--nepal-blue-soft)] border border-[var(--nepal-blue)]/20 p-3 text-[11px] leading-relaxed text-[var(--nepal-blue)] flex items-start gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5">
                  <path d="M9 18h6" />
                  <path d="M10 22h4" />
                  <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
                </svg>
                <div>
                  <span className="font-bold">{isNe ? 'कार्यालय समय सुझाव: ' : 'Helpful Visiting Tips: '}</span>
                  <span>
                    {isNe
                      ? 'यातायात कार्यालयहरू आइतबारदेखि बिहीबार बिहान १० देखि ५ बजेसम्म र शुक्रबार बिहान १० देखि ३ बजेसम्म खुल्छन्। कार्ड संकलनका लागि स्वयं सेवाग्राही उपस्थित हुनुपर्छ।'
                      : 'Transport offices operate Sunday to Thursday 10:00 AM - 5:00 PM, and Friday 10:00 AM - 3:00 PM. The applicant must appear in person.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-[var(--border-default)] p-3.5 sm:p-4 bg-[var(--bg-secondary)]/50 flex justify-end">
              <button
                type="button"
                onClick={docsSwipe.triggerClose}
                className="w-full sm:w-auto rounded-xl bg-[var(--text-primary)] px-4 py-2.5 sm:py-2 font-semibold text-[var(--surface-primary)] transition hover:opacity-90 active:scale-95 cursor-pointer text-xs text-center"
              >
                {isNe ? 'बुझेँ (बन्द गर्नुहोस्)' : 'Got it (Close)'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Vehicle Categories Breakdown Modal */}
      {mounted && categoriesSwipe.isRendered && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNe ? 'सवारी साधनका वर्गहरू' : 'Vehicle Categories Breakdown'}
        >
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-md"
            style={categoriesSwipe.backdropStyle}
            onClick={categoriesSwipe.triggerClose}
            aria-hidden="true"
          />
          <div
            style={categoriesSwipe.modalStyle}
            className="public-acrylic-modal relative flex flex-col w-full max-w-6xl max-h-[85vh] sm:max-h-[90vh] overflow-hidden rounded-t-[24px] sm:rounded-2xl pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile handle indicator & Swipe Down zone */}
            <div
              className="w-full pt-3 pb-1 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none sm:hidden"
              {...categoriesSwipe.handleProps}
            >
              <div className="w-12 h-1.5 bg-[var(--border-default)] hover:bg-[var(--text-muted)] rounded-full transition-colors" />
              <span className="text-[10px] text-[var(--text-muted)] mt-1 font-medium opacity-65 tracking-tight">
                {isNe ? 'बन्द गर्न तल तान्नुहोस्' : 'Swipe down to close'}
              </span>
            </div>

            {/* Header */}
            <div
              className="flex items-center justify-between border-b border-[var(--border-default)] px-5 sm:px-6 py-3.5 sm:py-4 bg-[var(--bg-secondary)]/50 select-none"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nepal-blue)] text-white shadow-xs">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="2" x2="12" y2="22" />
                    <path d="M12 12 19.07 4.93M12 12 4.93 4.93" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-tight">
                    {isNe ? 'नेपाल सवारी चालक अनुमतिपत्र वर्गहरू' : 'Nepal Driving License Categories'}
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1">
                    {isNe ? 'यातायात व्यवस्था विभाग अनुसार सवारी साधनका आधिकारिक वर्गहरू' : 'Official vehicle classifications recognized by DOTM Nepal'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={categoriesSwipe.triggerClose}
                className="flex min-h-[40px] min-w-[40px] h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--border-default)]/50 transition cursor-pointer border border-[var(--border-default)] active:scale-95 shrink-0 ml-2"
                aria-label={isNe ? 'बन्द गर्नुहोस्' : 'Close'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Search & Group Filter Bar */}
            <div className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/35 px-4 sm:px-6 py-3 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    placeholder={isNe ? 'कोड (जस्तै A, J1) वा सवारीको नाम खोज्नुहोस्...' : 'Search by code (e.g. A, C1, J2) or vehicle name...'}
                    className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] pl-9 pr-8 text-xs outline-none transition focus:border-[var(--nepal-blue)] focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                  />
                  {categorySearch && (
                    <button
                      type="button"
                      onClick={() => setCategorySearch('')}
                      aria-label={isNe ? 'खोज मेटाउनुहोस्' : 'Clear search'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  )}
                </div>
                <span className="hidden sm:inline-flex items-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--text-secondary)] shrink-0">
                  {isNe ? `${filteredCategories.length} / ${allCategories.length} वर्ग` : `${filteredCategories.length} of ${allCategories.length} categories`}
                </span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {[
                  { id: 'all' as const, labelEn: 'All Classes', labelNe: 'सबै वर्ग', count: allCategories.length },
                  { id: 'two-wheel' as const, labelEn: '2-Wheelers (A, K)', labelNe: 'दुई पाङ्ग्रे (A, K)', count: categoryGroups['two-wheel'].size },
                  { id: 'light' as const, labelEn: 'Light & 3-Wheel (B–E)', labelNe: 'साना तथा कृषि (B–E)', count: categoryGroups.light.size },
                  { id: 'commercial' as const, labelEn: 'Bus & Truck (F, G)', labelNe: 'बस तथा ट्रक (F, G)', count: categoryGroups.commercial.size },
                  { id: 'heavy' as const, labelEn: 'Heavy Equipment (H–J5)', labelNe: 'हेभी मेसिनरी (H–J5)', count: categoryGroups.heavy.size },
                ].map((tab) => {
                  const isActive = categoryGroup === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryGroup(tab.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition shrink-0 cursor-pointer border ${
                        isActive
                          ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue)] text-white shadow-2xs'
                          : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{isNe ? tab.labelNe : tab.labelEn}</span>
                      <span className={`font-mono text-[10px] ${isActive ? 'text-white/85' : 'text-[var(--text-muted)]'}`}>
                        ({tab.count})
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Grid of Categories */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 overscroll-contain">
              {filteredCategories.length === 0 ? (
                <div className="py-10 text-center text-xs sm:text-sm text-[var(--text-muted)]">
                  {isNe ? 'तपाईंले खोज्नुभएको वर्ग फेला परेन।' : 'No vehicle category matched your filter.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
                  {filteredCategories.map((cat) => {
                    const ageBadgeClass =
                      cat.minAge <= 16
                        ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : cat.minAge <= 18
                          ? 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                          : 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300'

                    return (
                      <div
                        key={cat.code}
                        className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3 sm:p-3.5 hover:border-[var(--nepal-blue)]/40 transition flex flex-col justify-between"
                      >
                        <div className="flex items-center gap-2.5 mb-2">
                          <span className="flex h-7 min-w-7 px-1 shrink-0 items-center justify-center rounded-lg bg-[var(--nepal-blue)] text-white font-mono font-extrabold text-xs shadow-2xs">
                            {cat.code}
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-xs text-[var(--text-primary)] block leading-tight">
                              {isNe ? cat.nameNe : cat.nameEn}
                            </span>
                            <span className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none ${ageBadgeClass}`}>
                              {isNe ? `न्यूनतम उमेर ${cat.minAge}+ वर्ष` : `Min. Age ${cat.minAge}+ yrs`}
                            </span>
                          </div>
                          <span
                            className="flex h-8 w-10 shrink-0 items-center justify-center rounded-md border"
                            style={{
                              borderColor: `${cat.color}45`,
                              backgroundColor: `${cat.color}16`,
                            }}
                            aria-hidden="true"
                          >
                            <VehicleCategoryIcon icon={cat.icon} className="h-5 w-7" />
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                          {isNe ? cat.vehiclesNe : cat.vehiclesEn}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-[var(--border-default)] p-3.5 sm:p-4 bg-[var(--bg-secondary)]/50 flex justify-end">
              <button
                type="button"
                onClick={categoriesSwipe.triggerClose}
                className="w-full sm:w-auto rounded-xl bg-[var(--text-primary)] px-4 py-2.5 sm:py-2 font-semibold text-[var(--surface-primary)] transition hover:opacity-90 active:scale-95 cursor-pointer text-xs text-center"
              >
                {isNe ? 'बन्द गर्नुहोस्' : 'Close Guide'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </footer>
  )
}
