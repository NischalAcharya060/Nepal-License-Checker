// src/app/dashboard/page.tsx
'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { UserProfile, UserSavedLicense } from '@/lib/userAuth'
import type { FeedbackItem } from '@/lib/feedback'
import { FEEDBACK_CATEGORIES } from '@/lib/feedback'
import LanguageToggle from '@/components/LanguageToggle'
import ThemeToggle from '@/components/ThemeToggle'
import { applyLanguageToDom, useLanguage } from '@/lib/language'
import {
  formatLicenseInput,
  formatCooldown,
  formatDateShort,
  formatRelativeTime,
  type MetaSummary,
  type LicenseSortOption,
  type LicenseViewMode,
} from '@/components/dashboard/dashboardHelpers'
import LicenseCard from '@/components/dashboard/LicenseCard'
import LicenseDetailDrawer from '@/components/dashboard/LicenseDetailDrawer'
import SupportTab from '@/components/dashboard/SupportTab'
import SecurityTab from '@/components/dashboard/SecurityTab'
import {
  AddLicenseModal,
  EditLabelModal,
  NewTicketModal,
  DeleteLicenseModal,
  UnsubscribeModal,
  SetPasswordPromptModal,
  PrintableLicenseSlip,
} from '@/components/dashboard/DashboardModals'

