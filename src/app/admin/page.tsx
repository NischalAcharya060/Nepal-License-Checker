'use client'

import { useState, useEffect, useTransition, useRef, useCallback, useSyncExternalStore } from 'react'
import {
    startAuthentication,
    startRegistration,
    browserSupportsWebAuthn,
} from '@simplewebauthn/browser'
import { formatNepalDateTime } from '@/lib/cronHelper'

import {
    AdminScraperData,
    SearchLog,
    SearchStats,
    NotificationLog,
    NotificationStatsData,
    FeedbackLog,
    FeedbackStatus,
    FeedbackStatsData,
    TestimonialLog,
    TestimonialStatsData,
    AdminPasskey,
    ConfirmDialogState,
    ToastState,
    AdminDeveloper,
    DeveloperStatsData,
    AdminOcrConfig,
    AdminOcrLog,
    AdminOcrStatsData,
    AdminUpdateEntry,
    AdminUpdatesStatsData,
    AdminUserItem,
    AdminUserStatsData,
    SystemModeConfig,
    PushSubscriptionLog,
    PushStatsData,
} from './types'
import {
    INACTIVITY_TIMEOUT_MS,
    INACTIVITY_TRIGGER_MS,
    ACTIVITY_STORAGE_KEY,
    maskLicenseNumber,
    maskIpAddress,
} from './helpers'

// Feature-based subpages / components
import AdminNavbar from './navbar/page'
import AdminAnalytics from './analytics/page'
import AdminAutomation from './automation/page'
import AdminSearches from './searches/page'
import AdminNotifications from './notifications/page'
import AdminPush from './push/page'
import AdminFeedback from './feedback/page'
import AdminTestimonials from './testimonials/page'
import AdminDevelopers from './developers/page'
import AdminUsers from './users/page'
import AdminOcr from './ocr/page'
import AdminUpdates from './updates/page'
import AdminEmailTemplates from './email-templates/page'
import AdminLogin from './login/page'
import AdminModals from './modals/page'
import { buildDestructiveAuthHeaders } from './modals/DestructiveVerificationBox'
import type { ExportDatasetKey } from './exportUtils'

