'use client'

import { useState, useCallback, useRef, useEffect, useSyncExternalStore } from 'react'
import toast from 'react-hot-toast'
import { validateLicenseNumber, formatLicenseNumber } from '@/utils/validation'
import { devanagariToAsciiDigits } from '@/utils/sanitize'
import OcrScannerModal from '@/components/OcrScannerModal'
import type { LicenseFormCopy } from '@/lib/i18n'

interface LicenseFormProps {
  onSubmit: (licenseNumber: string, source?: 'manual' | 'scanner') => Promise<void>
  onReset: () => void
  loading: boolean
  copy: LicenseFormCopy
  language?: 'en' | 'ne'
  externalNumber?: string
  lockoutUntil?: number | null
}

const RECENT_SEARCHES_KEY = 'nepal_license_recent_history_v1'
const EMPTY_RECENT_SEARCHES: string[] = []
let cachedRecentRaw: string | null = null
let cachedRecentList: string[] = EMPTY_RECENT_SEARCHES

function getRecentSearchesSnapshot(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY)
    if (raw === cachedRecentRaw) return cachedRecentList
    cachedRecentRaw = raw
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        cachedRecentList = parsed.slice(0, 5)
        return cachedRecentList
      }
    }
    cachedRecentList = EMPTY_RECENT_SEARCHES
    return EMPTY_RECENT_SEARCHES
  } catch {
    return EMPTY_RECENT_SEARCHES
  }
}

function subscribeToRecentSearches(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener('nlc-recent-searches-change', onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener('nlc-recent-searches-change', onChange)
  }
}

