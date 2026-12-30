'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import SubpageNavbar from '@/components/SubpageNavbar'
import ScrollProgressButton from '@/components/ScrollProgressButton'
import { useInViewOnce } from '@/hooks/useInViewOnce'
import { applyLanguageToDom, useLanguage } from '@/lib/language'

export interface TutorialStep {
  title: string
  titleNe: string
  body: string
  bodyNe: string
}

interface TutorialClientProps {
  steps: TutorialStep[]
}

export default function TutorialClient({ steps }: TutorialClientProps) {
  const { language, setLanguage } = useLanguage()
  const isNe = language === 'ne'
  const { ref: stepsRef, inView: stepsInView } = useInViewOnce<HTMLElement>()

  useEffect(() => {
    applyLanguageToDom(language)
  }, [language])

  return (
    <div className="public-canvas relative min-h-screen flex flex-col overflow-x-clip">
      <SubpageNavbar
        language={language}
        setLanguage={setLanguage}
        breadcrumbEn="Video Tutorial"
        breadcrumbNe="भिडियो ट्युटोरियल"
      />

      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {/* Header */}
        <header className="mb-5 animate-rise-in">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nepal-blue)]/10 border border-[var(--nepal-blue)]/20 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nepal-blue)]">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            {isNe ? '२५ सेकेन्डको ट्युटोरियल' : '25-second tutorial'}
          </span>
          <h1 className="mt-2.5 text-xl font-black tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {isNe
              ? 'सवारी चालक अनुमतिपत्र छापिएको कि छैन कसरी जाँच्ने?'
              : 'How to Check if Your Nepal Driving Licence is Printed'}
          </h1>
          <p
            lang={isNe ? 'en' : 'ne'}
            className="mt-1 text-sm font-bold text-[var(--nepal-blue)]"
          >
            {isNe
              ? 'How to Check if Your Nepal Driving Licence is Printed'
              : 'सवारी चालक अनुमतिपत्र छापिएको कि छैन कसरी जाँच्ने?'}
          </p>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            {isNe
              ? 'लाइसेन्स नम्बर हाल्नेदेखि नतिजा हेर्नेसम्मको पूरा प्रक्रिया भिडियोमा हेर्नुहोस् र गृहपृष्ठमा तुरुन्तै जाँच गर्नुहोस्।'
              : 'Watch the full flow — from entering your licence number to reading the result — then try it yourself on the home page.'}
          </p>
        </header>

        {/* Watch page: the video IS the main content of this page */}
        <div
          className="public-paper-card animate-rise-in overflow-hidden rounded-2xl"
          style={{ animationDelay: '70ms' }}
        >
          <video
            className="aspect-video w-full bg-black"
            controls
            preload="metadata"
            playsInline
            poster="/tutorial/tutorial-poster.webp"
          >
            <source src="/tutorial/tutorial.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>

          <div className="border-t border-[var(--border-default)] px-4 py-3 sm:px-5 flex items-center justify-between gap-2">
            <p className="text-xs leading-5 text-[var(--text-muted)]">
              {isNe
                ? 'स्मार्ट कार्ड लाइसेन्स छपाइ स्थिति जाँच्ने तरिका · DOTM नेपाल'
                : 'How to check your smart card licence print status · DOTM Nepal'}
            </p>
            <span className="rounded-md bg-[var(--bg-secondary)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--text-secondary)]">
              0:25
            </span>
          </div>
        </div>

        {/* CTA */}
        <div
          className="mt-4 flex flex-col gap-2.5 sm:flex-row animate-rise-in"
          style={{ animationDelay: '130ms' }}
        >
          <Link
            href="/"
            prefetch={false}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--nepal-blue-mid)] hover:shadow-lg active:translate-y-0"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            {isNe ? 'अहिले नै लाइसेन्स स्थिति जाँच्नुहोस्' : 'Check My Licence Status Now'}
          </Link>
          <Link
            href="/#how-to-check"
            prefetch={false}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--nepal-blue)] hover:bg-[var(--nepal-blue-soft)] hover:text-[var(--nepal-blue)] active:scale-95"
          >
            {isNe ? 'लिखित चरणहरू पढ्नुहोस्' : 'Read the Written Steps'}
          </Link>
        </div>

        {/* Steps recap */}
        <section
          ref={stepsRef}
          aria-labelledby="steps-heading"
          className={`public-paper-card mt-6 overflow-hidden rounded-2xl ${
            stepsInView ? 'reveal-visible' : 'reveal-hidden'
          }`}
        >
          <div className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/65 px-5 py-3.5 sm:px-6">
            <h2 id="steps-heading" className="text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
              {isNe ? 'भिडियोमा देखाइएका चरणहरू' : 'Steps shown in the video'}
            </h2>
            <p lang={isNe ? 'en' : 'ne'} className="text-xs font-semibold text-[var(--text-secondary)]">
              {isNe ? 'Steps shown in the video' : 'भिडियोमा देखाइएका चरणहरू'}
            </p>
          </div>
          <ol className="divide-y divide-[var(--border-default)]/70">
            {steps.map((s, idx) => (
              <li
                key={idx}
                className={`group flex gap-4 px-5 py-4 sm:px-6 transition-colors duration-200 hover:bg-[var(--bg-secondary)]/45 ${
                  stepsInView ? 'reveal-visible' : 'reveal-hidden'
                }`}
                style={{ transitionDelay: stepsInView ? `${idx * 65}ms` : '0ms' }}
              >
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[var(--nepal-blue)] font-mono tabular-nums text-sm font-bold text-white shadow-sm transition-transform duration-200 group-hover:scale-110">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {isNe ? s.titleNe : s.title}
                    <span lang={isNe ? 'en' : 'ne'} className="ml-2 font-semibold text-[var(--nepal-blue)]">
                      {isNe ? s.title : s.titleNe}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm leading-6 text-[var(--text-secondary)]">
                    {isNe ? s.bodyNe : s.body}
                  </p>
                  <p lang={isNe ? 'en' : 'ne'} className="mt-0.5 text-xs leading-5 text-[var(--text-muted)]">
                    {isNe ? s.body : s.bodyNe}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Footer note */}
        <div className="mt-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-3 text-[11px] leading-5 text-[var(--text-muted)]">
          <Image
            src="/nepal-flag-waving-realistic.svg"
            alt=""
            aria-hidden
            width={16}
            height={20}
            className="mr-1.5 inline-block h-5 w-4 align-middle"
          />
          {isNe ? (
            <>
              यो स्वतन्त्र सहायता उपकरण हो। तथ्याङ्क{' '}
              <a
                href="https://dotm.gov.np/category/details-of-printed-licenses/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[var(--nepal-blue)] underline underline-offset-2 hover:opacity-80"
              >
                dotm.gov.np
              </a>{' '}
              बाट नियमित अद्यावधिक गरिन्छ।
            </>
          ) : (
            <>
              This site is an independent verification tool. Data is mirrored from{' '}
              <a
                href="https://dotm.gov.np/category/details-of-printed-licenses/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[var(--nepal-blue)] underline underline-offset-2 hover:opacity-80"
              >
                dotm.gov.np
              </a>{' '}
              and updated regularly.
            </>
          )}
        </div>
      </main>

      <ScrollProgressButton />
    </div>
  )
}
