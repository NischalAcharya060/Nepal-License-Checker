// src/components/dashboard/LicenseDetailDrawer.tsx
'use client'

import { useState, useEffect } from 'react'
import type { UserSavedLicense } from '@/lib/userAuth'
import { getTransportOfficeByOfficeName } from '@/lib/offices'
import { parseCategoryCodes } from '@/lib/categories'
import VehicleCategoryIcon from '@/components/VehicleCategoryIcon'
import {
  buildLicenseShareText,
  formatCooldown,
  formatDateShort,
  formatRelativeTime,
  type MetaSummary,
} from './dashboardHelpers'

interface LicenseDetailDrawerProps {
  license: UserSavedLicense | null
  isNe: boolean
  meta: MetaSummary | null
  isRefreshing: boolean
  rateLimitCooldown: number
  lastChecked?: number
  togglingNotification: boolean
  onClose: () => void
  onRefresh: (item: UserSavedLicense) => void
  onToggleAlert: (item: UserSavedLicense) => void
  onEditLabel: (item: UserSavedLicense) => void
  onDelete: (item: UserSavedLicense) => void
  onPrintSlip: (item: UserSavedLicense) => void
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void
}

const CHECKLIST_ITEMS = [
  {
    id: 'citizenship',
    en: 'Original Nepali Citizenship Certificate',
    ne: 'सक्कल नेपाली नागरिकता प्रमाणपत्र',
  },
  {
    id: 'receipt',
    en: 'Original payment receipt or exam pass slip',
    ne: 'राजस्व तिरेको सक्कल रसिद वा प्रवेशपत्र',
  },
  {
    id: 'old_license',
    en: 'Previous driving license (if renewal or category add)',
    ne: 'पुरानो लाइसेन्स कार्ड (नवीकरण वा वर्ग थपको हकमा)',
  },
] as const

