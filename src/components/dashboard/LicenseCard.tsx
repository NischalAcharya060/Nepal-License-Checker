// src/components/dashboard/LicenseCard.tsx
'use client'

import type { UserSavedLicense } from '@/lib/userAuth'
import { getTransportOfficeByOfficeName } from '@/lib/offices'
import { parseCategoryCodes } from '@/lib/categories'
import VehicleCategoryIcon from '@/components/VehicleCategoryIcon'
import { formatCooldown, formatRelativeTime, type LicenseViewMode } from './dashboardHelpers'

interface LicenseCardProps {
  item: UserSavedLicense
  isNe: boolean
  viewMode: LicenseViewMode
  isRefreshing: boolean
  refreshingAll: boolean
  rateLimitCooldown: number
  shakeRateLimit: boolean
  isCopied: boolean
  isRecentlyUpdated: boolean
  lastChecked?: number
  togglingNotification: boolean
  onOpenDetails: (item: UserSavedLicense) => void
  onCopy: (item: UserSavedLicense) => void
  onRefresh: (item: UserSavedLicense) => void
  onToggleAlert: (item: UserSavedLicense) => void
  onEditLabel: (item: UserSavedLicense) => void
  onDelete: (item: UserSavedLicense) => void
}

export default function LicenseCard({
  item,
  isNe,
  viewMode,
  isRefreshing,
  refreshingAll,
  rateLimitCooldown,
  shakeRateLimit,
  isCopied,
  isRecentlyUpdated,
  lastChecked,
  togglingNotification,
  onOpenDetails,
  onCopy,
  onRefresh,
  onToggleAlert,
  onEditLabel,
  onDelete,
}: LicenseCardProps) {
  const isReady = item.status === 'ready'
  const officeInfo = getTransportOfficeByOfficeName(item.office)
  const categories = parseCategoryCodes(item.category || '')
  const officeDisplay = officeInfo
    ? `${isNe ? officeInfo.locationNe : officeInfo.locationEn}`
    : item.office || null
  const lastCheckedText = formatRelativeTime(lastChecked, isNe)

  /* ---------------------------------------------------------------------- */
  /* Compact List / Table Row Mode                                          */
  /* ---------------------------------------------------------------------- */
  if (viewMode === 'list') {
    return (
      <div
        className={`public-paper-card group relative rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4 transition-colors ${
          isRecentlyUpdated
            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
            : 'hover:border-[var(--nepal-blue)]/45'
        }`}
      >
        {isRefreshing && (
          <div className="absolute top-0 left-0 right-0 h-0.5 overflow-hidden rounded-t-xl bg-[var(--nepal-blue)]/20">
            <div className="h-full w-full bg-[var(--nepal-blue)] animate-slide-right" />
          </div>
        )}

        {/* Primary info */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenDetails(item)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onOpenDetails(item)
            }
          }}
          className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center cursor-pointer text-left"
        >
          {/* Label + Holder */}
          <div className="sm:col-span-3 min-w-0 flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                isReady ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <div className="min-w-0">
              <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                {item.label}
              </div>
              <div className="text-xs text-[var(--text-secondary)] truncate">
                {item.holder_name || (isNe ? 'नाम अद्यावधिक हुन बाँकी' : 'Holder pending')}
              </div>
            </div>
          </div>

          {/* License number */}
          <div className="sm:col-span-3 flex items-center gap-1.5">
            <span className="font-mono text-sm font-medium tracking-wider tabular-nums text-[var(--text-primary)]">
              {item.license_number}
            </span>
          </div>

          {/* Office & Categories */}
          <div className="sm:col-span-4 min-w-0 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            {officeDisplay ? (
              <span className="truncate max-w-[190px]">{officeDisplay}</span>
            ) : (
              <span className="text-[var(--text-muted)]">{isNe ? 'कार्यालय अज्ञात' : 'Office pending'}</span>
            )}
            {categories.length > 0 && (
              <div className="flex items-center gap-1">
                {categories.slice(0, 3).map((cat) => (
                  <span
                    key={cat.code}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-secondary)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-primary)]"
                  >
                    {cat.code}
                  </span>
                ))}
                {categories.length > 3 && (
                  <span className="text-[11px] text-[var(--text-muted)]">+{categories.length - 3}</span>
                )}
              </div>
            )}
          </div>

          {/* Status */}
          <div className="sm:col-span-2 flex sm:justify-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                isReady
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400'
              }`}
            >
              {isReady ? (isNe ? 'छापिएको' : 'Ready') : isNe ? 'बाँकी' : 'In queue'}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-1.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-default)]/60">
          <button
            type="button"
            disabled={togglingNotification}
            onClick={() => onToggleAlert(item)}
            aria-label={item.notify_email ? 'Pause email alerts' : 'Enable email alerts'}
            title={item.notify_email ? (isNe ? 'इमेल अलर्ट सक्रिय' : 'Email alerts on') : (isNe ? 'इमेल अलर्ट बन्द' : 'Email alerts off')}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
              item.notify_email
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              {!item.notify_email && <line x1="2" y1="2" x2="22" y2="22" />}
            </svg>
          </button>

          <button
            type="button"
            onClick={() => onCopy(item)}
            aria-label="Copy license number"
            title={isCopied ? (isNe ? 'कपी भयो' : 'Copied') : (isNe ? 'नम्बर कपी' : 'Copy number')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/40 transition-colors cursor-pointer"
          >
            {isCopied ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-emerald-500">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={() => onRefresh(item)}
            disabled={isRefreshing || refreshingAll || rateLimitCooldown > 0}
            aria-label="Check live status"
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              rateLimitCooldown > 0
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 cursor-not-allowed'
                : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--text-primary)] cursor-pointer'
            } ${shakeRateLimit ? 'animate-shake' : ''}`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={isRefreshing ? 'animate-spin text-[var(--nepal-blue)]' : ''}>
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            <span className="hidden sm:inline">
              {rateLimitCooldown > 0 ? formatCooldown(rateLimitCooldown, isNe) : isNe ? 'जाँच' : 'Check'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDetails(item)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 transition-colors cursor-pointer"
          >
            <span>{isNe ? 'विवरण' : 'Details'}</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(item)}
            aria-label="Remove license"
            title={isNe ? 'हटाउनुहोस्' : 'Remove'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors cursor-pointer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>
    )
  }

  /* ---------------------------------------------------------------------- */
  /* Card Grid Mode (Default)                                               */
  /* ---------------------------------------------------------------------- */
  return (
    <article
      className={`public-paper-card public-paper-card-hover group relative rounded-2xl p-5 flex flex-col justify-between gap-4 ${
        isRecentlyUpdated ? 'border-emerald-500 ring-2 ring-emerald-500/20' : ''
      }`}
    >
      {/* Top refresh bar */}
      {isRefreshing && (
        <div className="absolute top-0 left-0 right-0 h-0.5 overflow-hidden rounded-t-2xl bg-[var(--nepal-blue)]/20">
          <div className="h-full w-full bg-[var(--nepal-blue)] animate-slide-right" />
        </div>
      )}

      {/* Subtle top status accent */}
      <div className="space-y-4">
        {/* Header: Label + Rename + Status */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nepal-blue)]/20 bg-[var(--nepal-blue)]/10 px-2 py-0.5 text-xs font-semibold text-[var(--nepal-blue)] truncate max-w-[180px]">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="shrink-0">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <line x1="7" y1="7" x2="7.01" y2="7" />
                </svg>
                <span className="truncate">{item.label}</span>
              </span>
              <button
                type="button"
                onClick={() => onEditLabel(item)}
                aria-label={isNe ? 'लेबल सम्पादन' : 'Rename label'}
                title={isNe ? 'लेबल सम्पादन गर्नुहोस्' : 'Rename label'}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] opacity-70 hover:opacity-100 hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
              {item.holder_name || (isNe ? 'धारकको नाम जाँचपछि देखिनेछ' : 'Holder name appears once printed')}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium shrink-0 ${
              isReady
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isReady ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span>{isReady ? (isNe ? 'छापिएको' : 'Ready') : isNe ? 'छपाइ बाँकी' : 'In queue'}</span>
          </span>
        </div>

        {/* License Number Plate (clickable to open full smart card drawer) */}
        <div
          className={`rounded-xl border p-3.5 flex items-center justify-between gap-2 transition-colors ${
            isReady
              ? 'border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)]/50 dark:bg-[#11203a]'
              : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/65'
          }`}
        >
          <button
            type="button"
            onClick={() => onOpenDetails(item)}
            className="text-left min-w-0 flex-1 cursor-pointer group/num"
          >
            <span className="block text-[11px] text-[var(--text-muted)]">
              {isNe ? 'स्मार्ट कार्ड नम्बर' : 'License number'}
            </span>
            <span className="block font-mono text-base sm:text-[17px] font-medium tracking-wider tabular-nums text-[var(--text-primary)] group-hover/num:text-[var(--nepal-blue)] transition-colors mt-0.5 truncate">
              {item.license_number}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onCopy(item)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/40 transition-colors cursor-pointer"
            title={isNe ? 'नम्बर कपी गर्नुहोस्' : 'Copy license number'}
          >
            {isCopied ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-500">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span className="text-emerald-600 dark:text-emerald-400">{isNe ? 'कपी भयो' : 'Copied'}</span>
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span>{isNe ? 'कपी' : 'Copy'}</span>
              </>
            )}
          </button>
        </div>

        {/* Office + Vehicle Categories */}
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-secondary)] min-w-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[var(--text-muted)]">
              <path d="M3 21h18" />
              <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
              <path d="M9 9h1m4 0h1M9 13h1m4 0h1" />
            </svg>
            {officeDisplay ? (
              <span className="truncate font-medium text-[var(--text-primary)]">
                {officeDisplay}
                {officeInfo && (
                  <span className="font-normal text-[var(--text-muted)]">
                    {' · '}
                    {isNe ? officeInfo.provinceNe : officeInfo.provinceEn}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-[var(--text-muted)]">
                {isNe ? 'कार्यालय विवरण छापिएपछि देखिनेछ' : 'Office assigned upon printing'}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 min-h-[26px]">
            {categories.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.slice(0, 4).map((cat) => (
                  <span
                    key={cat.code}
                    title={isNe ? cat.nameNe : cat.nameEn}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 py-0.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <VehicleCategoryIcon icon={cat.icon} className="h-3.5 w-5 shrink-0" />
                    <span className="font-mono">{cat.code}</span>
                  </span>
                ))}
                {categories.length > 4 && (
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    +{categories.length - 4}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[11px] text-[var(--text-muted)]">
                {isNe ? 'वर्ग विवरण उपलब्ध छैन' : 'Categories appear on print'}
              </span>
            )}

            {lastCheckedText && (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0"
                title={isNe ? 'पछिल्लो पटक जाँचिएको' : 'Last checked'}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>{lastCheckedText}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="pt-3.5 border-t border-[var(--border-default)]/80 flex items-center justify-between gap-2">
        {/* Email Alert Switch */}
        <button
          type="button"
          disabled={togglingNotification}
          onClick={() => onToggleAlert(item)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
            item.notify_email
              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15'
              : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/40'
          }`}
          title={item.notify_email ? (isNe ? 'क्लिक गरी अलर्ट बन्द गर्नुहोस्' : 'Click to pause email alerts') : (isNe ? 'क्लिक गरी अलर्ट चालु गर्नुहोस्' : 'Click to enable email alerts')}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            {!item.notify_email && <line x1="2" y1="2" x2="22" y2="22" />}
          </svg>
          <span>{item.notify_email ? (isNe ? 'अलर्ट सक्रिय' : 'Alert on') : isNe ? 'अलर्ट बन्द' : 'Alert off'}</span>
        </button>

        {/* Right group: Details, Check, Delete */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenDetails(item)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--nepal-blue)] transition-colors cursor-pointer"
          >
            <span>{isNe ? 'विवरण' : 'Details'}</span>
          </button>

          <button
            type="button"
            onClick={() => onRefresh(item)}
            disabled={isRefreshing || refreshingAll || rateLimitCooldown > 0}
            title={
              rateLimitCooldown > 0
                ? `${isNe ? 'प्रतीक्षा' : 'Cooldown'}: ${formatCooldown(rateLimitCooldown, isNe)}`
                : isNe
                ? 'DOTM सूचीमा पुनः जाँच गर्नुहोस्'
                : 'Check latest DOTM status'
            }
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              rateLimitCooldown > 0
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 cursor-not-allowed'
                : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--text-primary)] cursor-pointer'
            } ${shakeRateLimit ? 'animate-shake' : ''}`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={isRefreshing ? 'animate-spin text-[var(--nepal-blue)]' : ''}>
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            <span className="hidden min-[420px]:inline">
              {isRefreshing
                ? isNe
                  ? 'जाँच्दै'
                  : 'Checking'
                : rateLimitCooldown > 0
                ? formatCooldown(rateLimitCooldown, isNe)
                : isNe
                ? 'जाँच'
                : 'Check'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(item)}
            aria-label={isNe ? 'भल्टबाट हटाउनुहोस्' : 'Remove from vault'}
            title={isNe ? 'हटाउनुहोस्' : 'Remove'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors cursor-pointer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  )
}
