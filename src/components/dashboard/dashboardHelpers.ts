// src/components/dashboard/dashboardHelpers.ts
import type { UserSavedLicense } from '@/lib/userAuth'
import { getTransportOfficeByOfficeName } from '@/lib/offices'
import { parseCategoryCodes } from '@/lib/categories'

/** Convert Devanagari digits (०-९) to standard ASCII digits (0-9). */
export function nepaliToEnglishDigits(str: string): string {
  const map: Record<string, string> = {
    '०': '0',
    '१': '1',
    '२': '2',
    '३': '3',
    '४': '4',
    '५': '5',
    '६': '6',
    '७': '7',
    '८': '8',
    '९': '9',
  }
  return str.replace(/[०-९]/g, (char) => map[char] || char)
}

/** Auto-format license number into XX-XX-XXXXXXXX. */
export function formatLicenseInput(input: string): string {
  const cleaned = nepaliToEnglishDigits(input).replace(/[^0-9]/g, '').slice(0, 12)
  if (cleaned.length <= 2) return cleaned
  if (cleaned.length <= 4) return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`
  return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 4)}-${cleaned.slice(4)}`
}

/** Format a cooldown duration in seconds into compact readable text. */
export function formatCooldown(seconds: number, isNe: boolean): string {
  const s = Math.max(0, Math.floor(seconds))
  if (s >= 3600) {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    return isNe ? `${h} घण्टा${m > 0 ? ` ${m} मि` : ''}` : `${h}h${m > 0 ? ` ${m}m` : ''}`
  }
  if (s >= 60) {
    const m = Math.floor(s / 60)
    const rem = s % 60
    return isNe ? `${m} मि${rem > 0 ? ` ${rem} से` : ''}` : `${m}m${rem > 0 ? ` ${rem}s` : ''}`
  }
  return isNe ? `${s} सेकेन्ड` : `${s}s`
}

/** Format a timestamp into a calm relative time label. */
export function formatRelativeTime(timestamp?: number | string | null, isNe = false): string | null {
  if (!timestamp) return null
  const ms = typeof timestamp === 'string' ? Date.parse(timestamp) : timestamp
  if (!Number.isFinite(ms) || ms <= 0) return null

  const diffSec = Math.floor((Date.now() - ms) / 1000)
  if (diffSec < 0) {
    // Future timestamp (e.g., next scheduled sync)
    const absSec = Math.abs(diffSec)
    const days = Math.floor(absSec / 86400)
    const hours = Math.floor((absSec % 86400) / 3600)
    if (days > 0) return isNe ? `${days} दिनमा` : `In ${days}d`
    if (hours > 0) return isNe ? `${hours} घण्टामा` : `In ${hours}h`
    return isNe ? 'छिट्टै' : 'Soon'
  }

  if (diffSec < 20) return isNe ? 'अहिले भर्खरै' : 'Just now'
  if (diffSec < 60) return isNe ? `${diffSec} सेकेन्ड अघि` : `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return isNe ? `${diffMin} मिनेट अघि` : `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return isNe ? `${diffHr} घण्टा अघि` : `${diffHr}h ago`
  const diffDays = Math.floor(diffHr / 24)
  if (diffDays < 30) return isNe ? `${diffDays} दिन अघि` : `${diffDays}d ago`

  return new Date(ms).toLocaleDateString(isNe ? 'ne-NP' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** Format a date nicely in en-US or ne-NP. */
export function formatDateShort(timestamp?: number | string | null, isNe = false): string {
  if (!timestamp) return '—'
  const ms = typeof timestamp === 'string' ? Date.parse(timestamp) : timestamp
  if (!Number.isFinite(ms) || ms <= 0) return '—'
  return new Date(ms).toLocaleDateString(isNe ? 'ne-NP' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** Format date & time cleanly. */
export function formatDateTime(timestamp?: number | string | null, isNe = false): string {
  if (!timestamp) return '—'
  const ms = typeof timestamp === 'string' ? Date.parse(timestamp) : timestamp
  if (!Number.isFinite(ms) || ms <= 0) return '—'
  return new Date(ms).toLocaleString(isNe ? 'ne-NP' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Build a clean clipboard/share text summary for a saved license. */
export function buildLicenseShareText(item: UserSavedLicense, isNe = false): string {
  const officeInfo = getTransportOfficeByOfficeName(item.office)
  const displayOffice = officeInfo
    ? `${isNe ? officeInfo.nameNe : officeInfo.nameEn} (${isNe ? officeInfo.locationNe : officeInfo.locationEn})`
    : item.office || (isNe ? 'अद्यावधिक हुन बाँकी' : 'Pending verification')
  const categories = parseCategoryCodes(item.category || '')
  const catText = categories.length > 0 ? categories.map((c) => c.code).join(', ') : item.category || '—'
  const statusText =
    item.status === 'ready'
      ? isNe
        ? 'छपाइ भइसकेको (संकलनका लागि तयार)'
        : 'Printed & ready to collect'
      : isNe
      ? 'छपाइ प्रक्रियामा (In Queue)'
      : 'In printing queue'

  return [
    isNe ? 'नेपाल ड्राइभिङ लाइसेन्स स्थिति' : 'Nepal Driving License Status',
    `${isNe ? 'लाइसेन्स नम्बर' : 'License number'}: ${item.license_number}`,
    item.holder_name ? `${isNe ? 'नाम' : 'Holder name'}: ${item.holder_name}` : null,
    `${isNe ? 'लेबल' : 'Label'}: ${item.label}`,
    `${isNe ? 'स्थिति' : 'Status'}: ${statusText}`,
    item.office ? `${isNe ? 'कार्यालय' : 'Office'}: ${displayOffice}` : null,
    item.category ? `${isNe ? 'वर्ग' : 'Category'}: ${catText}` : null,
    '',
    `Check online: https://license-checker.acharyanischal.com.np/?number=${encodeURIComponent(item.license_number)}`,
  ]
    .filter(Boolean)
    .join('\n')
}

/** Evaluate password strength (0-4) with actionable checks. */
export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4
  checks: { length: boolean; caseMix: boolean; number: boolean; symbol: boolean }
} {
  const checks = {
    length: password.length >= 8,
    caseMix: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  }
  if (!password) return { score: 0, checks }
  if (password.length < 6) return { score: 1, checks }
  const passed = Object.values(checks).filter(Boolean).length
  return { score: Math.max(1, Math.min(4, passed)) as 1 | 2 | 3 | 4, checks }
}

export const LABEL_PRESETS = [
  { id: 'Mine', en: 'Mine', ne: 'मेरो' },
  { id: 'Father', en: 'Father', ne: 'बुबा' },
  { id: 'Mother', en: 'Mother', ne: 'आमा' },
  { id: 'Spouse', en: 'Spouse', ne: 'श्रीमान्/श्रीमती' },
  { id: 'Brother', en: 'Brother', ne: 'दाजु/भाइ' },
  { id: 'Sister', en: 'Sister', ne: 'दिदी/बहिनी' },
] as const

export interface MetaSummary {
  lastUpdated: string | null
  totalRecords: number
  nextScheduledRun: string | null
  latestBatchTotal?: number
}

export type LicenseSortOption = 'newest' | 'ready_first' | 'pending_first' | 'label_az'
export type LicenseViewMode = 'cards' | 'list'
