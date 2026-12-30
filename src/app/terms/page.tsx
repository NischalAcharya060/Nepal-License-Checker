import type { Metadata } from 'next'
import Link from 'next/link'
import LegalPageHeader from '@/components/LegalPageHeader'

export const metadata: Metadata = {
  title: 'Terms of Use · प्रयोगका सर्तहरू | Nepal License Checker',
  description:
    'Terms of Use and Non-Affiliation Disclaimer for Nepal License Checker web and Android application.',
  alternates: {
    canonical: '/terms',
  },
}

const LAST_UPDATED = 'December 15, 2026'

export default function TermsPage() {
  return (
    <main className="public-canvas relative min-h-screen px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <LegalPageHeader
          currentLabel="Terms of Use"
          siblingHref="/privacy"
          siblingLabel="Privacy Policy"
        />

        <article className="public-paper-card rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
          <header className="border-b border-[var(--border-default)] pb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--nepal-blue)]">
              Terms of Use · प्रयोगका सर्तहरू
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)]">
              Terms of Use &amp; Civic Disclaimer
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Last updated: {LAST_UPDATED}</p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">1. Independent Civic Utility</h2>
            <p>
              Nepal License Checker is an independent, open-source community project created to help citizens search
              publicly released smart card driving license print lists published by the Department of Transport
              Management (DOTM), Nepal (<span className="font-mono">dotm.gov.np</span>). It is not an official
              government portal.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">2. Informational Purpose Only</h2>
            <p>
              Search results and printable slips are provided for personal convenience only and cannot be presented as a
              legal driving license to traffic authorities. For official confirmation or smart card collection, always
              verify with your respective Transport Management Office (यातायात व्यवस्था कार्यालय).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">3. Acceptable Use &amp; Rate Limits</h2>
            <p>
              Automated scraping, abuse of search/OCR endpoints, or attempts to bypass rate limits are prohibited.
              Programmatic access is available via registered API keys in the{' '}
              <Link href="/developer" prefetch={false} className="text-[var(--nepal-blue)] underline font-semibold">
                Developer Portal
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">4. Open Source License &amp; Warranty</h2>
            <p>
              This software is provided &ldquo;as is&rdquo; under the MIT License without warranty of uninterrupted
              uptime or real-time synchronization with DOTM servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">5. Advertising &amp; Third-Party Links</h2>
            <p>
              To keep this service free to use, pages may display third-party advertisements served through Google
              AdSense. Advertisements and external links are provided by third parties and are governed by their
              respective terms and privacy policies.
            </p>
          </section>

          <section className="space-y-2 border-t border-[var(--border-default)] pt-4 text-xs text-[var(--text-muted)]">
            <p>
              See also our{' '}
              <Link href="/privacy" prefetch={false} className="text-[var(--nepal-blue)] underline font-semibold">
                Privacy Policy
              </Link>
              .
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}
