'use client'

import { useState, useMemo, useEffect } from 'react'
import { PushSubscriptionLog, PushStatsData } from '../types'
import { maskLicenseNumber } from '../helpers'
import { formatNepalDateTime } from '@/lib/cronHelper'
import DestructiveVerificationBox, { buildDestructiveAuthHeaders } from './DestructiveVerificationBox'

export interface CleanInactivePushModalProps {
    isOpen: boolean
    onClose: () => void
    initialStatus?: 'expired' | 'unsubscribed' | 'all'
    stats?: PushStatsData | null
    privacyMode?: boolean
    onSuccess?: (deletedCount: number, message: string) => void
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

export default function CleanInactivePushModal({
    isOpen,
    onClose,
    initialStatus = 'expired',
    stats = null,
    privacyMode = true,
    onSuccess,
    showToast = () => {},
}: CleanInactivePushModalProps) {
    const [selectedTab, setSelectedTab] = useState<'expired' | 'unsubscribed' | 'all'>(initialStatus)
    const [logs, setLogs] = useState<PushSubscriptionLog[]>([])
    const [loading, setLoading] = useState(true)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [revealLicenses, setRevealLicenses] = useState(!privacyMode)
    const [showConfirmPhrase, setShowConfirmPhrase] = useState(false)
    const [confirmPhraseInput, setConfirmPhraseInput] = useState('')
    const [passwordInput, setPasswordInput] = useState('')
    const [verifyError, setVerifyError] = useState<string | null>(null)

    useEffect(() => {
        if (!isOpen) return

        let isMounted = true

        const fetchLogs = async () => {
            try {
                const res = await fetch(`/api/admin/push?limit=200&page=1&status=all`)
                const json = await res.json()
                if (isMounted && json.status === 'success' && Array.isArray(json.data?.logs)) {
                    setLogs(json.data.logs)
                }
            } catch (err) {
                console.error('Failed to fetch push logs for cleanup modal:', err)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        fetchLogs()
        return () => {
            isMounted = false
        }
    }, [isOpen])

    const filteredLogs = useMemo(() => {
        let list = logs.filter((log) => {
            if (selectedTab === 'expired') return log.status === 'expired'
            if (selectedTab === 'unsubscribed') return log.status === 'unsubscribed'
            return log.status === 'expired' || log.status === 'unsubscribed'
        })

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim()
            list = list.filter((l) => {
                const lic = (l.license_number || '').toLowerCase()
                const ep = (l.endpoint || '').toLowerCase()
                const ua = (l.user_agent || '').toLowerCase()
                return lic.includes(q) || ep.includes(q) || ua.includes(q)
            })
        }

        return list
    }, [logs, selectedTab, searchQuery])

    const countExpired = stats?.expired ?? logs.filter((l) => l.status === 'expired').length
    const countUnsubscribed = stats?.unsubscribed ?? logs.filter((l) => l.status === 'unsubscribed').length
    const countActive = stats?.active ?? logs.filter((l) => l.status === 'active').length

    const targetCount = selectedTab === 'expired'
        ? countExpired
        : selectedTab === 'unsubscribed'
        ? countUnsubscribed
        : countExpired + countUnsubscribed

    const handleDeleteSingle = async (item: PushSubscriptionLog) => {
        setDeletingId(item.id)
        try {
            const res = await fetch(`/api/admin/push?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' })
            const json = await res.json()
            if (json.status === 'success') {
                setLogs((prev) => prev.filter((x) => x.id !== item.id))
                showToast('Push subscription deleted', 'success')
            } else {
                showToast(json.error || 'Failed to delete subscription', 'error')
            }
        } catch {
            showToast('Network error while deleting subscription', 'error')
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
            const statusParam = selectedTab === 'all' ? 'all_inactive' : selectedTab
            const res = await fetch(`/api/admin/push?status=${statusParam}`, {
                method: 'DELETE',
                headers: buildDestructiveAuthHeaders(passwordInput),
            })
            const json = await res.json().catch(() => null)

            if (res.ok && json?.status === 'success') {
                const affected = json.data?.affected ?? targetCount
                const msg = `Purged ${affected} ${selectedTab === 'all' ? 'inactive' : selectedTab} push subscriptions`
                showToast(msg, 'success')
                if (onSuccess) onSuccess(affected, msg)
                onClose()
            } else {
                const err = json?.error || 'Failed to purge subscriptions'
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
                                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                                <line x1="2" y1="2" x2="22" y2="22" className="text-rose-500" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                                    Clean Inactive Push Subscriptions
                                </h2>
                                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-500">
                                    Device Tokens
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                Review and safely purge expired browser endpoints and unsubscribed device tokens.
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

                {/* Tabs */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => { setSelectedTab('expired'); setShowConfirmPhrase(false); }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                            selectedTab === 'expired'
                                ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        <span>Expired Endpoints ({countExpired})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => { setSelectedTab('unsubscribed'); setShowConfirmPhrase(false); }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                            selectedTab === 'unsubscribed'
                                ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        <span>Unsubscribed ({countUnsubscribed})</span>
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
                        <span>All Inactive ({countExpired + countUnsubscribed})</span>
                    </button>
                </div>

                {/* KPI Metrics */}
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Target To Purge</span>
                        <div className="mt-1 text-base font-black text-rose-500 tabular-nums">{targetCount}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Expired Tokens</span>
                        <div className="mt-1 text-base font-black text-amber-500 tabular-nums">{countExpired}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Unsubscribed</span>
                        <div className="mt-1 text-base font-black text-rose-400 tabular-nums">{countUnsubscribed}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-emerald-500">Active (Safe)</span>
                        <div className="mt-1 text-base font-black text-emerald-500 tabular-nums">{countActive}</div>
                    </div>
                </div>

                {/* Search & Privacy Filter */}
                <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                    <div className="relative w-full sm:w-80">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter by license, device, or endpoint..."
                            className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setRevealLicenses((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                        <span>{revealLicenses ? 'Hide License Numbers' : 'Unmask License Numbers'}</span>
                    </button>
                </div>

                {/* Subscriptions List */}
                <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 divide-y divide-[var(--border-default)]/60">
                    {loading ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                            Loading inactive push tokens...
                        </div>
                    ) : filteredLogs.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            No matching inactive push subscriptions found.
                        </div>
                    ) : (
                        filteredLogs.map((item) => (
                            <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-secondary)]/60 transition">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-[var(--text-primary)]">
                                            {item.user_agent ? (item.user_agent.includes('Android') ? 'Android Device' : item.user_agent.includes('iPhone') || item.user_agent.includes('iPad') ? 'Apple iOS (PWA)' : item.user_agent.includes('Windows') ? 'Windows PC' : item.user_agent.includes('Macintosh') ? 'Mac Device' : 'Web Browser') : 'Web Device'}
                                        </span>
                                        <span
                                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase border ${
                                                item.status === 'expired'
                                                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                                                    : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                        {item.license_number && (
                                            <span className="font-mono text-[11px] text-[var(--nepal-blue)]">
                                                {revealLicenses ? item.license_number : maskLicenseNumber(item.license_number, true)}
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-1 text-[11px] text-[var(--text-muted)] truncate max-w-md sm:max-w-xl font-mono">
                                        Endpoint: {item.endpoint}
                                    </div>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[var(--text-muted)]">
                                        <span>Subscribed: {formatNepalDateTime(item.created_at)}</span>
                                        {item.expired_at && (
                                            <span>Expired: {formatNepalDateTime(item.expired_at)}</span>
                                        )}
                                        {item.last_status_code && (
                                            <span className="rounded bg-rose-500/10 px-1 py-0.5 font-mono text-[9.5px] font-semibold text-rose-500">
                                                HTTP {item.last_status_code}
                                            </span>
                                        )}
                                    </div>
                                    {item.last_error && (
                                        <div className="mt-0.5 text-[10px] text-rose-500/90 truncate max-w-md sm:max-w-xl" title={item.last_error}>
                                            Reason: {item.last_error}
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteSingle(item)}
                                    disabled={deletingId === item.id}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition disabled:opacity-50 cursor-pointer shrink-0"
                                    title="Delete this subscription"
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
                                            : `Purge ${targetCount} ${selectedTab === 'all' ? 'Inactive' : selectedTab} Subscriptions`}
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
