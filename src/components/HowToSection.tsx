'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useInViewOnce } from '@/hooks/useInViewOnce'
import type { Language } from '@/lib/i18n'

interface HowToSectionProps {
  language: Language
  lastUpdatedAt: string | null
}

export default function HowToSection({ language, lastUpdatedAt }: HowToSectionProps) {
  const { ref: sectionRef, inView } = useInViewOnce<HTMLElement>()
  const steps =
    language === 'ne'
      ? [
          {
            title: 'अनुमतिपत्र नम्बर तयार राख्नुहोस्',
            body: 'तपाईंको पुरानो लाइसेन्स वा परीक्षा रसिदमा XX-XX-XXXXXXXX ढाँचाको नम्बर हुन्छ — पहिलो २ अंक कार्यालय कोड, दोस्रो २ अंक जिल्ला कोड, र अन्तिम ८ अंक तपाईंको व्यक्तिगत नम्बर हो।',
            hint: 'उदाहरण: ०१-०१-१२३४५६७८',
          },
          {
            title: 'माथिको खोज बक्समा नम्बर हाल्नुहोस्',
            body: 'हाइफन (-) स्वतः थपिन्छ। केवल अंक टाइप गर्नुहोस्। नेपाली वा अंग्रेजी दुवै अंक समर्थित छन्।',
            hint: null,
          },
          {
            title: '"स्थिति जाँच्नुहोस्" थिच्नुहोस्',
            body: 'हामी DOTM को पछिल्लो सार्वजनिक सूचीसँग तपाईंको नम्बर तुलना गर्छौं र केही सेकेन्डमै नतिजा देखाउँछौं।',
            hint: null,
          },
          {
            title: 'नतिजा बुझ्नुहोस्',
            body: '“तयार छ” देखियो भने तपाईंको कार्ड छापिइसकेको छ। “तयार छैन” आएमा सूची अझै अद्यावधिक नभएको हुन सक्छ — केही दिनपछि पुनः जाँच गर्नुहोस्।',
            hint: null,
          },
          {
            title: 'कार्यालय गएर बुझिलिनुहोस्',
            body: 'नागरिकता प्रमाणपत्र, पुरानो सवारी चालक अनुमतिपत्र, र भुक्तानी रसिद लिएर आफ्नो यातायात कार्यालयमा जानुहोस्।',
            hint: null,
          },
        ]
      : [
          {
            title: 'Have your license number ready',
            body: 'Your old license or exam receipt shows a number in the format XX-XX-XXXXXXXX — the first two digits are the office code, the next two are the district code, and the last eight are your personal number.',
            hint: 'Example: 01-01-12345678',
          },
          {
            title: 'Enter the number in the search box above',
            body: 'Hyphens are inserted automatically — just type the digits. Both English and Nepali keyboard numerals are recognized.',
            hint: null,
          },
          {
            title: 'Press “Check Status”',
            body: 'We match your number against the latest list published by DOTM and return the result in a few seconds.',
            hint: null,
          },
          {
            title: 'Read the result',
            body: '“Card is Printed & Ready” means your smart card has been printed. “Not Printed Yet” usually means the latest list hasn’t included it yet — check back in a few days.',
            hint: null,
          },
          {
            title: 'Collect it from your transport office',
            body: 'Bring your Citizenship card, old driving license, and payment receipt to the transport office where you applied.',
            hint: null,
          },
        ]

  return (
    <section
      ref={sectionRef}
      id="how-to-check"
      className={`public-paper-card mt-8 overflow-hidden rounded-2xl ${inView ? 'reveal-visible' : 'reveal-hidden'}`}
      aria-labelledby="how-to-heading"
    >
      <div className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/55 px-5 py-5 sm:px-8">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-full bg-[var(--nepal-blue)]/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[var(--nepal-blue)] border border-[var(--nepal-blue)]/20">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            {language === 'ne' ? 'चरण-दर-चरण' : 'Step-by-step'}
          </span>
          {lastUpdatedAt && (
            <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-[var(--surface-primary)] border border-[var(--border-default)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)]">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span className="font-mono tabular-nums">
                {language === 'ne'
                  ? `अद्यावधिक: ${new Date(lastUpdatedAt).toLocaleDateString('ne-NP', { year: 'numeric', month: 'short', day: 'numeric' })}`
                  : `Updated: ${new Date(lastUpdatedAt).toLocaleDateString('en-NP', { year: 'numeric', month: 'short', day: 'numeric' })}`}
              </span>
            </span>
          )}
        </div>
        <h2 id="how-to-heading" className="text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl tracking-tight">
          {language === 'ne'
            ? 'सवारी चालक अनुमतिपत्र छापिएको कि छैन कसरी जाँच्ने?'
            : 'How to check if your Nepal driving license is printed'}
        </h2>
        <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)] sm:text-sm">
          {language === 'ne'
            ? 'यातायात व्यवस्था विभाग (DOTM, dotm.gov.np) को आधिकारिक छपाइ सूचीबाट सिधै जाँच गर्ने सजिलो तरिका।'
            : 'The quickest way to verify your smart card status directly from the official DOTM (dotm.gov.np) print list.'}
        </p>
      </div>

      {/* Main Content Area: Responsive 2-column on desktop */}
      <div className="p-5 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Video Tutorial Card */}
          <div className="lg:col-span-5 space-y-3">
            <Link
              href="/tutorial"
              prefetch={false}
              className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-[var(--border-default)] bg-black shadow-sm transition-all duration-300 hover:shadow-xl hover:border-[var(--nepal-blue)]/50"
              aria-label={
                language === 'ne'
                  ? 'भिडियो ट्युटोरियल हेर्नुहोस्'
                  : 'Watch the video tutorial'
              }
            >
              <Image
                src="/tutorial/tutorial-poster.webp"
                alt={
                  language === 'ne'
                    ? 'सवारी चालक अनुमतिपत्र छापिएको कि छैन जाँच्ने भिडियो ट्युटोरियल'
                    : 'Video tutorial: how to check if your Nepal driving licence is printed'
                }
                fill
                sizes="(max-width: 1024px) 100vw, 500px"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/60 backdrop-blur-md transition-all duration-200 group-hover:scale-110 group-hover:bg-[var(--nepal-blue)]/90 shadow-xl">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="white" aria-hidden>
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </span>
              <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-black/75 backdrop-blur-xs px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                0:25
              </span>
              <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-black/75 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-bold text-white">
                {language === 'ne' ? 'भिडियो ट्युटोरियल हेर्नुहोस्' : 'Watch video tutorial'}
              </span>
            </Link>

            <div className="rounded-2xl border border-[var(--border-default)]/70 bg-[var(--surface-primary)] p-4 text-xs text-[var(--text-secondary)] shadow-2xs">
              <div className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-500/10 text-amber-500 mt-0.5">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="9" y1="18" x2="15" y2="18" />
                    <line x1="10" y1="22" x2="14" y2="22" />
                    <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
                  </svg>
                </span>
                <div>
                  <span className="font-bold text-[var(--text-primary)]">
                    {language === 'ne' ? 'छिटो सुझाव: ' : 'Quick Tip: '}
                  </span>
                  <span>
                    {language === 'ne'
                      ? 'तपाईंको लाइसेन्स नम्बर पुरानो स्मार्ट कार्ड वा राजस्व रसिदको माथिल्लो भागमा हुन्छ।'
                      : 'Your license number is printed on your payment slip or old smart card.'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Step-by-Step Instructions */}
          <div className="lg:col-span-7">
            <ol className="space-y-3">
              {steps.map((s, idx) => (
                <li
                  key={idx}
                  className={`group public-paper-card public-paper-card-hover flex gap-3.5 rounded-xl p-4 sm:p-4.5 hover-lift ${
                    inView ? 'reveal-visible' : 'reveal-hidden'
                  }`}
                  style={{ transitionDelay: inView ? `${idx * 65}ms` : '0ms' }}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--nepal-blue)] font-mono tabular-nums text-xs font-black text-white shadow-xs transition-transform duration-200 group-hover:scale-110">
                    {idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[var(--text-primary)]">{s.title}</div>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">{s.body}</p>
                    {s.hint && (
                      <code className="mt-2 inline-block rounded-md border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] px-2 py-0.5 font-mono tabular-nums text-[11px] text-[var(--nepal-blue)]">
                        {s.hint}
                      </code>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--border-default)] bg-[var(--bg-secondary)] px-5 py-3 text-[11px] leading-5 text-[var(--text-muted)] sm:px-6">
        {language === 'ne'
          ? 'सूचना: यो साइट गैर-सरकारी स्वतन्त्र खोज उपकरण हो। तथ्याङ्क dotm.gov.np बाट नियमित लिइन्छ।'
          : 'Note: this site is an independent verification tool. Data is mirrored from dotm.gov.np and updated regularly.'}
      </div>
    </section>
  )
}
