'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { AdminUserItem, AdminUserStatsData } from '../types'
import { formatNepalDateTime } from '@/lib/cronHelper'
import DestructiveVerificationBox, { buildDestructiveAuthHeaders } from './DestructiveVerificationBox'

export interface PruneInactiveUsersModalProps {
    isOpen: boolean
    onClose: () => void
    initialStatus?: 'inactive_30d' | 'banned' | 'all'
    stats?: AdminUserStatsData | null
    privacyMode?: boolean
    onSuccess?: (deletedCount: number, message: string) => void
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

export default function PruneInactiveUsersModal({
    isOpen,
    onClose,
    initialStatus = 'inactive_30d',
    stats = null,
    onSuccess,
    showToast = () => {},
}: PruneInactiveUsersModalProps) {
    const [selectedTab, setSelectedTab] = useState<'inactive_30d' | 'banned' | 'all'>(initialStatus)
    const [users, setUsers] = useState<AdminUserItem[]>([])
    const [loading, setLoading] = useState(true)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [showConfirmPhrase, setShowConfirmPhrase] = useState(false)
    const [confirmPhraseInput, setConfirmPhraseInput] = useState('')
    const [passwordInput, setPasswordInput] = useState('')
    const [verifyError, setVerifyError] = useState<string | null>(null)
    const [currentTime] = useState(() => Date.now())

    useEffect(() => {
        if (!isOpen) return

        let isMounted = true

        const fetchUsers = async () => {
            try {
                const res = await fetch(`/api/admin/users?limit=300&page=1&status=all`)
                const json = await res.json()
                if (isMounted && json.status === 'success' && Array.isArray(json.data?.users)) {
                    setUsers(json.data.users)
                }
            } catch (err) {
                console.error('Failed to fetch users for prune modal:', err)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        fetchUsers()
        return () => {
            isMounted = false
        }
    }, [isOpen])

    const isStaleUser = useCallback((u: AdminUserItem) => {
        if (!u.last_login_at) return true
        return (currentTime - u.last_login_at) > 30 * 86400 * 1000
    }, [currentTime])

    const filteredUsers = useMemo(() => {
        let list = users.filter((u) => {
            if (selectedTab === 'inactive_30d') return isStaleUser(u) && !u.is_banned
            if (selectedTab === 'banned') return !!u.is_banned
            return isStaleUser(u) || !!u.is_banned
        })

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim()
            list = list.filter((u) => {
                const name = (u.name || '').toLowerCase()
                const email = (u.email || '').toLowerCase()
                return name.includes(q) || email.includes(q)
            })
        }

        return list
    }, [users, selectedTab, searchQuery, isStaleUser])

    const countInactive30d = users.filter((u) => isStaleUser(u) && !u.is_banned).length
    const countBanned = stats?.bannedUsersCount ?? users.filter((u) => !!u.is_banned).length
    const countActive = stats?.activeUsers30d ?? users.filter((u) => !isStaleUser(u) && !u.is_banned).length

    const targetCount = selectedTab === 'inactive_30d'
        ? countInactive30d
        : selectedTab === 'banned'
        ? countBanned
        : countInactive30d + countBanned

    const handleDeleteSingle = async (user: AdminUserItem) => {
        setDeletingId(user.id)
        try {
            const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(user.id)}`, { method: 'DELETE' })
            const json = await res.json()
            if (json.status === 'success') {
                setUsers((prev) => prev.filter((x) => x.id !== user.id))
                showToast('Citizen account deleted', 'success')
            } else {
                showToast(json.error || 'Failed to delete user', 'error')
            }
        } catch {
            showToast('Network error while deleting citizen account', 'error')
        } finally {
            setDeletingId(null)
        }
    }

    const requiredPhrase = 'delete all'
    const isVerificationReady =
        confirmPhraseInput.trim().toLowerCase() === requiredPhrase && passwordInput.length > 0

    const handlePurgeAll = async () => {
        if (targetCount === 0 || isDeleting) return
        if (!showConfirmPhrase) {
            setShowConfirmPhrase(true)
            setVerifyError(null)
            return
        }
        if (!isVerificationReady) return

        setIsDeleting(true)
        setVerifyError(null)
        try {
            const idsToDelete = filteredUsers.map((u) => u.id)
            const res = await fetch(
                `/api/admin/users?ids=${encodeURIComponent(idsToDelete.join(','))}&purgeAll=true`,
                {
                    method: 'DELETE',
                    headers: buildDestructiveAuthHeaders(passwordInput),
                }
            )
            const json = await res.json().catch(() => null)

            if (res.ok && json?.status === 'success') {
                const affected = json.data?.affected ?? targetCount
                const msg = `Purged ${affected} ${selectedTab === 'all' ? 'inactive' : selectedTab} citizen accounts`
                showToast(msg, 'success')
                if (onSuccess) onSuccess(affected, msg)
                onClose()
            } else {
                const err = json?.error || 'Failed to purge users'
                setVerifyError(err)
                showToast(err, 'error')
            }
        } catch {
            setVerifyError('Network error during purge')
            showToast('Network error during purge', 'error')
        } finally {
            setIsDeleting(false)
        }
    }

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 dark:bg-black/85 p-2 sm:p-4 backdrop-blur-xl animate-fade-in overflow-y-auto"
            role="dialog"
            aria-modal="true"
        >
            <div className="relative w-full max-w-4xl dev-glass-card rounded-2xl sm:rounded-3xl border border-[var(--border-strong)] bg-[var(--surface-primary)] p-4 sm:p-6 shadow-2xl transition-all">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border-default)]/60 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-xs">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <line x1="17" y1="11" x2="23" y2="11" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                                    Prune Inactive & Unverified Users
                                </h2>
                                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-500">
                                    Citizen Accounts
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                Inspect unverified or banned citizen user profiles and clean up stale registrations safely.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
                        aria-label="Close"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Category Tabs */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => { setSelectedTab('inactive_30d'); setShowConfirmPhrase(false); }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                            selectedTab === 'inactive_30d'
                                ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        <span>Inactive 30d+ ({countInactive30d})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => { setSelectedTab('banned'); setShowConfirmPhrase(false); }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                            selectedTab === 'banned'
                                ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        <span>Banned Accounts ({countBanned})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => { setSelectedTab('all'); setShowConfirmPhrase(false); }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                            selectedTab === 'all'
                                ? 'border-purple-500/40 bg-purple-500/10 text-purple-600 dark:text-purple-400'
                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        <span>All Inactive ({countInactive30d + countBanned})</span>
                    </button>
                </div>

                {/* KPI Metrics */}
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-rose-500">Target To Purge</span>
                        <div className="mt-1 text-base font-black text-rose-500 tabular-nums">{targetCount}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-amber-500">Inactive (30d+)</span>
                        <div className="mt-1 text-base font-black text-amber-500 tabular-nums">{countInactive30d}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-rose-400">Banned Accounts</span>
                        <div className="mt-1 text-base font-black text-rose-400 tabular-nums">{countBanned}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-emerald-500">Active (30d) Safe</span>
                        <div className="mt-1 text-base font-black text-emerald-500 tabular-nums">{countActive}</div>
                    </div>
                </div>

                {/* Search Filter */}
                <div className="mt-3">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by citizen name or email address..."
                        className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                    />
                </div>

                {/* Users List */}
                <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 divide-y divide-[var(--border-default)]/60">
                    {loading ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                            Loading citizen accounts...
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            No matching user accounts found.
                        </div>
                    ) : (
                        filteredUsers.map((item) => (
                            <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-secondary)]/60 transition">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-[var(--text-primary)]">
                                            {item.name || 'Citizen User'}
                                        </span>
                                        <span
                                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase border ${
                                                item.is_banned
                                                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-500'
                                                    : 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                                            }`}
                                        >
                                            {item.is_banned ? 'Banned' : 'Inactive'}
                                        </span>
                                        <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-primary)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                                            {item.has_password ? 'Password' : 'OTP Auth'}
                                        </span>
                                        <span className="text-[11px] text-[var(--text-muted)]">
                                            • {item.saved_licenses_count} family card(s)
                                        </span>
                                    </div>
                                    <div className="mt-1 text-[11px] text-[var(--text-muted)] truncate">
                                        Email: <strong className="text-[var(--text-primary)]">{item.email}</strong>
                                    </div>
                                    <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                                        Joined: {formatNepalDateTime(item.created_at)}
                                        {item.last_login_at && ` • Last active: ${formatNepalDateTime(item.last_login_at)}`}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteSingle(item)}
                                    disabled={deletingId === item.id}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition disabled:opacity-50 cursor-pointer shrink-0"
                                    title="Delete this user account"
                                >
                                    {deletingId === item.id ? (
                                        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
                                    ) : (
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="3 6 5 6 21 6" />
                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {/* 2-Step Verification Panel */}
                {showConfirmPhrase && targetCount > 0 && (
                    <DestructiveVerificationBox
                        className="mt-3"
                        requiredPhrase={requiredPhrase}
                        phraseInput={confirmPhraseInput}
                        onPhraseChange={(val) => {
                            setConfirmPhraseInput(val)
                            if (verifyError) setVerifyError(null)
                        }}
                        passwordInput={passwordInput}
                        onPasswordChange={(val) => {
                            setPasswordInput(val)
                            if (verifyError) setVerifyError(null)
                        }}
                        requirePassword={true}
                        error={verifyError}
                        disabled={isDeleting}
                        onSubmitShortcut={handlePurgeAll}
                    />
                )}

                {/* Footer Controls */}
                <div className="mt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[var(--border-default)]/60 pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isDeleting}
                        className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>

                    <div className="flex items-center justify-end gap-2">
                        {showConfirmPhrase && (
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => {
                                    setShowConfirmPhrase(false)
                                    setConfirmPhraseInput('')
                                    setPasswordInput('')
                                    setVerifyError(null)
                                }}
                                className="rounded-xl border border-[var(--border-default)] px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                            >
                                Back
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handlePurgeAll}
                            disabled={targetCount === 0 || isDeleting || (showConfirmPhrase && !isVerificationReady)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-rose-700 active:scale-95 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {isDeleting ? (
                                <>
                                    <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                    <span>Purging...</span>
                                </>
                            ) : (
                                <>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                    </svg>
                                    <span>
                                        {showConfirmPhrase
                                            ? `Confirm Purge (${targetCount})`
                                            : `Purge ${targetCount} ${selectedTab === 'all' ? 'Inactive' : selectedTab} Users`}
                                    </span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