export default function LicenseForm({
  onSubmit,
  onReset,
  loading,
  copy,
  language = 'en',
  externalNumber,
  lockoutUntil,
}: LicenseFormProps) {
  const [now, setNow] = useState(0)

  useEffect(() => {
    if (!lockoutUntil) return
    const initTimer = setTimeout(() => setNow(Date.now()), 0)
    const timer = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= lockoutUntil) {
        clearInterval(timer)
        try {
          window.sessionStorage.removeItem('nepal_license_lockout_until')
        } catch {
          // Ignore
        }
      }
    }, 1000)

    return () => {
      clearTimeout(initTimer)
      clearInterval(timer)
    }
  }, [lockoutUntil])

  const formatCountdown = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60)
    const secs = totalSecs % 60
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  const remainingSeconds = lockoutUntil ? Math.max(0, Math.ceil((lockoutUntil - now) / 1000)) : 0
  const isLockedOut = remainingSeconds > 0
  const countdownText = formatCountdown(remainingSeconds)

  const [licenseNumber, setLicenseNumber] = useState(() => {
    return externalNumber ? formatLicenseNumber(externalNumber) : ''
  })
  const [error, setError] = useState('')
  const [focused, setFocused] = useState(false)
  const [isShaking, setIsShaking] = useState(false)
  const [isScanModalOpen, setIsScanModalOpen] = useState(false)
  const [searchSource, setSearchSource] = useState<'manual' | 'scanner'>('manual')
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0)
  const recentSearches = useSyncExternalStore(
    subscribeToRecentSearches,
    getRecentSearchesSnapshot,
    () => EMPTY_RECENT_SEARCHES
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loadingInterval = useRef<ReturnType<typeof setInterval> | null>(null)
  const initialAutoSubmitted = useRef(false)

  // Auto-submit initial valid external number once on mount
  useEffect(() => {
    if (!initialAutoSubmitted.current && externalNumber) {
      const formatted = formatLicenseNumber(externalNumber)
      if (validateLicenseNumber(formatted)) {
        initialAutoSubmitted.current = true
        onSubmit(formatted)
      }
    }
  }, [externalNumber, onSubmit])

  // Cycle through loading messages
  const startLoadingMessages = useCallback(() => {
    setLoadingMsgIdx(0)
    const totalMessages = copy.loadingMessages.length || 1
    loadingInterval.current = setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % totalMessages)
    }, 1800)
  }, [copy.loadingMessages.length])

  const stopLoadingMessages = useCallback(() => {
    if (loadingInterval.current) {
      clearInterval(loadingInterval.current)
      loadingInterval.current = null
    }
  }, [])

  useEffect(() => {
    if (!loading) stopLoadingMessages()
  }, [loading, stopLoadingMessages])

  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      if (loadingInterval.current) clearInterval(loadingInterval.current)
    }
  }, [])

  // Press "/" to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== inputRef.current && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      // Support Devanagari numerals conversion automatically
      const rawInput = devanagariToAsciiDigits(e.target.value)
      const formatted = formatLicenseNumber(rawInput)

      if (!rawInput.trim()) {
        setSearchSource('manual')
      }
      setLicenseNumber(formatted)
      setError('')
      onReset()

      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      debounceTimer.current = setTimeout(() => {
        if (formatted.length === 14 && !validateLicenseNumber(formatted)) {
          setError(copy.errors.invalidShort)
        }
      }, 350)
    },
    [copy.errors.invalidShort, onReset]
  )

  const saveRecentSearch = (num: string) => {
    try {
      const updated = [num, ...recentSearches.filter((n) => n !== num)].slice(0, 5)
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
      window.dispatchEvent(new Event('nlc-recent-searches-change'))
    } catch {
      // Ignore storage errors
    }
  }

  const clearRecentSearches = () => {
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY)
      window.dispatchEvent(new Event('nlc-recent-searches-change'))
    } catch {
      // Ignore
    }
  }

  const handleSelectRecent = (num: string) => {
    if (loading || isLockedOut) return
    setLicenseNumber(num)
    setSearchSource('manual')
    setError('')
    onSubmit(num, 'manual')
  }

  const triggerShake = useCallback(() => {
    setIsShaking(false)
    window.requestAnimationFrame(() => setIsShaking(true))
  }, [])

  useEffect(() => {
    if (!isShaking) return
    const timer = window.setTimeout(() => setIsShaking(false), 450)
    return () => window.clearTimeout(timer)
  }, [isShaking])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || isLockedOut) {
      if (isLockedOut) triggerShake()
      return
    }
    if (!licenseNumber) {
      setError(copy.errors.required)
      triggerShake()
      inputRef.current?.focus()
      return
    }
    if (!validateLicenseNumber(licenseNumber)) {
      setError(copy.errors.invalidFull)
      triggerShake()
      inputRef.current?.focus()
      return
    }
    setError('')
    saveRecentSearch(licenseNumber)
    startLoadingMessages()
    await onSubmit(licenseNumber, searchSource)
    stopLoadingMessages()
  }

  const handleOcrDetected = async (detectedNumber: string) => {
    const formatted = formatLicenseNumber(detectedNumber)
    if (formatted) {
      setLicenseNumber(formatted)
      setSearchSource('scanner')
      onReset()
      if (validateLicenseNumber(formatted)) {
        setError('')
        saveRecentSearch(formatted)
        startLoadingMessages()
        await onSubmit(formatted, 'scanner')
        stopLoadingMessages()
      } else {
        setError(
          formatted.length === 14 && !validateLicenseNumber(formatted)
            ? copy.errors.invalidShort
            : ''
        )
        inputRef.current?.focus()
      }
    }
  }

  const handlePasteFromClipboard = async () => {
    if (loading || isLockedOut) return
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        const clipText = await navigator.clipboard.readText()
        if (!clipText || !clipText.trim()) {
          toast.error(
            copy.clipboardEmptyToast || (language === 'ne' ? 'क्लिपबोर्ड खाली छ' : 'Clipboard is empty'),
            { id: 'paste-license' }
          )
          return
        }
        const ascii = devanagariToAsciiDigits(clipText || '')
        const match = ascii.match(/\d{2}[-\s/]?\d{2}[-\s/]?\d{8}/)
        const formatted = formatLicenseNumber(match ? match[0] : ascii)

        if (formatted) {
          setLicenseNumber(formatted)
          setSearchSource('manual')
          setError(
            formatted.length === 14 && !validateLicenseNumber(formatted)
              ? copy.errors.invalidShort
              : ''
          )
          onReset()
          inputRef.current?.focus()
          toast.success(
            `${copy.pastedToast || (language === 'ne' ? 'लाइसेन्स नम्बर पेस्ट गरियो' : 'License number pasted')}: ${formatted}`,
            { id: 'paste-license' }
          )
          return
        } else {
          toast.error(
            copy.invalidPasteToast || (language === 'ne' ? 'क्लिपबोर्डमा कुनै मान्य लाइसेन्स नम्बर भेटिएन' : 'No valid license number found in clipboard'),
            { id: 'paste-license' }
          )
        }
      } else {
        toast.error(
          language === 'ne' ? 'क्लिपबोर्ड पहुँच समर्थित छैन' : 'Clipboard access not supported',
          { id: 'paste-license' }
        )
      }
      inputRef.current?.focus()
    } catch {
      toast.error(
        copy.clipboardDeniedToast || (language === 'ne' ? 'क्लिपबोर्ड पढ्न अनुमति मिलेन। कृपया सिधै पेस्ट गर्नुहोस्।' : 'Could not access clipboard. Please paste manually.'),
        { id: 'paste-license' }
      )
      inputRef.current?.focus()
    }
  }

  const handleInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData?.getData('text') || ''
    if (!text.trim()) return

    const ascii = devanagariToAsciiDigits(text)
    const match = ascii.match(/\d{2}[-\s/]?\d{2}[-\s/]?\d{8}/)

    const currentVal = inputRef.current?.value || ''
    const selectionStart = inputRef.current?.selectionStart ?? 0
    const selectionEnd = inputRef.current?.selectionEnd ?? currentVal.length
    const isReplacingAll = selectionStart === 0 && selectionEnd >= currentVal.length

    if (match || !currentVal || isReplacingAll) {
      e.preventDefault()
      const targetText = match ? match[0] : ascii
      const formatted = formatLicenseNumber(targetText)

      if (formatted) {
        setLicenseNumber(formatted)
        setError(
          formatted.length === 14 && !validateLicenseNumber(formatted)
            ? copy.errors.invalidShort
            : ''
        )
        onReset()
        toast.success(
          `${copy.pastedToast || (language === 'ne' ? 'लाइसेन्स नम्बर पेस्ट गरियो' : 'License number pasted')}: ${formatted}`,
          { id: 'paste-license' }
        )
      } else {
        toast.error(
          copy.invalidPasteToast || (language === 'ne' ? 'कुनै मान्य लाइसेन्स नम्बर भेटिएन' : 'No valid license number found in clipboard'),
          { id: 'paste-license' }
        )
      }
      return
    }

    setTimeout(() => {
      const rawDigits = devanagariToAsciiDigits(inputRef.current?.value || '')
      const formatted = formatLicenseNumber(rawDigits)
      if (formatted) {
        toast.success(
          `${copy.pastedToast || (language === 'ne' ? 'लाइसेन्स नम्बर पेस्ट गरियो' : 'License number pasted')}: ${formatted}`,
          { id: 'paste-license' }
        )
      }
    }, 50)
  }

  const isValid = validateLicenseNumber(licenseNumber)
  const progress = Math.min((licenseNumber.replace(/-/g, '').length / 12) * 100, 100)

  return (
    <div>
      <div
        className="public-paper-card animate-rise-in relative overflow-hidden rounded-2xl p-5 sm:p-7"
        style={{ animationDelay: '0.28s' }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[var(--nepal-blue)]" />
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex items-center justify-between">
            <label htmlFor="license-number" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              {copy.label}
            </label>
            <span className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/80 px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] sm:inline-flex shadow-2xs">
              <span>Press</span>
              <kbd className="font-mono font-bold text-[var(--text-secondary)]">/</kbd>
              <span>to focus</span>
            </span>
          </div>

          <div className={`flex flex-col gap-2.5 sm:flex-row sm:items-stretch ${isShaking ? 'animate-shake' : ''}`}>
            <div className="relative flex-1 group">
              <div
                className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                  focused ? 'text-[var(--nepal-blue)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
              </div>
              <input
                ref={inputRef}
                id="license-number"
                type="text"
                value={licenseNumber}
                onChange={handleInputChange}
                onPaste={handleInputPaste}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={copy.placeholder}
                disabled={loading}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                maxLength={14}
                inputMode="numeric"
                aria-invalid={!!error}
                className={`h-12 w-full rounded-xl border pl-11 font-mono text-[16px] font-semibold tracking-[0.08em] outline-none transition-all duration-200 sm:h-[54px] sm:text-[17px] ${
                  licenseNumber ? 'pr-12' : 'pr-24'
                } ${
                  error
                    ? 'border-[var(--error)] bg-[var(--error-bg)] text-[var(--error)] ring-2 ring-[var(--error)]/20'
                    : focused
                    ? 'border-[var(--nepal-blue)] bg-[var(--surface-primary)] ring-2 ring-[var(--nepal-blue)]/20'
                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/45'
                } ${loading ? 'opacity-70' : ''}`}
              />
              {!licenseNumber && !loading && (
                <button
                  type="button"
                  disabled={isLockedOut}
                  onClick={handlePasteFromClipboard}
                  className="public-acrylic-pill animate-fade-in absolute right-2 top-1/2 -translate-y-1/2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  aria-label={language === 'ne' ? 'क्लिपबोर्डबाट पेस्ट गर्नुहोस्' : 'Paste license number from clipboard'}
                  title={language === 'ne' ? 'क्लिपबोर्डबाट पेस्ट गर्नुहोस्' : 'Paste from clipboard'}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-[var(--nepal-blue)]">
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                  </svg>
                  <span>{language === 'ne' ? 'पेस्ट' : 'Paste'}</span>
                </button>
              )}
              {licenseNumber && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    setLicenseNumber('')
                    setSearchSource('manual')
                    setError('')
                    onReset()
                    inputRef.current?.focus()
                  }}
                  className="animate-fade-in absolute right-2 top-1/2 -translate-y-1/2 flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl p-2 text-[var(--text-muted)] transition hover:bg-[var(--bg-secondary)] hover:text-[var(--text-secondary)] active:scale-90 cursor-pointer"
                  aria-label={copy.clearLabel}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                disabled={loading || isLockedOut}
                onClick={() => setIsScanModalOpen(true)}
                className="group/scan flex h-12 w-12 sm:h-[54px] sm:w-[54px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--nepal-blue)] hover:bg-[var(--nepal-blue-soft)] active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                aria-label={copy.scanTitle || (language === 'ne' ? 'लाइसेन्स वा रसिद स्क्यान गर्नुहोस्' : 'Scan license or receipt')}
                title={copy.scanTitle || (language === 'ne' ? 'लाइसेन्स वा रसिद स्क्यान गर्नुहोस्' : 'Scan license or receipt')}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform duration-300 group-hover/scan:scale-110"
                >
                  <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                  <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                  <circle cx="12" cy="12" r="3.2" />
                </svg>
              </button>

              <button
                type="submit"
                disabled={loading || isLockedOut || !!error || !licenseNumber}
                className={`inline-flex h-12 flex-1 sm:flex-initial sm:min-w-[155px] items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-6 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--nepal-blue-dark)] hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 dark:disabled:bg-slate-700/80 dark:disabled:text-slate-300 disabled:shadow-none sm:h-[54px] cursor-pointer ${
                  isValid && !loading && !isLockedOut ? 'ring-2 ring-[var(--nepal-blue)]/25' : ''
                }`}
              >
                {isLockedOut ? (
                  <span className="flex items-center gap-1.5 font-mono text-white/95">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-pulse">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{language === 'ne' ? `पर्खनुहोस् (${countdownText})` : `Wait (${countdownText})`}</span>
                  </span>
                ) : loading ? (
                  <>
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>{copy.checkingLabel}</span>
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <span>{copy.submitLabel}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Input Progress indicator with ARIA semantics */}
          {licenseNumber && !loading && (
            <div className="mt-2 flex items-center gap-2">
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--nepal-blue-soft)]"
                role="progressbar"
                aria-valuenow={licenseNumber.replace(/-/g, '').length}
                aria-valuemin={0}
                aria-valuemax={12}
                aria-label="License number completion progress"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${progress}%`,
                    background: isValid ? 'var(--success)' : error ? 'var(--error)' : 'var(--nepal-blue)',
                  }}
                />
              </div>
              {isValid && (
                <span
                  className="animate-rise-in inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--success)] text-white"
                  aria-hidden="true"
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              )}
            </div>
          )}

          {/* Errors, Loading Messages & Format Hints */}
          {isLockedOut ? (
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-3 text-xs font-semibold text-[var(--warning-text)] animate-fade-in shadow-2xs">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[var(--warning-text)]">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>
                {language === 'ne'
                  ? `धेरै खोजी प्रयास भयो। अर्को खोजी गर्न कृपया ${countdownText} मिनेट पर्खनुहोस्।`
                  : `Rate limit active. Please wait ${countdownText} before submitting another search.`}
              </span>
            </div>
          ) : error ? (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--error)] animate-fade-in">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {error}
            </p>
          ) : loading ? (
            <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] animate-fade-in">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-1.5 w-1.5 rounded-full bg-[var(--nepal-blue)]"
                    style={{ animation: `dotPulse 1.4s ease-in-out ${i * 0.2}s infinite` }}
                  />
                ))}
              </div>
              <span className="font-medium">{copy.loadingMessages[loadingMsgIdx] ?? copy.loadingMessages[0]}</span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-1.5">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{copy.formatLabel}</span>
                <code className="rounded-md bg-[var(--nepal-blue-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--nepal-blue)]">
                  XX-XX-XXXXXXXX
                </code>
              </div>
              <span className="text-xs text-[var(--text-muted)]">{copy.pasteHint}</span>
            </div>
          )}

          {/* Recent Searches chips */}
          {recentSearches.length > 0 && !loading && (
            <div className="mt-3.5 border-t border-[var(--border-default)]/60 pt-3.5">
              <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  {copy.recentSearchesLabel}
                </span>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="min-h-[32px] px-2 py-1 inline-flex items-center text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--nepal-red)] cursor-pointer"
                >
                  {copy.clearRecentLabel}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((num) => (
                  <button
                    key={num}
                    type="button"
                    disabled={isLockedOut}
                    onClick={() => handleSelectRecent(num)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] px-3.5 py-1.5 font-mono text-xs font-medium text-[var(--text-secondary)] transition-all duration-200 hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    <span>{num}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>

      {/* AI OCR Scanner Modal */}
      <OcrScannerModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        onDetected={handleOcrDetected}
        language={language}
        copy={copy}
      />
    </div>
  )
}
