'use client'

import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import toast from 'react-hot-toast'
import { formatNepalDateTime, formatTimeUntil } from '@/lib/cronHelper'
import type { NotificationCopy, UnsubscribeCopy } from '@/lib/i18n'
import { translations } from '@/lib/i18n'
import type { LicenseData } from '@/app/page'
import { analyzeEmailAddress } from '@/utils/emailValidation'
import {
  isPushSupported,
  subscribeUserToPush,
  unsubscribeUserFromPush,
  syncPushSubscription,
  sendTestPushToSelf,
} from '@/lib/pushClient'
import { usePwa } from './PwaProvider'
import { InstallHelpModal } from './InstallAppButton'

interface LicenseNotificationCardProps {
  licenseNumber: string
  copy: NotificationCopy
  unsubscribeCopy?: UnsubscribeCopy
  language?: 'en' | 'ne'
  nextScraperRun?: string | null
  onFoundExisting?: (license: LicenseData) => void
}

export default function LicenseNotificationCard({
  licenseNumber,
  copy,
  unsubscribeCopy,
  language = 'en',
  nextScraperRun,
  onFoundExisting,
}: LicenseNotificationCardProps) {
  const unsubCopy = unsubscribeCopy || translations[language || 'en'].unsubscribe
  const [email, setEmail] = useState('')
  const [isConfirming, setIsConfirming] = useState(false)
  const [suggestedFix, setSuggestedFix] = useState<string | null>(null)
  const [isBlockedTypo, setIsBlockedTypo] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [subscribedEmail, setSubscribedEmail] = useState('')
  const [unsubscribeToken, setUnsubscribeToken] = useState<string | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)
  const [isCancelled, setIsCancelled] = useState(false)
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [selectedCancelPresetId, setSelectedCancelPresetId] = useState<string | null>(null)

  // PWA install state for Web Push reliability tip
  const { canInstall, isInstalled, install } = usePwa()
  const [isInstallHelpOpen, setIsInstallHelpOpen] = useState(false)
  const pwaCopy = translations[language || 'en'].pwa

  // Web Push notification states
  const pushSupported = useSyncExternalStore(
    () => () => {},
    () => isPushSupported(),
    () => false
  )
  const [isPushSubscribed, setIsPushSubscribed] = useState(false)
  const [isPushLoading, setIsPushLoading] = useState(false)
  const [isTestingPush, setIsTestingPush] = useState(false)
  const [pushWarning, setPushWarning] = useState<{ type: 'expired' | 'failed'; message: string } | null>(null)

  useEffect(() => {
    if (!pushSupported) return
    let active = true
    syncPushSubscription(licenseNumber).then((res) => {
      if (active) {
        setIsPushSubscribed(res.active)
      }
    })
    return () => {
      active = false
    }
  }, [pushSupported, licenseNumber])

  const handleInstallForPush = () => {
    if (canInstall) {
      void install()
      return
    }
    setIsInstallHelpOpen(true)
  }

  const handleSubscribePush = async () => {
    setIsPushLoading(true)
    setPushWarning(null)
    try {
      const res = await subscribeUserToPush({ licenseNumber, sendWelcome: true })
      if (res.expired) {
        setIsPushSubscribed(false)
        const msg =
          language === 'ne'
            ? 'यो ब्राउजरमा पुश टोकन तुरुन्त म्याद सकियो (सामान्यतया Incognito वा इन-एप ब्राउजरमा हुन्छ)। कृपया माथि इमेल राख्नुहोस् वा पहिले एप इन्स्टल गरेर पुनः प्रयास गर्नुहोस्।'
            : 'This browser could not keep a push token active (common in incognito or in-app browsers). Please add your email above, or install the app first and try again.'
        setPushWarning({ type: 'expired', message: msg })
        toast.error(
          language === 'ne'
            ? 'पुश सूचना सक्रिय हुन सकेन — कृपया इमेल राख्नुहोस्।'
            : 'Push could not stay active — please use email alert as backup.'
        )
        return
      }

      if (res.success) {
        setIsPushSubscribed(true)
        if (res.welcomeSent === false) {
          const msg =
            language === 'ne'
              ? 'पुश सूचना सेभ भयो, तर परीक्षण सन्देश अहिले डेलिभरी भएन। सुरक्षित रहन माथि इमेल पनि राख्नुहोस्।'
              : 'Push saved, though the test alert could not be delivered right now. Add your email above as a reliable backup.'
          setPushWarning({ type: 'failed', message: msg })
          toast(
            language === 'ne'
              ? 'पुश सेभ भयो, इमेल पनि राख्नु सुरक्षित हुन्छ।'
              : 'Push saved — email is recommended as backup.',
            { icon: 'ℹ️' }
          )
        } else {
          toast.success(
            language === 'ne'
              ? 'यो डिभाइसमा वेब नोटिफिकेसन सक्रिय भयो! लाइसेन्स छापिएपछि तपाईंलाई अलर्ट आउनेछ।'
              : 'Web push notifications enabled! You will be alerted on this device once your license is printed.'
          )
        }
      } else {
        toast.error(
          res.error ||
            (language === 'ne'
              ? 'नोटिफिकेसन सक्रिय गर्न सकिएन।'
              : 'Could not enable push notifications.')
        )
      }
    } catch {
      toast.error(
        language === 'ne'
          ? 'नोटिफिकेसन सक्रिय गर्न सकिएन।'
          : 'Failed to enable push notifications.'
      )
    } finally {
      setIsPushLoading(false)
    }
  }

  const handleUnsubscribePush = async () => {
    setIsPushLoading(true)
    try {
      const res = await unsubscribeUserFromPush({ licenseNumber })
      if (res.success) {
        setIsPushSubscribed(false)
        toast.success(
          language === 'ne' ? 'पुश नोटिफिकेसन बन्द गरियो।' : 'Push notifications disabled.'
        )
      }
    } catch {
      toast.error('Failed to disable push notifications.')
    } finally {
      setIsPushLoading(false)
    }
  }

  const handleTestPush = async () => {
    setIsTestingPush(true)
    try {
      const res = await sendTestPushToSelf()
      if (res.success) {
        toast.success(
          language === 'ne'
            ? 'परीक्षण नोटिफिकेसन पठाइयो!'
            : 'Test notification sent to your device!'
        )
      } else {
        toast.error(res.error || 'Failed to send test push')
      }
    } catch {
      toast.error('Failed to send test push')
    } finally {
      setIsTestingPush(false)
    }
  }

  const inputRef = useRef<HTMLInputElement>(null)

  // Format next sync date and relative time
  const formattedNextRun = nextScraperRun
    ? formatNepalDateTime(nextScraperRun, language)
    : ''
  const timeUntilNextRun = nextScraperRun
    ? formatTimeUntil(nextScraperRun, language)
    : ''

  const liveEmailAnalysis = email.includes('@') ? analyzeEmailAddress(email) : null

  // Step 1: User submits the email -> Validate & present double-check confirmation
  const handleInitiateSubscription = (e: React.FormEvent) => {
    e.preventDefault()
    const analysis = analyzeEmailAddress(email)

    if (!analysis.isValidSyntax) {
      toast.error(copy.invalidEmailError)
      inputRef.current?.focus()
      return
    }

    if (analysis.isBlockedTypo) {
      toast.error(
        analysis.suggestedEmail
          ? language === 'ne'
            ? `इमेल डोमेन "${analysis.domain}" गलत छ। कृपया "${analysis.suggestedEmail}" मा सच्याउनुहोस्।`
            : `Invalid email domain "${analysis.domain}". Please fix it to "${analysis.suggestedEmail}".`
          : copy.invalidEmailError
      )
      inputRef.current?.focus()
      return
    }

    setSuggestedFix(analysis.suggestedEmail)
    setIsBlockedTypo(analysis.isBlockedTypo)
    setIsConfirming(true)
  }

  // Quick fix for suggested typo
  const applySuggestedTypo = () => {
    if (suggestedFix) {
      setEmail(suggestedFix)
      setSuggestedFix(null)
      setIsBlockedTypo(false)
    }
  }

  // Cancel confirmation and return to editing
  const handleEditEmail = () => {
    setIsConfirming(false)
    setIsBlockedTypo(false)
    setTimeout(() => {
      inputRef.current?.focus()
    }, 50)
  }

  // Step 2: User confirms "Yes, this is my correct email" -> Execute Subscription
  const handleConfirmSubscription = async () => {
    const analysis = analyzeEmailAddress(email)
    const cleanEmail = analysis.normalizedEmail

    if (!analysis.isValidSyntax) {
      toast.error(copy.invalidEmailError)
      setIsConfirming(false)
      return
    }

    if (analysis.isBlockedTypo) {
      setSuggestedFix(analysis.suggestedEmail)
      setIsBlockedTypo(true)
      toast.error(
        analysis.suggestedEmail
          ? language === 'ne'
            ? `इमेल डोमेन गलत छ। कृपया "${analysis.suggestedEmail}" मा सच्याउनुहोस्।`
            : `Invalid email domain "${analysis.domain}". Please fix it to "${analysis.suggestedEmail}".`
          : copy.invalidEmailError
      )
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licenseNumber,
          email: cleanEmail,
        }),
      })

      const data = await res.json()

      if (res.status === 429) {
        toast.error(data.error || copy.rateLimitError)
        return
      }

      if (!res.ok && data.error) {
        if (data.suggestedEmail) {
          setSuggestedFix(data.suggestedEmail)
          setIsBlockedTypo(true)
        }
        toast.error(data.error)
        return
      }

      if (data.status === 'already_printed') {
        toast.success(copy.alreadyPrintedNotice)
        if (data.data && onFoundExisting) {
          onFoundExisting(data.data)
        }
        return
      }

      if (data.status === 'already_subscribed') {
        setIsConfirming(false)
        setIsSubscribed(true)
        setSubscribedEmail(cleanEmail)
        if (data.unsubscribeToken) {
          setUnsubscribeToken(data.unsubscribeToken)
        }
        toast(copy.alreadySubscribedNotice, { icon: 'ℹ️' })
        return
      }

      // Success
      setIsConfirming(false)
      setIsSubscribed(true)
      setSubscribedEmail(cleanEmail)
      if (data.data?.unsubscribeToken) {
        setUnsubscribeToken(data.data.unsubscribeToken)
      }
      toast.success(copy.successTitle)
    } catch {
      toast.error(language === 'ne' ? 'अनुरोध असफल भयो। कृपया फेरि प्रयास गर्नुहोस्।' : 'Failed to register notification. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelClick = () => {
    setIsCancelDialogOpen(true)
    setCancelReason('')
    setSelectedCancelPresetId(null)
  }

  const handleSelectCancelPreset = (presetId: string, presetLabel: string) => {
    if (selectedCancelPresetId === presetId) {
      setSelectedCancelPresetId(null)
      setCancelReason('')
    } else {
      setSelectedCancelPresetId(presetId)
      setCancelReason(presetLabel)
    }
  }

  const handleConfirmCancel = async () => {
    if (!unsubscribeToken && !subscribedEmail) return

    const cleanReason = cancelReason.trim()
    if (!cleanReason) {
      toast.error(unsubCopy.reasonRequiredError)
      return
    }

    setIsCancelling(true)
    try {
      const res = await fetch('/api/notifications/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: unsubscribeToken || undefined,
          licenseNumber: !unsubscribeToken ? licenseNumber : undefined,
          email: !unsubscribeToken ? subscribedEmail : undefined,
          reason: cleanReason,
        }),
      })

      const data = await res.json()
      if (res.ok && data.status === 'success') {
        setIsCancelled(true)
        setIsSubscribed(false)
        setIsConfirming(false)
        setIsCancelDialogOpen(false)
        setCancelReason('')
        setSelectedCancelPresetId(null)
        toast.success(copy.cancelledSuccessNotice)
      } else {
        toast.error(data.error || data.message || 'Failed to cancel')
      }
    } catch {
      toast.error('Failed to cancel notification.')
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <div className="public-paper-card relative overflow-hidden rounded-2xl border-[var(--nepal-blue)]/30 p-4 sm:p-5">

      {/* Header section with notification bell */}
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--nepal-blue)] text-white shadow-sm shadow-[var(--nepal-blue)]/20">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={!isSubscribed && !isPushSubscribed ? 'animate-bell-nudge' : undefined}
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {copy.cardTitle}
            </h3>
            <span className="rounded-md bg-[var(--nepal-blue-soft)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--nepal-blue)]">
              {licenseNumber}
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)] sm:text-sm">
            {copy.cardDescription}
          </p>
        </div>
      </div>

      {/* Next Scheduled Scrape Date/Time Badge */}
      {formattedNextRun && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5 font-semibold text-[var(--nepal-blue)]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{copy.nextScrapeLabel}</span>
          </span>{' '}
          <span className="font-semibold text-[var(--text-primary)]">
            {formattedNextRun}
          </span>{' '}
          {timeUntilNextRun && (
            <span className="rounded-full bg-[var(--nepal-blue)]/10 px-2 py-0.5 text-[11px] font-bold text-[var(--nepal-blue)]">
              {timeUntilNextRun}
            </span>
          )}
        </div>
      )}

      {/* Main interactive state (Email PRIMARY & recommended): Subscribed vs Double-Check Confirmation vs Initial Form vs Cancelled */}
      <div className="mt-4">
        {isSubscribed ? (
          <div className="rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] p-3.5 sm:p-4 animate-in fade-in duration-200">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[var(--success)] text-white">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-[var(--success)]">
                  {copy.successTitle}
                </div>
                <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                  {copy.successDescription
                    .replace('{licenseNumber}', licenseNumber)
                    .replace('{email}', subscribedEmail)}
                </p>

                <div className="mt-2.5">
                  {!isCancelDialogOpen ? (
                    <button
                      type="button"
                      onClick={handleCancelClick}
                      disabled={isCancelling}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--error)] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      <span>{copy.cancelAlertLink}</span>
                    </button>
                  ) : (
                    <div className="mt-2 rounded-xl border border-[var(--error)]/30 bg-[var(--surface-primary)] p-3 text-left">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[var(--text-primary)]">
                          {unsubCopy.reasonLabel} <span className="text-[var(--error)]">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsCancelDialogOpen(false)}
                          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      {unsubCopy.reasonPresets && unsubCopy.reasonPresets.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {unsubCopy.reasonPresets.map((preset) => {
                            const isSelected = selectedCancelPresetId === preset.id || cancelReason === preset.label
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleSelectCancelPreset(preset.id, preset.label)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-[var(--error)] text-white shadow-xs'
                                    : 'border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {preset.label}
                              </button>
                            )
                          })}
                        </div>
                      )}

                      <div className="mt-2 relative">
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => {
                            setCancelReason(e.target.value)
                            setSelectedCancelPresetId(null)
                          }}
                          placeholder={unsubCopy.reasonPlaceholder}
                          className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--error)]"
                        />
                      </div>

                      <div className="mt-2.5 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsCancelDialogOpen(false)}
                          className="rounded-lg border border-[var(--border-default)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                        >
                          {language === 'ne' ? 'रद्द नगर्नुहोस्' : 'Keep alert'}
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmCancel}
                          disabled={isCancelling || !cancelReason.trim()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--error)] px-3 py-1 text-xs font-bold text-white transition hover:bg-[var(--error)]/90 disabled:opacity-50 cursor-pointer"
                        >
                          {isCancelling ? unsubCopy.cancellingButton : unsubCopy.cancelButton}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : isCancelled ? (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3.5 text-center text-xs text-[var(--text-secondary)] animate-in fade-in duration-200">
            <span className="font-semibold">{copy.cancelledSuccessNotice}</span>
            <button
              type="button"
              onClick={() => {
                setIsCancelled(false)
                setIsConfirming(false)
                setEmail('')
              }}
              className="ml-2 font-bold text-[var(--nepal-blue)] hover:underline"
            >
              {language === 'ne' ? 'पुनः दर्ता गर्नुहोस्' : 'Register again'}
            </button>
          </div>
        ) : isConfirming ? (
          /* Step 2: Double-Check Confirmation Step */
          <div className="rounded-xl border-2 border-[var(--nepal-blue)]/40 bg-[var(--surface-primary)] p-4 shadow-sm animate-in fade-in slide-in-from-bottom-1 duration-200">
            {/* Header / Attention */}
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--nepal-blue)]/15 text-[var(--nepal-blue)]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </span>
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                {copy.confirmEmailTitle}
              </h4>
              <span className="ml-auto rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {language === 'ne' ? 'पुष्टि गर्नुहोस्' : 'Verify'}
              </span>
            </div>

            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              {copy.confirmEmailSubtitle}
            </p>

            {/* Email Highlight Box */}
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <svg className="h-4 w-4 flex-shrink-0 text-[var(--nepal-blue)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                <span className="truncate font-mono text-sm font-bold text-[var(--text-primary)] select-all">
                  {email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleEditEmail}
                disabled={isSubmitting}
                className="ml-2 flex-shrink-0 text-xs font-semibold text-[var(--nepal-blue)] hover:underline cursor-pointer"
              >
                {copy.confirmEmailEditButton}
              </button>
            </div>

            {/* Typo Suggestion Box (e.g. gmail.clm / gamil.com -> gmail.com) */}
            {suggestedFix && (
              <div
                className={`mt-2.5 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                  isBlockedTypo
                    ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <span className="font-medium">
                    {isBlockedTypo
                      ? language === 'ne'
                        ? 'यो इमेल डोमेन मान्य छैन। के तपाईंको आशय '
                        : 'Invalid email domain. Did you mean '
                      : `${copy.typoSuggestionPrefix} `}
                  </span>
                  <span className="font-mono font-bold underline break-all">{suggestedFix}</span>?
                </div>
                <button
                  type="button"
                  onClick={applySuggestedTypo}
                  className={`ml-2 flex-shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer ${
                    isBlockedTypo ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  {copy.typoSuggestionButton} {suggestedFix.split('@')[1]}
                </button>
              </div>
            )}

            {/* Confirmation Question & Action Buttons */}
            <div className="mt-4 border-t border-[var(--border-default)] pt-3">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {copy.confirmEmailQuestion}
              </p>

              {copy.storageHint && (
                <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 flex-shrink-0 text-[var(--nepal-blue)]">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span className="leading-relaxed">{copy.storageHint}</span>
                </div>
              )}

              <div className="mt-2.5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleEditEmail}
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition disabled:opacity-50 cursor-pointer"
                >
                  {copy.confirmEmailEditButton}
                </button>

                <button
                  type="button"
                  onClick={handleConfirmSubscription}
                  disabled={isSubmitting || isBlockedTypo}
                  title={
                    isBlockedTypo && suggestedFix
                      ? `Fix typo to ${suggestedFix} before confirming`
                      : undefined
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--nepal-blue)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--nepal-blue-mid)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="h-3.5 w-3.5 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                      </svg>
                      <span>{copy.submittingButton}</span>
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>{copy.confirmEmailYesButton}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Step 1: Initial Email Input Form (No reason required to subscribe) */
          <form onSubmit={handleInitiateSubscription} className="space-y-3.5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between gap-2">
                <span>{language === 'ne' ? 'इमेल ठेगाना' : 'Email Address'} <span className="text-[var(--error)]">*</span></span>
                <span className="rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                  {language === 'ne' ? 'सिफारिस गरिएको' : 'Recommended'}
                </span>
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--text-muted)]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <input
                  ref={inputRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={copy.emailPlaceholder}
                  disabled={isSubmitting}
                  required
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition focus:border-[var(--nepal-blue)] focus:ring-2 focus:ring-[var(--nepal-blue)]/20 disabled:opacity-60"
                />
              </div>

              {/* Live inline typo warning while typing */}
              {liveEmailAnalysis?.suggestedEmail && (
                <div
                  className={`mt-1.5 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    liveEmailAnalysis.isBlockedTypo
                      ? 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <span className="truncate">
                    {copy.typoSuggestionPrefix}{' '}
                    <strong className="font-mono underline">{liveEmailAnalysis.suggestedEmail}</strong>?
                  </span>
                  <button
                    type="button"
                    onClick={() => setEmail(liveEmailAnalysis.suggestedEmail!)}
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold text-white cursor-pointer ${
                      liveEmailAnalysis.isBlockedTypo
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                  >
                    {copy.typoSuggestionButton} {liveEmailAnalysis.suggestedEmail.split('@')[1]}
                  </button>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || !email.trim()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--nepal-blue-mid)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span>{copy.submitButton}</span>
            </button>

            <div className="flex flex-col gap-1">
              <p className="text-[11px] leading-4 text-[var(--text-muted)]">
                {copy.privacyNote}
              </p>
              {copy.storageHint && (
                <p className="flex items-center gap-1.5 text-[10.5px] leading-4 text-[var(--text-muted)] opacity-85">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 text-amber-500/80">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{copy.storageHint}</span>
                </p>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Optional Bonus: Web Push Notification Section (below primary Email alert) */}
      {pushSupported && (
        <>
          <div className="relative my-4 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border-default)]" />
            </div>
            <div className="relative bg-[var(--surface-primary)] px-2.5 text-[10px] font-semibold text-[var(--text-muted)]">
              {language === 'ne' ? 'अतिरिक्त ऐच्छिक सूचना' : 'Optional bonus alert'}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3.5 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <div
                  className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                    isPushSubscribed
                      ? 'bg-[var(--success)] text-white shadow-xs'
                      : 'bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)]'
                  }`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                      {language === 'ne'
                        ? 'डिभाइस पुश सूचना (Web Push)'
                        : 'Instant Device Push (Optional)'}
                    </h4>
                    {isPushSubscribed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                        {language === 'ne' ? 'सक्रिय' : 'Active'}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)] sm:text-xs">
                    {isPushSubscribed
                      ? language === 'ne'
                        ? 'तपाईंको डिभाइसमा पुश सूचना सक्रिय छ। इमेललाई मुख्य ब्याकअपका रूपमा पनि राख्नुहोस्।'
                        : 'Push notifications are active on this device. Keep email enabled above as your reliable backup.'
                      : language === 'ne'
                      ? 'बोनस अलर्टको रूपमा फोन वा ब्राउजरमा तुरुन्त सूचना पाउनुहोस्। ब्राउजर डेटा सफा गर्दा पुश बन्द हुन सक्छ, त्यसैले इमेल सुरक्षित विकल्प हो।'
                      : 'Get an extra instant alert on this device when printed. Browser resets can expire push tokens, so email above remains the most reliable backup.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                {isPushSubscribed ? (
                  <>
                    <button
                      type="button"
                      onClick={handleTestPush}
                      disabled={isTestingPush}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
                    >
                      {isTestingPush ? (
                        <span>{language === 'ne' ? 'पठाउँदै...' : 'Sending...'}</span>
                      ) : (
                        <>
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="m22 2-7 20-4-9-9-4Z" />
                            <path d="M22 2 11 13" />
                          </svg>
                          <span>{language === 'ne' ? 'परीक्षण पठाउनुहोस्' : 'Test Alert'}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleUnsubscribePush}
                      disabled={isPushLoading}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] transition hover:text-[var(--error)] cursor-pointer"
                    >
                      <span>{language === 'ne' ? 'बन्द गर्नुहोस्' : 'Disable'}</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubscribePush}
                    disabled={isPushLoading}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[var(--nepal-blue)]/30 bg-[var(--surface-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nepal-blue)] transition hover:bg-[var(--nepal-blue)] hover:text-white active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    {isPushLoading ? (
                      <>
                        <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                        </svg>
                        <span>{language === 'ne' ? 'जाँच गर्दै...' : 'Enabling...'}</span>
                      </>
                    ) : (
                      <>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        <span>{language === 'ne' ? 'पुश सूचना अन गर्नुहोस्' : 'Enable Device Push'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Inline status warning when welcome verification failed or expired */}
            {pushWarning && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-0.5 flex-shrink-0"
                >
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>{pushWarning.message}</span>
              </div>
            )}

            {/* Install App tip for more reliable Web Push */}
            {!isInstalled && (
              <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mt-0.5 flex-shrink-0 text-[var(--nepal-blue)]"
                  >
                    <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                    <line x1="12" y1="18" x2="12.01" y2="18" />
                  </svg>
                  <span>
                    {language === 'ne'
                      ? 'सुझाव: Web Push भरपर्दो रूपमा काम गर्न पहिले एप इन्स्टल गर्नुहोस् र त्यसपछि मात्र पुश सूचना अन गर्नुहोस्।'
                      : 'Tip: For the most reliable Web Push alerts, install the app on your device first, then enable Web Push inside the app.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleInstallForPush}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg bg-[var(--nepal-blue-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--nepal-blue)] transition hover:bg-[var(--nepal-blue)] hover:text-white sm:self-center cursor-pointer"
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3v12" />
                    <path d="m7 12 5 5 5-5" />
                    <path d="M5 21h14" />
                  </svg>
                  <span>{language === 'ne' ? 'एप इन्स्टल गर्नुहोस्' : 'Install App'}</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {isInstallHelpOpen && (
        <InstallHelpModal copy={pwaCopy} onClose={() => setIsInstallHelpOpen(false)} />
      )}
    </div>
  )
}

