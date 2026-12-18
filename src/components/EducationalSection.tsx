'use client'

import Link from 'next/link'
import { useInViewOnce } from '@/hooks/useInViewOnce'
import type { Language } from '@/lib/i18n'

interface EducationalSectionProps {
  language: Language
  tilesCopy: Array<{ title: string; text: string }>
  lastUpdatedLabel: string
  lastUpdatedDisplay: string
  indexedRecords: number | null
  dateLocale: string
  onOpenOffices: () => void
  onOpenSms: () => void
  onOpenSample: () => void
  onOpenNpm?: () => void
}

export default function EducationalSection({
  language,
  tilesCopy,
  lastUpdatedLabel,
  lastUpdatedDisplay,
  indexedRecords,
  dateLocale,
  onOpenOffices,
  onOpenSms,
  onOpenSample,
  onOpenNpm,
}: EducationalSectionProps) {
  const { ref: sectionRef, inView } = useInViewOnce<HTMLElement>()
  const infoTiles = [
    {
      key: 'format',
      iconClass: 'border-sky-500/25 bg-sky-500/12 text-sky-600 dark:text-sky-400',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      ),
      title: tilesCopy[0]?.title ?? '',
      text: tilesCopy[0]?.text ?? '',
      showHelp: true,
      highlight: false,
      meta: null as string | null,
      metaSub: null as string | null,
    },
    {
      key: 'collection',
      iconClass: 'border-rose-500/25 bg-rose-500/12 text-rose-600 dark:text-rose-400',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      ),
      title: tilesCopy[1]?.title ?? '',
      text: tilesCopy[1]?.text ?? '',
      showHelp: false,
      highlight: false,
      meta: null as string | null,
      metaSub: null as string | null,
    },
    {
      key: 'source',
      iconClass: 'border-emerald-500/25 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
      title: tilesCopy[2]?.title ?? '',
      text: tilesCopy[2]?.text ?? '',
      showHelp: false,
      highlight: false,
      meta: null as string | null,
      metaSub: null as string | null,
    },
    {
      key: 'recent',
      iconClass: 'border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
      title: tilesCopy[3]?.title ?? '',
      text: tilesCopy[3]?.text ?? '',
      showHelp: false,
      highlight: true,
      meta: `${lastUpdatedLabel}: ${lastUpdatedDisplay}`,
      metaSub:
        indexedRecords !== null
          ? language === 'ne'
            ? `${indexedRecords.toLocaleString(dateLocale)} अभिलेख अनुक्रमणिकामा`
            : `${indexedRecords.toLocaleString(dateLocale)} records indexed`
          : null,
    },
  ]

  return (
    <section ref={sectionRef} className="mt-7 print:hidden" aria-label="Helpful info">
      <div className={`mb-3 flex items-center justify-between ${inView ? 'reveal-visible' : 'reveal-hidden'}`}>
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          {language === 'ne' ? 'उपयोगी जानकारी तथा सेवाहरू' : 'Helpful Information & Services'}
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {infoTiles.map((tile, i) => (
          <div
            key={tile.key}
            className={`group public-paper-card public-paper-card-hover hover-lift rounded-2xl p-5 ${
              inView ? 'reveal-visible' : 'reveal-hidden'
            } ${
              tile.highlight
                ? 'border-[var(--nepal-blue)]/40 bg-[var(--nepal-blue-soft)]/35'
                : ''
            }`}
            style={{ transitionDelay: inView ? `${i * 60}ms` : '0ms' }}
          >
            <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-110 shadow-2xs ${tile.iconClass}`}>
              {tile.icon}
            </div>

            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                {tile.title}
              </div>
              {tile.showHelp && (
                <button
                  type="button"
                  onClick={onOpenSample}
                  className="rounded-full bg-[var(--nepal-blue-soft)] px-3 py-1 text-xs font-bold text-[var(--nepal-blue)] transition hover:bg-[var(--nepal-blue)] hover:text-white active:scale-95 cursor-pointer"
                >
                  {language === 'ne' ? 'ढाँचा हेर्नुहोस्' : 'View Sample'}
                </button>
              )}
            </div>

            <p className="text-xs leading-5 text-[var(--text-secondary)]">{tile.text}</p>

            {tile.meta && (
              <div className="mt-3.5 rounded-xl border border-[var(--nepal-blue)]/25 bg-[var(--surface-primary)]/80 p-3 shadow-2xs">
                <div className="flex items-start gap-2 text-xs font-semibold text-[var(--nepal-blue)]">
                  <span className="mt-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-[var(--success)]" />
                  <span className="font-mono tabular-nums leading-snug">
                    <span>{lastUpdatedLabel}: </span>
                    <span className="whitespace-nowrap">{lastUpdatedDisplay}</span>
                  </span>
                </div>
                {tile.metaSub && <div className="mt-1 font-mono tabular-nums text-xs text-[var(--text-secondary)]">{tile.metaSub}</div>}
              </div>
            )}

            {tile.key === 'recent' && (
              <div className="mt-3.5">
                <Link
                  href="/updates"
                  prefetch={false}
                  className="inline-flex w-full items-center justify-between rounded-xl border border-[var(--nepal-blue)]/30 bg-[var(--nepal-blue-soft)]/60 px-3 py-2 text-xs font-bold text-[var(--nepal-blue)] transition hover:bg-[var(--nepal-blue)] hover:text-white active:scale-95 shadow-2xs group cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="18" y1="20" x2="18" y2="10" />
                      <line x1="12" y1="20" x2="12" y2="4" />
                      <line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                    <span>{language === 'ne' ? 'अपडेट तथा सिङ्क लग हेर्नुहोस्' : 'View Sync Logs & Office Data'}</span>
                  </span>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Regional Offices & Provinces Coverage Strip - High SEO & User Value */}
      <div
        className={`public-paper-card mt-4 rounded-2xl p-4 sm:p-5 ${inView ? 'reveal-visible' : 'reveal-hidden'}`}
        style={{ transitionDelay: inView ? '240ms' : '0ms' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)]">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </span>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                {language === 'ne' ? 'सबै प्रदेश तथा यातायात कार्यालयहरू समेटिएको' : 'All Provinces & Transport Offices Covered'}
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {language === 'ne'
                  ? 'काठमाडौं, पोखरा, बुटवल, जनकपुर, विराटनगर लगायत नेपालभरका २५+ कार्यालयहरू'
                  : 'Check smart card print status across 25+ official DOTM centers in Nepal'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Link
              href="/apply"
              prefetch={false}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 transition hover:bg-indigo-500 hover:text-white active:scale-95 shadow-2xs"
            >
              <span>{language === 'ne' ? 'अनलाइन आवेदन (eDLVRS)' : 'Apply Online (eDLVRS)'}</span>
              <span aria-hidden="true">→</span>
            </Link>
            <button
              type="button"
              onClick={onOpenOffices}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--nepal-blue)]/30 bg-[var(--nepal-blue-soft)]/60 px-3 py-1.5 text-xs font-bold text-[var(--nepal-blue)] transition hover:bg-[var(--nepal-blue)] hover:text-white active:scale-95 cursor-pointer shadow-2xs"
            >
              <span>{language === 'ne' ? 'सबै २५+ कार्यालय विवरण' : 'View All 25+ Offices'}</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(language === 'ne'
            ? [
                { label: 'काठमाडौं उपत्यका', detail: 'एकान्तकुना, ठूलोभर्‍याङ, चाबहिल, राधेराधे' },
                { label: 'गण्डकी', detail: 'पोखरा, कास्की' },
                { label: 'लुम्बिनी', detail: 'बुटवल, रूपन्देही, पाल्पा' },
                { label: 'मधेश', detail: 'जनकपुर, वीरगञ्ज, लहान, बर्दिबास' },
                { label: 'कोशी', detail: 'इटहरी, विराटनगर, बिर्तामोड झापा' },
                { label: 'बागमती (बाहिरी)', detail: 'चितवन, भरतपुर, हेटौंडा' },
                { label: 'कर्णाली र सुदूरपश्चिम', detail: 'नेपालगञ्ज, धनगढी' },
              ]
            : [
                { label: 'Kathmandu Valley', detail: 'Ekantakuna, Thulo Bharyang, Chabahil, Radhe Radhe' },
                { label: 'Gandaki', detail: 'Pokhara, Kaski' },
                { label: 'Lumbini', detail: 'Butwal, Rupandehi, Palpa' },
                { label: 'Madhesh', detail: 'Janakpur, Birgunj, Lahan, Bardibas' },
                { label: 'Koshi', detail: 'Itahari, Biratnagar, Birtamod Jhapa' },
                { label: 'Bagmati (Outer)', detail: 'Chitwan, Bharatpur, Hetauda' },
                { label: 'Karnali & Sudurpashchim', detail: 'Nepalgunj, Dhangadhi' },
              ]
          ).map((region) => (
            <span
              key={region.label}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)]/60 bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] shadow-2xs"
            >
              <strong className="font-semibold text-[var(--text-primary)]">{region.label}:</strong>
              <span>{region.detail}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Quick Actions Bar for mobile users */}
      <div className="mt-4 flex flex-wrap gap-2 sm:hidden">
        <button
          type="button"
          onClick={onOpenOffices}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3 text-xs font-bold text-[var(--text-primary)] shadow-sm active:scale-95"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]" aria-hidden="true">
            <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
            <path d="M9 22v-4h6v4" />
            <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
          </svg>
          <span>{language === 'ne' ? 'यातायात कार्यालयहरू' : 'Transport Offices'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenSms}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3 text-xs font-bold text-[var(--text-primary)] shadow-sm active:scale-95"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500" aria-hidden="true">
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
            <line x1="12" y1="18" x2="12.01" y2="18" />
          </svg>
          <span>{language === 'ne' ? 'एसएमएसबाट जाँच्ने' : 'SMS Check (33001)'}</span>
        </button>
        {onOpenNpm && (
          <button
            type="button"
            onClick={onOpenNpm}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3 text-xs font-bold text-[var(--text-primary)] shadow-sm active:scale-95"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]" aria-hidden="true">
              <path d="M16.5 9.4 7.55 4.24a1.78 1.78 0 0 0-1.8 0l-4 2.31A1.78 1.78 0 0 0 1 8.08v8a1.78 1.78 0 0 0 .75 1.45l4 2.31a1.78 1.78 0 0 0 1.8 0l8.95-5.16" />
              <polyline points="3.29 7 12 12 20.71 7" />
              <line x1="12" y1="22" x2="12" y2="12" />
            </svg>
            <span>{language === 'ne' ? 'विकासकर्ता SDKs (TypeScript, Python, PHP)' : 'Developer SDKs (TypeScript, Python, PHP)'}</span>
          </button>
        )}
      </div>
    </section>
  )
}
