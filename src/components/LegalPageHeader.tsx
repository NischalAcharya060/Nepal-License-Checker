import Link from 'next/link'

interface LegalPageHeaderProps {
  currentLabel: string
  siblingHref: string
  siblingLabel: string
}

/**
 * Shared top breadcrumb header for public legal pages (/privacy, /terms),
 * styled consistently with the /developer/docs navigation header.
 */
export default function LegalPageHeader({
  currentLabel,
  siblingHref,
  siblingLabel,
}: LegalPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-default)] pb-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-3">
        <Link
          href="/"
          prefetch={false}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition group"
        >
          <span className="transition-transform group-hover:-translate-x-0.5" aria-hidden="true">
            ←
          </span>
          <span>Home</span>
        </Link>
        <span className="text-[var(--border-default)]" aria-hidden="true">
          /
        </span>
        <span className="text-xs font-bold text-[var(--text-primary)]" aria-current="page">
          {currentLabel}
        </span>
      </nav>

      <div className="flex items-center gap-2.5">
        <Link
          href={siblingHref}
          prefetch={false}
          className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--nepal-blue)] transition shadow-2xs"
        >
          {siblingLabel}
        </Link>
        <Link
          href="/"
          prefetch={false}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nepal-blue)] bg-[var(--nepal-blue)]/10 px-3 py-1.5 text-xs font-bold text-[var(--nepal-blue)] hover:bg-[var(--nepal-blue)] hover:text-white transition shadow-2xs"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span>Check License</span>
        </Link>
      </div>
    </header>
  )
}