export default function LicenseDetailDrawer({
  license,
  isNe,
  meta,
  isRefreshing,
  rateLimitCooldown,
  lastChecked,
  togglingNotification,
  onClose,
  onRefresh,
  onToggleAlert,
  onEditLabel,
  onDelete,
  onPrintSlip,
  onToast,
}: LicenseDetailDrawerProps) {
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({})

  // Load saved collection checklist state per license from localStorage
  useEffect(() => {
    if (!license || typeof window === 'undefined') return
    const key = `nlc_checklist_${license.id}`
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(key)
        setCheckedDocs(saved ? JSON.parse(saved) : {})
      } catch {
        setCheckedDocs({})
      }
    })
  }, [license])

  if (!license) return null

  const isReady = license.status === 'ready'
  const officeInfo = getTransportOfficeByOfficeName(license.office)
  const categories = parseCategoryCodes(license.category || '')
  const primaryTel = officeInfo?.phone?.split('/')[0]?.trim().replace(/[^0-9+]/g, '') || null
  const mapsQuery = officeInfo
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${officeInfo.nameEn} ${officeInfo.addressEn} Nepal`)}`
    : null

  const toggleChecklist = (id: string) => {
    const next = { ...checkedDocs, [id]: !checkedDocs[id] }
    setCheckedDocs(next)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`nlc_checklist_${license.id}`, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
    }
  }

  const handleCopyFull = async () => {
    try {
      await navigator.clipboard.writeText(buildLicenseShareText(license, isNe))
      onToast(isNe ? 'पूर्ण विवरण कपी गरियो।' : 'Full license details copied.', 'success')
    } catch {
      onToast(isNe ? 'कपी गर्न सकिएन।' : 'Unable to copy to clipboard.', 'error')
    }
  }

  const handleShare = async () => {
    const text = buildLicenseShareText(license, isNe)
    const shareUrl = `https://license-checker.acharyanischal.com.np/?number=${encodeURIComponent(license.license_number)}`
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: isNe ? 'नेपाल ड्राइभिङ लाइसेन्स स्थिति' : 'Nepal Driving License Status',
          text,
          url: shareUrl,
        })
        return
      } catch {
        // User dismissed native share sheet
      }
    }
    await handleCopyFull()
  }

  const checkedCount = CHECKLIST_ITEMS.filter((c) => checkedDocs[c.id]).length

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm animate-fade-in print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-license-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside className="relative flex h-full w-full max-w-xl flex-col bg-[var(--surface-primary)] border-l border-[var(--border-default)] shadow-2xl animate-slide-up overflow-hidden">
        {/* Sticky Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] px-5 py-4 bg-[var(--surface-primary)] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 id="drawer-license-title" className="text-base font-semibold text-[var(--text-primary)] truncate">
                {license.label}
              </h2>
              <button
                type="button"
                onClick={() => onEditLabel(license)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                title={isNe ? 'लेबल सम्पादन गर्नुहोस्' : 'Rename label'}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-mono tabular-nums">
              {license.license_number}
              {lastChecked && (
                <span className="font-sans text-[var(--text-muted)]">
                  {' · '}
                  {isNe ? 'जाँचिएको' : 'Checked'} {formatRelativeTime(lastChecked, isNe)}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isNe ? 'बन्द गर्नुहोस्' : 'Close details'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* 1. SIGNATURE MOMENT: Authentic Nepal Smart Card Preview */}
          <section aria-label={isNe ? 'स्मार्ट कार्ड पूर्वावलोकन' : 'Smart card preview'}>
            <div className="relative overflow-hidden rounded-2xl border border-[#1d4588] bg-gradient-to-br from-[#0b3b8c] via-[#082f73] to-[#051e4d] p-5 text-white shadow-[0_14px_30px_-10px_rgba(0,38,102,0.5)]">
              {/* Subtle guilloche-style geometric lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -top-4 h-32 w-32 rounded-full border border-white/10"
              />
              {/* Thin crimson Nepal top bar */}
              <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1 bg-[#DC143C]" />

              <div className="relative space-y-4">
                {/* Card top header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-medium text-blue-100/85 tracking-wide">
                      Government of Nepal · DOTM
                    </div>
                    <div className="text-sm font-semibold tracking-tight text-white">
                      {isNe ? 'सवारी चालक अनुमतिपत्र' : 'Driving License'}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                      isReady
                        ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/35'
                        : 'bg-amber-400/20 text-amber-100 border-amber-300/35'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${isReady ? 'bg-emerald-300' : 'bg-amber-300'}`} />
                    <span>{isReady ? (isNe ? 'छापिएको' : 'Printed') : isNe ? 'प्रतीक्षामा' : 'In queue'}</span>
                  </span>
                </div>

                {/* EMV Chip + License number */}
                <div className="flex items-center gap-3.5 pt-1">
                  <div
                    aria-hidden="true"
                    className="h-9 w-12 shrink-0 rounded-md border border-amber-200/60 bg-gradient-to-br from-amber-200 via-amber-300 to-amber-500 p-1 shadow-inner"
                  >
                    <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-px">
                      <span className="rounded-[1px] border border-amber-800/35" />
                      <span className="rounded-[1px] border border-amber-800/35" />
                      <span className="rounded-[1px] border border-amber-800/35" />
                      <span className="rounded-[1px] border border-amber-800/35" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-blue-200/80">
                      {isNe ? 'अनुमतिपत्र नं.' : 'License no.'}
                    </div>
                    <div className="font-mono text-lg sm:text-xl font-semibold tracking-[0.08em] tabular-nums text-white truncate">
                      {license.license_number}
                    </div>
                  </div>
                </div>

                {/* Bottom row: Holder + Office + Categories */}
                <div className="flex flex-wrap items-end justify-between gap-3 pt-2 border-t border-white/15">
                  <div className="min-w-0">
                    <div className="text-[10px] text-blue-200/75">
                      {isNe ? 'धारकको नाम' : 'Holder name'}
                    </div>
                    <div className="text-sm font-medium text-white truncate max-w-[230px]">
                      {license.holder_name || (isNe ? 'छपाइपछि सार्वजनिक हुने' : 'Pending DOTM print list')}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    {officeInfo && (
                      <div>
                        <div className="text-[10px] text-blue-200/75">{isNe ? 'कार्यालय' : 'Office'}</div>
                        <div className="text-xs font-medium text-white">
                          {isNe ? officeInfo.locationNe.split(',')[0] : officeInfo.locationEn.split(',')[0]}
                        </div>
                      </div>
                    )}
                    {categories.length > 0 && (
                      <div>
                        <div className="text-[10px] text-blue-200/75">{isNe ? 'वर्ग' : 'Class'}</div>
                        <div className="font-mono text-xs font-semibold text-white">
                          {categories.map((c) => c.code).join(', ')}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Quick Actions Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => onRefresh(license)}
              disabled={isRefreshing || rateLimitCooldown > 0}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors ${
                rateLimitCooldown > 0
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 cursor-not-allowed'
                  : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/60 text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 cursor-pointer'
              }`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={isRefreshing ? 'animate-spin text-[var(--nepal-blue)]' : ''}>
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
              <span>
                {isRefreshing
                  ? isNe
                    ? 'जाँच्दै'
                    : 'Checking'
                  : rateLimitCooldown > 0
                  ? formatCooldown(rateLimitCooldown, isNe)
                  : isNe
                  ? 'पुनः जाँच'
                  : 'Check live'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyFull}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/60 px-2 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 transition-colors cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>{isNe ? 'कपी विवरण' : 'Copy details'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/60 px-2 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 transition-colors cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
              <span>{isNe ? 'साझा गर्नुहोस्' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => onPrintSlip(license)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/60 px-2 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 transition-colors cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>{isNe ? 'पर्ची प्रिन्ट' : 'Print slip'}</span>
            </button>
          </div>

          {/* 3. Status Timeline or Ready Collection Checklist */}
          {isReady ? (
            <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  {isNe ? 'संकलनका लागि कागजात चेकलिस्ट' : 'Collection checklist'}
                </h3>
                <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                  {checkedCount}/{CHECKLIST_ITEMS.length}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {isNe
                  ? 'यातायात कार्यालय जानुअघि तलका कागजातहरू साथमा रहेको पुष्टि गर्नुहोस्।'
                  : 'Check off these documents before visiting your Transport Management Office.'}
              </p>
              <div className="space-y-2">
                {CHECKLIST_ITEMS.map((doc) => {
                  const isChecked = Boolean(checkedDocs[doc.id])
                  return (
                    <label
                      key={doc.id}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-[var(--text-primary)]'
                          : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-emerald-500/30'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleChecklist(doc.id)}
                        className="h-4 w-4 rounded accent-emerald-600 shrink-0"
                      />
                      <span className={isChecked ? 'line-through opacity-80' : 'text-[var(--text-primary)]'}>
                        {isNe ? doc.ne : doc.en}
                      </span>
                    </label>
                  )
                })}
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {isNe ? 'छपाइ प्रक्रियाको अवस्था' : 'Print progress'}
                </h3>
                {meta?.nextScheduledRun && (
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                    {isNe ? 'अर्को सिंक:' : 'Next sync:'} {formatDateShort(meta.nextScheduledRun, isNe)}
                  </span>
                )}
              </div>

              <ol className="space-y-3 text-xs">
                {[
                  {
                    done: true,
                    active: false,
                    title: isNe ? 'भल्टमा सेभ गरियो' : 'Saved to your vault',
                    desc: `${formatDateShort(license.created_at, isNe)}`,
                  },
                  {
                    done: false,
                    active: true,
                    title: isNe ? 'DOTM छपाइ प्रतीक्षा सूची' : 'Awaiting DOTM print batch',
                    desc: isNe
                      ? 'विभागले नयाँ PDF सूची प्रकाशित गर्ने बित्तिकै स्वतः जाँच हुनेछ।'
                      : 'Automatically checked when DOTM publishes a new printed list.',
                  },
                  {
                    done: false,
                    active: false,
                    title: isNe ? 'स्मार्ट कार्ड संकलनका लागि तयार' : 'Ready to collect at TMO',
                    desc: isNe
                      ? 'इमेल अलर्ट सक्रिय भए तुरुन्तै सूचना आउनेछ।'
                      : 'Keep email alerts on to be notified immediately.',
                  },
                ].map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-medium ${
                        step.done
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : step.active
                          ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-muted)]'
                      }`}
                    >
                      {step.done ? (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className={`font-medium ${step.done || step.active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}>
                        {step.title}
                      </div>
                      <div className="text-[var(--text-secondary)] mt-0.5">{step.desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* 4. Authorized Vehicle Categories */}
          {categories.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {isNe ? 'स्वीकृत सवारी वर्गहरू' : 'Authorized vehicle categories'}
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {categories.map((cat) => (
                  <div
                    key={cat.code}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3"
                  >
                    <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)]">
                      <VehicleCategoryIcon icon={cat.icon} className="h-6 w-8" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--nepal-blue)]">
                          {cat.code}
                        </span>
                        <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {isNe ? cat.nameNe : cat.nameEn}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                        {isNe ? cat.vehiclesNe : cat.vehiclesEn}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                      {cat.minAge}+ {isNe ? 'वर्ष' : 'yrs'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. Transport Management Office (TMO) Details */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {isNe ? 'यातायात व्यवस्था कार्यालय विवरण' : 'Transport office details'}
            </h3>
            {officeInfo ? (
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-4 space-y-3 text-xs">
                <div>
                  <div className="font-semibold text-sm text-[var(--text-primary)]">
                    {isNe ? officeInfo.nameNe : officeInfo.nameEn}
                  </div>
                  <div className="text-[var(--text-secondary)] mt-0.5">
                    {isNe ? officeInfo.addressNe : officeInfo.addressEn} · {isNe ? officeInfo.provinceNe : officeInfo.provinceEn}
                  </div>
                </div>

                <div className="divide-y divide-[var(--border-default)]/60 border-t border-[var(--border-default)]/60">
                  {officeInfo.phone && (
                    <div className="flex items-center justify-between gap-2 py-2">
                      <span className="text-[var(--text-secondary)]">{isNe ? 'फोन' : 'Phone'}</span>
                      {primaryTel ? (
                        <a
                          href={`tel:${primaryTel}`}
                          className="font-mono font-medium text-[var(--nepal-blue)] hover:underline"
                        >
                          {officeInfo.phone}
                        </a>
                      ) : (
                        <span className="font-mono text-[var(--text-primary)]">{officeInfo.phone}</span>
                      )}
                    </div>
                  )}
                  {officeInfo.email && (
                    <div className="flex items-center justify-between gap-2 py-2">
                      <span className="text-[var(--text-secondary)]">{isNe ? 'इमेल' : 'Email'}</span>
                      <a
                        href={`mailto:${officeInfo.email}`}
                        className="font-medium text-[var(--nepal-blue)] hover:underline truncate max-w-[220px]"
                      >
                        {officeInfo.email}
                      </a>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 py-2">
                    <span className="text-[var(--text-secondary)]">{isNe ? 'कार्यालय कोड' : 'Office code'}</span>
                    <span className="font-mono font-medium text-[var(--text-primary)]">#{officeInfo.code}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {mapsQuery && (
                    <a
                      href={mapsQuery}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 transition-colors"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>{isNe ? 'नक्सामा हेर्नुहोस्' : 'Open in Maps'}</span>
                    </a>
                  )}
                  {officeInfo.website && (
                    <a
                      href={officeInfo.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/50 transition-colors"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                      <span>{isNe ? 'आधिकारिक वेबसाइट' : 'Official website'}</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--border-default)] p-4 text-xs text-[var(--text-secondary)]">
                {license.office
                  ? license.office
                  : isNe
                  ? 'यो लाइसेन्स छापिएर आधिकारिक सूचीमा आएपछि यातायात कार्यालयको पूरा ठेगाना र सम्पर्क नम्बर देखिनेछ।'
                  : 'Full office address, phone number, and directions appear once this license is published in a printed list.'}
              </div>
            )}
          </section>

          {/* 6. Alert Preferences & Record Metadata */}
          <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 divide-y divide-[var(--border-default)]/60 text-xs">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <div className="font-medium text-[var(--text-primary)]">
                  {isNe ? 'स्वचालित इमेल अलर्ट' : 'Automated email alert'}
                </div>
                <div className="text-[var(--text-secondary)] mt-0.5">
                  {license.notify_email
                    ? isNe
                      ? 'सक्रिय · छापिनासाथ इमेल आउनेछ'
                      : 'Active · notified on print match'
                    : isNe
                    ? 'बन्द · कुनै सूचना पठाइने छैन'
                    : 'Paused · no notifications sent'}
                </div>
              </div>
              <button
                type="button"
                disabled={togglingNotification}
                onClick={() => onToggleAlert(license)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                  license.notify_email
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                }`}
              >
                {license.notify_email ? (isNe ? 'बन्द गर्नुहोस्' : 'Pause') : isNe ? 'सक्रिय गर्नुहोस्' : 'Enable'}
              </button>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-[var(--text-secondary)]">{isNe ? 'भल्टमा थपिएको मिति' : 'Added to vault'}</span>
              <span className="font-mono tabular-nums text-[var(--text-primary)]">{formatDateShort(license.created_at, isNe)}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-[var(--text-secondary)]">{isNe ? 'अन्तिम अपडेट' : 'Last updated'}</span>
              <span className="font-mono tabular-nums text-[var(--text-primary)]">{formatDateShort(license.updated_at, isNe)}</span>
            </div>
          </section>
        </div>

        {/* Sticky Drawer Footer */}
        <div className="border-t border-[var(--border-default)] px-5 py-3.5 bg-[var(--surface-primary)] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose()
              onDelete(license)
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/5 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            <span>{isNe ? 'हटाउनुहोस्' : 'Remove'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--nepal-blue)] px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            {isNe ? 'सम्पन्न' : 'Done'}
          </button>
        </div>
      </aside>
    </div>
  )
}
