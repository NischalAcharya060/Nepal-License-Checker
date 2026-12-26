// src/app/admin/users/page.tsx
'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { AdminUserItem, AdminUserStatsData } from '../types'
import { formatNepalDateTime } from '@/lib/cronHelper'
import { formatTimeAgo } from '../helpers'
import { getTransportOfficeByOfficeName } from '@/lib/offices'
import { parseCategoryCodes } from '@/lib/categories'
import VehicleCategoryIcon from '@/components/VehicleCategoryIcon'
import AdminPagination from '../AdminPagination'

export interface AdminUsersProps {
    users?: AdminUserItem[]
    userStats?: AdminUserStatsData | null
    userTotal?: number
    userPage?: number
    userLimit?: number
    userTotalPages?: number
    userSearchFilter?: string
    userStatusFilter?: string
    userLoading?: boolean
    privacyMode?: boolean
    setUserPage?: (page: number) => void
    setUserLimit?: (limit: number) => void
    setUserSearchFilter?: (filter: string) => void
    setUserStatusFilter?: (filter: string) => void
    handleDeleteUser?: (userId: string, email: string) => void
    handleDeleteSelectedUsers?: (ids: string[]) => void
    handleBanUser?: (userId: string, isBanned: boolean, reason?: string) => Promise<boolean>
    exportUsersCsv?: () => void
    userSelectMode?: boolean
    selectedUserIds?: string[]
    setUserSelectMode?: (mode: boolean) => void
    setSelectedUserIds?: React.Dispatch<React.SetStateAction<string[]>>
    onOpenPruneUsersModal?: (status: 'inactive_30d' | 'banned' | 'all') => void
    startTransition?: (callback: () => void) => void
}

type SortKey = 'created_at' | 'last_login_at' | 'saved_licenses_count' | 'feedbacks_count'
type SortDir = 'asc' | 'desc'
type AuthFilter = 'all' | 'password' | 'otp'

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
    return (
        <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`inline-block ml-1 transition-transform ${
                active ? 'text-[var(--nepal-blue)]' : 'opacity-35 group-hover/th:opacity-80'
            } ${active && dir === 'asc' ? 'rotate-180' : ''}`}
            aria-hidden="true"
        >
            <polyline points="6 9 12 15 18 9" />
        </svg>
    )
}

