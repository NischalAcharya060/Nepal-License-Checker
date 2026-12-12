import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy · गोपनीयता नीति | Nepal License Checker',
  description:
    'Privacy Policy for Nepal License Checker web app and Android app. Learn how license lookups, camera OCR scanning, push/email alerts, and citizen accounts are handled.',
  alternates: {
    canonical: '/privacy',
  },
}

const LAST_UPDATED = 'December 9, 2026'

export default function PrivacyPage() {
  return (
    <main className="public-canvas relative min-h-screen px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex items-center gap-2.5 text-sm font-extrabold text-[var(--text-primary)] hover:text-[var(--nepal-blue)] transition"
          >
            <Image
              src="/License-Checker-Nepal-logo.webp"
              alt="Nepal License Checker Logo"
              width={36}
              height={36}
              className="h-9 w-9 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5 object-contain"
            />
            <span>Nepal License Checker</span>
          </Link>

          <Link
            href="/"
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]"
          >
            ← Back to Checker
          </Link>
        </div>

        <article className="public-paper-card rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
          <header className="border-b border-[var(--border-default)] pb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--nepal-blue)]">
              Privacy Policy · गोपनीयता नीति
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)]">
              Privacy Policy
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Last updated: {LAST_UPDATED} · Applies to{' '}
              <span className="font-mono">license-checker.acharyanischal.com.np</span> and its Android app package.
            </p>
          </header>

          <section className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4 text-xs text-[var(--warning-text)]">
            <strong className="font-bold">Non-Affiliation Notice:</strong> Nepal License Checker is an independent,
            open-source civic utility developed by Nischal Acharya. It is <strong>not</strong> affiliated with,
            authorized by, or endorsed by the Department of Transport Management (DOTM) or the Government of Nepal.
            Displayed print records are mirrored solely from publicly released lists on{' '}
            <a
              href="https://dotm.gov.np"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold"
            >
              dotm.gov.np
            </a>
            .
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">1. Information We Process</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>License Number Lookups:</strong> When you search a driving license number (
                <span className="font-mono">XX-XX-XXXXXXXX</span>), the query is matched against our indexed copy of
                public DOTM printed records. Basic operational request logs (search status, timestamp, approximate
                region/IP for abuse prevention and rate limiting) may be recorded.
              </li>
              <li>
                <strong>Camera &amp; Gallery OCR Scanning:</strong> If you use the Scan feature, camera access (
                <span className="font-mono">android.permission.CAMERA</span> / browser camera) or an uploaded photo is
                used strictly to extract the license number via OCR. Uploaded images are processed transiently for text
                recognition and are not published or sold.
              </li>
              <li>
                <strong>Optional Citizen Accounts &amp; Alerts:</strong> If you choose to sign in or subscribe to print
                alerts, we store the email address, hashed password (if set), WebAuthn passkey public credentials, saved
                license numbers, and/or Web Push subscription endpoint needed to deliver your requested notifications.
              </li>
              <li>
                <strong>Feedback &amp; Support Inquiries:</strong> Information submitted through the feedback form (name,
                email, message, optional license number) is used solely to respond to and track your inquiry.
              </li>
              <li>
                <strong>Developer Portal:</strong> Developers who sign in via GitHub OAuth authorize basic GitHub profile
                and email metadata to manage API keys and usage quotas.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">2. On-Device Storage &amp; Offline Mode</h2>
            <p>
              To support offline access and user preferences, the app stores recent searches, language choice (English /
              Nepali), appearance theme, and cached public lookup results locally on your
              device using <span className="font-mono">localStorage</span> and Service Worker Cache Storage. You can clear
              this data at any time from your browser or Android app settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">3. Data Sharing &amp; Third-Party Services</h2>
            <p>
              We do <strong>not</strong> sell personal data or show third-party advertising. Infrastructure providers
              (such as Vercel hosting, Turso database, transactional email delivery, and optional AI OCR endpoints)
              process requests strictly to operate the service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">4. Managing Alerts &amp; Data Deletion</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                You can cancel license email alerts anytime via the{' '}
                <Link href="/unsubscribe" className="text-[var(--nepal-blue)] underline font-semibold">
                  Unsubscribe page
                </Link>{' '}
                or the 1-click link inside any alert email.
              </li>
              <li>
                You can disable Web Push notifications at any time in your device/browser notification settings.
              </li>
              <li>
                To request deletion of your citizen account, saved licenses, or support records, submit a request via the{' '}
                <Link href="/feedback" className="text-[var(--nepal-blue)] underline font-semibold">
                  Feedback &amp; Support page
                </Link>
                .
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">5. Children&apos;s Privacy</h2>
            <p>
              This service is intended for driving license applicants and holders and is not directed at children under 13.
            </p>
          </section>

          <section className="space-y-2 border-t border-[var(--border-default)] pt-4 text-xs text-[var(--text-muted)]">
            <p>
              Read our{' '}
              <Link href="/terms" className="text-[var(--nepal-blue)] underline font-semibold">
                Terms of Use &amp; Civic Disclaimer
              </Link>{' '}
              or contact the maintainer via{' '}
              <Link href="/feedback" className="text-[var(--nepal-blue)] underline font-semibold">
                /feedback
              </Link>
              .
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}