export default function AdminPage() {
    const [authLoading, setAuthLoading] = useState(true)
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [isConfigured, setIsConfigured] = useState(true)
    const [passwordInput, setPasswordInput] = useState('')
    const [loginError, setLoginError] = useState('')
    const [loginSubmitting, setLoginSubmitting] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [privacyMode, setPrivacyMode] = useState(true)

    // View Tabs: 'searches' | 'notifications' | 'push' | 'feedback' | 'testimonials' | 'developers' | 'users' | 'ocr' | 'updates' | 'email_templates'
    const [activeTab, setActiveTab] = useState<'searches' | 'notifications' | 'push' | 'feedback' | 'testimonials' | 'developers' | 'users' | 'ocr' | 'updates' | 'email_templates'>('searches')
    const [emailTemplateCount, setEmailTemplateCount] = useState<number>(8)
    const [emailTemplateCustomCount, setEmailTemplateCustomCount] = useState<number>(0)

    // Dashboard State - Searches
    const [logs, setLogs] = useState<SearchLog[]>([])
    const [stats, setStats] = useState<SearchStats | null>(null)
    const [scraperData, setScraperData] = useState<AdminScraperData | null>(null)
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(10)
    const [totalPages, setTotalPages] = useState(1)
    const [searchFilter, setSearchFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState<'all' | 'found' | 'not_found' | 'duplicates'>('all')
    const [sourceFilter, setSourceFilter] = useState<'all' | 'scanner' | 'manual'>('all')
    const [dataLoading, setDataLoading] = useState(false)
    const [autoRefresh, setAutoRefresh] = useState(false)
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
    const [refreshKey, setRefreshKey] = useState(0)
    const [tabPollKey, setTabPollKey] = useState<Record<string, number>>({})
    const [copiedKey, setCopiedKey] = useState<string | null>(null)
    const [selectedSearchIds, setSelectedSearchIds] = useState<number[]>([])
    const [searchSelectMode, setSearchSelectMode] = useState(false)

    // Dashboard State - Email Notifications
    const [notificationStats, setNotificationStats] = useState<NotificationStatsData | null>(null)
    const [notificationLogs, setNotificationLogs] = useState<NotificationLog[]>([])
    const [notifTotal, setNotifTotal] = useState(0)
    const [notifPage, setNotifPage] = useState(1)
    const [notifLimit, setNotifLimit] = useState(10)
    const [notifTotalPages, setNotifTotalPages] = useState(1)
    const [notifSearchFilter, setNotifSearchFilter] = useState('')
    const [notifStatusFilter, setNotifStatusFilter] = useState<'all' | 'pending' | 'sent' | 'cancelled' | 'failed'>('all')
    const [notifLoading, setNotifLoading] = useState(false)
    const [selectedNotifIds, setSelectedNotifIds] = useState<string[]>([])
    const [notifSelectMode, setNotifSelectMode] = useState(false)
    const [sendingNotifId, setSendingNotifId] = useState<string | null>(null)
    const [sendingNotifBulk, setSendingNotifBulk] = useState(false)

    // Dashboard State - Web Push Notifications
    const [pushStats, setPushStats] = useState<PushStatsData | null>(null)
    const [pushLogs, setPushLogs] = useState<PushSubscriptionLog[]>([])
    const [pushTotal, setPushTotal] = useState(0)
    const [pushPage, setPushPage] = useState(1)
    const [pushLimit, setPushLimit] = useState(10)
    const [pushTotalPages, setPushTotalPages] = useState(1)
    const [pushSearchFilter, setPushSearchFilter] = useState('')
    const [pushStatusFilter, setPushStatusFilter] = useState<'all' | 'active' | 'unsubscribed' | 'expired'>('all')
    const [pushLoading, setPushLoading] = useState(false)

    // Dashboard State - User Feedback & Inquiries
    const [feedbackStats, setFeedbackStats] = useState<FeedbackStatsData | null>(null)
    const [feedbackLogs, setFeedbackLogs] = useState<FeedbackLog[]>([])
    const [feedbackTotal, setFeedbackTotal] = useState(0)
    const [feedbackPage, setFeedbackPage] = useState(1)
    const [feedbackLimit, setFeedbackLimit] = useState(10)
    const [feedbackTotalPages, setFeedbackTotalPages] = useState(1)
    const [feedbackSearchFilter, setFeedbackSearchFilter] = useState('')
    const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<'all' | 'new' | 'in_progress' | 'resolved'>('all')
    const [feedbackCategoryFilter, setFeedbackCategoryFilter] = useState<string>('all')
    const [feedbackLoading, setFeedbackLoading] = useState(false)
    const [selectedFeedbackIds, setSelectedFeedbackIds] = useState<string[]>([])
    const [feedbackSelectMode, setFeedbackSelectMode] = useState(false)
    const [selectedFeedbackMessage, setSelectedFeedbackMessage] = useState<FeedbackLog | null>(null)

    // Dashboard State - Testimonials Moderation
    const [testimonialStats, setTestimonialStats] = useState<TestimonialStatsData | null>(null)
    const [testimonialLogs, setTestimonialLogs] = useState<TestimonialLog[]>([])
    const [testimonialTotal, setTestimonialTotal] = useState(0)
    const [testimonialPage, setTestimonialPage] = useState(1)
    const [testimonialLimit, setTestimonialLimit] = useState(10)
    const [testimonialTotalPages, setTestimonialTotalPages] = useState(1)
    const [testimonialSearchFilter, setTestimonialSearchFilter] = useState('')
    const [testimonialStatusFilter, setTestimonialStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
    const [testimonialLoading, setTestimonialLoading] = useState(false)
    const [selectedTestimonialIds, setSelectedTestimonialIds] = useState<string[]>([])
    const [testimonialSelectMode, setTestimonialSelectMode] = useState(false)

    // Dashboard State - Developer Accounts & API Keys
    const [developerStats, setDeveloperStats] = useState<DeveloperStatsData | null>(null)
    const [developers, setDevelopers] = useState<AdminDeveloper[]>([])
    const [devTotal, setDevTotal] = useState(0)
    const [devPage, setDevPage] = useState(1)
    const [devLimit, setDevLimit] = useState(10)
    const [devTotalPages, setDevTotalPages] = useState(1)
    const [devSearchFilter, setDevSearchFilter] = useState('')
    const [devLoading, setDevLoading] = useState(false)

    // Dashboard State - Citizen Users
    const [userStats, setUserStats] = useState<AdminUserStatsData | null>(null)
    const [users, setUsers] = useState<AdminUserItem[]>([])
    const [userTotal, setUserTotal] = useState(0)
    const [userPage, setUserPage] = useState(1)
    const [userLimit, setUserLimit] = useState(10)
    const [userTotalPages, setUserTotalPages] = useState(1)
    const [userSearchFilter, setUserSearchFilter] = useState('')
    const [userStatusFilter, setUserStatusFilter] = useState<string>('all')
    const [userLoading, setUserLoading] = useState(false)

    // Dashboard State - AI Vision & OCR Scanner
    const [ocrConfig, setOcrConfig] = useState<AdminOcrConfig | null>(null)
    const [ocrStats, setOcrStats] = useState<AdminOcrStatsData | null>(null)
    const [ocrLogs, setOcrLogs] = useState<AdminOcrLog[]>([])
    const [ocrTotal, setOcrTotal] = useState(0)
    const [ocrPage, setOcrPage] = useState(1)
    const [ocrLimit, setOcrLimit] = useState(15)
    const [ocrTotalPages, setOcrTotalPages] = useState(1)
    const [ocrSearchFilter, setOcrSearchFilter] = useState('')
    const [ocrStatusFilter, setOcrStatusFilter] = useState<string>('all')
    const [ocrLoading, setOcrLoading] = useState(false)
    const [ocrSelectMode, setOcrSelectMode] = useState(false)
    const [selectedOcrIds, setSelectedOcrIds] = useState<number[]>([])

    // Dashboard State - Timeline Updates
    const [updatesLogs, setUpdatesLogs] = useState<AdminUpdateEntry[]>([])
    const [updatesStats, setUpdatesStats] = useState<AdminUpdatesStatsData | null>(null)
    const [updatesLoading, setUpdatesLoading] = useState(false)

    const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null)
    const [confirmSubmitting] = useState(false)
    const [toast, setToast] = useState<ToastState | null>(null)

    // Auto Delete Duplicates Modal State
    const [autoDeleteModalOpen, setAutoDeleteModalOpen] = useState(false)
    const [autoDeleteInitialKeep, setAutoDeleteInitialKeep] = useState<'newest' | 'oldest'>('newest')
    const [autoDeleteInitialLicense, setAutoDeleteInitialLicense] = useState('')

    // Prune Historical Search Logs Modal State (> 7d, > 30d, > 90d, custom)
    const [pruneModalOpen, setPruneModalOpen] = useState(false)
    const [pruneInitialDays, setPruneInitialDays] = useState(7)

    // Live System Mode Controller State (Normal / Degraded / Maintenance)
    const [systemModeConfig, setSystemModeConfig] = useState<SystemModeConfig | null>(null)
    const [systemModeModalOpen, setSystemModeModalOpen] = useState(false)

    // Delete Cancelled Notifications Modal State
    const [deleteCancelledModalOpen, setDeleteCancelledModalOpen] = useState(false)

    // Clear OCR Logs Modal State
    const [clearOcrModalOpen, setClearOcrModalOpen] = useState(false)
    const [clearOcrInitialStatus, setClearOcrInitialStatus] = useState<'not_found' | 'errors' | 'success' | 'all'>('not_found')

    // Clean Inactive Push Subscriptions Modal State
    const [cleanPushModalOpen, setCleanPushModalOpen] = useState(false)
    const [cleanPushInitialStatus, setCleanPushInitialStatus] = useState<'expired' | 'unsubscribed' | 'all'>('expired')

    // Delete Resolved Feedback Modal State
    const [deleteResolvedFeedbackModalOpen, setDeleteResolvedFeedbackModalOpen] = useState(false)

    // User Selection & Prune Inactive Users Modal State
    const [userSelectMode, setUserSelectMode] = useState(false)
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
    const [pruneUsersModalOpen, setPruneUsersModalOpen] = useState(false)
    const [pruneUsersInitialStatus, setPruneUsersInitialStatus] = useState<'inactive_30d' | 'banned' | 'all'>('inactive_30d')

    // Purge Revoked Developer Keys Modal State
    const [purgeRevokedKeysModalOpen, setPurgeRevokedKeysModalOpen] = useState(false)

    // Clear Rejected Testimonials Modal State
    const [clearRejectedTestimonialsModalOpen, setClearRejectedTestimonialsModalOpen] = useState(false)

    // Custom Export Modal State
    const [exportModalOpen, setExportModalOpen] = useState(false)
    const [exportInitialDataset, setExportInitialDataset] = useState<ExportDatasetKey>('searches')

    const openExportModal = (dataset: ExportDatasetKey = activeTab === 'email_templates' ? 'notifications' : activeTab) => {
        setExportInitialDataset(dataset)
        setExportModalOpen(true)
    }

    // Inactivity Auto-Logout State
    const [inactivityWarningOpen, setInactivityWarningOpen] = useState(false)
    const [inactivitySecondsLeft, setInactivitySecondsLeft] = useState(60)
    const [inactivityNotice, setInactivityNotice] = useState<string | null>(null)
    const lastActivityRef = useRef<number>(0)
    const lastStorageWriteRef = useRef<number>(0)
    const warningOpenRef = useRef(false)

    useEffect(() => {
        warningOpenRef.current = inactivityWarningOpen
    }, [inactivityWarningOpen])

    // Passkey / WebAuthn State
    const passkeysSupported = useSyncExternalStore(
        () => () => {},
        () => browserSupportsWebAuthn(),
        () => false
    )
    const [passkeys, setPasskeys] = useState<AdminPasskey[]>([])
    const [passkeyCount, setPasskeyCount] = useState<number>(0)
    const [passkeyLoading, setPasskeyLoading] = useState(false)
    const [passkeyModalOpen, setPasskeyModalOpen] = useState(false)
    const [newPasskeyName, setNewPasskeyName] = useState('')
    const [registeringPasskey, setRegisteringPasskey] = useState(false)

    const [, startTransition] = useTransition()

    const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
        setToast({ message, type })
        setTimeout(() => {
            setToast((prev) => (prev?.message === message ? null : prev))
        }, 3200)
    }

    // 1. Check Auth Status on Load (with prior inactivity verification)
    useEffect(() => {
        let isMounted = true

        const verifySessionOnMount = async () => {
            try {
                // If previous session in storage has exceeded the 5-minute inactivity limit, force logout
                if (typeof window !== 'undefined') {
                    const storedActivity = localStorage.getItem(ACTIVITY_STORAGE_KEY)
                    if (storedActivity) {
                        const lastActive = Number(storedActivity)
                        if (!isNaN(lastActive) && Date.now() - lastActive >= INACTIVITY_TIMEOUT_MS) {
                            try {
                                await fetch('/api/admin/auth', { method: 'DELETE' })
                            } catch {
                                // ignore
                            }
                            localStorage.removeItem(ACTIVITY_STORAGE_KEY)
                            if (!isMounted) return
                            setIsConfigured(true)
                            setIsAuthenticated(false)
                            setInactivityNotice('You were automatically logged out due to 5 minutes of inactivity.')
                            setAuthLoading(false)
                            return
                        }
                    }
                }

                const res = await fetch('/api/admin/auth', { cache: 'no-store' })
                const data = await res.json()
                if (!isMounted) return
                setIsConfigured(data?.configured ?? true)
                const isAuth = Boolean(data?.authenticated)
                setIsAuthenticated(isAuth)
                if (isAuth) {
                    const now = Date.now()
                    lastActivityRef.current = now
                    if (typeof window !== 'undefined') {
                        try {
                            localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now))
                        } catch {
                            // ignore
                        }
                    }
                }
                setAuthLoading(false)
            } catch {
                if (!isMounted) return
                setIsAuthenticated(false)
                setAuthLoading(false)
            }
        }

        verifySessionOnMount()

        return () => {
            isMounted = false
        }
    }, [])

    // 2. Fetch Logs & Stats
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        const params = new URLSearchParams({
            page: String(page),
            limit: String(limit),
            search: searchFilter,
            status: statusFilter,
            source: sourceFilter,
        })

        fetch(`/api/admin/logs?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setLogs(json.data.logs || [])
                    setTotal(json.data.total || 0)
                    setTotalPages(json.data.totalPages || 1)
                    if (json.data.stats) {
                        setStats(json.data.stats)
                    }
                    if (json.data.scraper) {
                        setScraperData(json.data.scraper)
                    }
                    if (json.data.notificationStats) {
                        setNotificationStats(json.data.notificationStats)
                    }
                    setLastUpdated(new Date())
                }
                setDataLoading(false)
            })
            .catch(() => {
                if (!cancelled) setDataLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, page, limit, searchFilter, statusFilter, sourceFilter, refreshKey, tabPollKey.searches])

    // 2a. Fetch Live System Mode (Normal / Degraded / Maintenance)
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        fetch('/api/admin/system-mode', { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setSystemModeConfig(json.data)
                }
            })
            .catch(() => {})

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, refreshKey])

    // 2b. Fetch Notification Logs & Subscriber Stats
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        const params = new URLSearchParams({
            page: String(notifPage),
            limit: String(notifLimit),
            search: notifSearchFilter,
            status: notifStatusFilter,
        })

        fetch(`/api/admin/notifications?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setNotificationLogs(json.data.logs || [])
                    setNotifTotal(json.data.total || 0)
                    setNotifTotalPages(json.data.totalPages || 1)
                    if (json.data.stats) {
                        setNotificationStats(json.data.stats)
                    }
                }
                setNotifLoading(false)
            })
            .catch(() => {
                if (!cancelled) setNotifLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, notifPage, notifLimit, notifSearchFilter, notifStatusFilter, refreshKey, tabPollKey.notifications])

    // 2c. Fetch Web Push Subscriptions & Stats
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        const params = new URLSearchParams({
            page: String(pushPage),
            limit: String(pushLimit),
            search: pushSearchFilter,
            status: pushStatusFilter,
        })

        fetch(`/api/admin/push?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setPushLogs(json.data.logs || [])
                    setPushTotal(json.data.total || 0)
                    setPushTotalPages(json.data.totalPages || 1)
                    if (json.data.stats) {
                        setPushStats(json.data.stats)
                    }
                }
                setPushLoading(false)
            })
            .catch(() => {
                if (!cancelled) setPushLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, pushPage, pushLimit, pushSearchFilter, pushStatusFilter, refreshKey, tabPollKey.push])

    // 2d. Fetch User Feedback Logs & Stats
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        const params = new URLSearchParams({
            page: String(feedbackPage),
            limit: String(feedbackLimit),
            search: feedbackSearchFilter,
            status: feedbackStatusFilter,
            category: feedbackCategoryFilter,
        })

        fetch(`/api/admin/feedback?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setFeedbackLogs(json.data.logs || [])
                    setFeedbackTotal(json.data.total || 0)
                    setFeedbackTotalPages(json.data.totalPages || 1)
                    if (json.data.stats) {
                        setFeedbackStats(json.data.stats)
                    }
                }
                setFeedbackLoading(false)
            })
            .catch(() => {
                if (!cancelled) setFeedbackLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, feedbackPage, feedbackLimit, feedbackSearchFilter, feedbackStatusFilter, feedbackCategoryFilter, refreshKey, tabPollKey.feedback])

    // 2d. Fetch Testimonials & Moderation Stats
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        const params = new URLSearchParams({
            page: String(testimonialPage),
            limit: String(testimonialLimit),
            search: testimonialSearchFilter,
            status: testimonialStatusFilter,
        })

        fetch(`/api/admin/testimonials?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setTestimonialLogs(json.data.testimonials || [])
                    setTestimonialTotal(json.data.total || 0)
                    setTestimonialTotalPages(json.data.totalPages || 1)
                    if (json.data.stats) {
                        setTestimonialStats(json.data.stats)
                    }
                }
                setTestimonialLoading(false)
            })
            .catch(() => {
                if (!cancelled) setTestimonialLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, testimonialPage, testimonialLimit, testimonialSearchFilter, testimonialStatusFilter, refreshKey, tabPollKey.testimonials])

    // 2e. Fetch Developers & API Telemetry Stats
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        const params = new URLSearchParams({
            page: String(devPage),
            limit: String(devLimit),
            search: devSearchFilter,
        })

        fetch(`/api/admin/developers?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setDevelopers(json.data.developers || [])
                    setDevTotal(json.data.total || 0)
                    setDevTotalPages(json.data.totalPages || 1)
                    if (json.data.stats) {
                        setDeveloperStats(json.data.stats)
                    }
                }
                setDevLoading(false)
            })
            .catch(() => {
                if (!cancelled) setDevLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, devPage, devLimit, devSearchFilter, refreshKey, tabPollKey.developers])

    // 2e-2. Fetch Citizen Users List & Stats
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false
        queueMicrotask(() => {
            if (!cancelled) setUserLoading(true)
        })

        const params = new URLSearchParams({
            page: String(userPage),
            limit: String(userLimit),
            search: userSearchFilter,
            status: userStatusFilter,
        })

        fetch(`/api/admin/users?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setUsers(json.data.users || [])
                    setUserTotal(json.data.total || 0)
                    setUserTotalPages(json.data.totalPages || 1)
                    if (json.data.stats) {
                        setUserStats(json.data.stats)
                    }
                }
                setUserLoading(false)
            })
            .catch(() => {
                if (!cancelled) setUserLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, userPage, userLimit, userSearchFilter, userStatusFilter, refreshKey, tabPollKey.users])

    // 2f. Fetch OCR Config, Analytics & Scan Logs
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        const params = new URLSearchParams({
            page: String(ocrPage),
            limit: String(ocrLimit),
            search: ocrSearchFilter,
            status: ocrStatusFilter,
        })

        fetch(`/api/admin/ocr?${params.toString()}`, { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                const payload = json.data || json
                if (json.status === 'success' && payload) {
                    setOcrConfig(payload.config || null)
                    setOcrLogs(payload.logs || [])
                    setOcrTotal(payload.total || payload.pagination?.total || 0)
                    setOcrTotalPages(payload.totalPages || payload.pagination?.totalPages || 1)
                    if (payload.stats) {
                        setOcrStats(payload.stats)
                    }
                }
                setOcrLoading(false)
            })
            .catch(() => {
                if (!cancelled) setOcrLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, ocrPage, ocrLimit, ocrSearchFilter, ocrStatusFilter, refreshKey, tabPollKey.ocr])

    // 2g. Fetch Timeline Updates
    useEffect(() => {
        if (!isAuthenticated) return
        let cancelled = false

        fetch('/api/admin/updates', { cache: 'no-store' })
            .then((res) => {
                if (res.status === 401) {
                    if (!cancelled) setIsAuthenticated(false)
                    return null
                }
                return res.json()
            })
            .then((json) => {
                if (cancelled || !json) return
                if (json.status === 'success' && json.data) {
                    setUpdatesLogs(json.data.updates || [])
                    setUpdatesStats(json.data.stats || null)
                }
                setUpdatesLoading(false)
            })
            .catch(() => {
                if (!cancelled) setUpdatesLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [isAuthenticated, refreshKey, tabPollKey.updates])

    // 3. Auto-refresh polling every 30 seconds for the active tab only (OFF by default, pauses when tab is hidden)
    useEffect(() => {
        if (!isAuthenticated || !autoRefresh) return
        const timer = setInterval(() => {
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
                return
            }
            setTabPollKey((prev) => ({
                ...prev,
                [activeTab]: (prev[activeTab] || 0) + 1,
            }))
        }, 30000)
        return () => clearInterval(timer)
    }, [isAuthenticated, autoRefresh, activeTab])

    const handleManualRefresh = () => {
        setDataLoading(true)
        setNotifLoading(true)
        setFeedbackLoading(true)
        setTestimonialLoading(true)
        setDevLoading(true)
        setOcrLoading(true)
        setUpdatesLoading(true)
        setRefreshKey((k) => k + 1)
    }

    // 4. Handle Login
    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!passwordInput.trim() || loginSubmitting) return

        setLoginSubmitting(true)
        setLoginError('')

        try {
            const res = await fetch('/api/admin/auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: passwordInput }),
            })

            const data = await res.json()
            if (res.ok && data.status === 'success') {
                setIsAuthenticated(true)
                setPasswordInput('')
                setInactivityNotice(null)
                setInactivityWarningOpen(false)
                const now = Date.now()
                lastActivityRef.current = now
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now))
                    } catch {
                        // ignore
                    }
                }
            } else {
                setLoginError(data.error || 'Incorrect password')
            }
        } catch {
            setLoginError('Unable to connect to the server.')
        } finally {
            setLoginSubmitting(false)
        }
    }

    // 4b. Fetch Enrolled Passkeys
    const fetchPasskeys = useCallback(async () => {
        try {
            const res = await fetch('/api/admin/passkey', { cache: 'no-store' })
            const data = await res.json()
            if (data.status === 'success') {
                setPasskeyCount(data.count || 0)
                if (Array.isArray(data.passkeys)) {
                    setPasskeys(data.passkeys)
                }
            }
        } catch {
            // ignore
        }
    }, [])

    // Fetch passkeys count and list on mount and auth change
    useEffect(() => {
        let isCancelled = false

        fetch('/api/admin/passkey', { cache: 'no-store' })
            .then((res) => res.json())
            .then((data) => {
                if (isCancelled) return
                if (data.status === 'success') {
                    setPasskeyCount(data.count || 0)
                    if (Array.isArray(data.passkeys)) {
                        setPasskeys(data.passkeys)
                    }
                }
            })
            .catch(() => {
                // ignore
            })

        return () => {
            isCancelled = true
        }
    }, [isAuthenticated])

    // 4c. Passkey Sign-In
    const handlePasskeyLogin = async () => {
        setPasskeyLoading(true)
        setLoginError('')

        try {
            const optRes = await fetch('/api/admin/passkey/login-options', { cache: 'no-store' })
            const optData = await optRes.json()

            if (!optRes.ok || optData.status !== 'success' || !optData.options) {
                throw new Error(optData.error || 'Failed to initialize passkey sign-in')
            }

            const authResp = await startAuthentication({ optionsJSON: optData.options })

            const verifyRes = await fetch('/api/admin/passkey/login-verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ response: authResp }),
            })

            const verifyData = await verifyRes.json()

            if (verifyRes.ok && verifyData.status === 'success') {
                setIsAuthenticated(true)
                setPasswordInput('')
                setInactivityNotice(null)
                setInactivityWarningOpen(false)
                const now = Date.now()
                lastActivityRef.current = now
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now))
                    } catch {
                        // ignore
                    }
                }
                showToast('Welcome back! Signed in with Passkey', 'info')
                fetchPasskeys()
            } else {
                throw new Error(verifyData.error || 'Passkey verification failed')
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Passkey login failed'
            if (!message.toLowerCase().includes('abort') && !message.toLowerCase().includes('cancel') && !message.toLowerCase().includes('not allowed')) {
                setLoginError(message)
            }
        } finally {
            setPasskeyLoading(false)
        }
    }

    // 4d. Register New Passkey (Biometrics / Security Key)
    const handleRegisterPasskey = async (e: React.FormEvent) => {
        e.preventDefault()
        if (registeringPasskey) return
        setRegisteringPasskey(true)

        try {
            const optRes = await fetch('/api/admin/passkey/register-options', { cache: 'no-store' })
            const optData = await optRes.json()

            if (!optRes.ok || optData.status !== 'success' || !optData.options) {
                throw new Error(optData.error || 'Failed to initialize registration')
            }

            const regResp = await startRegistration({ optionsJSON: optData.options })

            const verifyRes = await fetch('/api/admin/passkey/register-verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    response: regResp,
                    deviceName: newPasskeyName.trim() || 'Biometric Passkey',
                }),
            })

            const verifyData = await verifyRes.json()

            if (verifyRes.ok && verifyData.status === 'success') {
                setNewPasskeyName('')
                showToast('Passkey registered successfully!', 'success')
                await fetchPasskeys()
            } else {
                throw new Error(verifyData.error || 'Failed to save passkey')
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Registration failed'
            if (!message.toLowerCase().includes('abort') && !message.toLowerCase().includes('cancel') && !message.toLowerCase().includes('not allowed')) {
                showToast(message, 'info')
            }
        } finally {
            setRegisteringPasskey(false)
        }
    }

    // 4e. Delete Passkey
    const handleDeletePasskey = (passkey: AdminPasskey) => {
        setConfirmDialog({
            title: `Delete passkey "${passkey.device_name}"?`,
            message: 'You will no longer be able to sign in using this specific device or security key. (Master password will still work).',
            confirmLabel: 'Yes, Delete Passkey',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/passkey?id=${encodeURIComponent(passkey.id)}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        showToast('Passkey removed')
                        await fetchPasskeys()
                    } else {
                        const json = await res.json()
                        showToast(json.error || 'Failed to delete passkey', 'info')
                    }
                } catch {
                    showToast('Failed to delete passkey', 'info')
                }
            },
        })
    }

    // 5. Handle Logout
    const handleLogout = useCallback(async (reason?: 'inactivity') => {
        try {
            await fetch('/api/admin/auth', { method: 'DELETE' })
        } finally {
            if (typeof window !== 'undefined') {
                try {
                    localStorage.removeItem(ACTIVITY_STORAGE_KEY)
                } catch {
                    // ignore
                }
            }
            setInactivityWarningOpen(false)
            setIsAuthenticated(false)
            if (reason === 'inactivity') {
                setInactivityNotice('You were automatically logged out due to 5 minutes of inactivity.')
            }
            setLogs([])
            setStats(null)
            setScraperData(null)
            setNotificationLogs([])
            setNotificationStats(null)
            setFeedbackLogs([])
            setFeedbackStats(null)
            setDevelopers([])
            setDeveloperStats(null)
        }
    }, [])

    // 5b. Record Activity & Reset Inactivity Timer
    const recordActivity = useCallback((forceStorageUpdate = false) => {
        const now = Date.now()
        lastActivityRef.current = now
        if (forceStorageUpdate || now - lastStorageWriteRef.current > 3000) {
            lastStorageWriteRef.current = now
            if (typeof window !== 'undefined') {
                try {
                    localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now))
                } catch {
                    // ignore
                }
            }
        }
    }, [])

    const stayLoggedIn = useCallback(() => {
        recordActivity(true)
        setInactivityWarningOpen(false)
        setInactivitySecondsLeft(60)
        showToast('Session kept active', 'info')
    }, [recordActivity])

    // Multi-tab activity synchronization
    useEffect(() => {
        if (!isAuthenticated) return

        const handleStorage = (e: StorageEvent) => {
            if (e.key === ACTIVITY_STORAGE_KEY && e.newValue) {
                const remoteTime = Number(e.newValue)
                if (!isNaN(remoteTime) && remoteTime > lastActivityRef.current) {
                    lastActivityRef.current = remoteTime
                    setInactivityWarningOpen(false)
                    setInactivitySecondsLeft(60)
                }
            }
        }

        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [isAuthenticated])

    // Inactivity idle monitor: 5 minutes idle timeout with 60-second warning countdown
    useEffect(() => {
        if (!isAuthenticated) return

        const initialNow = Date.now()
        lastActivityRef.current = initialNow
        if (typeof window !== 'undefined') {
            try {
                localStorage.setItem(ACTIVITY_STORAGE_KEY, String(initialNow))
            } catch {
                // ignore
            }
        }

        const checkInactivity = () => {
            let lastActivity = lastActivityRef.current
            if (typeof window !== 'undefined') {
                try {
                    const stored = localStorage.getItem(ACTIVITY_STORAGE_KEY)
                    if (stored) {
                        const storedNum = Number(stored)
                        if (!isNaN(storedNum) && storedNum > lastActivity) {
                            lastActivity = storedNum
                            lastActivityRef.current = storedNum
                        }
                    }
                } catch {
                    // ignore
                }
            }

            const now = Date.now()
            const elapsed = now - lastActivity

            if (elapsed >= INACTIVITY_TIMEOUT_MS) {
                handleLogout('inactivity')
                return
            }

            if (elapsed >= INACTIVITY_TRIGGER_MS) {
                const remainingSecs = Math.max(1, Math.ceil((INACTIVITY_TIMEOUT_MS - elapsed) / 1000))
                setInactivitySecondsLeft(remainingSecs)
                setInactivityWarningOpen(true)
            } else {
                setInactivityWarningOpen(false)
            }
        }

        const interval = setInterval(checkInactivity, 1000)

        const onUserActivity = () => {
            // Passively record activity only when the warning modal is not asking for confirmation
            if (!warningOpenRef.current) {
                recordActivity(false)
            }
        }

        const onVisibilityOrFocus = () => {
            checkInactivity()
        }

        const events: Array<keyof WindowEventMap> = [
            'mousemove',
            'mousedown',
            'keydown',
            'touchstart',
            'scroll',
        ]

        events.forEach((evt) => {
            window.addEventListener(evt, onUserActivity, { passive: true })
        })

        window.addEventListener('visibilitychange', onVisibilityOrFocus)
        window.addEventListener('focus', onVisibilityOrFocus)

        return () => {
            clearInterval(interval)
            events.forEach((evt) => {
                window.removeEventListener(evt, onUserActivity)
            })
            window.removeEventListener('visibilitychange', onVisibilityOrFocus)
            window.removeEventListener('focus', onVisibilityOrFocus)
        }
    }, [isAuthenticated, handleLogout, recordActivity])

    // 6. Copy Helper
    const copyToClipboard = (text: string, key: string) => {
        navigator.clipboard?.writeText(text)
        setCopiedKey(key)
        setTimeout(() => setCopiedKey(null), 1800)
    }

    // 7. CSV Export (Respects Privacy Mode)
    const exportCsv = () => {
        if (!logs.length) return
        const headers = ['ID', 'Date (NPT)', 'Date (ISO)', 'License Number', 'Status', 'Holder Name', 'Office', 'Category', 'IP Address', 'Country', 'City', 'Region']
        const rows = logs.map((l) => [
            l.id,
            `"${formatNepalDateTime(l.created_at, 'en', true)}"`,
            new Date(l.created_at).toISOString(),
            `"${maskLicenseNumber(l.license_number, privacyMode)}"`,
            l.status,
            `"${l.holder_name || ''}"`,
            `"${l.office || ''}"`,
            `"${l.category || ''}"`,
            maskIpAddress(l.ip, privacyMode),
            l.country || '',
            `"${l.city || ''}"`,
            `"${l.region || ''}"`,
        ])
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-search-logs-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast(
            privacyMode
                ? 'Exported search logs CSV (Privacy Masked)'
                : 'Exported search logs CSV (Full Data)',
            'info'
        )
    }

    // 8. Notification CSV Export (Respects Privacy Mode)
    const exportNotificationCsv = () => {
        if (!notificationLogs.length) return
        const headers = ['ID', 'Subscribed At (NPT)', 'Subscribed At (ISO)', 'License Number', 'User Email', 'Status', 'Delivered At (NPT)', 'Delivered At (ISO)', 'Holder Name', 'Issuing Office']
        const rows = notificationLogs.map((l) => [
            `"${l.id}"`,
            `"${formatNepalDateTime(l.created_at, 'en', true)}"`,
            new Date(l.created_at).toISOString(),
            `"${maskLicenseNumber(l.license_number, privacyMode)}"`,
            `"${l.email}"`,
            l.status,
            l.sent_at ? `"${formatNepalDateTime(l.sent_at, 'en', true)}"` : '',
            l.sent_at ? new Date(l.sent_at).toISOString() : '',
            `"${l.holder_name || ''}"`,
            `"${l.office || ''}"`,
        ])
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-notification-logs-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast(
            privacyMode
                ? 'Exported notification logs CSV (Privacy Masked)'
                : 'Exported notification logs CSV (Full Data)',
            'info'
        )
    }

    // 8b. Search Log Deletion Handlers (Single, Selected, Older Than X Days, All)
    const handleDeleteSearchLog = (id: number, license: string) => {
        const displayLic = maskLicenseNumber(license, privacyMode)
        setConfirmDialog({
            title: 'Are you sure?',
            message: `Are you sure you want to delete the search log for license ${displayLic}? This action cannot be undone.`,
            confirmLabel: 'Yes, Delete Log',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/logs?id=${encodeURIComponent(String(id))}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        setLogs((prev) => prev.filter((item) => item.id !== id))
                        setSelectedSearchIds((prev) => prev.filter((x) => x !== id))
                        setTotal((prev) => Math.max(0, prev - 1))
                        setRefreshKey((k) => k + 1)
                        showToast('Search log deleted')
                    }
                } catch {
                    // Error
                }
            },
        })
    }

    const handleDeleteSelectedSearchLogs = () => {
        if (!selectedSearchIds.length) return
        const count = selectedSearchIds.length
        setConfirmDialog({
            title: `Delete ${count} selected search log${count > 1 ? 's' : ''}?`,
            message: `Are you sure you want to permanently delete the ${count} selected search log${count > 1 ? 's' : ''}? This action cannot be undone.`,
            confirmLabel: `Yes, Delete (${count})`,
            onConfirm: async () => {
                try {
                    const idsParam = selectedSearchIds.join(',')
                    const res = await fetch(`/api/admin/logs?ids=${encodeURIComponent(idsParam)}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        const idSet = new Set(selectedSearchIds)
                        setLogs((prev) => prev.filter((item) => !idSet.has(item.id)))
                        setSelectedSearchIds([])
                        setSearchSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(`Deleted ${count} selected search log${count > 1 ? 's' : ''}`)
                    }
                } catch {
                    // Error
                }
            },
        })
    }

    const handleDeleteSearchLogsOlderThan = (days: number) => {
        setPruneInitialDays(days || 7)
        setPruneModalOpen(true)
    }

    const handleDeleteAllSearchLogs = () => {
        if (!logs.length && total === 0) return
        setConfirmDialog({
            title: 'Delete All Search Logs?',
            badge: `${total.toLocaleString()} records`,
            message: `This will permanently delete ALL ${total.toLocaleString()} search logs. This action cannot be undone.`,
            details: [
                { label: 'Records To Purge', value: `${total.toLocaleString()} logs`, highlight: 'error' },
                { label: 'Scope', value: 'Entire search_logs table', highlight: 'default' },
            ],
            note: 'All historical IP addresses, locations, and search timestamps will be erased.',
            confirmLabel: `Yes, Delete All (${total.toLocaleString()})`,
            requiredPhrase: 'delete all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch('/api/admin/logs', {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(adminPassword),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to delete all search logs')
                }
                setLogs([])
                setSelectedSearchIds([])
                setSearchSelectMode(false)
                setTotal(0)
                setPage(1)
                setRefreshKey((k) => k + 1)
                showToast('All search logs deleted')
            },
        })
    }

    const handleAutoDeleteDuplicates = (keep: 'newest' | 'oldest' = 'newest', targetLicense?: string) => {
        setAutoDeleteInitialKeep(keep)
        setAutoDeleteInitialLicense(targetLicense || '')
        setAutoDeleteModalOpen(true)
    }

    const handleDeleteLicenseDuplicates = (license: string) => {
        handleAutoDeleteDuplicates('newest', license)
    }

    // 9. Notification Deletion Handlers (Single, Selected, By Status, All)
    const handleDeleteNotification = (
        id: string,
        license: string,
        email?: string,
        holderName?: string | null,
        status?: string
    ) => {
        const targetLog = notificationLogs.find((l) => l.id === id)
        const targetEmail = email || targetLog?.email || 'N/A'
        const targetHolder = holderName !== undefined ? holderName : targetLog?.holder_name
        const targetStatus = status || targetLog?.status || 'pending'
        const displayLic = maskLicenseNumber(license, privacyMode)
        const badgeLabel = targetStatus === 'cancelled' ? 'CANCELLED' : targetStatus === 'sent' ? 'DELIVERED' : targetStatus === 'failed' ? 'FAILED' : 'IN QUEUE'

        setConfirmDialog({
            title: 'Delete Notification Subscription?',
            badge: badgeLabel,
            message: `Are you sure you want to permanently delete the subscription for "${targetEmail}"? This action cannot be undone.`,
            details: [
                { label: 'Subscriber Email', value: targetEmail, highlight: 'blue' },
                { label: 'Target License', value: displayLic, highlight: 'default' },
                ...(targetHolder ? [{ label: 'License Holder', value: targetHolder, highlight: 'default' as const }] : []),
                {
                    label: 'Status',
                    value: targetStatus === 'sent' ? 'Card Printed (Alert Delivered)' : targetStatus === 'cancelled' ? 'Unsubscribed / Cancelled' : targetStatus === 'failed' ? 'Delivery Failed' : 'Waiting for DoTM Print',
                    highlight: targetStatus === 'sent' ? 'success' : targetStatus === 'cancelled' ? 'default' : targetStatus === 'failed' ? 'error' : 'amber',
                },
            ],
            note: 'This subscriber will immediately stop receiving automated email alerts for DoTM card printing.',
            confirmLabel: 'Yes, Delete Subscription',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/notifications?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
                    if (res.ok) {
                        setNotificationLogs((prev) => prev.filter((item) => item.id !== id))
                        setSelectedNotifIds((prev) => prev.filter((x) => x !== id))
                        setRefreshKey((k) => k + 1)
                        showToast(`Deleted notification subscription for ${targetEmail}`)
                    }
                } catch {
                    // Error
                }
            },
        })
    }

    const handleDeleteSelectedNotifications = () => {
        if (!selectedNotifIds.length) return
        const count = selectedNotifIds.length
        const selectedLogs = notificationLogs.filter((l) => selectedNotifIds.includes(l.id))
        const sampleEmails = Array.from(new Set(selectedLogs.map((l) => l.email))).slice(0, 4)
        const emailPreviewText = sampleEmails.length > 0
            ? `${sampleEmails.join(', ')}${selectedLogs.length > sampleEmails.length ? ` (+${selectedLogs.length - sampleEmails.length} more)` : ''}`
            : `${count} subscribers`

        setConfirmDialog({
            title: `Delete ${count} Selected Notification${count > 1 ? 's' : ''}?`,
            badge: `${count} SELECTED`,
            message: `Are you sure you want to permanently delete the ${count} selected notification subscription${count > 1 ? 's' : ''}? This action cannot be undone.`,
            details: [
                { label: 'Selected Count', value: `${count} subscriptions`, highlight: 'error' },
                { label: 'Affected Emails', value: emailPreviewText, highlight: 'blue' },
            ],
            note: 'Selected users will no longer receive automated print notifications.',
            confirmLabel: `Yes, Delete (${count})`,
            onConfirm: async () => {
                try {
                    const idsParam = selectedNotifIds.join(',')
                    const res = await fetch(`/api/admin/notifications?ids=${encodeURIComponent(idsParam)}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        const idSet = new Set(selectedNotifIds)
                        setNotificationLogs((prev) => prev.filter((item) => !idSet.has(item.id)))
                        setSelectedNotifIds([])
                        setNotifSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(`Deleted ${count} selected notification${count > 1 ? 's' : ''}`)
                    }
                } catch {
                    // Error
                }
            },
        })
    }

    const handleDeleteNotificationsByStatus = (status: 'cancelled' | 'sent' | 'failed') => {
        const isCancelled = status === 'cancelled'
        const label = isCancelled ? 'cancelled' : status === 'sent' ? 'delivered' : 'failed'
        const count = isCancelled
            ? (notificationStats?.cancelled ?? 0)
            : status === 'sent'
            ? (notificationStats?.sent ?? 0)
            : (notificationStats?.failed ?? 0)

        // Find matching emails on current loaded page for a transparent preview
        const matchingLogs = notificationLogs.filter((item) => item.status === status)
        const sampleEmails = Array.from(new Set(matchingLogs.map((item) => item.email))).slice(0, 4)
        const emailPreviewText = sampleEmails.length > 0
            ? `${sampleEmails.join(', ')}${matchingLogs.length > sampleEmails.length ? ` (+${matchingLogs.length - sampleEmails.length} more on this page)` : ''}`
            : `All ${count} subscriptions marked as ${label}`

        setConfirmDialog({
            title: `Delete All ${isCancelled ? 'Cancelled' : status.toUpperCase()} Notifications?`,
            badge: `${count.toLocaleString()} ${label.toUpperCase()}`,
            message: `Are you sure you want to permanently delete all ${count.toLocaleString()} ${label} notification entries? Active in-queue subscriptions will remain completely safe.`,
            details: [
                { label: 'Target Category', value: isCancelled ? 'Cancelled Subscriptions' : `${label} notifications`, highlight: isCancelled ? 'default' : 'error' },
                { label: 'Records to Purge', value: `${count.toLocaleString()} subscriptions`, highlight: 'error' },
                { label: 'Active In-Queue Safe', value: `${(notificationStats?.pending ?? 0).toLocaleString()} subscribers safe`, highlight: 'success' },
                ...(sampleEmails.length > 0 ? [{ label: 'Affected Emails (Sample)', value: emailPreviewText, highlight: 'blue' as const }] : []),
            ],
            note: isCancelled
                ? 'These users previously clicked unsubscribe or cancelled their alert request.'
                : 'Delivered or failed log entries will be purged from the archive.',
            confirmLabel: `Yes, Delete ${isCancelled ? 'Cancelled' : label} (${count.toLocaleString()})`,
            requiredPhrase: 'delete all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch(`/api/admin/notifications?status=${status}`, {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(adminPassword),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || `Failed to delete ${label} notifications`)
                }
                setSelectedNotifIds([])
                setNotifSelectMode(false)
                setNotifPage(1)
                setRefreshKey((k) => k + 1)
                showToast(`Deleted all ${label} notifications (${count.toLocaleString()})`)
            },
        })
    }

    const handleDeleteAllNotifications = () => {
        if (!notificationLogs.length && notifTotal === 0) return
        const totalCount = notificationStats?.total ?? notifTotal
        setConfirmDialog({
            title: 'Are you sure you want to delete all notifications?',
            message: `This will permanently delete ALL ${totalCount.toLocaleString()} email notification subscriptions and logs. This action cannot be undone.`,
            confirmLabel: `Yes, Delete All (${totalCount.toLocaleString()})`,
            requiredPhrase: 'delete all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch('/api/admin/notifications?all=true', {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(adminPassword),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to delete all notification logs')
                }
                setNotificationLogs([])
                setSelectedNotifIds([])
                setNotifSelectMode(false)
                setNotifTotal(0)
                setNotifPage(1)
                setRefreshKey((k) => k + 1)
                showToast('All notification logs deleted')
            },
        })
    }

    // 9b. Notification Email Dispatch Handlers (Single, Selected, All Pending)
    const handleSendNotificationEmail = (id: string, email: string, license: string, isResend = false) => {
        const displayLic = maskLicenseNumber(license, privacyMode)
        setConfirmDialog({
            title: isResend ? 'Resend Welcome Email?' : 'Send Welcome Email?',
            message: `${isResend ? 'Resend' : 'Send'} welcome & confirmation email (with 1-click unsubscribe link) to ${email} for license ${displayLic}?`,
            confirmLabel: isResend ? 'Yes, Resend Welcome Email' : 'Yes, Send Welcome Email',
            onConfirm: async () => {
                setSendingNotifId(id)
                try {
                    const res = await fetch('/api/admin/notifications', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'send_single', id }),
                    })
                    const data = await res.json()
                    if (res.ok && data.status === 'success') {
                        showToast(
                            isResend
                                ? `Welcome email resent to ${email}`
                                : `Welcome email sent to ${email}`
                        )
                        const sentAt = data.data?.confirmationSentAt || Date.now()
                        setNotificationLogs((prev) =>
                            prev.map((item) =>
                                item.id === id ? { ...item, confirmation_sent_at: sentAt } : item
                            )
                        )
                        setRefreshKey((k) => k + 1)
                    } else {
                        showToast(data.error || 'Failed to send welcome email', 'error')
                    }
                } catch {
                    showToast('Network error sending email', 'error')
                } finally {
                    setSendingNotifId(null)
                }
            },
        })
    }

    const handleUpdateNotificationEmail = async (
        id: string,
        nextEmail: string,
        resendWelcome: boolean
    ): Promise<boolean> => {
        try {
            const res = await fetch('/api/admin/notifications', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, email: nextEmail, resendWelcome }),
            })
            const data = await res.json()
            if (res.ok && data.status === 'success') {
                const updatedEmail = data.data?.email || nextEmail.trim().toLowerCase()
                const updatedConfAt = data.data?.confirmationSentAt
                setNotificationLogs((prev) =>
                    prev.map((item) =>
                        item.id === id
                            ? {
                                  ...item,
                                  email: updatedEmail,
                                  updated_at: Date.now(),
                                  ...(updatedConfAt ? { confirmation_sent_at: updatedConfAt } : {}),
                              }
                            : item
                    )
                )
                setRefreshKey((k) => k + 1)
                showToast(
                    data.message || `Updated email to ${updatedEmail}`,
                    resendWelcome && data.data?.emailSent === false ? 'error' : 'success'
                )
                return true
            } else {
                showToast(data.error || 'Failed to update subscriber email', 'error')
                return false
            }
        } catch {
            showToast('Network error updating subscriber email', 'error')
            return false
        }
    }

    const handleSendSelectedNotifications = () => {
        if (!selectedNotifIds.length) return
        const count = selectedNotifIds.length
        setConfirmDialog({
            title: `Send Confirmation Email to ${count} Selected?`,
            message: `Send subscription confirmation and unsubscribe link to ${count} selected subscriber${count > 1 ? 's' : ''}?`,
            confirmLabel: `Yes, Send (${count})`,
            onConfirm: async () => {
                setSendingNotifBulk(true)
                try {
                    const res = await fetch('/api/admin/notifications', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'send_bulk', ids: selectedNotifIds }),
                    })
                    const data = await res.json()
                    if (res.ok && data.status === 'success') {
                        showToast(data.message || `Sent emails to ${data.data?.sentCount || count} subscribers`)
                        const selectedSet = new Set(selectedNotifIds)
                        setNotificationLogs((prev) =>
                            prev.map((item) =>
                                selectedSet.has(item.id) ? { ...item, confirmation_sent_at: Date.now() } : item
                            )
                        )
                        setSelectedNotifIds([])
                        setNotifSelectMode(false)
                        setRefreshKey((k) => k + 1)
                    } else {
                        showToast(data.error || 'Failed to send bulk confirmation emails', 'error')
                    }
                } catch {
                    showToast('Network error sending bulk emails', 'error')
                } finally {
                    setSendingNotifBulk(false)
                }
            },
        })
    }

    const handleSendAllPendingNotifications = () => {
        const unnotifiedCount = notificationStats?.pendingUnnotified ?? 0
        if (unnotifiedCount === 0) return
        setConfirmDialog({
            title: `Send Confirmation to ${unnotifiedCount.toLocaleString()} Unnotified Subscribers?`,
            message: `This will dispatch notification status and 1-click unsubscribe links to ${unnotifiedCount.toLocaleString()} pending subscribers who have not received their confirmation email yet. Users who already received their email will be skipped. Proceed?`,
            confirmLabel: `Yes, Send to All (${unnotifiedCount.toLocaleString()})`,
            onConfirm: async () => {
                setSendingNotifBulk(true)
                try {
                    const res = await fetch('/api/admin/notifications', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'send_all_pending', allPending: true }),
                    })
                    const data = await res.json()
                    if (res.ok && data.status === 'success') {
                        showToast(data.message || `Sent confirmation emails to ${data.data?.sentCount || unnotifiedCount} subscribers`)
                        setNotificationLogs((prev) =>
                            prev.map((item) =>
                                item.status === 'pending' ? { ...item, confirmation_sent_at: item.confirmation_sent_at || Date.now() } : item
                            )
                        )
                        setNotificationStats((prev) => (prev ? { ...prev, pendingUnnotified: 0 } : null))
                        setRefreshKey((k) => k + 1)
                    } else {
                        showToast(data.error || 'Failed to send confirmation emails', 'error')
                    }
                } catch {
                    showToast('Network error sending emails', 'error')
                } finally {
                    setSendingNotifBulk(false)
                }
            },
        })
    }

    // Web Push Handlers
    const handleSendPushBroadcast = async (title: string, body: string, url: string, targetLicense?: string) => {
        try {
            const res = await fetch('/api/admin/push', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'broadcast',
                    title,
                    body,
                    url,
                    targetLicense: targetLicense || null,
                }),
            })
            const data = await res.json()
            if (res.ok) {
                showToast(data.message || 'Push broadcast sent successfully', 'success')
                setRefreshKey((k) => k + 1)
                return data
            } else {
                showToast(data.error || 'Failed to dispatch push broadcast', 'error')
                throw new Error(data.error || 'Failed')
            }
        } catch (err: unknown) {
            const error = err as Error
            showToast(error.message || 'Error sending push broadcast', 'error')
            throw error
        }
    }

    const handleSendTestPushToRow = async (row: PushSubscriptionLog) => {
        try {
            const res = await fetch('/api/admin/push', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'send_test',
                    endpoint: row.endpoint,
                    p256dh: row.p256dh,
                    auth: row.auth,
                }),
            })
            const data = await res.json()
            if (res.ok) {
                showToast('Test push notification delivered to device!', 'success')
                return data
            } else {
                showToast(data.error || 'Failed to send test push', 'error')
                throw new Error(data.error || 'Failed')
            }
        } catch {
            showToast('Failed to send test notification', 'error')
        }
    }

    const handleDeletePushRow = async (id: string) => {
        try {
            const res = await fetch(`/api/admin/push?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
            const data = await res.json()
            if (res.ok) {
                showToast('Push subscription deleted', 'success')
                setRefreshKey((k) => k + 1)
                return data
            } else {
                showToast(data.error || 'Failed to delete subscription', 'error')
                throw new Error(data.error || 'Failed')
            }
        } catch {
            showToast('Failed to delete push subscription', 'error')
        }
    }

    const handleCleanExpiredPush = async (status: 'expired' | 'unsubscribed', adminPassword?: string) => {
        try {
            const res = await fetch(`/api/admin/push?status=${status}`, {
                method: 'DELETE',
                headers: buildDestructiveAuthHeaders(adminPassword),
            })
            const data = await res.json()
            if (res.ok) {
                showToast(data.message || `Cleaned up ${status} subscriptions`, 'success')
                setRefreshKey((k) => k + 1)
                return data
            } else {
                showToast(data.error || 'Failed to clean subscriptions', 'error')
                throw new Error(data.error || 'Failed')
            }
        } catch (err: unknown) {
            if (err instanceof Error && err.message !== 'Failed') {
                throw err
            }
            showToast('Failed to clean push subscriptions', 'error')
            throw new Error('Failed to clean push subscriptions')
        }
    }

    const exportPushCsv = () => {
        if (!pushLogs.length) return
        const headers = ['ID', 'Subscribed At (NPT)', 'License Number', 'Device', 'Status', 'Last Notified (NPT)']
        const rows = pushLogs.map((l) => [
            `"${l.id}"`,
            `"${formatNepalDateTime(l.created_at, 'en', true)}"`,
            `"${l.license_number ? maskLicenseNumber(l.license_number, privacyMode) : 'General'}"`,
            `"${(l.user_agent || '').replace(/"/g, '""')}"`,
            l.status,
            l.last_notified_at ? `"${formatNepalDateTime(l.last_notified_at, 'en', true)}"` : '',
        ])
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-push-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast(
            privacyMode
                ? 'Exported push subscriptions CSV (Privacy Masked)'
                : 'Exported push subscriptions CSV (Full Data)',
            'info'
        )
    }

    // 10. Feedback CSV Export (Respects Privacy Mode)
    const exportFeedbackCsv = () => {
        if (!feedbackLogs.length) return
        const headers = ['Tracking ID', 'Received At (NPT)', 'Updated At (NPT)', 'Received At (ISO)', 'Name', 'Email', 'Category', 'Subject', 'Message', 'Admin Notes', 'License Number', 'Status', 'IP']
        const rows = feedbackLogs.map((l) => [
            `"${l.id}"`,
            `"${formatNepalDateTime(l.created_at, 'en', true)}"`,
            `"${l.updated_at ? formatNepalDateTime(l.updated_at, 'en', true) : ''}"`,
            new Date(l.created_at).toISOString(),
            `"${(l.name || '').replace(/"/g, '""')}"`,
            `"${(l.email || '').replace(/"/g, '""')}"`,
            `"${(l.category || '').replace(/"/g, '""')}"`,
            `"${(l.subject || '').replace(/"/g, '""')}"`,
            `"${(l.message || '').replace(/"/g, '""')}"`,
            `"${(l.admin_notes || '').replace(/"/g, '""')}"`,
            `"${l.license_number ? maskLicenseNumber(l.license_number, privacyMode) : ''}"`,
            l.status,
            `"${l.ip ? maskIpAddress(l.ip, privacyMode) : ''}"`,
        ])
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-feedback-logs-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast(
            privacyMode
                ? 'Exported feedback CSV (Privacy Masked)'
                : 'Exported feedback CSV (Full Data)',
            'info'
        )
    }

    // 10b. Testimonials CSV Export
    const exportTestimonialsCsv = () => {
        if (!testimonialLogs.length) return
        const headers = ['ID', 'Submitted At (NPT)', 'Submitted At (ISO)', 'Name', 'Location', 'Rating', 'Message', 'Email', 'Status', 'Featured', 'IP']
        const rows = testimonialLogs.map((l) => [
            `"${l.id}"`,
            `"${formatNepalDateTime(l.created_at, 'en', true)}"`,
            new Date(l.created_at).toISOString(),
            `"${(l.name || '').replace(/"/g, '""')}"`,
            `"${(l.role || '').replace(/"/g, '""')}"`,
            l.rating,
            `"${(l.message || '').replace(/"/g, '""')}"`,
            `"${(l.email || '').replace(/"/g, '""')}"`,
            l.status,
            l.is_featured ? 'Yes' : 'No',
            `"${l.ip ? maskIpAddress(l.ip, privacyMode) : ''}"`,
        ])
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-testimonials-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast(
            privacyMode
                ? 'Exported testimonials CSV (Privacy Masked)'
                : 'Exported testimonials CSV (Full Data)',
            'info'
        )
    }

    // 11. Toggle, Set & Bulk Update Feedback Status
    const handleSetFeedbackStatus = async (id: string, nextStatus: FeedbackStatus) => {
        try {
            const res = await fetch('/api/admin/feedback', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: nextStatus }),
            })
            if (res.ok) {
                setFeedbackLogs((prev) =>
                    prev.map((item) =>
                        item.id === id ? { ...item, status: nextStatus, updated_at: Date.now() } : item
                    )
                )
                if (selectedFeedbackMessage && selectedFeedbackMessage.id === id) {
                    setSelectedFeedbackMessage({
                        ...selectedFeedbackMessage,
                        status: nextStatus,
                        updated_at: Date.now(),
                    })
                }
                setRefreshKey((k) => k + 1)
                const label = nextStatus === 'in_progress' ? 'In Progress' : nextStatus
                showToast(`Status updated to ${label}`)
            }
        } catch {
            showToast('Failed to update status.', 'error')
        }
    }

    const handleToggleFeedbackStatus = async (id: string, currentStatus: FeedbackStatus) => {
        const nextStatus: FeedbackStatus = currentStatus === 'resolved' ? 'new' : 'resolved'
        await handleSetFeedbackStatus(id, nextStatus)
    }

    const handleSaveFeedbackReply = async (params: {
        id: string
        status: FeedbackStatus
        adminNotes: string
        sendEmail: boolean
    }): Promise<boolean> => {
        try {
            const res = await fetch('/api/admin/feedback', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params),
            })
            const data = await res.json()
            if (res.ok && data.status === 'success') {
                setFeedbackLogs((prev) =>
                    prev.map((item) =>
                        item.id === params.id
                            ? {
                                  ...item,
                                  status: params.status,
                                  admin_notes: params.adminNotes,
                                  last_reply_sender: params.adminNotes.trim()
                                      ? 'admin'
                                      : item.last_reply_sender,
                                  updated_at: Date.now(),
                              }
                            : item
                    )
                )
                if (selectedFeedbackMessage && selectedFeedbackMessage.id === params.id) {
                    setSelectedFeedbackMessage({
                        ...selectedFeedbackMessage,
                        status: params.status,
                        admin_notes: params.adminNotes,
                        last_reply_sender: params.adminNotes.trim()
                            ? 'admin'
                            : selectedFeedbackMessage.last_reply_sender,
                        updated_at: Date.now(),
                    })
                }
                setRefreshKey((k) => k + 1)
                showToast(data.message || 'Feedback updated successfully!')
                return true
            } else {
                showToast(data.error || 'Failed to update feedback.', 'error')
                return false
            }
        } catch {
            showToast('Network error while updating feedback.', 'error')
            return false
        }
    }

    const handleBulkFeedbackStatus = async (nextStatus: FeedbackStatus) => {
        if (!selectedFeedbackIds.length) return
        const count = selectedFeedbackIds.length
        try {
            const res = await fetch('/api/admin/feedback', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: selectedFeedbackIds, status: nextStatus }),
            })
            if (res.ok) {
                const idSet = new Set(selectedFeedbackIds)
                setFeedbackLogs((prev) =>
                    prev.map((item) => (idSet.has(item.id) ? { ...item, status: nextStatus } : item))
                )
                setSelectedFeedbackIds([])
                setFeedbackSelectMode(false)
                setRefreshKey((k) => k + 1)
                showToast(`Marked ${count} feedback entr${count > 1 ? 'ies' : 'y'} as ${nextStatus}`)
            }
        } catch {
            // Error
        }
    }

    const handleSendTrackingEmail = async (id: string): Promise<boolean> => {
        try {
            const res = await fetch('/api/admin/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'send_tracking', id }),
            })
            const data = await res.json()
            if (res.ok && data.status === 'success') {
                showToast(data.message || 'Tracking reference emailed to user!')
                return true
            } else {
                showToast(data.error || 'Failed to send tracking email.', 'error')
                return false
            }
        } catch {
            showToast('Network error while sending tracking email.', 'error')
            return false
        }
    }

    // 12. Delete Feedback Handlers (Single, Selected, Resolved, All)
    const handleDeleteFeedback = (id: string, subject: string) => {
        setConfirmDialog({
            title: 'Are you sure?',
            message: `Are you sure you want to delete feedback entry: "${subject}"? This action cannot be undone.`,
            confirmLabel: 'Yes, Delete Feedback',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/feedback?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
                    if (res.ok) {
                        setFeedbackLogs((prev) => prev.filter((item) => item.id !== id))
                        setSelectedFeedbackIds((prev) => prev.filter((x) => x !== id))
                        if (selectedFeedbackMessage && selectedFeedbackMessage.id === id) {
                            setSelectedFeedbackMessage(null)
                        }
                        setRefreshKey((k) => k + 1)
                        showToast('Feedback entry deleted')
                    }
                } catch {
                    // Error
                }
            },
        })
    }

    const handleDeleteSelectedFeedback = () => {
        if (!selectedFeedbackIds.length) return
        const count = selectedFeedbackIds.length
        setConfirmDialog({
            title: `Delete ${count} selected feedback entr${count > 1 ? 'ies' : 'y'}?`,
            message: `Are you sure you want to permanently delete the ${count} selected feedback entr${count > 1 ? 'ies' : 'y'}? This action cannot be undone.`,
            confirmLabel: `Yes, Delete (${count})`,
            onConfirm: async () => {
                try {
                    const idsParam = selectedFeedbackIds.join(',')
                    const res = await fetch(`/api/admin/feedback?ids=${encodeURIComponent(idsParam)}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        const idSet = new Set(selectedFeedbackIds)
                        setFeedbackLogs((prev) => prev.filter((item) => !idSet.has(item.id)))
                        setSelectedFeedbackIds([])
                        setFeedbackSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(`Deleted ${count} selected feedback entr${count > 1 ? 'ies' : 'y'}`)
                    }
                } catch {
                    // Error
                }
            },
        })
    }

    const handleDeleteResolvedFeedback = () => {
        setConfirmDialog({
            title: 'Delete all resolved feedback?',
            message: 'Are you sure you want to permanently delete all resolved feedback inquiries? Unread/new inquiries will be kept.',
            confirmLabel: 'Yes, Delete Resolved',
            requiredPhrase: 'delete all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch('/api/admin/feedback?status=resolved', {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(adminPassword),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to delete resolved feedback')
                }
                setSelectedFeedbackIds([])
                setFeedbackPage(1)
                setRefreshKey((k) => k + 1)
                showToast('Deleted all resolved feedback')
            },
        })
    }

    const handleDeleteAllFeedback = () => {
        if (!feedbackLogs.length && feedbackTotal === 0) return
        const totalCount = feedbackStats?.total ?? feedbackTotal
        setConfirmDialog({
            title: 'Are you sure you want to delete all feedback?',
            message: `This will permanently delete ALL ${totalCount.toLocaleString()} user feedback inquiries. This action cannot be undone.`,
            confirmLabel: `Yes, Delete All (${totalCount.toLocaleString()})`,
            requiredPhrase: 'delete all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch('/api/admin/feedback?all=true', {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(adminPassword),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to delete all feedback inquiries')
                }
                setFeedbackLogs([])
                setSelectedFeedbackIds([])
                setFeedbackTotal(0)
                setFeedbackPage(1)
                setRefreshKey((k) => k + 1)
                showToast('All feedback inquiries deleted')
            },
        })
    }

    // 13. Testimonials Moderation Handlers
    const handleUpdateTestimonialStatus = async (
        id: string,
        status: 'pending' | 'approved' | 'rejected',
        options?: { is_featured?: boolean; adminNotes?: string }
    ) => {
        try {
            const res = await fetch('/api/admin/testimonials', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status, is_featured: options?.is_featured, adminNotes: options?.adminNotes }),
            })
            if (res.ok) {
                setTestimonialLogs((prev) =>
                    prev.map((item) =>
                        item.id === id
                            ? {
                                  ...item,
                                  status,
                                  is_featured: typeof options?.is_featured === 'boolean' ? options.is_featured : item.is_featured,
                              }
                            : item
                    )
                )
                setRefreshKey((k) => k + 1)
                showToast(`Testimonial marked as ${status}`)
            } else {
                showToast('Failed to update testimonial status', 'error')
            }
        } catch {
            showToast('Network error while updating testimonial', 'error')
        }
    }

    const handleBulkTestimonialStatus = async (status: 'pending' | 'approved' | 'rejected') => {
        if (!selectedTestimonialIds.length) return
        const count = selectedTestimonialIds.length
        try {
            const res = await fetch('/api/admin/testimonials', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: selectedTestimonialIds, status }),
            })
            if (res.ok) {
                const idSet = new Set(selectedTestimonialIds)
                setTestimonialLogs((prev) =>
                    prev.map((item) => (idSet.has(item.id) ? { ...item, status } : item))
                )
                setSelectedTestimonialIds([])
                setRefreshKey((k) => k + 1)
                showToast(`${count} testimonials marked as ${status}`)
            } else {
                showToast('Failed to bulk update testimonials', 'error')
            }
        } catch {
            showToast('Network error while bulk updating', 'error')
        }
    }

    const handleToggleFeatured = async (id: string, currentFeatured: boolean) => {
        const next = !currentFeatured
        try {
            const res = await fetch('/api/admin/testimonials', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, is_featured: next }),
            })
            if (res.ok) {
                setTestimonialLogs((prev) =>
                    prev.map((item) => (item.id === id ? { ...item, is_featured: next } : item))
                )
                showToast(next ? 'Testimonial marked as Featured ⭐' : 'Featured status removed')
            }
        } catch {
            showToast('Failed to toggle featured status', 'error')
        }
    }

    const handleDeleteTestimonial = (id: string, name: string) => {
        setConfirmDialog({
            title: 'Delete testimonial?',
            message: `Are you sure you want to delete feedback from "${name}"? This action cannot be undone.`,
            confirmLabel: 'Yes, Delete',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
                    if (res.ok) {
                        setTestimonialLogs((prev) => prev.filter((item) => item.id !== id))
                        setSelectedTestimonialIds((prev) => prev.filter((x) => x !== id))
                        setRefreshKey((k) => k + 1)
                        showToast('Testimonial deleted')
                    }
                } catch {
                    showToast('Failed to delete testimonial', 'error')
                }
            },
        })
    }

    const handleDeleteSelectedTestimonials = () => {
        if (!selectedTestimonialIds.length) return
        const count = selectedTestimonialIds.length
        setConfirmDialog({
            title: `Delete ${count} selected testimonials?`,
            message: `Are you sure you want to permanently delete ${count} selected testimonials? This action cannot be undone.`,
            confirmLabel: `Yes, Delete (${count})`,
            onConfirm: async () => {
                try {
                    const idsParam = selectedTestimonialIds.join(',')
                    const res = await fetch(`/api/admin/testimonials?ids=${encodeURIComponent(idsParam)}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        const idSet = new Set(selectedTestimonialIds)
                        setTestimonialLogs((prev) => prev.filter((item) => !idSet.has(item.id)))
                        setSelectedTestimonialIds([])
                        setTestimonialSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(`Deleted ${count} testimonials`)
                    }
                } catch {
                    showToast('Failed to delete selected testimonials', 'error')
                }
            },
        })
    }

    const handleDeleteRejectedTestimonials = () => {
        setConfirmDialog({
            title: 'Delete all rejected testimonials?',
            message: 'Are you sure you want to permanently delete all rejected testimonials? Approved and pending ones will remain safe.',
            confirmLabel: 'Yes, Delete Rejected',
            requiredPhrase: 'delete all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch('/api/admin/testimonials?status=rejected', {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(adminPassword),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to delete rejected testimonials')
                }
                setSelectedTestimonialIds([])
                setTestimonialPage(1)
                setRefreshKey((k) => k + 1)
                showToast('Deleted all rejected testimonials')
            },
        })
    }

    const handleDeleteAllTestimonials = () => {
        if (!testimonialLogs.length && testimonialTotal === 0) return
        const totalCount = testimonialStats?.total ?? testimonialTotal
        setConfirmDialog({
            title: 'Are you sure you want to delete all testimonials?',
            message: `This will permanently delete ALL ${totalCount.toLocaleString()} testimonials. This action cannot be undone.`,
            confirmLabel: `Yes, Delete All (${totalCount.toLocaleString()})`,
            requiredPhrase: 'delete all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch('/api/admin/testimonials?all=true', {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(adminPassword),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to delete all testimonials')
                }
                setTestimonialLogs([])
                setSelectedTestimonialIds([])
                setTestimonialTotal(0)
                setTestimonialPage(1)
                setRefreshKey((k) => k + 1)
                showToast('All testimonials deleted')
            },
        })
    }

    // 14. Developer Accounts & API Keys Handlers
    const exportDevelopersCsv = () => {
        if (!developers.length) return
        const headers = [
            'Developer ID',
            'GitHub Username',
            'Display Name',
            'Email',
            'Registered At (NPT)',
            'Registered At (ISO)',
            'Key ID',
            'Key Name',
            'Key Prefix',
            'Key Status',
            'Key Rate Limit/min',
            'Key Queries Total',
            'Key Last Used (NPT)',
            'Key Last Used (ISO)',
        ]
        const rows: string[][] = []
        developers.forEach((dev) => {
            if (dev.keys && dev.keys.length > 0) {
                dev.keys.forEach((key) => {
                    rows.push([
                        `"${dev.id}"`,
                        `"${dev.username}"`,
                        `"${dev.name || ''}"`,
                        `"${dev.email || ''}"`,
                        `"${formatNepalDateTime(dev.created_at, 'en', true)}"`,
                        new Date(dev.created_at).toISOString(),
                        `"${key.id}"`,
                        `"${key.name}"`,
                        `"${key.key_prefix}..."`,
                        key.is_active ? 'active' : 'suspended',
                        String(key.rate_limit_per_minute),
                        String(key.total_requests || 0),
                        key.last_used_at ? `"${formatNepalDateTime(key.last_used_at, 'en', true)}"` : '',
                        key.last_used_at ? new Date(key.last_used_at).toISOString() : '',
                    ])
                })
            } else {
                rows.push([
                    `"${dev.id}"`,
                    `"${dev.username}"`,
                    `"${dev.name || ''}"`,
                    `"${dev.email || ''}"`,
                    `"${formatNepalDateTime(dev.created_at, 'en', true)}"`,
                    new Date(dev.created_at).toISOString(),
                    '',
                    '',
                    '',
                    '',
                    '',
                    '0',
                    '',
                    '',
                ])
            }
        })
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-developers-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast('Exported developers & API keys CSV', 'info')
    }

    const handleToggleDeveloperKeyActive = async (keyId: string, currentActive: boolean) => {
        const next = !currentActive
        try {
            const res = await fetch('/api/admin/developers', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ keyId, isActive: next }),
            })
            if (res.ok) {
                setDevelopers((prev) =>
                    prev.map((dev) => ({
                        ...dev,
                        keys: dev.keys.map((k) => (k.id === keyId ? { ...k, is_active: next ? 1 : 0 } : k)),
                    }))
                )
                setRefreshKey((k) => k + 1)
                showToast(next ? 'API Key re-activated' : 'API Key suspended', 'info')
            } else {
                const err = await res.json()
                showToast(err.error || 'Failed to update key status', 'error')
            }
        } catch {
            showToast('Network error while updating key status', 'error')
        }
    }

    const handleUpdateDeveloperRateLimit = async (keyId: string, rateLimit: number) => {
        try {
            const res = await fetch('/api/admin/developers', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ keyId, rateLimitPerMinute: rateLimit }),
            })
            if (res.ok) {
                setDevelopers((prev) =>
                    prev.map((dev) => ({
                        ...dev,
                        keys: dev.keys.map((k) =>
                            k.id === keyId ? { ...k, rate_limit_per_minute: rateLimit } : k
                        ),
                    }))
                )
                showToast(`Rate limit updated to ${rateLimit} req/min`, 'success')
            } else {
                const err = await res.json()
                showToast(err.error || 'Failed to update rate limit', 'error')
            }
        } catch {
            showToast('Network error while updating rate limit', 'error')
        }
    }

    const handleDeleteDeveloperKey = (keyId: string, keyName: string) => {
        setConfirmDialog({
            title: `Revoke API key "${keyName}"?`,
            message: `Are you sure you want to permanently revoke this key? Any application or script using this key will immediately be denied access.`,
            confirmLabel: 'Yes, Revoke Key',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/developers?keyId=${encodeURIComponent(keyId)}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        setDevelopers((prev) =>
                            prev.map((dev) => ({
                                ...dev,
                                keys: dev.keys.filter((k) => k.id !== keyId),
                            }))
                        )
                        setRefreshKey((k) => k + 1)
                        showToast('API key permanently revoked')
                    } else {
                        const err = await res.json()
                        showToast(err.error || 'Failed to revoke key', 'error')
                    }
                } catch {
                    showToast('Network error while revoking key', 'error')
                }
            },
        })
    }

    // 14b. Citizen Users Handlers
    const exportUsersCsv = () => {
        if (!users.length) return
        const headers = [
            'User ID',
            'Email',
            'Display Name',
            'Auth Method',
            'Saved Licenses Count',
            'Feedback Messages Count',
            'Joined Date (NPT)',
            'Joined Date (ISO)',
            'Last Active (NPT)',
            'Last Active (ISO)',
        ]
        const rows = users.map((u) => [
            `"${u.id}"`,
            `"${u.email}"`,
            `"${u.name || ''}"`,
            u.has_password ? 'Password + OTP' : 'OTP Only',
            String(u.saved_licenses_count),
            String(u.feedbacks_count),
            `"${formatNepalDateTime(u.created_at, 'en', true)}"`,
            new Date(u.created_at).toISOString(),
            u.last_login_at ? `"${formatNepalDateTime(u.last_login_at, 'en', true)}"` : '',
            u.last_login_at ? new Date(u.last_login_at).toISOString() : '',
        ])
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-citizen-users-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast('Exported citizen users to CSV', 'info')
    }

    const handleDeleteUser = (userId: string, email: string) => {
        setConfirmDialog({
            title: 'Delete Citizen Account',
            message: `Are you sure you want to permanently delete the user account for "${email}"? This will delete all their saved family licenses and OTP tokens.`,
            confirmLabel: 'Delete User Account',
            badge: 'DANGER',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(userId)}`, {
                        method: 'DELETE',
                    })
                    if (res.ok) {
                        setUsers((prev) => prev.filter((u) => u.id !== userId))
                        setUserTotal((t) => Math.max(0, t - 1))
                        setRefreshKey((k) => k + 1)
                        showToast('Citizen user account deleted successfully', 'success')
                    } else {
                        const err = await res.json()
                        showToast(err.error || 'Failed to delete user', 'error')
                    }
                } catch {
                    showToast('Network error while deleting user', 'error')
                }
            },
        })
    }

    const handleDeleteSelectedUsers = (ids: string[]) => {
        if (!ids.length) return
        setConfirmDialog({
            title: `Delete ${ids.length} Citizen Account(s)`,
            message: `Are you sure you want to permanently delete ${ids.length} selected user account(s)? This will delete all their saved family licenses and OTP records.`,
            confirmLabel: `Delete ${ids.length} Accounts`,
            badge: 'DANGER',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/users?ids=${encodeURIComponent(ids.join(','))}`, {
                        method: 'DELETE',
                    })
                    const data = await res.json()
                    if (res.ok && data.status === 'success') {
                        setSelectedUserIds([])
                        setUserSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(data.message || `Deleted ${ids.length} citizen account(s)`, 'success')
                    } else {
                        showToast(data.error || 'Failed to delete selected users', 'error')
                    }
                } catch {
                    showToast('Network error while deleting selected users', 'error')
                }
            },
        })
    }

    const handleBanUser = async (userId: string, isBanned: boolean, reason?: string): Promise<boolean> => {
        try {
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId,
                    action: isBanned ? 'ban' : 'unban',
                    reason: reason || undefined,
                }),
            })
            const data = await res.json()
            if (res.ok && data?.status === 'success') {
                setUsers((prev) =>
                    prev.map((u) =>
                        u.id === userId
                            ? {
                                  ...u,
                                  is_banned: isBanned,
                                  ban_reason: isBanned ? (reason || 'Your account has been suspended by an administrator.') : null,
                                  banned_at: isBanned ? Date.now() : null,
                              }
                            : u
                    )
                )
                setRefreshKey((k) => k + 1)
                showToast(data.message || (isBanned ? 'User banned successfully' : 'User reinstated successfully'), 'success')
                return true
            } else {
                showToast(data?.error || 'Failed to update user status', 'error')
                return false
            }
        } catch {
            showToast('Network error while updating user status', 'error')
            return false
        }
    }

    // 15. OCR & AI Vision Handlers
    const exportOcrCsv = () => {
        if (!ocrLogs.length) return
        const headers = [
            'ID',
            'Date (NPT)',
            'Date (ISO)',
            'Detected License',
            'Status',
            'Confidence',
            'Latency (ms)',
            'Model Used',
            'Source',
            'IP Address',
            'Error Message',
        ]
        const rows = ocrLogs.map((l) => [
            l.id,
            `"${formatNepalDateTime(l.created_at, 'en', true)}"`,
            new Date(l.created_at).toISOString(),
            `"${l.license_number ? maskLicenseNumber(l.license_number, privacyMode) : 'N/A'}"`,
            l.status,
            l.confidence || '',
            l.latency_ms,
            `"${l.model_used || ''}"`,
            `"${l.detected_source || ''}"`,
            maskIpAddress(l.ip, privacyMode),
            `"${(l.error_message || '').replace(/"/g, '""')}"`,
        ])
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nepal-license-ocr-logs-${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
        showToast(
            privacyMode
                ? 'Exported OCR logs CSV (Privacy Masked)'
                : 'Exported OCR logs CSV (Full Data)',
            'info'
        )
    }

    const handleSaveOcrConfig = async (params: { apiKey?: string; secondaryApiKey?: string; model?: string; enabled?: boolean }) => {
        try {
            const res = await fetch('/api/admin/ocr', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'update_config',
                    ...params,
                }),
            })
            const json = await res.json()
            const payload = json.data || json
            if (res.ok && json.status === 'success') {
                if (payload.config) {
                    setOcrConfig(payload.config)
                }
                setRefreshKey((k) => k + 1)
                showToast('OCR configuration saved successfully')
            } else {
                showToast(json.error || json.message || 'Failed to save OCR configuration', 'error')
            }
        } catch {
            showToast('Network error while saving OCR config', 'error')
        }
    }

    const handleTestOcrKey = async (keyToTest?: string, modelToTest?: string) => {
        try {
            const res = await fetch('/api/admin/ocr', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'test_key',
                    apiKey: keyToTest,
                    model: modelToTest,
                }),
            })
            const json = await res.json()
            if (res.ok && (json.status === 'success' || json.success)) {
                return json.data || json
            }
            return {
                success: false,
                latencyMs: 0,
                error: json.error || json.message || 'Connection test failed',
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Network error testing API key'
            return {
                success: false,
                latencyMs: 0,
                error: message,
            }
        }
    }

    const handleDeleteSingleOcrLog = (log: AdminOcrLog) => {
        const displayLic = log.license_number ? maskLicenseNumber(log.license_number, privacyMode) : 'None Detected'
        const statusLabel =
            log.status === 'success'
                ? 'Extracted (Success)'
                : log.status === 'not_found'
                ? 'No DL Found'
                : log.status === 'timeout'
                ? 'Timeout'
                : 'Processing Error'
        const badgeLabel =
            log.status === 'success' ? 'EXTRACTED' : log.status === 'not_found' ? 'NO DL' : log.status.toUpperCase()

        setConfirmDialog({
            title: 'Delete OCR Scan Log?',
            badge: badgeLabel,
            message: 'Are you sure you want to permanently delete this OCR scan record? This action cannot be undone.',
            details: [
                { label: 'Detected License', value: displayLic, highlight: log.license_number ? 'blue' : 'default' },
                {
                    label: 'Scan Status',
                    value: statusLabel,
                    highlight: log.status === 'success' ? 'success' : log.status === 'not_found' ? 'amber' : 'error',
                },
                { label: 'Model Engine', value: log.model_used || 'gemini-3.5-flash-lite', highlight: 'default' },
                { label: 'Latency', value: `${log.latency_ms} ms`, highlight: 'default' },
                { label: 'Client IP', value: maskIpAddress(log.ip, privacyMode), highlight: 'default' },
                { label: 'Scan Time (NPT)', value: formatNepalDateTime(log.created_at), highlight: 'default' },
            ],
            note: 'This scan event will be permanently removed from telemetry and reporting.',
            confirmLabel: 'Yes, Delete Scan Log',
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/admin/ocr?id=${log.id}`, { method: 'DELETE' })
                    if (res.ok) {
                        setOcrLogs((prev) => prev.filter((item) => item.id !== log.id))
                        setSelectedOcrIds((prev) => prev.filter((id) => id !== log.id))
                        setOcrTotal((t) => Math.max(0, t - 1))
                        setRefreshKey((k) => k + 1)
                        showToast('OCR scan log deleted')
                    } else {
                        showToast('Failed to delete OCR log', 'error')
                    }
                } catch {
                    showToast('Network error while deleting OCR log', 'error')
                }
            },
        })
    }

    const handleClearOcrByStatus = (status: 'not_found' | 'errors' | 'success') => {
        const isNotFound = status === 'not_found'
        const isSuccess = status === 'success'
        const count = isNotFound
            ? (ocrStats?.notFoundCount ?? 0)
            : isSuccess
            ? (ocrStats?.successCount ?? 0)
            : ((ocrStats?.errorCount ?? 0) + (ocrStats?.timeoutCount ?? 0))
        const label = isNotFound ? 'No DL Found' : isSuccess ? 'Extracted' : 'Error & Timeout'

        setConfirmDialog({
            title: `Clear All ${label} Scans?`,
            badge: `${count.toLocaleString()} ${isNotFound ? 'NO DL' : isSuccess ? 'EXTRACTED' : 'ERRORS'}`,
            message: isSuccess
                ? `Are you sure you want to permanently delete all ${count.toLocaleString()} extracted scan logs? This action cannot be undone.`
                : `Are you sure you want to permanently delete all ${count.toLocaleString()} ${label.toLowerCase()} scan logs? Successful license recognition scans will remain safe.`,
            details: [
                {
                    label: 'Target Category',
                    value: isNotFound ? 'No DL Found (Unrecognized)' : isSuccess ? 'Extracted (Success)' : 'Errors & Timeouts',
                    highlight: isNotFound ? 'amber' : isSuccess ? 'success' : 'error',
                },
                { label: 'Records to Purge', value: `${count.toLocaleString()} scan logs`, highlight: 'error' },
                ...(!isSuccess
                    ? [{ label: 'Extracted Scans Safe', value: `${(ocrStats?.successCount ?? 0).toLocaleString()} successful kept safe`, highlight: 'success' as const }]
                    : []),
            ],
            note: isNotFound
                ? 'Only images where Gemini did not detect a valid Nepal driver license will be erased.'
                : isSuccess
                ? 'All successfully extracted OCR scan records will be permanently removed from telemetry.'
                : 'Failed and timed-out API calls will be removed from logs.',
            confirmLabel: `Yes, Clear ${label} (${count.toLocaleString()})`,
            ...(isSuccess ? { requiredPhrase: 'clear all', requirePassword: true } : {}),
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch(`/api/admin/ocr?status=${status}`, {
                    method: 'DELETE',
                    headers: isSuccess ? buildDestructiveAuthHeaders(adminPassword) : undefined,
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || `Failed to clear ${label} logs`)
                }
                setSelectedOcrIds([])
                setOcrSelectMode(false)
                setOcrPage(1)
                setRefreshKey((k) => k + 1)
                showToast(`Cleared ${count.toLocaleString()} ${label} scan logs`)
            },
        })
    }

    const handleDeleteOcrLogs = async (ids: number[]) => {
        if (!ids.length) return
        const count = ids.length
        const selectedLogs = ocrLogs.filter((l) => ids.includes(l.id))
        const sampleLicenses = selectedLogs
            .map((l) => (l.license_number ? maskLicenseNumber(l.license_number, privacyMode) : 'No DL'))
            .slice(0, 3)

        setConfirmDialog({
            title: `Delete ${count} selected OCR log${count > 1 ? 's' : ''}?`,
            badge: `${count} SELECTED`,
            message: `Are you sure you want to permanently delete ${count} scan log record${count > 1 ? 's' : ''}? This action cannot be undone.`,
            details: [
                { label: 'Records to Purge', value: `${count} scan logs`, highlight: 'error' },
                { label: 'Sample Entries', value: sampleLicenses.join(', ') + (count > 3 ? ` (+${count - 3} more)` : ''), highlight: 'blue' },
            ],
            confirmLabel: `Yes, Delete (${count})`,
            onConfirm: async () => {
                try {
                    const res = await fetch('/api/admin/ocr', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            action: 'delete_logs',
                            ids,
                        }),
                    })
                    if (res.ok) {
                        const idSet = new Set(ids)
                        setOcrLogs((prev) => prev.filter((item) => !idSet.has(item.id)))
                        setSelectedOcrIds([])
                        setOcrSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(`Deleted ${ids.length} OCR scan log${ids.length > 1 ? 's' : ''}`)
                    } else {
                        showToast('Failed to delete OCR logs', 'error')
                    }
                } catch {
                    showToast('Network error while deleting OCR logs', 'error')
                }
            },
        })
    }

    const handleClearAllOcrLogs = async () => {
        if (!ocrLogs.length && ocrTotal === 0) return
        setConfirmDialog({
            title: 'Clear all OCR scan logs?',
            badge: `${ocrTotal.toLocaleString()} LOGS`,
            message: `This will permanently delete all ${ocrTotal.toLocaleString()} OCR scan logs from the database. Analytics stats will be reset.`,
            details: [
                { label: 'Total Records', value: `${ocrTotal.toLocaleString()} logs`, highlight: 'error' },
                { label: 'Scope', value: 'Entire ocr_logs table', highlight: 'default' },
            ],
            note: 'All historical recognition rates, latency telemetry, and image scan records will be cleared.',
            confirmLabel: 'Yes, Clear All Logs',
            requiredPhrase: 'clear all',
            requirePassword: true,
            onConfirm: async (adminPassword?: string) => {
                const res = await fetch('/api/admin/ocr', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...buildDestructiveAuthHeaders(adminPassword),
                    },
                    body: JSON.stringify({
                        action: 'clear_logs',
                        adminPassword,
                    }),
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to clear all OCR logs')
                }
                setOcrLogs([])
                setSelectedOcrIds([])
                setOcrTotal(0)
                setRefreshKey((k) => k + 1)
                showToast('All OCR scan logs cleared')
            },
        })
    }

    // Updates Management Handlers
    const handleToggleUpdateDate = async (item: AdminUpdateEntry, hidden: boolean) => {
        try {
            const res = await fetch('/api/admin/updates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'toggle',
                    id: item.id,
                    dateStr: item.dateStr,
                    hidden,
                }),
            })
            const result = await res.json()
            if (!res.ok || result.status !== 'success') {
                throw new Error(result.error || 'Failed to toggle update date visibility')
            }
            if (result.data) {
                setUpdatesLogs(result.data.updates || [])
                setUpdatesStats(result.data.stats || null)
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err)
            showToast(`Error: ${msg}`, 'error')
            throw err
        }
    }

    const handleSaveUpdate = async (entry: Partial<AdminUpdateEntry>) => {
        try {
            const res = await fetch('/api/admin/updates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save',
                    entry,
                }),
            })
            const result = await res.json()
            if (!res.ok || result.status !== 'success') {
                throw new Error(result.error || 'Failed to save update record')
            }
            if (result.data) {
                setUpdatesLogs(result.data.updates || [])
                setUpdatesStats(result.data.stats || null)
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err)
            showToast(`Error: ${msg}`, 'error')
            throw err
        }
    }

    const handleDeleteUpdate = async (item: AdminUpdateEntry) => {
        try {
            const res = await fetch('/api/admin/updates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'delete',
                    id: item.id,
                    dateStr: item.dateStr,
                }),
            })
            const result = await res.json()
            if (!res.ok || result.status !== 'success') {
                throw new Error(result.error || 'Failed to delete update record')
            }
            if (result.data) {
                setUpdatesLogs(result.data.updates || [])
                setUpdatesStats(result.data.stats || null)
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err)
            showToast(`Error: ${msg}`, 'error')
            throw err
        }
    }

    const handleResetUpdates = async () => {
        try {
            const res = await fetch('/api/admin/updates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'reset' }),
            })
            const result = await res.json()
            if (!res.ok || result.status !== 'success') {
                throw new Error(result.error || 'Failed to reset updates')
            }
            if (result.data) {
                setUpdatesLogs(result.data.updates || [])
                setUpdatesStats(result.data.stats || null)
            }
            showToast('Timeline updates reset to default baseline', 'success')
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err)
            showToast(`Error: ${msg}`, 'error')
            throw err
        }
    }

    // ----------------------------------------------------
    // Loading Screen
    // ----------------------------------------------------
    if (authLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] p-4 text-[var(--text-secondary)]">
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-6 py-4 shadow-sm">
                    <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                    <span className="text-sm font-medium">Checking credentials...</span>
                </div>
            </div>
        )
    }

    // ----------------------------------------------------
    // Login Screen
    // ----------------------------------------------------
    if (!isAuthenticated) {
        return (
            <AdminLogin
                inactivityNotice={inactivityNotice}
                setInactivityNotice={setInactivityNotice}
                isConfigured={isConfigured}
                passkeysSupported={passkeysSupported}
                passkeyCount={passkeyCount}
                passkeyLoading={passkeyLoading}
                loginSubmitting={loginSubmitting}
                handlePasskeyLogin={handlePasskeyLogin}
                handleLogin={handleLogin}
                passwordInput={passwordInput}
                setPasswordInput={setPasswordInput}
                loginError={loginError}
                setLoginError={setLoginError}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
            />
        )
    }

    // ----------------------------------------------------
    // Authenticated Admin Dashboard
    // ----------------------------------------------------
    return (
        <div className="relative min-h-screen bg-[var(--bg-primary)] pb-16 text-[var(--text-primary)] overflow-x-hidden">
            {/* Ambient spatial lighting orbs */}
            <div
                className="pointer-events-none absolute -top-40 left-1/3 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-gradient-to-br from-[var(--nepal-blue)]/10 via-[var(--nepal-red)]/5 to-transparent blur-3xl opacity-75"
                aria-hidden="true"
            />
            <div
                className="pointer-events-none absolute top-[400px] right-0 h-[450px] w-[450px] rounded-full bg-[var(--nepal-blue)]/8 blur-3xl"
                aria-hidden="true"
            />

            {/* Top Navigation Bar */}
            <AdminNavbar
                privacyMode={privacyMode}
                setPrivacyMode={setPrivacyMode}
                systemModeConfig={systemModeConfig}
                onOpenSystemModeModal={() => setSystemModeModalOpen(true)}
                autoRefresh={autoRefresh}
                setAutoRefresh={setAutoRefresh}
                dataLoading={dataLoading}
                handleManualRefresh={handleManualRefresh}
                activeTab={activeTab}
                onOpenExportModal={() => openExportModal(activeTab === 'email_templates' ? 'notifications' : activeTab)}
                exportCsv={exportCsv}
                exportNotificationCsv={exportNotificationCsv}
                exportPushCsv={exportPushCsv}
                exportFeedbackCsv={exportFeedbackCsv}
                exportTestimonialsCsv={exportTestimonialsCsv}
                exportDevelopersCsv={exportDevelopersCsv}
                exportUsersCsv={exportUsersCsv}
                exportOcrCsv={exportOcrCsv}
                hasLogs={logs.length > 0}
                hasNotificationLogs={notificationLogs.length > 0}
                hasPushLogs={pushLogs.length > 0}
                hasFeedbackLogs={feedbackLogs.length > 0}
                hasTestimonialLogs={testimonialLogs.length > 0}
                hasDeveloperLogs={developers.length > 0}
                hasUserLogs={users.length > 0}
                hasOcrLogs={ocrLogs.length > 0}
                setPasskeyModalOpen={setPasskeyModalOpen}
                fetchPasskeys={fetchPasskeys}
                passkeyCount={passkeyCount}
                handleLogout={handleLogout}
                showToast={showToast}
            />

            <main className="relative w-full px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
                {/* Analytics & KPI Overview */}
                <AdminAnalytics
                    stats={stats}
                    privacyMode={privacyMode}
                    setActiveTab={setActiveTab}
                    setSearchFilter={setSearchFilter}
                    setPage={setPage}
                />

                {/* DOTM Automation & Scraper Status Monitor */}
                <AdminAutomation scraperData={scraperData} />

                {/* View Mode Tab Switcher */}
                <div className="mt-6 flex flex-col gap-3.5 border-b border-[var(--border-default)]/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex w-full sm:w-auto overflow-x-auto no-scrollbar rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-1.5 shadow-xs">
                        <button
                            type="button"
                            onClick={() => setActiveTab('searches')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'searches'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <span className="hidden sm:inline">Search Queries</span>
                            <span className="sm:hidden">Searches</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'searches' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {total.toLocaleString()}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('notifications')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'notifications'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <rect x="2" y="4" width="20" height="16" rx="2" />
                                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                            </svg>
                            <span className="hidden sm:inline">Email Notifications</span>
                            <span className="sm:hidden">Notifications</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'notifications' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {notifTotal.toLocaleString()}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('push')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'push'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                            </svg>
                            <span className="hidden sm:inline">Web Push</span>
                            <span className="sm:hidden">Push</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'push' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {pushStats ? pushStats.active.toLocaleString() : pushTotal.toLocaleString()}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('feedback')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'feedback'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                            <span className="hidden sm:inline">Feedback & Support</span>
                            <span className="sm:hidden">Feedback</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'feedback' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {feedbackTotal.toLocaleString()}
                            </span>
                            {feedbackStats && feedbackStats.newCount > 0 && (
                                <span className="inline-flex items-center justify-center rounded-full bg-[var(--nepal-red)] px-1.5 py-0.5 text-xs font-bold text-white shadow-xs animate-pulse" title={`${feedbackStats.newCount} new unread feedbacks`}>
                                    {feedbackStats.newCount} new
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('testimonials')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'testimonials'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                            <span className="hidden sm:inline">Testimonials</span>
                            <span className="sm:hidden">Testimonials</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'testimonials' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {testimonialTotal.toLocaleString()}
                            </span>
                            {testimonialStats && testimonialStats.pendingCount > 0 && (
                                <span className="inline-flex items-center justify-center rounded-full bg-amber-500 px-1.5 py-0.5 text-xs font-bold text-white shadow-xs animate-pulse" title={`${testimonialStats.pendingCount} testimonials waiting for approval`}>
                                    {testimonialStats.pendingCount} pending
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('developers')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'developers'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <path d="m18 16 4-4-4-4" />
                                <path d="m6 8-4 4 4 4" />
                                <path d="m14.5 4-5 16" />
                            </svg>
                            <span className="hidden sm:inline">Developer Accounts</span>
                            <span className="sm:hidden">Developers</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'developers' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {devTotal.toLocaleString()}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('users')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'users'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                            <span className="hidden sm:inline">Citizen Users</span>
                            <span className="sm:hidden">Users</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'users' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {userTotal.toLocaleString()}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('ocr')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'ocr'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                <circle cx="12" cy="13" r="4" />
                            </svg>
                            <span className="hidden sm:inline">AI Vision & OCR</span>
                            <span className="sm:hidden">OCR</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'ocr' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {ocrTotal.toLocaleString()}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('updates')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'updates'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                            <span className="hidden sm:inline">Timeline Updates</span>
                            <span className="sm:hidden">Updates</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'updates' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {updatesLogs.length}
                            </span>
                            {updatesStats && updatesStats.hiddenUpdates > 0 && (
                                <span className="inline-flex items-center justify-center rounded-full bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs" title={`${updatesStats.hiddenUpdates} dates hidden from /updates`}>
                                    {updatesStats.hiddenUpdates} hidden
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('email_templates')}
                            className={`inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap active:scale-95 cursor-pointer ${
                                activeTab === 'email_templates'
                                    ? 'bg-[var(--nepal-blue)] text-white shadow-md shadow-[var(--nepal-blue)]/25'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60'
                            }`}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                                <rect x="2" y="4" width="20" height="16" rx="2" />
                                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                            </svg>
                            <span className="hidden sm:inline">Email Templates</span>
                            <span className="sm:hidden">Templates</span>
                            <span className={`rounded-full px-2 py-0.5 font-mono tabular-nums text-xs font-semibold transition ${
                                activeTab === 'email_templates' ? 'bg-white/20 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                            }`}>
                                {emailTemplateCount}
                            </span>
                            {emailTemplateCustomCount > 0 && (
                                <span className="inline-flex items-center justify-center rounded-full bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs" title={`${emailTemplateCustomCount} customized template(s)`}>
                                    {emailTemplateCustomCount} custom
                                </span>
                            )}
                        </button>
                    </div>

                    {activeTab === 'updates' && updatesStats && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:text-emerald-400 backdrop-blur-md shadow-2xs font-bold">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                <span>Visible: {updatesStats.visibleUpdates}</span>
                            </span>
                            {updatesStats.hiddenUpdates > 0 && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-400 backdrop-blur-md shadow-2xs font-bold">
                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                    <span>Hidden: {updatesStats.hiddenUpdates}</span>
                                </span>
                            )}
                        </div>
                    )}

                    {activeTab === 'notifications' && notificationStats && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                                <span className="font-medium text-[var(--text-secondary)]">Delivered:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">{notificationStats.sent.toLocaleString()}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                <span className="font-medium text-[var(--text-secondary)]">In Queue:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">{notificationStats.pending.toLocaleString()}</strong>
                            </span>
                        </div>
                    )}

                    {activeTab === 'feedback' && feedbackStats && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-600 dark:text-amber-400 backdrop-blur-md shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                <span className="font-medium">New / Unread:</span>
                                <strong className="font-mono tabular-nums font-bold">{feedbackStats.newCount.toLocaleString()}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                                <span className="font-medium text-[var(--text-secondary)]">Resolved:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">{feedbackStats.resolvedCount.toLocaleString()}</strong>
                            </span>
                        </div>
                    )}

                    {activeTab === 'testimonials' && testimonialStats && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-600 dark:text-amber-400 backdrop-blur-md shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                <span className="font-medium">Pending Review:</span>
                                <strong className="font-mono tabular-nums font-bold">{testimonialStats.pendingCount.toLocaleString()}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-600 dark:text-emerald-400 backdrop-blur-md shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                                <span className="font-medium">Live on Site:</span>
                                <strong className="font-mono tabular-nums font-bold">{testimonialStats.approvedCount.toLocaleString()}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-amber-400" aria-hidden="true">
                                    <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                </svg>
                                <span className="font-medium text-[var(--text-secondary)]">Avg Rating:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">{testimonialStats.averageRating} / 5</strong>
                            </span>
                        </div>
                    )}

                    {activeTab === 'developers' && developerStats && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-600 dark:text-emerald-400 backdrop-blur-md shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                                <span className="font-medium">Active Keys:</span>
                                <strong className="font-mono tabular-nums font-bold">{developerStats.activeKeys.toLocaleString()}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <span className="font-medium text-[var(--text-secondary)]">Developers:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">{developerStats.totalDevelopers.toLocaleString()}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <span className="font-medium text-[var(--text-secondary)]">API Queries:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">{developerStats.totalQueries.toLocaleString()}</strong>
                            </span>
                        </div>
                    )}

                    {activeTab === 'ocr' && ocrStats && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--nepal-blue)]" />
                                <span className="font-medium text-[var(--text-secondary)]">Today:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">{ocrStats.todayScans.toLocaleString()}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-600 dark:text-emerald-400 backdrop-blur-md shadow-2xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                                <span className="font-medium">Success Rate:</span>
                                <strong className="font-mono tabular-nums font-bold">{ocrStats.successRate}%</strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--surface-primary)]/80 backdrop-blur-md px-3 py-1 shadow-2xs">
                                <span className="font-medium text-[var(--text-secondary)]">Avg Latency:</span>
                                <strong className="font-mono tabular-nums font-bold text-[var(--text-primary)]">
                                    {ocrStats.avgLatencyMs ? `${(ocrStats.avgLatencyMs / 1000).toFixed(1)}s` : 'N/A'}
                                </strong>
                            </span>
                            {ocrConfig && (
                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 backdrop-blur-md shadow-2xs ${
                                    ocrConfig.enabled
                                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                        : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                }`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${ocrConfig.enabled ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                    <span className="font-medium">{ocrConfig.enabled ? 'AI Enabled' : 'AI Paused'}</span>
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {/* Tab Views */}
                {activeTab === 'searches' ? (
                    <AdminSearches
                        logs={logs}
                        total={total}
                        page={page}
                        limit={limit}
                        totalPages={totalPages}
                        searchFilter={searchFilter}
                        statusFilter={statusFilter}
                        sourceFilter={sourceFilter}
                        setSourceFilter={setSourceFilter}
                        dataLoading={dataLoading}
                        lastUpdated={lastUpdated}
                        privacyMode={privacyMode}
                        searchSelectMode={searchSelectMode}
                        selectedSearchIds={selectedSearchIds}
                        copiedKey={copiedKey}
                        duplicateStats={{
                            duplicateCount: stats?.duplicateCount || 0,
                            duplicateLicenses: stats?.duplicateLicenses || 0,
                            redundantCount: stats?.redundantCount || 0,
                        }}
                        setPage={setPage}
                        setLimit={setLimit}
                        setSearchFilter={setSearchFilter}
                        setStatusFilter={setStatusFilter}
                        setSearchSelectMode={setSearchSelectMode}
                        setSelectedSearchIds={setSelectedSearchIds}
                        copyToClipboard={copyToClipboard}
                        handleDeleteSearchLog={handleDeleteSearchLog}
                        handleDeleteSelectedSearchLogs={handleDeleteSelectedSearchLogs}
                        handleDeleteSearchLogsOlderThan={handleDeleteSearchLogsOlderThan}
                        handleDeleteAllSearchLogs={handleDeleteAllSearchLogs}
                        handleAutoDeleteDuplicates={handleAutoDeleteDuplicates}
                        handleDeleteLicenseDuplicates={handleDeleteLicenseDuplicates}
                        startTransition={startTransition}
                    />
                ) : activeTab === 'notifications' ? (
                    <AdminNotifications
                        notificationLogs={notificationLogs}
                        notificationStats={notificationStats}
                        notifTotal={notifTotal}
                        notifPage={notifPage}
                        notifLimit={notifLimit}
                        notifTotalPages={notifTotalPages}
                        notifSearchFilter={notifSearchFilter}
                        notifStatusFilter={notifStatusFilter}
                        notifLoading={notifLoading}
                        privacyMode={privacyMode}
                        notifSelectMode={notifSelectMode}
                        selectedNotifIds={selectedNotifIds}
                        copiedKey={copiedKey}
                        sendingNotifId={sendingNotifId}
                        sendingNotifBulk={sendingNotifBulk}
                        setNotifPage={setNotifPage}
                        setNotifLimit={setNotifLimit}
                        setNotifSearchFilter={setNotifSearchFilter}
                        setNotifStatusFilter={setNotifStatusFilter}
                        setNotifSelectMode={setNotifSelectMode}
                        setSelectedNotifIds={setSelectedNotifIds}
                        copyToClipboard={copyToClipboard}
                        handleDeleteNotification={handleDeleteNotification}
                        handleDeleteSelectedNotifications={handleDeleteSelectedNotifications}
                        handleDeleteNotificationsByStatus={handleDeleteNotificationsByStatus}
                        handleDeleteAllNotifications={handleDeleteAllNotifications}
                        handleSendNotificationEmail={handleSendNotificationEmail}
                        handleUpdateNotificationEmail={handleUpdateNotificationEmail}
                        handleSendSelectedNotifications={handleSendSelectedNotifications}
                        handleSendAllPendingNotifications={handleSendAllPendingNotifications}
                        onOpenDeleteCancelledModal={() => setDeleteCancelledModalOpen(true)}
                        startTransition={startTransition}
                    />
                ) : activeTab === 'push' ? (
                    <AdminPush
                        pushLogs={pushLogs}
                        pushStats={pushStats}
                        pushTotal={pushTotal}
                        pushPage={pushPage}
                        pushLimit={pushLimit}
                        pushTotalPages={pushTotalPages}
                        pushSearchFilter={pushSearchFilter}
                        pushStatusFilter={pushStatusFilter}
                        pushLoading={pushLoading}
                        privacyMode={privacyMode}
                        setPushPage={setPushPage}
                        setPushLimit={setPushLimit}
                        setPushSearchFilter={setPushSearchFilter}
                        setPushStatusFilter={setPushStatusFilter}
                        handleSendPushBroadcast={handleSendPushBroadcast}
                        handleSendTestPushToRow={handleSendTestPushToRow}
                        handleDeletePushRow={handleDeletePushRow}
                        handleCleanExpiredPush={handleCleanExpiredPush}
                        onOpenCleanPushModal={(status: 'expired' | 'unsubscribed' | 'all') => {
                            setCleanPushInitialStatus(status)
                            setCleanPushModalOpen(true)
                        }}
                        onRefresh={() => setRefreshKey((k) => k + 1)}
                        showToast={showToast}
                    />
                ) : activeTab === 'feedback' ? (
                    <AdminFeedback
                        feedbackLogs={feedbackLogs}
                        feedbackStats={feedbackStats}
                        feedbackTotal={feedbackTotal}
                        feedbackPage={feedbackPage}
                        feedbackLimit={feedbackLimit}
                        feedbackTotalPages={feedbackTotalPages}
                        feedbackSearchFilter={feedbackSearchFilter}
                        feedbackStatusFilter={feedbackStatusFilter}
                        feedbackCategoryFilter={feedbackCategoryFilter}
                        feedbackLoading={feedbackLoading}
                        privacyMode={privacyMode}
                        feedbackSelectMode={feedbackSelectMode}
                        selectedFeedbackIds={selectedFeedbackIds}
                        copiedKey={copiedKey}
                        setFeedbackPage={setFeedbackPage}
                        setFeedbackLimit={setFeedbackLimit}
                        setFeedbackSearchFilter={setFeedbackSearchFilter}
                        setFeedbackStatusFilter={setFeedbackStatusFilter}
                        setFeedbackCategoryFilter={setFeedbackCategoryFilter}
                        setFeedbackSelectMode={setFeedbackSelectMode}
                        setSelectedFeedbackIds={setSelectedFeedbackIds}
                        setSelectedFeedbackMessage={setSelectedFeedbackMessage}
                        copyToClipboard={copyToClipboard}
                        handleToggleFeedbackStatus={handleToggleFeedbackStatus}
                        handleSetFeedbackStatus={handleSetFeedbackStatus}
                        handleBulkFeedbackStatus={handleBulkFeedbackStatus}
                        handleSendTrackingEmail={handleSendTrackingEmail}
                        handleDeleteFeedback={handleDeleteFeedback}
                        handleDeleteSelectedFeedback={handleDeleteSelectedFeedback}
                        handleDeleteResolvedFeedback={handleDeleteResolvedFeedback}
                        handleDeleteAllFeedback={handleDeleteAllFeedback}
                        onOpenDeleteResolvedModal={() => setDeleteResolvedFeedbackModalOpen(true)}
                        startTransition={startTransition}
                    />
                ) : activeTab === 'testimonials' ? (
                    <AdminTestimonials
                        testimonialLogs={testimonialLogs}
                        testimonialStats={testimonialStats}
                        testimonialTotal={testimonialTotal}
                        testimonialPage={testimonialPage}
                        testimonialLimit={testimonialLimit}
                        testimonialTotalPages={testimonialTotalPages}
                        testimonialSearchFilter={testimonialSearchFilter}
                        testimonialStatusFilter={testimonialStatusFilter}
                        testimonialLoading={testimonialLoading}
                        privacyMode={privacyMode}
                        testimonialSelectMode={testimonialSelectMode}
                        selectedTestimonialIds={selectedTestimonialIds}
                        copiedKey={copiedKey}
                        setTestimonialPage={setTestimonialPage}
                        setTestimonialLimit={setTestimonialLimit}
                        setTestimonialSearchFilter={setTestimonialSearchFilter}
                        setTestimonialStatusFilter={setTestimonialStatusFilter}
                        setTestimonialSelectMode={setTestimonialSelectMode}
                        setSelectedTestimonialIds={setSelectedTestimonialIds}
                        copyToClipboard={copyToClipboard}
                        handleUpdateTestimonialStatus={handleUpdateTestimonialStatus}
                        handleBulkTestimonialStatus={handleBulkTestimonialStatus}
                        handleToggleFeatured={handleToggleFeatured}
                        handleDeleteTestimonial={handleDeleteTestimonial}
                        handleDeleteSelectedTestimonials={handleDeleteSelectedTestimonials}
                        handleDeleteRejectedTestimonials={handleDeleteRejectedTestimonials}
                        handleDeleteAllTestimonials={handleDeleteAllTestimonials}
                        onOpenClearRejectedModal={() => setClearRejectedTestimonialsModalOpen(true)}
                        exportTestimonialsCsv={() => openExportModal('testimonials')}
                        startTransition={startTransition}
                    />
                ) : activeTab === 'developers' ? (
                    <AdminDevelopers
                        developers={developers}
                        developerStats={developerStats}
                        devTotal={devTotal}
                        devPage={devPage}
                        devLimit={devLimit}
                        devTotalPages={devTotalPages}
                        devSearchFilter={devSearchFilter}
                        devLoading={devLoading}
                        privacyMode={privacyMode}
                        copiedKey={copiedKey}
                        setDevPage={setDevPage}
                        setDevLimit={setDevLimit}
                        setDevSearchFilter={setDevSearchFilter}
                        copyToClipboard={copyToClipboard}
                        handleToggleKeyActive={handleToggleDeveloperKeyActive}
                        handleUpdateRateLimit={handleUpdateDeveloperRateLimit}
                        handleDeleteKey={handleDeleteDeveloperKey}
                        onOpenPurgeRevokedKeysModal={() => setPurgeRevokedKeysModalOpen(true)}
                        exportDevelopersCsv={() => openExportModal('developers')}
                        startTransition={startTransition}
                    />
                ) : activeTab === 'users' ? (
                    <AdminUsers
                        users={users}
                        userStats={userStats}
                        userTotal={userTotal}
                        userPage={userPage}
                        userLimit={userLimit}
                        userTotalPages={userTotalPages}
                        userSearchFilter={userSearchFilter}
                        userStatusFilter={userStatusFilter}
                        userLoading={userLoading}
                        privacyMode={privacyMode}
                        setUserPage={setUserPage}
                        setUserLimit={setUserLimit}
                        setUserSearchFilter={setUserSearchFilter}
                        setUserStatusFilter={setUserStatusFilter}
                        handleDeleteUser={handleDeleteUser}
                        handleDeleteSelectedUsers={handleDeleteSelectedUsers}
                        handleBanUser={handleBanUser}
                        userSelectMode={userSelectMode}
                        selectedUserIds={selectedUserIds}
                        setUserSelectMode={setUserSelectMode}
                        setSelectedUserIds={setSelectedUserIds}
                        onOpenPruneUsersModal={(status: 'inactive_30d' | 'banned' | 'all') => {
                            setPruneUsersInitialStatus(status)
                            setPruneUsersModalOpen(true)
                        }}
                        exportUsersCsv={() => openExportModal('users')}
                        startTransition={startTransition}
                    />
                ) : activeTab === 'ocr' ? (
                    <AdminOcr
                        ocrConfig={ocrConfig}
                        ocrStats={ocrStats}
                        ocrLogs={ocrLogs}
                        ocrTotal={ocrTotal}
                        ocrPage={ocrPage}
                        ocrLimit={ocrLimit}
                        ocrTotalPages={ocrTotalPages}
                        ocrSearchFilter={ocrSearchFilter}
                        ocrStatusFilter={ocrStatusFilter}
                        ocrLoading={ocrLoading}
                        privacyMode={privacyMode}
                        ocrSelectMode={ocrSelectMode}
                        selectedOcrIds={selectedOcrIds}
                        copiedKey={copiedKey}
                        setOcrPage={setOcrPage}
                        setOcrLimit={setOcrLimit}
                        setOcrSearchFilter={setOcrSearchFilter}
                        setOcrStatusFilter={setOcrStatusFilter}
                        setOcrSelectMode={setOcrSelectMode}
                        setSelectedOcrIds={setSelectedOcrIds}
                        copyToClipboard={copyToClipboard}
                        handleSaveOcrConfig={handleSaveOcrConfig}
                        handleTestOcrKey={handleTestOcrKey}
                        handleDeleteSingleOcrLog={handleDeleteSingleOcrLog}
                        handleClearOcrByStatus={handleClearOcrByStatus}
                        handleDeleteOcrLogs={handleDeleteOcrLogs}
                        handleClearAllOcrLogs={handleClearAllOcrLogs}
                        onOpenClearOcrModal={(status: 'not_found' | 'errors' | 'success' | 'all') => {
                            setClearOcrInitialStatus(status)
                            setClearOcrModalOpen(true)
                        }}
                        exportOcrCsv={() => openExportModal('ocr')}
                        startTransition={startTransition}
                    />
                ) : activeTab === 'email_templates' ? (
                    <AdminEmailTemplates
                        showToast={showToast}
                        onCountChange={(totalCount: number, customCount: number) => {
                            setEmailTemplateCount(totalCount)
                            setEmailTemplateCustomCount(customCount)
                        }}
                    />
                ) : (
                    <AdminUpdates
                        updatesLogs={updatesLogs}
                        updatesStats={updatesStats}
                        updatesLoading={updatesLoading}
                        onToggleVisibility={handleToggleUpdateDate}
                        onSaveUpdate={handleSaveUpdate}
                        onDeleteUpdate={handleDeleteUpdate}
                        onResetDefaults={handleResetUpdates}
                        onRefresh={() => setRefreshKey((k) => k + 1)}
                        showToast={showToast}
                    />
                )}

                {/* Modals & Dialogs (Detail Message, Passkeys, Confirm Delete, Inactivity Warning, Toast) */}
                <AdminModals
                    selectedFeedbackMessage={selectedFeedbackMessage}
                    setSelectedFeedbackMessage={setSelectedFeedbackMessage}
                    handleToggleFeedbackStatus={handleToggleFeedbackStatus}
                    handleSetFeedbackStatus={handleSetFeedbackStatus}
                    handleSendTrackingEmail={handleSendTrackingEmail}
                    handleSaveFeedbackReply={handleSaveFeedbackReply}
                    privacyMode={privacyMode}
                    passkeyModalOpen={passkeyModalOpen}
                    setPasskeyModalOpen={setPasskeyModalOpen}
                    newPasskeyName={newPasskeyName}
                    setNewPasskeyName={setNewPasskeyName}
                    registeringPasskey={registeringPasskey}
                    handleRegisterPasskey={handleRegisterPasskey}
                    passkeys={passkeys}
                    fetchPasskeys={fetchPasskeys}
                    handleDeletePasskey={handleDeletePasskey}
                    confirmDialog={confirmDialog}
                    setConfirmDialog={setConfirmDialog}
                    confirmSubmitting={confirmSubmitting}
                    inactivityWarningOpen={inactivityWarningOpen}
                    inactivitySecondsLeft={inactivitySecondsLeft}
                    handleLogout={handleLogout}
                    stayLoggedIn={stayLoggedIn}
                    toast={toast}
                    setToast={setToast}
                    autoDeleteModalOpen={autoDeleteModalOpen}
                    setAutoDeleteModalOpen={setAutoDeleteModalOpen}
                    autoDeleteInitialKeep={autoDeleteInitialKeep}
                    autoDeleteInitialLicense={autoDeleteInitialLicense}
                    onAutoDeleteSuccess={() => {
                        setSelectedSearchIds([])
                        setSearchSelectMode(false)
                        setPage(1)
                        setRefreshKey((k) => k + 1)
                    }}
                    pruneModalOpen={pruneModalOpen}
                    setPruneModalOpen={setPruneModalOpen}
                    pruneInitialDays={pruneInitialDays}
                    onPruneSuccess={() => {
                        setSelectedSearchIds([])
                        setSearchSelectMode(false)
                        setPage(1)
                        setRefreshKey((k) => k + 1)
                    }}
                    systemModeModalOpen={systemModeModalOpen}
                    setSystemModeModalOpen={setSystemModeModalOpen}
                    systemModeConfig={systemModeConfig}
                    onSystemModeUpdated={(updated: SystemModeConfig) => {
                        setSystemModeConfig(updated)
                    }}
                    deleteCancelledModalOpen={deleteCancelledModalOpen}
                    setDeleteCancelledModalOpen={setDeleteCancelledModalOpen}
                    cancelledInitialLogs={notificationLogs.filter((l) => l.status === 'cancelled')}
                    notificationStats={notificationStats}
                    onDeleteCancelledSuccess={(count: number, msg?: string) => {
                        setSelectedNotifIds([])
                        setNotifSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(msg || `Successfully purged ${count} cancelled notifications`, 'success')
                    }}
                    clearOcrModalOpen={clearOcrModalOpen}
                    setClearOcrModalOpen={setClearOcrModalOpen}
                    clearOcrInitialStatus={clearOcrInitialStatus}
                    ocrStats={ocrStats}
                    onClearOcrSuccess={(count: number, msg?: string) => {
                        setSelectedOcrIds([])
                        setOcrSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(msg || `Successfully cleared ${count} OCR logs`, 'success')
                    }}
                    cleanPushModalOpen={cleanPushModalOpen}
                    setCleanPushModalOpen={setCleanPushModalOpen}
                    cleanPushInitialStatus={cleanPushInitialStatus}
                    pushStats={pushStats}
                    onCleanPushSuccess={(count: number, msg?: string) => {
                        setRefreshKey((k) => k + 1)
                        showToast(msg || `Successfully purged ${count} push subscriptions`, 'success')
                    }}
                    deleteResolvedFeedbackModalOpen={deleteResolvedFeedbackModalOpen}
                    setDeleteResolvedFeedbackModalOpen={setDeleteResolvedFeedbackModalOpen}
                    resolvedInitialFeedback={feedbackLogs.filter((f) => f.status === 'resolved')}
                    feedbackStats={feedbackStats}
                    onDeleteResolvedFeedbackSuccess={(count: number, msg?: string) => {
                        setSelectedFeedbackIds([])
                        setFeedbackSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(msg || `Successfully purged ${count} resolved feedback entries`, 'success')
                    }}
                    pruneUsersModalOpen={pruneUsersModalOpen}
                    setPruneUsersModalOpen={setPruneUsersModalOpen}
                    pruneUsersInitialStatus={pruneUsersInitialStatus}
                    userStats={userStats}
                    onPruneUsersSuccess={(count: number, msg?: string) => {
                        setSelectedUserIds([])
                        setUserSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(msg || `Successfully pruned ${count} inactive users`, 'success')
                    }}
                    purgeRevokedKeysModalOpen={purgeRevokedKeysModalOpen}
                    setPurgeRevokedKeysModalOpen={setPurgeRevokedKeysModalOpen}
                    developerStats={developerStats}
                    onPurgeRevokedKeysSuccess={(count: number, msg?: string) => {
                        setRefreshKey((k) => k + 1)
                        showToast(msg || `Successfully purged ${count} revoked keys`, 'success')
                    }}
                    clearRejectedTestimonialsModalOpen={clearRejectedTestimonialsModalOpen}
                    setClearRejectedTestimonialsModalOpen={setClearRejectedTestimonialsModalOpen}
                    testimonialInitialLogs={testimonialLogs.filter((t) => t.status === 'rejected')}
                    testimonialStats={testimonialStats}
                    onClearRejectedTestimonialsSuccess={(count: number, msg?: string) => {
                        setSelectedTestimonialIds([])
                        setTestimonialSelectMode(false)
                        setRefreshKey((k) => k + 1)
                        showToast(msg || `Successfully purged ${count} rejected testimonials`, 'success')
                    }}
                    exportModalOpen={exportModalOpen}
                    setExportModalOpen={setExportModalOpen}
                    exportInitialDataset={exportInitialDataset}
                    showToast={showToast}
                />
            </main>
        </div>
    )
}