const PRESET_BAN_REASONS = [
    {
        label: 'Policy violation',
        text: 'Account suspended due to policy violation or suspicious activity.',
    },
    {
        label: 'Bot / automated abuse',
        text: 'Suspicious automated bot traffic or multiple fake lookups detected.',
    },
    {
        label: 'Terms breach',
        text: 'Violation of Terms of Service and community safety rules.',
    },
    {
        label: 'Pending verification',
        text: 'Temporary suspension pending identity verification.',
    },
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function AdminUsers(props: any) {
    const {
        users = [],
        userStats = null,
        userTotal = 0,
        userPage = 1,
        userLimit = 10,
        userTotalPages = 1,
        userSearchFilter = '',
        userStatusFilter = 'all',
        userLoading = false,
        privacyMode = true,
        setUserPage = () => {},
        setUserLimit = () => {},
        setUserSearchFilter = () => {},
        setUserStatusFilter = () => {},
        handleDeleteUser = () => {},
        handleDeleteSelectedUsers,
        handleBanUser = async () => false,
        exportUsersCsv = () => {},
        userSelectMode,
        selectedUserIds,
        setUserSelectMode,
        setSelectedUserIds,
        onOpenPruneUsersModal,
        startTransition = (cb) => cb(),
    }: AdminUsersProps = props || {}

    // Multi-select state (controlled or fallback local)
    const [localSelectMode, setLocalSelectMode] = useState(false)
    const [localSelectedIds, setLocalSelectedIds] = useState<string[]>([])
    const isSelectMode = userSelectMode !== undefined ? userSelectMode : localSelectMode
    const selectedIds = selectedUserIds !== undefined ? selectedUserIds : localSelectedIds
    const setSelectMode = setUserSelectMode || setLocalSelectMode
    const setSelected = setSelectedUserIds || setLocalSelectedIds

    // Local view refinements (auth filter + sorting on current page)
    const [authFilter, setAuthFilter] = useState<AuthFilter>('all')
    const [sortKey, setSortKey] = useState<SortKey>('created_at')
    const [sortDir, setSortDir] = useState<SortDir>('desc')

    // Inspection & Ban modals
    const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null)
    const [loadingDetail, setLoadingDetail] = useState(false)
    const [detailTab, setDetailTab] = useState<'overview' | 'licenses' | 'feedbacks'>('overview')
    const [banModalUser, setBanModalUser] = useState<AdminUserItem | null>(null)
    const [banReasonInput, setBanReasonInput] = useState('')
    const [submittingBan, setSubmittingBan] = useState(false)
    const [copiedKey, setCopiedKey] = useState<string | null>(null)

    // Keyboard Escape handler for modals
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return
            if (banModalUser && !submittingBan) setBanModalUser(null)
            else if (selectedUser) setSelectedUser(null)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [banModalUser, submittingBan, selectedUser])

    // Derived KPI metrics
    const totalRegistered = userStats ? userStats.totalUsers : userTotal
    const active30d = userStats ? userStats.activeUsers30d : 0
    const activeRate = totalRegistered > 0 ? Math.round((active30d / totalRegistered) * 100) : 0
    const totalLicenses = userStats ? userStats.totalSavedLicenses : 0
    const avgLicenses = totalRegistered > 0 ? (totalLicenses / totalRegistered).toFixed(1) : '0.0'
    const bannedCount = userStats ? userStats.bannedUsersCount || 0 : 0
    const otpCount = userStats ? userStats.otpOnlyUsersCount : 0
    const passCount = userStats ? userStats.passwordUsersCount : 0
    const authTotal = otpCount + passCount
    const passPct = authTotal > 0 ? Math.round((passCount / authTotal) * 100) : 0
    const inactiveCount = Math.max(0, totalRegistered - active30d)

    // Filtered & sorted rows (current page)
    const displayedUsers = useMemo(() => {
        const list = users.filter((u) => {
            if (authFilter === 'password' && !u.has_password) return false
            if (authFilter === 'otp' && u.has_password) return false
            return true
        })
        return [...list].sort((a, b) => {
            const av = Number(a[sortKey] ?? 0)
            const bv = Number(b[sortKey] ?? 0)
            return sortDir === 'asc' ? av - bv : bv - av
        })
    }, [users, authFilter, sortKey, sortDir])

    const allPageIds = displayedUsers.map((u) => u.id)
    const isAllPageSelected = allPageIds.length > 0 && allPageIds.every((id) => selectedIds.includes(id))

    const toggleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
        } else {
            setSortKey(key)
            setSortDir('desc')
        }
    }

    const handleToggleSelectAll = () => {
        if (isAllPageSelected) {
            setSelected((prev) => prev.filter((id) => !allPageIds.includes(id)))
        } else {
            setSelected((prev) => Array.from(new Set([...prev, ...allPageIds])))
        }
    }

    const handleToggleSelectUser = (id: string) => {
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    }

    const onExecuteDeleteSelected = () => {
        if (handleDeleteSelectedUsers) {
            handleDeleteSelectedUsers(selectedIds)
        } else {
            fetch(`/api/admin/users?ids=${encodeURIComponent(selectedIds.join(','))}`, { method: 'DELETE' })
                .then((r) => r.json())
                .then(() => {
                    setSelected([])
                    setSelectMode(false)
                    setUserPage(1)
                })
        }
    }

    const handleInspectUser = async (
        user: AdminUserItem,
        initialTab: 'overview' | 'licenses' | 'feedbacks' = 'overview'
    ) => {
        setSelectedUser(user)
        setLoadingDetail(true)
        setDetailTab(initialTab)
        try {
            const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(user.id)}`)
            const data = await res.json()
            if (res.ok && data?.status === 'success' && data?.data?.user) {
                setSelectedUser(data.data.user)
            }
        } catch (err) {
            console.error('Failed to load user detail:', err)
        } finally {
            setLoadingDetail(false)
        }
    }

    const maskEmail = (email: string) => {
        if (!privacyMode) return email
        const parts = email.split('@')
        if (parts.length !== 2) return email
        const [name, domain] = parts
        const maskedName = name.length <= 2 ? `${name.charAt(0)}*` : `${name.slice(0, 2)}***${name.slice(-1)}`
        return `${maskedName}@${domain}`
    }

    const copyToClipboard = (text: string, key: string) => {
        if (!text) return
        navigator.clipboard?.writeText(text)
        setCopiedKey(key)
        setTimeout(() => setCopiedKey(null), 1800)
    }

    const openBanModal = (user: AdminUserItem) => {
        setBanModalUser(user)
        setBanReasonInput(PRESET_BAN_REASONS[0].text)
    }

    const confirmBan = async () => {
        if (!banModalUser) return
        setSubmittingBan(true)
        const success = await handleBanUser(banModalUser.id, true, banReasonInput.trim())
        setSubmittingBan(false)
        if (success) {
            if (selectedUser?.id === banModalUser.id) {
                setSelectedUser((prev) =>
                    prev
                        ? { ...prev, is_banned: true, ban_reason: banReasonInput.trim(), banned_at: Date.now() }
                        : null
                )
            }
            setBanModalUser(null)
        }
    }

    const handleUnban = async (user: AdminUserItem) => {
        const success = await handleBanUser(user.id, false)
        if (success && selectedUser?.id === user.id) {
            setSelectedUser((prev) =>
                prev ? { ...prev, is_banned: false, ban_reason: null, banned_at: null } : null
            )
        }
    }

    return (
        <section aria-label="Citizen Users Management" className="mt-4 sm:mt-5 space-y-4 sm:space-y-5">
            {/* 1. KPI Summary Strip (matches AdminNotifications glass styling) */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3.5">
                {/* Total Registered */}
                <button
                    type="button"
                    onClick={() => {
                        setUserStatusFilter('all')
                        setAuthFilter('all')
                        setUserPage(1)
                    }}
                    className="dev-glass-card hover-lift rounded-2xl p-4 relative overflow-hidden group text-left cursor-pointer"
                >
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[var(--nepal-blue)] to-indigo-500 opacity-65 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Registered</span>
                        <span className="rounded-xl bg-[var(--nepal-blue-soft)] p-2 text-[var(--nepal-blue)]">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-black font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
                        {totalRegistered.toLocaleString()}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">Citizen accounts</p>
                </button>

                {/* Active 30d */}
                <div className="dev-glass-card hover-lift rounded-2xl p-4 relative overflow-hidden group">
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 to-teal-400 opacity-75 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Active 30d</span>
                        <span className="rounded-xl bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                            </svg>
                        </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-1.5">
                        <p className="text-2xl font-black font-mono tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400">
                            {active30d.toLocaleString()}
                        </p>
                        <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                            {activeRate}%
                        </span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                        <div
                            className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                            style={{ width: `${activeRate}%` }}
                        />
                    </div>
                </div>

                {/* Tracked Family Licenses */}
                <div className="dev-glass-card hover-lift rounded-2xl p-4 relative overflow-hidden group">
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-sky-500 to-[var(--nepal-blue)] opacity-70 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Family Cards</span>
                        <span className="rounded-xl bg-sky-500/15 p-2 text-sky-600 dark:text-sky-400">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="4" width="18" height="16" rx="3" />
                                <circle cx="9" cy="10" r="2" />
                                <line x1="15" y1="8" x2="17" y2="8" />
                                <line x1="15" y1="12" x2="17" y2="12" />
                                <line x1="7" y1="16" x2="17" y2="16" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-black font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
                        {totalLicenses.toLocaleString()}
                    </p>
                    <p className="mt-1 text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        ~{avgLicenses} per citizen
                    </p>
                </div>

                {/* Suspended / Banned */}
                <button
                    type="button"
                    onClick={() => {
                        setUserStatusFilter(userStatusFilter === 'banned' ? 'all' : 'banned')
                        setUserPage(1)
                    }}
                    className={`dev-glass-card hover-lift rounded-2xl p-4 relative overflow-hidden group text-left cursor-pointer ${
                        userStatusFilter === 'banned' ? 'border-rose-500/50 ring-1 ring-rose-500/25' : ''
                    }`}
                >
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-rose-500 to-rose-400 opacity-75 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Suspended</span>
                        <span className="rounded-xl bg-rose-500/15 p-2 text-rose-600 dark:text-rose-400">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-black font-mono tabular-nums tracking-tight text-rose-600 dark:text-rose-400">
                        {bannedCount.toLocaleString()}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                        {userStatusFilter === 'banned' ? 'Showing banned' : 'Click to filter'}
                    </p>
                </button>

                {/* Auth Method Split */}
                <div className="dev-glass-card hover-lift rounded-2xl p-4 relative overflow-hidden group col-span-2 sm:col-span-1">
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[var(--nepal-blue)] to-sky-400 opacity-65 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Auth Split</span>
                        <span className="rounded-xl bg-[var(--bg-secondary)] p-2 text-[var(--text-secondary)]">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-2 font-mono tabular-nums">
                        <span className="text-xl font-black text-[var(--nepal-blue)]">{passCount.toLocaleString()}</span>
                        <span className="text-[10px] font-sans text-[var(--text-muted)]">Pass</span>
                        <span className="text-[var(--border-default)]">/</span>
                        <span className="text-xl font-black text-[var(--text-primary)]">{otpCount.toLocaleString()}</span>
                        <span className="text-[10px] font-sans text-[var(--text-muted)]">OTP</span>
                    </div>
                    <div className="mt-2 flex h-1 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                        <div
                            className="h-full bg-[var(--nepal-blue)] transition-[width] duration-500"
                            style={{ width: `${passPct}%` }}
                            title={`Password + OTP: ${passPct}%`}
                        />
                    </div>
                </div>
            </div>

            {/* 2. Search, Filter & Bulk Actions Toolbar */}
            <div className="dev-glass-card rounded-2xl p-3 sm:p-4 flex flex-col gap-3">
                <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 justify-between">
                    {/* Search input */}
                    <div className="relative flex-1 max-w-md">
                        <svg
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="text"
                            value={userSearchFilter}
                            onChange={(e) => {
                                setUserSearchFilter(e.target.value)
                                startTransition(() => setUserPage(1))
                            }}
                            placeholder="Search citizens by email or name..."
                            className="h-9 sm:h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] pl-9.5 pr-9 text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                        />
                        {userSearchFilter && (
                            <button
                                type="button"
                                onClick={() => {
                                    setUserSearchFilter('')
                                    setUserPage(1)
                                }}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Filters & Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Status Segmented Filter */}
                        <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-semibold">
                            {(
                                [
                                    { id: 'all', label: 'All' },
                                    { id: 'active', label: 'Active' },
                                    { id: 'banned', label: 'Suspended' },
                                ] as const
                            ).map((st) => (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => {
                                        setUserStatusFilter(st.id)
                                        setUserPage(1)
                                    }}
                                    className={`rounded-lg px-2.5 py-1 text-[11px] sm:text-xs transition cursor-pointer ${
                                        userStatusFilter === st.id
                                            ? 'bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-xs font-bold'
                                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                    }`}
                                >
                                    {st.label}
                                </button>
                            ))}
                        </div>

                        {/* Auth Filter (current page) */}
                        <select
                            aria-label="Filter by auth method"
                            value={authFilter}
                            onChange={(e) => setAuthFilter(e.target.value as AuthFilter)}
                            className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)] focus:border-[var(--nepal-blue)] focus:outline-none cursor-pointer"
                        >
                            <option value="all">All Auth</option>
                            <option value="password">Password + OTP</option>
                            <option value="otp">OTP Only</option>
                        </select>

                        {/* Page Size */}
                        <select
                            aria-label="Rows per page"
                            value={userLimit}
                            onChange={(e) => {
                                setUserLimit(Number(e.target.value))
                                setUserPage(1)
                            }}
                            className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)] focus:border-[var(--nepal-blue)] focus:outline-none cursor-pointer"
                        >
                            <option value={10}>10 rows</option>
                            <option value={25}>25 rows</option>
                            <option value={50}>50 rows</option>
                            <option value={100}>100 rows</option>
                        </select>

                        {/* Multi-Select Toggle */}
                        <button
                            type="button"
                            disabled={displayedUsers.length === 0 || userLoading}
                            onClick={() => {
                                if (isSelectMode) {
                                    setSelectMode(false)
                                    setSelected([])
                                } else {
                                    setSelectMode(true)
                                }
                            }}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[11px] sm:text-xs font-semibold shadow-2xs transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                                isSelectMode
                                    ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] font-bold'
                                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]'
                            }`}
                            title={isSelectMode ? 'Exit selection mode' : 'Select multiple accounts'}
                        >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="9 11 12 14 22 4" />
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                            </svg>
                            <span>{isSelectMode ? 'Cancel' : 'Select'}</span>
                        </button>

                        {/* Delete Selected */}
                        {isSelectMode && selectedIds.length > 0 && (
                            <button
                                type="button"
                                onClick={onExecuteDeleteSelected}
                                disabled={userLoading}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500 bg-rose-600 px-3 text-[11px] sm:text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 active:scale-95 disabled:opacity-50 cursor-pointer"
                            >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="3 6 5 6 21 6" />
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                                <span>Delete ({selectedIds.length})</span>
                            </button>
                        )}

                        {/* Prune Inactive */}
                        <button
                            type="button"
                            onClick={() => onOpenPruneUsersModal?.('inactive_30d')}
                            disabled={inactiveCount === 0 || userLoading}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-[11px] sm:text-xs font-bold text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            title="Review and prune inactive or banned accounts"
                        >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <line x1="17" y1="11" x2="23" y2="11" />
                            </svg>
                            <span>Prune ({inactiveCount.toLocaleString()})</span>
                        </button>

                        {/* Export CSV */}
                        <button
                            type="button"
                            onClick={exportUsersCsv}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--nepal-blue)] transition cursor-pointer"
                        >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                            <span>Export CSV</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 3. Hyper-Compact Scannable Citizen Users Table */}
            <div className="dev-glass-card overflow-hidden rounded-2xl">
                <div className="overflow-x-auto">
                    <table className="admin-data-table w-full min-w-[860px] text-left text-xs text-[var(--text-primary)]">
                        <thead className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/60 text-[var(--text-muted)]">
                            <tr>
                                {isSelectMode && (
                                    <th className="w-10 px-3 text-center">
                                        <input
                                            type="checkbox"
                                            checked={isAllPageSelected}
                                            onChange={handleToggleSelectAll}
                                            className="h-4 w-4 rounded border-[var(--border-default)] accent-[var(--nepal-blue)] cursor-pointer"
                                            title="Select all visible rows"
                                        />
                                    </th>
                                )}
                                <th className="w-12 px-3 text-center">#</th>
                                <th className="px-3.5">Citizen / Email</th>
                                <th className="px-3">Status</th>
                                <th className="px-3">Security</th>
                                <th className="px-3 text-center">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort('saved_licenses_count')}
                                        className="group/th inline-flex items-center uppercase cursor-pointer hover:text-[var(--text-primary)]"
                                    >
                                        <span>Cards</span>
                                        <SortIcon active={sortKey === 'saved_licenses_count'} dir={sortDir} />
                                    </button>
                                </th>
                                <th className="px-3 text-center">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort('feedbacks_count')}
                                        className="group/th inline-flex items-center uppercase cursor-pointer hover:text-[var(--text-primary)]"
                                    >
                                        <span>Inquiries</span>
                                        <SortIcon active={sortKey === 'feedbacks_count'} dir={sortDir} />
                                    </button>
                                </th>
                                <th className="px-3">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort('last_login_at')}
                                        className="group/th inline-flex items-center uppercase cursor-pointer hover:text-[var(--text-primary)]"
                                    >
                                        <span>Last Active</span>
                                        <SortIcon active={sortKey === 'last_login_at'} dir={sortDir} />
                                    </button>
                                </th>
                                <th className="px-3">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort('created_at')}
                                        className="group/th inline-flex items-center uppercase cursor-pointer hover:text-[var(--text-primary)]"
                                    >
                                        <span>Joined</span>
                                        <SortIcon active={sortKey === 'created_at'} dir={sortDir} />
                                    </button>
                                </th>
                                <th className="px-3.5 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-[var(--border-default)]/70">
                            {userLoading ? (
                                Array.from({ length: Math.min(userLimit, 6) }).map((_, i) => (
                                    <tr key={`skel-${i}`}>
                                        {isSelectMode && <td className="px-3"><div className="mx-auto h-4 w-4 rounded bg-[var(--bg-secondary)] skeleton-shimmer" /></td>}
                                        <td className="px-3"><div className="mx-auto h-3 w-6 rounded bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                        <td className="px-3.5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="h-8 w-8 rounded-xl bg-[var(--bg-secondary)] skeleton-shimmer shrink-0" />
                                                <div className="space-y-1.5 w-44">
                                                    <div className="h-3.5 w-36 rounded bg-[var(--bg-secondary)] skeleton-shimmer" />
                                                    <div className="h-2.5 w-24 rounded bg-[var(--bg-secondary)] skeleton-shimmer" />
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3"><div className="h-5 w-16 rounded-full bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                        <td className="px-3"><div className="h-5 w-24 rounded-full bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                        <td className="px-3"><div className="mx-auto h-5 w-8 rounded-full bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                        <td className="px-3"><div className="mx-auto h-5 w-8 rounded-full bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                        <td className="px-3"><div className="h-3 w-16 rounded bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                        <td className="px-3"><div className="h-3 w-20 rounded bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                        <td className="px-3.5"><div className="ml-auto h-6 w-28 rounded-lg bg-[var(--bg-secondary)] skeleton-shimmer" /></td>
                                    </tr>
                                ))
                            ) : displayedUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={isSelectMode ? 10 : 9} className="text-center">
                                        <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                                            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)]">
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                                    <circle cx="9" cy="7" r="4" />
                                                </svg>
                                            </div>
                                            <h4 className="text-sm font-bold text-[var(--text-primary)]">No citizen users found</h4>
                                            <p className="text-xs text-[var(--text-muted)]">
                                                {userSearchFilter || userStatusFilter !== 'all' || authFilter !== 'all'
                                                    ? 'Try clearing your active search or filters.'
                                                    : 'Citizens who sign in will appear here.'}
                                            </p>
                                            {(userSearchFilter || userStatusFilter !== 'all' || authFilter !== 'all') && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setUserSearchFilter('')
                                                        setUserStatusFilter('all')
                                                        setAuthFilter('all')
                                                        setUserPage(1)
                                                    }}
                                                    className="mt-1 text-xs font-bold text-[var(--nepal-blue)] hover:underline cursor-pointer"
                                                >
                                                    Reset filters
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                displayedUsers.map((u: AdminUserItem, idx: number) => {
                                    const sn = (userPage - 1) * userLimit + idx + 1
                                    const isSelected = selectedIds.includes(u.id)
                                    return (
                                        <tr
                                            key={u.id}
                                            onClick={() => handleInspectUser(u, 'overview')}
                                            className={`cursor-pointer hover:bg-[var(--bg-secondary)]/55 ${
                                                isSelected ? 'bg-[var(--nepal-blue-soft)]/50' : ''
                                            }`}
                                        >
                                            {isSelectMode && (
                                                <td
                                                    className="w-10 px-3 text-center"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleSelectUser(u.id)}
                                                        className="h-4 w-4 rounded border-[var(--border-default)] accent-[var(--nepal-blue)] cursor-pointer"
                                                    />
                                                </td>
                                            )}

                                            {/* SN */}
                                            <td className="w-12 whitespace-nowrap px-3 text-center font-mono text-[10.5px] font-semibold tabular-nums text-[var(--text-muted)]">
                                                {sn}
                                            </td>

                                            {/* Citizen / Email */}
                                            <td className="px-3.5">
                                                <div className="flex items-center gap-2.5">
                                                    <div
                                                        className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-xs font-bold ${
                                                            u.is_banned
                                                                ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                                                : 'border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue)]/10 text-[var(--nepal-blue)]'
                                                        }`}
                                                    >
                                                        {u.email.charAt(0).toUpperCase()}
                                                        <span
                                                            className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface-primary)] ${
                                                                u.is_banned ? 'bg-rose-500' : 'bg-emerald-500'
                                                            }`}
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-semibold text-[var(--text-primary)] truncate max-w-[200px]">
                                                                {maskEmail(u.email)}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    copyToClipboard(u.email, `email_${u.id}`)
                                                                }}
                                                                className="text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition-colors cursor-pointer shrink-0"
                                                                title="Copy full email"
                                                            >
                                                                {copiedKey === `email_${u.id}` ? (
                                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" className="text-emerald-500">
                                                                        <polyline points="20 6 9 17 4 12" />
                                                                    </svg>
                                                                ) : (
                                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                                                    </svg>
                                                                )}
                                                            </button>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)] font-mono truncate max-w-[220px]">
                                                            {u.name && <span className="font-sans font-medium text-[var(--text-secondary)] truncate">{u.name} ·</span>}
                                                            <span className="truncate">{u.id.slice(0, 14)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Status */}
                                            <td className="px-3 whitespace-nowrap">
                                                {u.is_banned ? (
                                                    <span
                                                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-[10.5px] font-bold text-rose-600 dark:text-rose-400"
                                                        title={u.ban_reason || 'Account suspended'}
                                                    >
                                                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                                        Suspended
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                        Active
                                                    </span>
                                                )}
                                            </td>

                                            {/* Security Method */}
                                            <td className="px-3 whitespace-nowrap">
                                                {u.has_password ? (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                                        </svg>
                                                        <span>Password + OTP</span>
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-sky-700 dark:text-sky-400">
                                                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                                            <rect x="2" y="4" width="20" height="16" rx="2" />
                                                            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                                        </svg>
                                                        <span>OTP Only</span>
                                                    </span>
                                                )}
                                            </td>

                                            {/* Saved Licenses Count (clickable shortcut) */}
                                            <td className="px-3 text-center" onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleInspectUser(u, 'licenses')}
                                                    title={`View ${u.saved_licenses_count} saved license(s)`}
                                                    className={`inline-flex min-w-[30px] items-center justify-center rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums transition cursor-pointer ${
                                                        u.saved_licenses_count > 0
                                                            ? 'border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] hover:bg-[var(--nepal-blue)] hover:text-white'
                                                            : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                                                    }`}
                                                >
                                                    {u.saved_licenses_count}
                                                </button>
                                            </td>

                                            {/* Inquiries Count (clickable shortcut) */}
                                            <td className="px-3 text-center" onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleInspectUser(u, 'feedbacks')}
                                                    title={`View ${u.feedbacks_count} support inquiry(ies)`}
                                                    className={`inline-flex min-w-[30px] items-center justify-center rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums transition cursor-pointer ${
                                                        u.feedbacks_count > 0
                                                            ? 'border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-600 hover:text-white'
                                                            : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                                                    }`}
                                                >
                                                    {u.feedbacks_count}
                                                </button>
                                            </td>

                                            {/* Last Active */}
                                            <td
                                                className="px-3 whitespace-nowrap font-mono text-[11px] tabular-nums text-[var(--text-secondary)]"
                                                title={u.last_login_at ? formatNepalDateTime(u.last_login_at, 'en', true) : 'Never signed in'}
                                            >
                                                {u.last_login_at ? (
                                                    formatTimeAgo(u.last_login_at)
                                                ) : (
                                                    <span className="font-sans text-[var(--text-muted)]">Never</span>
                                                )}
                                            </td>

                                            {/* Joined Date */}
                                            <td
                                                className="px-3 whitespace-nowrap font-mono text-[11px] tabular-nums text-[var(--text-secondary)]"
                                                title={formatNepalDateTime(u.created_at, 'en', true)}
                                            >
                                                {new Date(u.created_at).toLocaleDateString('en-US', {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric',
                                                })}
                                            </td>

                                            {/* Row Actions */}
                                            <td
                                                className="px-3.5 text-right whitespace-nowrap"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleInspectUser(u, 'overview')}
                                                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2 text-[11px] font-semibold text-[var(--nepal-blue)] hover:bg-[var(--nepal-blue)] hover:text-white hover:border-[var(--nepal-blue)] transition cursor-pointer"
                                                        title="Inspect citizen details"
                                                    >
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                            <circle cx="12" cy="12" r="3" />
                                                        </svg>
                                                        <span>Inspect</span>
                                                    </button>

                                                    {u.is_banned ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleUnban(u)}
                                                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                                                            title="Reinstate user account"
                                                        >
                                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                                                                <polyline points="20 6 9 17 4 12" />
                                                            </svg>
                                                            <span>Unban</span>
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => openBanModal(u)}
                                                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                                                            title="Suspend user account"
                                                        >
                                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                                                                <circle cx="12" cy="12" r="10" />
                                                                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                                                            </svg>
                                                            <span>Ban</span>
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteUser(u.id, u.email)}
                                                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 transition cursor-pointer"
                                                        title="Delete user account"
                                                        aria-label={`Delete ${u.email}`}
                                                    >
                                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                            <polyline points="3 6 5 6 21 6" />
                                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination & Summary Footer */}
                {userTotal > 0 && (
                    <AdminPagination
                        currentPage={userPage}
                        totalPages={userTotalPages}
                        totalItems={userTotal}
                        pageSize={userLimit}
                        itemLabel="citizens"
                        loading={userLoading}
                        onPageChange={setUserPage}
                        onPageSizeChange={setUserLimit}
                    />
                )}
            </div>

            {/* 4. BAN USER CONFIRMATION MODAL */}
            {banModalUser && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="ban-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !submittingBan) setBanModalUser(null)
                    }}
                >
                    <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-[var(--surface-primary)] p-6 shadow-2xl space-y-4 animate-rise-in">
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                                </svg>
                            </div>
                            <div className="min-w-0 flex-1">
                                <h3 id="ban-modal-title" className="text-base font-bold text-[var(--text-primary)]">
                                    Suspend Citizen Account
                                </h3>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                                    Target: <strong className="font-mono text-[var(--text-primary)]">{banModalUser.email}</strong>
                                </p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                            Banning this account immediately revokes login access. Attempts to sign in via password or OTP will display the suspension reason below.
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="ban-reason-input" className="block text-xs font-semibold text-[var(--text-secondary)]">
                                Suspension reason (visible to user)
                            </label>
                            <textarea
                                id="ban-reason-input"
                                value={banReasonInput}
                                onChange={(e) => setBanReasonInput(e.target.value)}
                                rows={3}
                                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3 text-xs text-[var(--text-primary)] focus:border-rose-500 focus:outline-none transition"
                                placeholder="Enter reason for suspending this user..."
                            />
                            <div className="flex flex-wrap gap-1.5">
                                {PRESET_BAN_REASONS.map((preset) => (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() => setBanReasonInput(preset.text)}
                                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                                            banReasonInput === preset.text
                                                ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                                : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
                            <button
                                type="button"
                                disabled={submittingBan}
                                onClick={() => setBanModalUser(null)}
                                className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={submittingBan || !banReasonInput.trim()}
                                onClick={confirmBan}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 cursor-pointer"
                            >
                                {submittingBan && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                                <span>{submittingBan ? 'Suspending...' : 'Confirm Ban'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 5. USER DETAIL INSPECTION MODAL */}
            {selectedUser && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="inspect-user-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setSelectedUser(null)
                    }}
                >
                    <div className="w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] shadow-2xl flex flex-col animate-rise-in">
                        {/* Header */}
                        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] p-5 bg-[var(--bg-secondary)]/50">
                            <div className="flex items-center gap-3 min-w-0">
                                <div
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white ${
                                        selectedUser.is_banned ? 'bg-rose-600' : 'bg-[var(--nepal-blue)]'
                                    }`}
                                >
                                    {selectedUser.email.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 id="inspect-user-title" className="text-base font-bold text-[var(--text-primary)] truncate">
                                            {maskEmail(selectedUser.email)}
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard(selectedUser.email, 'modal_email')}
                                            className="text-[var(--text-muted)] hover:text-[var(--nepal-blue)] cursor-pointer"
                                            title="Copy full email"
                                        >
                                            {copiedKey === 'modal_email' ? (
                                                <span className="text-[10.5px] font-bold text-emerald-500">Copied</span>
                                            ) : (
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                                </svg>
                                            )}
                                        </button>
                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${
                                                selectedUser.is_banned
                                                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                            }`}
                                        >
                                            <span className={`h-1.5 w-1.5 rounded-full ${selectedUser.is_banned ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                            {selectedUser.is_banned ? 'Suspended' : 'Active'}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5 font-mono">
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard(selectedUser.id, 'modal_id')}
                                            className="hover:text-[var(--text-primary)] cursor-pointer"
                                            title="Click to copy user ID"
                                        >
                                            {copiedKey === 'modal_id' ? 'ID copied' : selectedUser.id}
                                        </button>
                                        <span>·</span>
                                        <span className="font-sans">Joined {formatNepalDateTime(selectedUser.created_at)}</span>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedUser(null)}
                                aria-label="Close modal"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>

                        {/* Suspension Banner */}
                        {selectedUser.is_banned && (
                            <div className="border-b border-rose-500/25 bg-rose-500/10 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                                <div className="min-w-0">
                                    <span className="font-bold text-rose-700 dark:text-rose-300 block">
                                        Account suspended
                                    </span>
                                    <p className="text-rose-800 dark:text-rose-200 mt-0.5">
                                        {selectedUser.ban_reason || 'No reason recorded.'}
                                    </p>
                                    {selectedUser.banned_at && (
                                        <span className="font-mono text-[10.5px] text-rose-600 dark:text-rose-400">
                                            Since {formatNepalDateTime(selectedUser.banned_at)}
                                        </span>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleUnban(selectedUser)}
                                    className="shrink-0 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
                                >
                                    Reinstate Account
                                </button>
                            </div>
                        )}

                        {/* Tabs */}
                        <div className="flex border-b border-[var(--border-default)] px-5 pt-2.5 gap-5 bg-[var(--surface-primary)]">
                            {(
                                [
                                    { id: 'overview', label: 'Overview', count: null },
                                    {
                                        id: 'licenses',
                                        label: 'Family Licenses',
                                        count: selectedUser.saved_licenses?.length ?? selectedUser.saved_licenses_count,
                                    },
                                    {
                                        id: 'feedbacks',
                                        label: 'Inquiries',
                                        count: selectedUser.feedbacks?.length ?? selectedUser.feedbacks_count,
                                    },
                                ] as const
                            ).map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setDetailTab(tab.id)}
                                    className={`pb-2.5 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                                        detailTab === tab.id
                                            ? 'border-[var(--nepal-blue)] text-[var(--nepal-blue)]'
                                            : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    {tab.count !== null && (
                                        <span className="rounded-full bg-[var(--bg-secondary)] px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums">
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-4">
                            {loadingDetail ? (
                                <div className="flex justify-center py-12">
                                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--nepal-blue)] border-t-transparent" />
                                </div>
                            ) : detailTab === 'overview' ? (
                                <div className="space-y-4 text-xs">
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3">
                                            <span className="text-[11px] text-[var(--text-muted)] block">Saved Cards</span>
                                            <span className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)] block">
                                                {selectedUser.saved_licenses?.length ?? selectedUser.saved_licenses_count}
                                            </span>
                                        </div>
                                        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3">
                                            <span className="text-[11px] text-[var(--text-muted)] block">Inquiries</span>
                                            <span className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)] block">
                                                {selectedUser.feedbacks?.length ?? selectedUser.feedbacks_count}
                                            </span>
                                        </div>
                                        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3">
                                            <span className="text-[11px] text-[var(--text-muted)] block">Auth Method</span>
                                            <span className="mt-1 text-xs font-bold text-[var(--text-primary)] block">
                                                {selectedUser.has_password ? 'Password + OTP' : 'OTP Only'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 divide-y divide-[var(--border-default)]/60">
                                        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                            <span className="text-[var(--text-secondary)]">Full email</span>
                                            <span className="font-mono font-semibold text-[var(--text-primary)] break-all">{selectedUser.email}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                            <span className="text-[var(--text-secondary)]">Display name</span>
                                            <span className="font-medium text-[var(--text-primary)]">{selectedUser.name || 'Not provided'}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                            <span className="text-[var(--text-secondary)]">Registered (NPT)</span>
                                            <span className="font-mono text-[var(--text-primary)]">{formatNepalDateTime(selectedUser.created_at, 'en', true)}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                            <span className="text-[var(--text-secondary)]">Last active (NPT)</span>
                                            <span className="font-mono text-[var(--text-primary)]">
                                                {selectedUser.last_login_at
                                                    ? `${formatNepalDateTime(selectedUser.last_login_at, 'en', true)} (${formatTimeAgo(selectedUser.last_login_at)})`
                                                    : 'Never'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-[var(--border-default)] p-4 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <span className="font-bold text-[var(--text-primary)] block">Access control</span>
                                            <span className="text-[11px] text-[var(--text-secondary)]">
                                                Suspend, reinstate, or permanently remove this citizen account.
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {selectedUser.is_banned ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleUnban(selectedUser)}
                                                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
                                                >
                                                    Reinstate
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => openBanModal(selectedUser)}
                                                    className="rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
                                                >
                                                    Ban Account
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedUser(null)
                                                    handleDeleteUser(selectedUser.id, selectedUser.email)
                                                }}
                                                className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : detailTab === 'licenses' ? (
                                !selectedUser.saved_licenses || selectedUser.saved_licenses.length === 0 ? (
                                    <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                                        No saved family driving licenses yet.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {selectedUser.saved_licenses.map((lic) => {
                                            const isReady = lic.status === 'ready'
                                            const officeInfo = getTransportOfficeByOfficeName(lic.office)
                                            const categories = parseCategoryCodes(lic.category || '')
                                            return (
                                                <div
                                                    key={lic.id}
                                                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                                                >
                                                    <div className="min-w-0 space-y-1.5">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--nepal-blue)]/20 bg-[var(--nepal-blue)]/10 px-2 py-0.5 text-[10.5px] font-bold text-[var(--nepal-blue)]">
                                                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                                                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                                                                    <line x1="7" y1="7" x2="7.01" y2="7" />
                                                                </svg>
                                                                {lic.label}
                                                            </span>
                                                            {lic.holder_name && (
                                                                <span className="font-semibold text-[var(--text-primary)] truncate">
                                                                    {lic.holder_name}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-2 font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                                                            <span>{lic.license_number}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => copyToClipboard(lic.license_number, lic.id)}
                                                                className="text-[var(--text-muted)] hover:text-[var(--nepal-blue)] cursor-pointer"
                                                                title="Copy license number"
                                                            >
                                                                {copiedKey === lic.id ? (
                                                                    <span className="font-sans text-[10px] font-bold text-emerald-500">Copied</span>
                                                                ) : (
                                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                                                    </svg>
                                                                )}
                                                            </button>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                                                            {(officeInfo || lic.office) && (
                                                                <span className="inline-flex items-center gap-1">
                                                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                                        <path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
                                                                    </svg>
                                                                    {officeInfo ? officeInfo.locationEn : lic.office}
                                                                </span>
                                                            )}
                                                            {categories.map((cat) => (
                                                                <span
                                                                    key={cat.code}
                                                                    className="inline-flex items-center gap-1 rounded border border-[var(--border-default)] bg-[var(--surface-primary)] px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                                                                >
                                                                    <VehicleCategoryIcon icon={cat.icon} className="h-3 w-4" />
                                                                    {cat.code}
                                                                </span>
                                                            ))}
                                                            <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                                                                Added {formatNepalDateTime(lic.created_at)}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                                                                isReady
                                                                    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                                    : 'border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                            }`}
                                                        >
                                                            <span className={`h-1.5 w-1.5 rounded-full ${isReady ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                                                            {isReady ? 'Ready' : 'In Queue'}
                                                        </span>
                                                        <span className="text-[10.5px] text-[var(--text-muted)]">
                                                            Alert: {lic.notify_email ? 'On' : 'Off'}
                                                        </span>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )
                            ) : !selectedUser.feedbacks || selectedUser.feedbacks.length === 0 ? (
                                <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                                    No support inquiries submitted by this citizen.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {selectedUser.feedbacks.map((fb) => {
                                        const isResolved = fb.status === 'resolved'
                                        const isInProgress = fb.status === 'in_progress'
                                        return (
                                            <div
                                                key={fb.id}
                                                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/35 p-3.5 text-xs space-y-2"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                                                                isResolved
                                                                    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                                    : isInProgress
                                                                    ? 'border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-400'
                                                                    : 'border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                            }`}
                                                        >
                                                            <span className={`h-1.5 w-1.5 rounded-full ${isResolved ? 'bg-emerald-500' : isInProgress ? 'bg-sky-500' : 'bg-amber-500'}`} />
                                                            {isResolved ? 'Resolved' : isInProgress ? 'In review' : 'Received'}
                                                        </span>
                                                        <span className="font-bold text-[var(--text-primary)] truncate">{fb.subject}</span>
                                                    </div>
                                                    <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                                                        {formatNepalDateTime(fb.created_at)}
                                                    </span>
                                                </div>
                                                <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                                                    {fb.message}
                                                </p>
                                                {fb.admin_notes && (
                                                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                                                        <strong>Admin reply:</strong> {fb.admin_notes}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="border-t border-[var(--border-default)] p-4 bg-[var(--bg-secondary)]/50 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setSelectedUser(null)}
                                className="rounded-xl bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-[var(--surface-primary)] hover:opacity-90 transition cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    )
}
