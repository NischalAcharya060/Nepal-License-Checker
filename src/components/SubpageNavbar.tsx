'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import LanguageToggle from '@/components/LanguageToggle'
import ThemeToggle from '@/components/ThemeToggle'
import type { Language } from '@/lib/i18n'

interface SubpageNavbarProps {
  language: Language
  setLanguage: (lang: Language) => void
  breadcrumbEn: string
  breadcrumbNe: string
}

/**
 * Shared sticky top navigation shell for public subpages (`/apply`, `/tutorial`),
 * featuring scroll-responsive elevation, Home/Check CTA, language toggle, and theme toggle.
 */
export default function SubpageNavbar({
  language,
  setLanguage,
  breadcrumbEn,
  breadcrumbNe,
}: SubpageNavbarProps) {
  const isNe = language === 'ne'
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`public-acrylic-bar sticky top-0 z-40 transition-shadow duration-300 print:hidden ${
        isScrolled ? 'shadow-md' : 'shadow-2xs'
      }`}
    >
      <div
        className={`mx-auto flex w-full max-w-7xl lg:max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-6 lg:px-8 transition-[padding] duration-300 ${
          isScrolled ? 'py-1.5 sm:py-2' : 'py-2 sm:py-2.5'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            prefetch={false}
            className="flex items-center gap-2 sm:gap-2.5 group min-w-0"
          >
            <Image
              src="/License-Checker-Nepal-logo.webp"
              alt="Nepal License Checker Logo"
              width={40}
              height={40}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-contain shadow-xs transition-transform group-hover:scale-105 shrink-0"
              priority
            />
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-[var(--text-primary)] truncate">
              {isNe ? 'नेपाल लाइसेन्स जाँच' : 'Nepal License Checker'}
            </span>
          </Link>
          <span className="hidden sm:inline text-[var(--border-default)]">/</span>
          <span className="hidden sm:inline-flex items-center rounded-full border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--nepal-blue)]">
            {isNe ? breadcrumbNe : breadcrumbEn}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            prefetch={false}
            className="hidden h-8 items-center gap-1.5 rounded-full border border-[var(--nepal-blue)] bg-[var(--nepal-blue)] px-3 text-[11px] font-bold text-white shadow-xs transition hover:bg-[var(--nepal-blue-mid)] active:scale-95 sm:inline-flex whitespace-nowrap"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span>{isNe ? 'प्रिन्ट जाँच गर्नुहोस्' : 'Check Print Status'}</span>
          </Link>

          <LanguageToggle
            value={language}
            onChange={setLanguage}
            size="sm"
          />

          <div className="inline-flex items-center justify-center shrink-0">
            <ThemeToggle
              size="sm"
              labels={{ light: 'Light', dark: 'Dark' }}
            />
          </div>
        </div>
      </div>
    </nav>
  )
}