export default function UserDashboardPage() {
  const router = useRouter()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { language, setLanguage } = useLanguage()
  const isNe = language === 'ne'

  const [loadingUser, setLoadingUser] = useState(true)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [meta, setMeta] = useState<MetaSummary | null>(null)

  // Active tab
  const [activeTab, setActiveTab] = useState<'licenses' | 'support' | 'security'>('licenses')

  // Licenses state
  const [licenses, setLicenses] = useState<UserSavedLicense[]>([])
  const [loadingLicenses, setLoadingLicenses] = useState(false)
  const [refreshingLicenseId, setRefreshingLicenseId] = useState<string | null>(null)
  const [refreshingAll, setRefreshingAll] = useState(false)
  const [copiedLicenseId, setCopiedLicenseId] = useState<string | null>(null)

  // Rate limit & check timestamps
  const [rateLimitCooldown, setRateLimitCooldown] = useState<number>(0)
  const [checkHistory, setCheckHistory] = useState<number[]>([])
  const [shakeRateLimit, setShakeRateLimit] = useState(false)
  const [lastCheckedMap, setLastCheckedMap] = useState<Record<string, number>>({})
  const [recentlyUpdatedId, setRecentlyUpdatedId] = useState<string | null>(null)

  // Filter, sort, view mode
  const [licenseFilter, setLicenseFilter] = useState<'all' | 'ready' | 'pending'>('all')
  const [licenseSearch, setLicenseSearch] = useState('')
  const [sortBy, setSortBy] = useState<LicenseSortOption>('newest')
  const [viewMode, setViewMode] = useState<LicenseViewMode>('cards')

  // Detail drawer & print slip target
  const [selectedLicenseId, setSelectedLicenseId] = useState<string | null>(null)
  const [printSlipLicense, setPrintSlipLicense] = useState<UserSavedLicense | null>(null)
  const [printGeneratedAt, setPrintGeneratedAt] = useState<number | null>(null)

  // Edit label modal
  const [editLabelTarget, setEditLabelTarget] = useState<UserSavedLicense | null>(null)
  const [editLabelValue, setEditLabelValue] = useState('')
  const [savingLabel, setSavingLabel] = useState(false)

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<UserSavedLicense | null>(null)
  const [deletingLicense, setDeletingLicense] = useState(false)

  // Unsubscribe modal
  const [unsubscribeTarget, setUnsubscribeTarget] = useState<UserSavedLicense | null>(null)
  const [unsubscribeReason, setUnsubscribeReason] = useState('')
  const [unsubscribePresetId, setUnsubscribePresetId] = useState<string | null>(null)
  const [togglingNotification, setTogglingNotification] = useState(false)

  // Add license modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newLabel, setNewLabel] = useState('Mine')
  const [newNumber, setNewNumber] = useState('')
  const [newNotify, setNewNotify] = useState(true)
  const [addingLicense, setAddingLicense] = useState(false)
  const [addModalError, setAddModalError] = useState<string | null>(null)

  // Support state
  const [tickets, setTickets] = useState<FeedbackItem[]>([])
  const [loadingTickets, setLoadingTickets] = useState(false)
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false)
  const [ticketCategory, setTicketCategory] = useState(FEEDBACK_CATEGORIES[0]?.id || 'license_not_found')
  const [ticketSubject, setTicketSubject] = useState('')
  const [ticketMessage, setTicketMessage] = useState('')
  const [ticketLicense, setTicketLicense] = useState('')
  const [submittingTicket, setSubmittingTicket] = useState(false)
  const [ticketModalError, setTicketModalError] = useState<string | null>(null)
  const [ticketModalSuccess, setTicketModalSuccess] = useState<string | null>(null)

  // Security & password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Set-password prompt modal for OTP-only accounts
  const [isSetPasswordPromptOpen, setIsSetPasswordPromptOpen] = useState(false)
  const [promptNewPassword, setPromptNewPassword] = useState('')
  const [promptConfirmPassword, setPromptConfirmPassword] = useState('')
  const [showPromptPassword, setShowPromptPassword] = useState(false)
  const [showPromptConfirmPassword, setShowPromptConfirmPassword] = useState(false)
  const [promptSaving, setPromptSaving] = useState(false)
  const [promptFeedback, setPromptFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Caps Lock & Shift indicators
  const [isCapsLockOn, setIsCapsLockOn] = useState(false)
  const [isShiftOn, setIsShiftOn] = useState(false)

  // Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ type, message })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  // Sync <html lang>
  useEffect(() => {
    applyLanguageToDom(language)
  }, [language])

  // Load persisted client preferences (view mode, last checked map, cooldown)
  useEffect(() => {
    if (typeof window === 'undefined') return
    queueMicrotask(() => {
      try {
        const storedChecked = localStorage.getItem('nlc_last_checked')
        if (storedChecked) setLastCheckedMap(JSON.parse(storedChecked))

        const storedView = localStorage.getItem('nlc_vault_view')
        if (storedView === 'cards' || storedView === 'list') setViewMode(storedView)

        const storedCooldownEnd = sessionStorage.getItem('nlc_cooldown_end')
        if (storedCooldownEnd) {
          const diff = Math.ceil((Number(storedCooldownEnd) - Date.now()) / 1000)
          if (diff > 0) setRateLimitCooldown(diff)
        }
      } catch {
        // Ignore storage errors
      }
    })
  }, [])

  const handleSetViewMode = (mode: LicenseViewMode) => {
    setViewMode(mode)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('nlc_vault_view', mode)
      } catch {}
    }
  }

  // Cooldown countdown
  useEffect(() => {
    if (rateLimitCooldown <= 0) {
      if (typeof window !== 'undefined') sessionStorage.removeItem('nlc_cooldown_end')
      return
    }
    const timer = setInterval(() => {
      setRateLimitCooldown((prev) => {
        if (prev <= 1) {
          if (typeof window !== 'undefined') sessionStorage.removeItem('nlc_cooldown_end')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [rateLimitCooldown])

  // Auto-expire rolling 5-minute check history entries
  useEffect(() => {
    if (checkHistory.length === 0) return
    const timer = setInterval(() => {
      const now = Date.now()
      setCheckHistory((prev) => {
        const filtered = prev.filter((t) => now - t < 300000)
        return filtered.length === prev.length ? prev : filtered
      })
    }, 15000)
    return () => clearInterval(timer)
  }, [checkHistory.length])

  // Caps Lock / Shift tracking
  useEffect(() => {
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setIsShiftOn(false)
      if (e.key === 'CapsLock' && typeof e.getModifierState === 'function') {
        setIsCapsLockOn(e.getModifierState('CapsLock'))
      }
    }
    const onBlur = () => setIsShiftOn(false)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  const checkModifiers = useCallback((e: React.KeyboardEvent | React.MouseEvent | React.FocusEvent) => {
    if ('getModifierState' in e && typeof e.getModifierState === 'function') {
      setIsCapsLockOn(e.getModifierState('CapsLock'))
      if (e.type === 'keyup' && 'key' in e && (e as React.KeyboardEvent).key === 'Shift') {
        setIsShiftOn(false)
      } else {
        setIsShiftOn(Boolean(e.getModifierState('Shift') || ('shiftKey' in e && (e as React.KeyboardEvent | React.MouseEvent).shiftKey)))
      }
    }
  }, [])

  // Keyboard shortcuts: Esc closes modals/drawer, "/" focuses license search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteTarget && !deletingLicense) setDeleteTarget(null)
        else if (unsubscribeTarget && !togglingNotification) setUnsubscribeTarget(null)
        else if (editLabelTarget && !savingLabel) setEditLabelTarget(null)
        else if (isAddModalOpen && !addingLicense) setIsAddModalOpen(false)
        else if (isNewTicketModalOpen && !submittingTicket) setIsNewTicketModalOpen(false)
        else if (isSetPasswordPromptOpen && !promptSaving) {
          setIsSetPasswordPromptOpen(false)
          if (typeof window !== 'undefined') sessionStorage.setItem('nlc_dismissed_pwd_prompt', '1')
        } else if (selectedLicenseId) {
          setSelectedLicenseId(null)
        }
        return
      }

      if (
        e.key === '/' &&
        activeTab === 'licenses' &&
        !isAddModalOpen &&
        !isNewTicketModalOpen &&
        !deleteTarget &&
        !unsubscribeTarget &&
        !editLabelTarget &&
        !selectedLicenseId
      ) {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault()
          searchInputRef.current?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    activeTab,
    deleteTarget,
    deletingLicense,
    unsubscribeTarget,
    togglingNotification,
    editLabelTarget,
    savingLabel,
    isAddModalOpen,
    addingLicense,
    isNewTicketModalOpen,
    submittingTicket,
    isSetPasswordPromptOpen,
    promptSaving,
    selectedLicenseId,
  ])

  // Body scroll lock when overlay open
  useEffect(() => {
    const anyOpen = Boolean(
      deleteTarget ||
        unsubscribeTarget ||
        editLabelTarget ||
        isAddModalOpen ||
        isNewTicketModalOpen ||
        isSetPasswordPromptOpen ||
        selectedLicenseId
    )
    if (typeof document !== 'undefined') {
      document.body.style.overflow = anyOpen ? 'hidden' : ''
    }
    return () => {
      if (typeof document !== 'undefined') document.body.style.overflow = ''
    }
  }, [
    deleteTarget,
    unsubscribeTarget,
    editLabelTarget,
    isAddModalOpen,
    isNewTicketModalOpen,
    isSetPasswordPromptOpen,
    selectedLicenseId,
  ])

  // Fetch authenticated user
  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch('/api/user/auth/me')
      const data = await res.json()
      if (res.ok && data?.authenticated && data?.user) {
        setUser(data.user)
      } else {
        router.replace('/login')
      }
    } catch {
      router.replace('/login')
    } finally {
      setLoadingUser(false)
    }
  }, [router])

  // Fetch saved licenses
  const fetchLicenses = useCallback(async () => {
    setLoadingLicenses(true)
    try {
      const res = await fetch('/api/user/licenses')
      const data = await res.json()
      if (res.ok && Array.isArray(data?.licenses)) {
        setLicenses(data.licenses)
      }
    } catch (err) {
      console.error('Failed to load licenses:', err)
    } finally {
      setLoadingLicenses(false)
    }
  }, [])

  // Fetch support tickets
  const fetchTickets = useCallback(async () => {
    setLoadingTickets(true)
    try {
      const res = await fetch('/api/user/support')
      const data = await res.json()
      if (res.ok && Array.isArray(data?.tickets)) {
        setTickets(data.tickets)
      }
    } catch (err) {
      console.error('Failed to load tickets:', err)
    } finally {
      setLoadingTickets(false)
    }
  }, [])

  // Fetch public DOTM sync metadata (non-blocking)
  const fetchMeta = useCallback(async () => {
    try {
      const res = await fetch('/api/meta')
      if (!res.ok) return
      const json = await res.json()
      if (json?.status === 'success' && json?.data) {
        setMeta({
          lastUpdated: json.data.lastUpdated || null,
          totalRecords: Number(json.data.totalRecords) || 0,
          nextScheduledRun: json.data.nextScheduledRun || json.data.scraper?.nextRun?.iso || null,
          latestBatchTotal: json.data.latestBatch?.total ? Number(json.data.latestBatch.total) : undefined,
        })
      }
    } catch {
      // Non-critical metadata
    }
  }, [])

  useEffect(() => {
    queueMicrotask(() => {
      fetchUser()
      fetchMeta()
    })
  }, [fetchUser, fetchMeta])

  useEffect(() => {
    if (!user) return
    queueMicrotask(() => {
      fetchLicenses()
      fetchTickets()
      if (user.has_password === false && typeof window !== 'undefined') {
        const dismissed = sessionStorage.getItem('nlc_dismissed_pwd_prompt')
        if (!dismissed) setIsSetPasswordPromptOpen(true)
      }
    })
  }, [user, fetchLicenses, fetchTickets])

  // Logout
  const handleLogout = async () => {
    try {
      await fetch('/api/user/auth/logout', { method: 'POST' })
    } finally {
      router.replace('/')
    }
  }

  // Trigger rate-limit cooldown
  const startCooldown = useCallback(
    (seconds: number, message?: string) => {
      const sec = Math.max(1, seconds)
      setRateLimitCooldown(sec)
      const durationText = formatCooldown(sec, isNe)
      const msg =
        message ||
        (isNe
          ? `अनुरोधको सीमा पुग्यो। कृपया ${durationText} पछि पुनः प्रयास गर्नुहोस्।`
          : `Rate limit reached. Cooldown active for ${durationText}.`)
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('nlc_cooldown_end', String(Date.now() + sec * 1000))
      }
      showToast(msg, 'error')
    },
    [isNe, showToast]
  )

  const checkCanProceed = useCallback((): boolean => {
    if (rateLimitCooldown > 0) {
      setShakeRateLimit(true)
      setTimeout(() => setShakeRateLimit(false), 500)
      showToast(
        isNe
          ? `कृपया प्रतीक्षा गर्नुहोस्: ${formatCooldown(rateLimitCooldown, isNe)} बाँकी छ।`
          : `Cooldown active. Wait ${formatCooldown(rateLimitCooldown, isNe)} before checking again.`,
        'error'
      )
      return false
    }

    const now = Date.now()
    const recent = checkHistory.filter((t) => now - t < 300000)

    if (recent.length >= 5) {
      setShakeRateLimit(true)
      setTimeout(() => setShakeRateLimit(false), 500)
      startCooldown(
        3600,
        isNe
          ? '५ मिनेटमा ५ पटक जाँच पूरा भयो। १ घण्टाको प्रतीक्षा लागू गरिएको छ।'
          : 'Rate limit reached: 5 checks in 5 minutes. 1-hour cooldown applied.'
      )
      return false
    }

    if (recent.length === 4) {
      showToast(
        isNe ? '५ मिनेटको सीमामा अब १ जाँच मात्र बाँकी छ।' : '1 check remaining in the current 5-minute window.',
        'info'
      )
    }

    setCheckHistory([...recent, now])
    return true
  }, [rateLimitCooldown, checkHistory, isNe, startCooldown, showToast])

  // Refresh single license status
  const handleRefreshStatus = async (item: UserSavedLicense) => {
    if (refreshingLicenseId || refreshingAll) return
    if (!checkCanProceed()) return

    setRefreshingLicenseId(item.id)
    try {
      const res = await fetch(`/api/license?number=${encodeURIComponent(item.license_number)}&source=dashboard`)
      const data = await res.json()

      if (res.status === 429 || data?.code === 'RATE_LIMIT_EXCEEDED') {
        startCooldown(Number(data?.retryAfter) || 3600, data?.error)
        return
      }

      const now = Date.now()
      setLastCheckedMap((prev) => {
        const next = { ...prev, [item.id]: now }
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('nlc_last_checked', JSON.stringify(next))
          } catch {}
        }
        return next
      })
      setRecentlyUpdatedId(item.id)
      setTimeout(() => setRecentlyUpdatedId(null), 2600)

      if (res.ok && data?.status === 'success' && data?.data) {
        setLicenses((prev) =>
          prev.map((lic) =>
            lic.id === item.id
              ? {
                  ...lic,
                  status: 'ready',
                  holder_name: data.data.holder_name,
                  office: data.data.office,
                  category: data.data.category,
                }
              : lic
          )
        )
        showToast(
          isNe
            ? `लाइसेन्स ${item.license_number} छापिइसकेको छ।`
            : `License ${item.license_number} is printed and ready to collect.`,
          'success'
        )
      } else {
        setLicenses((prev) => prev.map((lic) => (lic.id === item.id ? { ...lic, status: 'not_printed' } : lic)))
        showToast(
          isNe
            ? `लाइसेन्स ${item.license_number} अझै छपाइ प्रक्रियामा छ।`
            : `License ${item.license_number} is still in the printing queue.`,
          'info'
        )
      }
    } catch {
      showToast(isNe ? 'स्थिति जाँच गर्न असफल भयो।' : 'Failed to check license status.', 'error')
    } finally {
      setRefreshingLicenseId(null)
    }
  }

  // Refresh all saved licenses
  const handleRefreshAll = async () => {
    if (licenses.length === 0 || refreshingAll || refreshingLicenseId) return
    if (!checkCanProceed()) return

    setRefreshingAll(true)
    try {
      const res = await fetch('/api/user/licenses?refresh=true')
      const data = await res.json()

      if (res.status === 429 || data?.code === 'RATE_LIMIT_EXCEEDED') {
        startCooldown(Number(data?.retryAfter) || 3600, data?.error)
        return
      }

      if (res.ok && Array.isArray(data?.licenses)) {
        setLicenses(data.licenses)
        const now = Date.now()
        setLastCheckedMap((prev) => {
          const next = { ...prev }
          data.licenses.forEach((lic: UserSavedLicense) => {
            next[lic.id] = now
          })
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('nlc_last_checked', JSON.stringify(next))
            } catch {}
          }
          return next
        })
        const readyNow = data.licenses.filter((l: UserSavedLicense) => l.status === 'ready').length
        showToast(
          isNe
            ? `सबै ${data.licenses.length} लाइसेन्स अद्यावधिक भयो (${readyNow} छापिएको)।`
            : `Refreshed ${data.licenses.length} licenses (${readyNow} ready to collect).`,
          'success'
        )
      } else {
        showToast(isNe ? 'ताजा गर्न असफल भयो।' : 'Failed to refresh licenses.', 'error')
      }
    } catch {
      showToast(isNe ? 'ताजा गर्न असफल भयो।' : 'Failed to refresh licenses.', 'error')
    } finally {
      setRefreshingAll(false)
    }
  }

  // Copy license number
  const handleCopyNumber = async (item: UserSavedLicense) => {
    try {
      await navigator.clipboard.writeText(item.license_number)
      setCopiedLicenseId(item.id)
      showToast(isNe ? 'लाइसेन्स नम्बर कपी गरियो।' : 'License number copied.', 'success')
      setTimeout(() => setCopiedLicenseId(null), 1800)
    } catch {
      showToast(isNe ? 'कपी गर्न सकिएन।' : 'Unable to copy.', 'error')
    }
  }

  // Print verification slip
  const handlePrintSlip = (item: UserSavedLicense) => {
    setPrintSlipLicense(item)
    setPrintGeneratedAt(Date.now())
    setTimeout(() => {
      window.print()
    }, 100)
  }

  // Rename license label (backed by PATCH /api/user/licenses)
  const handleOpenEditLabel = (item: UserSavedLicense) => {
    setEditLabelTarget(item)
    setEditLabelValue(item.label)
  }

  const handleSaveLabel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editLabelTarget || !editLabelValue.trim()) return
    const nextLabel = editLabelValue.trim()
    setSavingLabel(true)
    try {
      const res = await fetch('/api/user/licenses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editLabelTarget.id, label: nextLabel }),
      })
      const data = await res.json()
      if (res.ok) {
        setLicenses((prev) => prev.map((l) => (l.id === editLabelTarget.id ? { ...l, label: nextLabel } : l)))
        showToast(isNe ? 'लेबल अद्यावधिक गरियो।' : 'License label updated.', 'success')
        setEditLabelTarget(null)
      } else {
        showToast(data.error || (isNe ? 'अपडेट गर्न असफल।' : 'Failed to update label.'), 'error')
      }
    } catch {
      showToast(isNe ? 'नेटवर्क समस्या।' : 'Network error.', 'error')
    } finally {
      setSavingLabel(false)
    }
  }

  // Confirm delete license
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeletingLicense(true)
    try {
      const res = await fetch(`/api/user/licenses?id=${encodeURIComponent(target.id)}`, { method: 'DELETE' })
      if (res.ok) {
        setLicenses((prev) => prev.filter((l) => l.id !== target.id))
        if (selectedLicenseId === target.id) setSelectedLicenseId(null)
        showToast(
          isNe ? `लाइसेन्स ${target.license_number} हटाइयो।` : `Removed ${target.license_number} from vault.`,
          'info'
        )
        setDeleteTarget(null)
      } else {
        showToast(isNe ? 'हटाउन असफल भयो।' : 'Failed to remove license.', 'error')
      }
    } catch {
      showToast(isNe ? 'नेटवर्क समस्या।' : 'Network error.', 'error')
    } finally {
      setDeletingLicense(false)
    }
  }

  // Toggle email alert
  const handleAlertClick = (item: UserSavedLicense) => {
    if (item.notify_email) {
      setUnsubscribeReason('')
      setUnsubscribePresetId(null)
      setUnsubscribeTarget(item)
    } else {
      handleSubscribe(item)
    }
  }

  const handleSubscribe = async (item: UserSavedLicense) => {
    setTogglingNotification(true)
    setLicenses((prev) => prev.map((l) => (l.id === item.id ? { ...l, notify_email: true } : l)))
    try {
      const res = await fetch('/api/user/licenses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, notify_email: true }),
      })
      const data = await res.json()
      if (res.ok) {
        showToast(
          isNe ? 'इमेल अलर्ट सक्रिय गरियो।' : 'Email alerts enabled. Confirmation sent.',
          'success'
        )
      } else {
        setLicenses((prev) => prev.map((l) => (l.id === item.id ? { ...l, notify_email: false } : l)))
        showToast(data.error || 'Failed to enable alerts.', 'error')
      }
    } catch {
      setLicenses((prev) => prev.map((l) => (l.id === item.id ? { ...l, notify_email: false } : l)))
      showToast(isNe ? 'नेटवर्क समस्या।' : 'Network error.', 'error')
    } finally {
      setTogglingNotification(false)
    }
  }

  const handleConfirmUnsubscribe = async () => {
    if (!unsubscribeTarget || !unsubscribeReason.trim()) return
    const target = unsubscribeTarget
    setTogglingNotification(true)
    try {
      const res = await fetch('/api/user/licenses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: target.id, notify_email: false, reason: unsubscribeReason.trim() }),
      })
      const data = await res.json()
      if (res.ok) {
        setLicenses((prev) => prev.map((l) => (l.id === target.id ? { ...l, notify_email: false } : l)))
        showToast(
          isNe ? `${target.license_number} को अलर्ट बन्द गरियो।` : `Paused email alerts for ${target.license_number}.`,
          'info'
        )
        setUnsubscribeTarget(null)
        setUnsubscribeReason('')
        setUnsubscribePresetId(null)
      } else {
        showToast(data.error || 'Failed to unsubscribe.', 'error')
      }
    } catch {
      showToast(isNe ? 'नेटवर्क समस्या।' : 'Network error.', 'error')
    } finally {
      setTogglingNotification(false)
    }
  }

  // Add new license
  const handleAddLicense = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddModalError(null)
    const formatted = formatLicenseInput(newNumber)
    if (!/^\d{2}-\d{2}-\d{8}$/.test(formatted)) {
      setAddModalError(
        isNe ? 'सही ढाँचा XX-XX-XXXXXXXX प्रविष्ट गर्नुहोस्।' : 'Please enter format XX-XX-XXXXXXXX.'
      )
      return
    }
    setAddingLicense(true)
    try {
      const res = await fetch('/api/user/licenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: newLabel.trim() || 'Mine',
          license_number: formatted,
          notify_email: newNotify,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setAddModalError(data.error || 'Failed to save license.')
      } else {
        setLicenses((prev) => [data.license, ...prev])
        setIsAddModalOpen(false)
        setNewNumber('')
        setNewLabel('Mine')
        showToast(isNe ? 'लाइसेन्स भल्टमा सेभ गरियो।' : 'License added to your vault.', 'success')
      }
    } catch {
      setAddModalError(isNe ? 'सर्भर समस्या भयो।' : 'Server error while saving.')
    } finally {
      setAddingLicense(false)
    }
  }

  // Submit new support ticket
  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault()
    setTicketModalError(null)
    setTicketModalSuccess(null)
    if (ticketMessage.trim().length < 5) {
      setTicketModalError(isNe ? 'कम्तिमा ५ अक्षरको सन्देश लेख्नुहोस्।' : 'Enter at least 5 characters.')
      return
    }
    setSubmittingTicket(true)
    try {
      const res = await fetch('/api/user/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: ticketCategory,
          subject: ticketSubject.trim() || 'User Inquiry',
          message: ticketMessage.trim(),
          licenseNumber: ticketLicense.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setTicketModalError(data.error || 'Failed to submit inquiry.')
      } else {
        const msg = isNe ? 'सोधपुछ सफलतापूर्वक पठाइयो।' : 'Inquiry submitted successfully.'
        setTicketModalSuccess(msg)
        showToast(msg, 'success')
        setTicketMessage('')
        setTicketSubject('')
        setTicketLicense('')
        fetchTickets()
        setTimeout(() => {
          setIsNewTicketModalOpen(false)
          setTicketModalSuccess(null)
        }, 900)
      }
    } catch {
      setTicketModalError(isNe ? 'नेटवर्क समस्या।' : 'Network error.')
    } finally {
      setSubmittingTicket(false)
    }
  }

  // Save password from Security tab
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordFeedback(null)
    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: 'error',
        message: isNe ? 'पासवर्ड कम्तिमा ६ अक्षरको हुनुपर्छ।' : 'Password must be at least 6 characters.',
      })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: isNe ? 'पासवर्डहरू मिलेनन्।' : 'Passwords do not match.',
      })
      return
    }
    setSavingPassword(true)
    try {
      const res = await fetch('/api/user/auth/set-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newPassword,
          currentPassword: user?.has_password ? currentPassword : undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPasswordFeedback({
          type: 'error',
          message: data.error || (isNe ? 'पासवर्ड अपडेट गर्न सकिएन।' : 'Failed to update password.'),
        })
      } else {
        const msg = isNe ? 'पासवर्ड सफलतापूर्वक सुरक्षित गरियो।' : 'Password updated successfully.'
        setPasswordFeedback({ type: 'success', message: msg })
        showToast(msg, 'success')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        fetchUser()
      }
    } catch {
      setPasswordFeedback({ type: 'error', message: isNe ? 'सर्भर समस्या।' : 'Server error.' })
    } finally {
      setSavingPassword(false)
    }
  }

  // Save password from onboarding prompt modal
  const handleSavePromptPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPromptFeedback(null)
    if (promptNewPassword.length < 6) {
      setPromptFeedback({
        type: 'error',
        message: isNe ? 'पासवर्ड कम्तिमा ६ अक्षरको हुनुपर्छ।' : 'Password must be at least 6 characters.',
      })
      return
    }
    if (promptNewPassword !== promptConfirmPassword) {
      setPromptFeedback({
        type: 'error',
        message: isNe ? 'पासवर्डहरू मिलेनन्।' : 'Passwords do not match.',
      })
      return
    }
    setPromptSaving(true)
    try {
      const res = await fetch('/api/user/auth/set-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: promptNewPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPromptFeedback({
          type: 'error',
          message: data.error || (isNe ? 'पासवर्ड सेट गर्न सकिएन।' : 'Failed to set password.'),
        })
      } else {
        showToast(isNe ? 'स्थायी पासवर्ड सेट गरियो।' : 'Permanent password set.', 'success')
        setPromptNewPassword('')
        setPromptConfirmPassword('')
        setIsSetPasswordPromptOpen(false)
        if (typeof window !== 'undefined') sessionStorage.setItem('nlc_dismissed_pwd_prompt', '1')
        setUser((prev) => (prev ? { ...prev, has_password: true } : null))
        fetchUser()
      }
    } catch {
      setPromptFeedback({ type: 'error', message: isNe ? 'सर्भर समस्या।' : 'Server error.' })
    } finally {
      setPromptSaving(false)
    }
  }

  const handleDismissPrompt = () => {
    setIsSetPasswordPromptOpen(false)
    if (typeof window !== 'undefined') sessionStorage.setItem('nlc_dismissed_pwd_prompt', '1')
  }

  // Computed metrics
  const readyCount = useMemo(() => licenses.filter((l) => l.status === 'ready').length, [licenses])
  const pendingCount = useMemo(() => licenses.filter((l) => l.status !== 'ready').length, [licenses])
  const alertsOnCount = useMemo(() => licenses.filter((l) => l.notify_email).length, [licenses])
  const readyPct = licenses.length > 0 ? Math.round((readyCount / licenses.length) * 100) : 0
  const remainingChecks = Math.max(0, 5 - checkHistory.length)
  const unresolvedTicketsCount = useMemo(() => tickets.filter((t) => t.status !== 'resolved').length, [tickets])

  // Currently selected license for detail drawer (always fresh from `licenses`)
  const selectedLicense = useMemo(
    () => (selectedLicenseId ? licenses.find((l) => l.id === selectedLicenseId) || null : null),
    [selectedLicenseId, licenses]
  )

  // Filtered + sorted licenses
  const filteredLicenses = useMemo(() => {
    const q = licenseSearch.toLowerCase().trim()
    const list = licenses.filter((item) => {
      if (licenseFilter === 'ready' && item.status !== 'ready') return false
      if (licenseFilter === 'pending' && item.status === 'ready') return false
      if (!q) return true
      return (
        item.license_number.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        (item.holder_name && item.holder_name.toLowerCase().includes(q)) ||
        (item.office && item.office.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q))
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'ready_first') {
        const diff = (b.status === 'ready' ? 1 : 0) - (a.status === 'ready' ? 1 : 0)
        return diff !== 0 ? diff : b.created_at - a.created_at
      }
      if (sortBy === 'pending_first') {
        const diff = (a.status === 'ready' ? 1 : 0) - (b.status === 'ready' ? 1 : 0)
        return diff !== 0 ? diff : b.created_at - a.created_at
      }
      if (sortBy === 'label_az') {
        return a.label.localeCompare(b.label)
      }
      return b.created_at - a.created_at
    })
  }, [licenses, licenseFilter, licenseSearch, sortBy])

  // Loading shell
  if (loadingUser) {
    return (
      <main className="public-canvas flex min-h-screen items-center justify-center text-[var(--text-primary)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--nepal-blue)] border-t-transparent" />
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {isNe ? 'नागरिक भल्ट लोड हुँदैछ...' : 'Loading citizen vault...'}
          </span>
        </div>
      </main>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen flex flex-col">
      {/* Main interactive portal (hidden when printing slip) */}
      <main className="public-canvas flex-1 text-[var(--text-primary)] pb-16 print:hidden">
        {/* Sticky Top Navigation */}
        <header className="public-acrylic-bar sticky top-0 z-30">
          <div className="mx-auto flex w-full max-w-7xl 2xl:max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-5 min-w-0">
              <Link href="/" prefetch={false} className="flex items-center gap-2.5 shrink-0 group">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-1 shadow-2xs">
                  <Image
                    src="/License-Checker-Nepal-logo.webp"
                    alt="Nepal License Checker"
                    width={28}
                    height={28}
                    className="rounded-md object-contain"
                    priority
                  />
                </div>
                <div className="min-w-0">
                  <span className="block text-sm font-semibold tracking-tight text-[var(--text-primary)] leading-tight truncate">
                    Nepal License Checker
                  </span>
                  <span className="block text-[11px] text-[var(--text-secondary)] leading-tight">
                    {isNe ? 'नागरिक भल्ट' : 'Citizen Vault'}
                  </span>
                </div>
              </Link>

              {/* Compact Quick Links (Desktop) */}
              <nav aria-label="Quick navigation" className="hidden lg:flex items-center gap-1 border-l border-[var(--border-default)] pl-4">
                {[
                  { href: '/', en: 'Check status', ne: 'प्रिन्ट जाँच' },
                  { href: '/updates', en: 'DOTM updates', ne: 'अपडेट सूची' },
                  { href: '/apply', en: 'Apply guide', ne: 'आवेदन गाइड' },
                  { href: '/tutorial', en: 'Tutorial', ne: 'ट्युटोरियल' },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch={false}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
                  >
                    {isNe ? link.ne : link.en}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <LanguageToggle value={language} onChange={setLanguage} size="sm" />
              <ThemeToggle size="sm" labels={{ light: 'Light mode', dark: 'Dark mode' }} />
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                title={isNe ? 'बाहिरिनुहोस्' : 'Sign out'}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="hidden sm:inline">{isNe ? 'बाहिरिनुहोस्' : 'Sign out'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8 space-y-6">
          {/* Page Header & Account Overview Card */}
          <section className="public-paper-card relative rounded-2xl p-5 sm:p-6 space-y-5 overflow-hidden">
            {/* Background subtle watermark ID card SVG */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -bottom-6 text-[var(--nepal-blue)]/5 dark:text-[var(--nepal-blue)]/10"
            >
              <svg width="180" height="180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <circle cx="9" cy="10" r="2" />
                <line x1="15" y1="8" x2="17" y2="8" />
                <line x1="15" y1="12" x2="17" y2="12" />
                <line x1="7" y1="16" x2="17" y2="16" />
              </svg>
            </div>

            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] overflow-hidden p-1">
                  <Image
                    src="/user_icon.webp"
                    alt="Citizen account"
                    width={48}
                    height={48}
                    className="h-full w-full object-contain"
                    priority
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                      {isNe ? 'नागरिक लाइसेन्स भल्ट' : 'Citizen license vault'}
                    </h1>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      {isNe ? 'सत्यापित' : 'Verified'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    {user.email}
                    {user.last_login_at && (
                      <span className="text-[var(--text-muted)]">
                        {' · '}
                        {isNe ? 'पछिल्लो लगइन' : 'Last sign-in'} {formatRelativeTime(user.last_login_at, isNe)}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* DOTM Sync Status Strip */}
              {meta && (
                <Link
                  href="/updates"
                  prefetch={false}
                  className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/65 px-3.5 py-2.5 text-xs hover:border-[var(--nepal-blue)]/40 transition-colors shrink-0"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--nepal-blue)]" />
                    <span className="font-mono tabular-nums">{meta.totalRecords.toLocaleString()}</span>
                    <span className="text-[var(--text-secondary)] font-normal">
                      {isNe ? 'रेकर्ड सूचीकृत' : 'records indexed'}
                    </span>
                  </span>
                  {meta.lastUpdated && (
                    <span className="text-[var(--text-muted)] font-mono tabular-nums">
                      {isNe ? 'अपडेट:' : 'Synced:'} {formatDateShort(meta.lastUpdated, isNe)}
                    </span>
                  )}
                  {meta.nextScheduledRun && (
                    <span className="text-[var(--nepal-blue)] font-medium">
                      {isNe ? 'अर्को:' : 'Next:'} {formatRelativeTime(meta.nextScheduledRun, isNe)}
                    </span>
                  )}
                </Link>
              )}
            </div>

            {/* 4 Clean Summary Metrics */}
            <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-default)]/70">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('licenses')
                  setLicenseFilter('all')
                }}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  activeTab === 'licenses' && licenseFilter === 'all'
                    ? 'border-[var(--nepal-blue)]/50 bg-[var(--nepal-blue-soft)]/50 dark:bg-[#132342]'
                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/45 hover:border-[var(--nepal-blue)]/30'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                    <rect x="3" y="4" width="18" height="16" rx="3" />
                    <circle cx="9" cy="10" r="2" />
                    <line x1="15" y1="8" x2="17" y2="8" />
                    <line x1="15" y1="12" x2="17" y2="12" />
                  </svg>
                  <span>{isNe ? 'कुल सेभ गरिएका' : 'Total saved'}</span>
                </span>
                <span className="mt-1 block font-mono text-2xl font-medium tabular-nums text-[var(--text-primary)]">
                  {licenses.length}
                </span>
                <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                  {isNe ? 'पारिवारिक लाइसेन्सहरू' : 'Tracked in vault'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('licenses')
                  setLicenseFilter('ready')
                }}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  activeTab === 'licenses' && licenseFilter === 'ready'
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/45 hover:border-emerald-500/35'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-600 dark:text-emerald-400">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <span>{isNe ? 'छापिएका कार्ड' : 'Ready to collect'}</span>
                </span>
                <span className="mt-1 block font-mono text-2xl font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
                  {readyCount}
                </span>
                <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                  {licenses.length > 0
                    ? `${readyPct}% ${isNe ? 'संकलनका लागि तयार' : 'of your vault'}`
                    : isNe
                    ? 'अहिले सम्म छैन'
                    : 'None printed yet'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('licenses')
                  setLicenseFilter('pending')
                }}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  activeTab === 'licenses' && licenseFilter === 'pending'
                    ? 'border-amber-500/50 bg-amber-500/10'
                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/45 hover:border-amber-500/35'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600 dark:text-amber-400">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>{isNe ? 'छपाइ प्रतीक्षामा' : 'In print queue'}</span>
                </span>
                <span className="mt-1 block font-mono text-2xl font-medium tabular-nums text-amber-700 dark:text-amber-400">
                  {pendingCount}
                </span>
                <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                  {alertsOnCount} {isNe ? 'इमेल अलर्ट सक्रिय' : 'with email alerts'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('support')}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  activeTab === 'support'
                    ? 'border-[var(--nepal-blue)]/50 bg-[var(--nepal-blue-soft)]/50 dark:bg-[#132342]'
                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/45 hover:border-[var(--nepal-blue)]/30'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>{isNe ? 'सोधपुछ सन्देश' : 'Support inquiries'}</span>
                </span>
                <span className="mt-1 block font-mono text-2xl font-medium tabular-nums text-[var(--text-primary)]">
                  {tickets.length}
                </span>
                <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                  {unresolvedTicketsCount > 0
                    ? `${unresolvedTicketsCount} ${isNe ? 'खुला' : 'open'}`
                    : isNe
                    ? 'सबै समाधान'
                    : 'All resolved'}
                </span>
              </button>
            </div>

            {/* Vault Readiness Progress Bar */}
            {licenses.length > 0 && (
              <div className="relative space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {isNe ? 'भल्ट छपाइ प्रगति' : 'Vault print progress'}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--text-primary)]">
                    {readyCount}/{licenses.length} ({readyPct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 ease-out"
                    style={{ width: `${readyPct}%` }}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Subtle Contextual Inline Banners */}
          {user.has_password === false && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-200">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="shrink-0">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>
                  {isNe
                    ? 'तपाईंको खाता OTP बाट मात्र सुरक्षित छ। छिटो लगइन गर्न स्थायी पासवर्ड सेट गर्नुहोस्।'
                    : 'Your account uses OTP-only sign-in. Set a permanent password for quicker access.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsSetPasswordPromptOpen(true)}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-amber-600/40 bg-[var(--surface-primary)] px-3 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-500/15 transition-colors cursor-pointer"
              >
                {isNe ? 'पासवर्ड सेट गर्नुहोस्' : 'Set password'}
              </button>
            </div>
          )}

          {/* Primary Tabs + Vault Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[
                {
                  id: 'licenses' as const,
                  label: isNe ? 'सेभ गरिएका लाइसेन्स' : 'Saved licenses',
                  count: licenses.length,
                  icon: (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="16" rx="3" />
                      <circle cx="9" cy="10" r="2" />
                      <line x1="15" y1="8" x2="17" y2="8" />
                      <line x1="15" y1="12" x2="17" y2="12" />
                      <line x1="7" y1="16" x2="17" y2="16" />
                    </svg>
                  ),
                },
                {
                  id: 'support' as const,
                  label: isNe ? 'सोधपुछ' : 'Support',
                  count: tickets.length,
                  icon: (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  ),
                },
                {
                  id: 'security' as const,
                  label: isNe ? 'खाता र सुरक्षा' : 'Security',
                  count: null,
                  icon: (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  ),
                },
              ].map((tab) => {
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.count !== null && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums ${
                          active ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {activeTab === 'licenses' && (
              <div className="flex items-center gap-2 shrink-0">
                {licenses.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRefreshAll}
                    disabled={refreshingAll || rateLimitCooldown > 0}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                      rateLimitCooldown > 0
                        ? 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 cursor-not-allowed'
                        : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50 hover:text-[var(--text-primary)] cursor-pointer'
                    } ${shakeRateLimit ? 'animate-shake' : ''}`}
                    title={isNe ? 'सबै लाइसेन्सको स्थिति एकैपटक जाँच गर्नुहोस्' : 'Check latest status for all saved licenses'}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      className={refreshingAll ? 'animate-spin text-[var(--nepal-blue)]' : ''}
                    >
                      <polyline points="23 4 23 10 17 10" />
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                    <span>
                      {refreshingAll
                        ? isNe
                          ? 'जाँच्दै...'
                          : 'Checking...'
                        : rateLimitCooldown > 0
                        ? formatCooldown(rateLimitCooldown, isNe)
                        : isNe
                        ? 'सबै जाँच'
                        : 'Refresh all'}
                    </span>
                    {rateLimitCooldown === 0 && (
                      <span className="hidden sm:inline font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                        {remainingChecks}/5
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(true)
                    setAddModalError(null)
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--nepal-blue)] px-3.5 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>{isNe ? 'लाइसेन्स थप्नुहोस्' : 'Add license'}</span>
                </button>
              </div>
            )}
          </div>

          {/* ============================================================== */}
          {/* TAB 1: SAVED LICENSES                                          */}
          {/* ============================================================== */}
          {activeTab === 'licenses' && (
            <div className="space-y-4">
              {/* Rate-limit cooldown notice */}
              {rateLimitCooldown > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                    </div>
                    <div className="space-y-0.5 text-xs">
                      <div className="font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
                        <span>{isNe ? 'अनुरोधको प्रतीक्षा सक्रिय' : 'Rate limit cooldown active'}</span>
                        <span className="font-mono tabular-nums rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px]">
                          {formatCooldown(rateLimitCooldown, isNe)}
                        </span>
                      </div>
                      <p className="text-amber-800/90 dark:text-amber-200/85">
                        {isNe
                          ? '५ मिनेटमा ५ पटक जाँच गरिएकाले सर्भर सुरक्षित राख्न अस्थायी रोक लगाइएको छ।'
                          : 'You reached 5 checks in 5 minutes. Live checks pause temporarily to protect the service.'}
                      </p>
                    </div>
                  </div>
                  <div className="w-full sm:w-32 h-1.5 rounded-full bg-amber-500/20 overflow-hidden shrink-0">
                    <div
                      className="h-full bg-amber-500 transition-[width] duration-1000 ease-linear"
                      style={{ width: `${Math.min(100, Math.max(0, (rateLimitCooldown / 3600) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Ready to collect callout */}
              {readyCount > 0 && licenseFilter === 'all' && !licenseSearch && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2.5 text-emerald-800 dark:text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                    <span>
                      {isNe
                        ? `तपाईंको ${readyCount} स्मार्ट कार्ड छापिइसकेको छ। कार्यालय ठेगाना र कागजात चेकलिस्ट हेर्न कार्डमा क्लिक गर्नुहोस्।`
                        : `${readyCount} ${readyCount === 1 ? 'license is' : 'licenses are'} printed and ready to collect. Open any card for office address and checklist.`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLicenseFilter('ready')}
                    className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/35 bg-[var(--surface-primary)] px-3 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                  >
                    {isNe ? 'तयार कार्ड हेर्नुहोस्' : 'View ready'}
                  </button>
                </div>
              )}

              {/* Search, Filter, Sort & View Toolbar */}
              {licenses.length > 0 && (
                <div className="public-paper-card rounded-2xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Search input */}
                  <div className="relative flex-1 min-w-0">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={licenseSearch}
                      onChange={(e) => setLicenseSearch(e.target.value)}
                      placeholder={isNe ? 'नम्बर, नाम, लेबल वा कार्यालय खोज्नुहोस्' : 'Search by number, label, name, or office'}
                      className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 pl-9 pr-12 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
                    />
                    {licenseSearch ? (
                      <button
                        type="button"
                        onClick={() => setLicenseSearch('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    ) : (
                      <kbd className="hidden sm:inline-flex pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 items-center rounded border border-[var(--border-default)] bg-[var(--surface-primary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        /
                      </kbd>
                    )}
                  </div>

                  {/* Filter chips + Sort + View mode */}
                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                    {/* Status filter segmented */}
                    <div className="inline-flex items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 p-0.5 text-xs">
                      {[
                        { id: 'all' as const, label: isNe ? 'सबै' : 'All', count: licenses.length },
                        { id: 'ready' as const, label: isNe ? 'छापिएको' : 'Ready', count: readyCount },
                        { id: 'pending' as const, label: isNe ? 'बाँकी' : 'Queue', count: pendingCount },
                      ].map((chip) => {
                        const active = licenseFilter === chip.id
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setLicenseFilter(chip.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--surface-primary)] text-[var(--text-primary)] shadow-2xs'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {chip.id === 'ready' && (
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                            )}
                            {chip.id === 'pending' && (
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-amber-500 shrink-0">
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                              </svg>
                            )}
                            <span>{chip.label}</span>
                            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                              {chip.count}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    {/* Sort select */}
                    <select
                      aria-label={isNe ? 'क्रमबद्ध गर्नुहोस्' : 'Sort licenses'}
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as LicenseSortOption)}
                      className="h-8 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none cursor-pointer"
                    >
                      <option value="newest">{isNe ? 'नयाँ पहिले' : 'Newest'}</option>
                      <option value="ready_first">{isNe ? 'छापिएको पहिले' : 'Ready first'}</option>
                      <option value="pending_first">{isNe ? 'बाँकी पहिले' : 'Queue first'}</option>
                      <option value="label_az">{isNe ? 'लेबल (A–Z)' : 'Label (A–Z)'}</option>
                    </select>

                    {/* View switcher */}
                    <div className="inline-flex items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 p-0.5">
                      <button
                        type="button"
                        onClick={() => handleSetViewMode('cards')}
                        aria-label="Card view"
                        title={isNe ? 'कार्ड दृश्य' : 'Card view'}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                          viewMode === 'cards'
                            ? 'bg-[var(--surface-primary)] text-[var(--text-primary)] shadow-2xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                          <rect x="3" y="3" width="7" height="7" rx="1" />
                          <rect x="14" y="3" width="7" height="7" rx="1" />
                          <rect x="3" y="14" width="7" height="7" rx="1" />
                          <rect x="14" y="14" width="7" height="7" rx="1" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetViewMode('list')}
                        aria-label="List view"
                        title={isNe ? 'सूची दृश्य' : 'List view'}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                          viewMode === 'list'
                            ? 'bg-[var(--surface-primary)] text-[var(--text-primary)] shadow-2xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                          <line x1="8" y1="6" x2="21" y2="6" />
                          <line x1="8" y1="12" x2="21" y2="12" />
                          <line x1="8" y1="18" x2="21" y2="18" />
                          <line x1="3" y1="6" x2="3.01" y2="6" />
                          <line x1="3" y1="12" x2="3.01" y2="12" />
                          <line x1="3" y1="18" x2="3.01" y2="18" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Loading Skeletons */}
              {loadingLicenses ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {[1, 2, 3].map((idx) => (
                    <div key={idx} className="public-paper-card rounded-2xl p-5 space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 w-1/2">
                          <div className="h-4 w-24 rounded bg-[var(--bg-secondary)] skeleton-shimmer" />
                          <div className="h-3 w-36 rounded bg-[var(--bg-secondary)] skeleton-shimmer" />
                        </div>
                        <div className="h-6 w-16 rounded-full bg-[var(--bg-secondary)] skeleton-shimmer" />
                      </div>
                      <div className="h-16 rounded-xl bg-[var(--bg-secondary)] skeleton-shimmer" />
                      <div className="h-4 w-3/4 rounded bg-[var(--bg-secondary)] skeleton-shimmer" />
                      <div className="flex justify-between pt-3 border-t border-[var(--border-default)]">
                        <div className="h-8 w-20 rounded-lg bg-[var(--bg-secondary)] skeleton-shimmer" />
                        <div className="h-8 w-28 rounded-lg bg-[var(--bg-secondary)] skeleton-shimmer" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : licenses.length === 0 ? (
                /* Empty Onboarding State */
                <div className="public-paper-card rounded-2xl border-dashed p-10 sm:p-14 text-center space-y-4">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--nepal-blue)]/20 bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)]">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <rect x="3" y="4" width="18" height="16" rx="3" />
                      <circle cx="9" cy="10" r="2" />
                      <line x1="15" y1="8" x2="17" y2="8" />
                      <line x1="15" y1="12" x2="17" y2="12" />
                      <line x1="7" y1="16" x2="17" y2="16" />
                    </svg>
                  </div>
                  <div className="max-w-md mx-auto space-y-1.5">
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {isNe ? 'तपाईंको भल्ट खाली छ' : 'No saved licenses yet'}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {isNe
                        ? 'आफ्नो वा परिवारका सदस्यहरूको लाइसेन्स नम्बर सेभ गर्नुहोस्। कार्ड छापिनासाथ इमेल सूचना पाउनुहुनेछ।'
                        : 'Add your own or family members’ license numbers to monitor print status and receive automatic email alerts.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddModalOpen(true)
                      setAddModalError(null)
                    }}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    <span>{isNe ? 'पहिलो लाइसेन्स थप्नुहोस्' : 'Add your first license'}</span>
                  </button>
                </div>
              ) : filteredLicenses.length === 0 ? (
                <div className="public-paper-card rounded-2xl p-8 text-center space-y-2">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {isNe ? 'मिल्दो लाइसेन्स फेला परेन' : 'No matching licenses'}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isNe ? 'अर्को शब्द वा फिल्टर प्रयोग गर्नुहोस्।' : 'Try clearing your search query or switching filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLicenseSearch('')
                      setLicenseFilter('all')
                    }}
                    className="pt-1 text-xs font-medium text-[var(--nepal-blue)] hover:underline cursor-pointer"
                  >
                    {isNe ? 'फिल्टर हटाउनुहोस्' : 'Reset filters'}
                  </button>
                </div>
              ) : viewMode === 'list' ? (
                <div className="space-y-2.5">
                  {filteredLicenses.map((item) => (
                    <LicenseCard
                      key={item.id}
                      item={item}
                      isNe={isNe}
                      viewMode="list"
                      isRefreshing={refreshingLicenseId === item.id}
                      refreshingAll={refreshingAll}
                      rateLimitCooldown={rateLimitCooldown}
                      shakeRateLimit={shakeRateLimit}
                      isCopied={copiedLicenseId === item.id}
                      isRecentlyUpdated={recentlyUpdatedId === item.id}
                      lastChecked={lastCheckedMap[item.id]}
                      togglingNotification={togglingNotification}
                      onOpenDetails={(lic) => setSelectedLicenseId(lic.id)}
                      onCopy={handleCopyNumber}
                      onRefresh={handleRefreshStatus}
                      onToggleAlert={handleAlertClick}
                      onEditLabel={handleOpenEditLabel}
                      onDelete={setDeleteTarget}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredLicenses.map((item) => (
                    <LicenseCard
                      key={item.id}
                      item={item}
                      isNe={isNe}
                      viewMode="cards"
                      isRefreshing={refreshingLicenseId === item.id}
                      refreshingAll={refreshingAll}
                      rateLimitCooldown={rateLimitCooldown}
                      shakeRateLimit={shakeRateLimit}
                      isCopied={copiedLicenseId === item.id}
                      isRecentlyUpdated={recentlyUpdatedId === item.id}
                      lastChecked={lastCheckedMap[item.id]}
                      togglingNotification={togglingNotification}
                      onOpenDetails={(lic) => setSelectedLicenseId(lic.id)}
                      onCopy={handleCopyNumber}
                      onRefresh={handleRefreshStatus}
                      onToggleAlert={handleAlertClick}
                      onEditLabel={handleOpenEditLabel}
                      onDelete={setDeleteTarget}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: SUPPORT INQUIRIES                                       */}
          {/* ============================================================== */}
          {activeTab === 'support' && (
            <SupportTab
              tickets={tickets}
              loading={loadingTickets}
              isNe={isNe}
              onOpenNewTicket={() => {
                setIsNewTicketModalOpen(true)
                setTicketModalError(null)
                setTicketModalSuccess(null)
              }}
              onReplySubmitted={fetchTickets}
              onToast={showToast}
            />
          )}

          {/* ============================================================== */}
          {/* TAB 3: ACCOUNT & SECURITY                                      */}
          {/* ============================================================== */}
          {activeTab === 'security' && (
            <SecurityTab
              user={user}
              isNe={isNe}
              savedCount={licenses.length}
              alertsOnCount={alertsOnCount}
              currentPassword={currentPassword}
              setCurrentPassword={setCurrentPassword}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
              savingPassword={savingPassword}
              passwordFeedback={passwordFeedback}
              isCapsLockOn={isCapsLockOn}
              isShiftOn={isShiftOn}
              checkModifiers={checkModifiers}
              onClearShift={() => setIsShiftOn(false)}
              onSavePassword={handleSavePassword}
              onLogout={handleLogout}
            />
          )}
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-primary)]/70 py-5 px-4 sm:px-6 lg:px-8 text-xs text-[var(--text-muted)] print:hidden">
        <div className="mx-auto flex w-full max-w-7xl 2xl:max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-center sm:text-left">
            {isNe
              ? 'डेटा स्रोत: यातायात व्यवस्था विभाग (dotm.gov.np) को सार्वजनिक छपाइ सूची।'
              : 'Data mirrored from publicly published DOTM (dotm.gov.np) smart card print lists.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/" prefetch={false} className="hover:text-[var(--text-primary)] transition-colors">
              {isNe ? 'गृहपृष्ठ' : 'Check status'}
            </Link>
            <Link href="/updates" prefetch={false} className="hover:text-[var(--text-primary)] transition-colors">
              {isNe ? 'अपडेट' : 'Updates'}
            </Link>
            <Link href="/privacy" prefetch={false} className="hover:text-[var(--text-primary)] transition-colors">
              {isNe ? 'गोपनीयता' : 'Privacy'}
            </Link>
            <Link href="/terms" prefetch={false} className="hover:text-[var(--text-primary)] transition-colors">
              {isNe ? 'सर्तहरू' : 'Terms'}
            </Link>
          </div>
        </div>
      </footer>

      {/* Detail Slide-Over Drawer */}
      <LicenseDetailDrawer
        license={selectedLicense}
        isNe={isNe}
        meta={meta}
        isRefreshing={Boolean(selectedLicense && refreshingLicenseId === selectedLicense.id)}
        rateLimitCooldown={rateLimitCooldown}
        lastChecked={selectedLicense ? lastCheckedMap[selectedLicense.id] : undefined}
        togglingNotification={togglingNotification}
        onClose={() => setSelectedLicenseId(null)}
        onRefresh={handleRefreshStatus}
        onToggleAlert={handleAlertClick}
        onEditLabel={handleOpenEditLabel}
        onDelete={setDeleteTarget}
        onPrintSlip={handlePrintSlip}
        onToast={showToast}
      />

      {/* Modals */}
      <AddLicenseModal
        open={isAddModalOpen}
        isNe={isNe}
        existingNumbers={licenses.map((l) => l.license_number)}
        label={newLabel}
        setLabel={setNewLabel}
        number={newNumber}
        setNumber={setNewNumber}
        notify={newNotify}
        setNotify={setNewNotify}
        submitting={addingLicense}
        error={addModalError}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddLicense}
      />

      <EditLabelModal
        target={editLabelTarget}
        isNe={isNe}
        value={editLabelValue}
        setValue={setEditLabelValue}
        saving={savingLabel}
        onClose={() => setEditLabelTarget(null)}
        onSubmit={handleSaveLabel}
      />

      <NewTicketModal
        open={isNewTicketModalOpen}
        isNe={isNe}
        licenses={licenses}
        category={ticketCategory}
        setCategory={setTicketCategory}
        licenseNumber={ticketLicense}
        setLicenseNumber={setTicketLicense}
        subject={ticketSubject}
        setSubject={setTicketSubject}
        message={ticketMessage}
        setMessage={setTicketMessage}
        submitting={submittingTicket}
        error={ticketModalError}
        success={ticketModalSuccess}
        onClose={() => setIsNewTicketModalOpen(false)}
        onSubmit={handleSubmitTicket}
      />

      <DeleteLicenseModal
        target={deleteTarget}
        isNe={isNe}
        deleting={deletingLicense}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <UnsubscribeModal
        target={unsubscribeTarget}
        userEmail={user.email}
        isNe={isNe}
        reason={unsubscribeReason}
        setReason={setUnsubscribeReason}
        presetId={unsubscribePresetId}
        setPresetId={setUnsubscribePresetId}
        submitting={togglingNotification}
        onClose={() => setUnsubscribeTarget(null)}
        onConfirm={handleConfirmUnsubscribe}
      />

      <SetPasswordPromptModal
        open={isSetPasswordPromptOpen}
        isNe={isNe}
        newPassword={promptNewPassword}
        setNewPassword={setPromptNewPassword}
        confirmPassword={promptConfirmPassword}
        setConfirmPassword={setPromptConfirmPassword}
        showPassword={showPromptPassword}
        setShowPassword={setShowPromptPassword}
        showConfirm={showPromptConfirmPassword}
        setShowConfirm={setShowPromptConfirmPassword}
        saving={promptSaving}
        feedback={promptFeedback}
        isCapsLockOn={isCapsLockOn}
        isShiftOn={isShiftOn}
        checkModifiers={checkModifiers}
        onClearShift={() => setIsShiftOn(false)}
        onDismiss={handleDismissPrompt}
        onSubmit={handleSavePromptPassword}
      />

      {/* Print-only Verification Slip */}
      <PrintableLicenseSlip license={printSlipLicense} generatedAt={printGeneratedAt} isNe={isNe} />

      {/* Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-3 text-xs font-medium shadow-xl max-w-sm animate-slide-up print:hidden"
        >
          {toast.type === 'success' && (
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
          )}
          {toast.type === 'error' && (
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </div>
          )}
          {toast.type === 'info' && (
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--nepal-blue)]/10 text-[var(--nepal-blue)]">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </div>
          )}
          <span className="text-[var(--text-primary)] leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
