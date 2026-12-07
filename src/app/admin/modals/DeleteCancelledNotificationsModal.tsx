'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { formatTimeAgo, maskLicenseNumber } from '../helpers'
import { formatNepalDateTime } from '@/lib/cronHelper'
import { NotificationLog, NotificationStatsData } from '../types'
import DestructiveVerificationBox, { buildDestructiveAuthHeaders } from './DestructiveVerificationBox'

interface DeleteCancelledNotificationsModalProps {
    isOpen: boolean
    onClose: () => void
    initialLogs?: NotificationLog[]
    stats?: NotificationStatsData | null
    privacyMode?: boolean
    onSuccess?: (deletedCount: number, message: string) => void
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

export default function DeleteCancelledNotificationsModal({
    isOpen,
    onClose,
    initialLogs = [],
    stats = null,
    privacyMode = true,
    onSuccess = () => {},
    showToast = () => {},
}: DeleteCancelledNotificationsModalProps) {
    const [cancelledList, setCancelledList] = useState<NotificationLog[]>([])
    const [loading, setLoading] = useState(true)
    const [deletingAll, setDeletingAll] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [unmaskAll, setUnmaskAll] = useState(false)
    const [copiedKey, setCopiedKey] = useState<string | null>(null)
    const [confirmPhase, setConfirmPhase] = useState(false)
    const [phraseInput, setPhraseInput] = useState('')
    const [passwordInput, setPasswordInput] = useState('')
    const [verifyError, setVerifyError] = useState<string | null>(null)

    // Load all cancelled subscriptions from API
    useEffect(() => {
        if (!isOpen) return

        let ignore = false
        const loadCancelled = async () => {
            try {
                // If initialLogs has cancelled items, prefill immediately
                const prefilled = initialLogs.filter((l) => l.status === 'cancelled')
                if (prefilled.length > 0 && !ignore) {
                    setCancelledList(prefilled)
                }

                const res = await fetch('/api/admin/notifications?status=cancelled&limit=500')
                const json = await res.json().catch(() => null)
                if (!ignore) {
                    if (res.ok && json?.data?.logs) {
                        setCancelledList(json.data.logs)
                    } else if (prefilled.length === 0) {
                        showToast('Failed to load cancelled subscriptions preview', 'error')
                    }
                    setLoading(false)
                }
            } catch {
                if (!ignore) {
                    setLoading(false)
                }
            }
        }

        loadCancelled()
        return () => {
            ignore = true
        }
    }, [isOpen, initialLogs, showToast])

    // Escape key listener to close modal
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !deletingAll && !deletingId) {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, deletingAll, deletingId, onClose])

    const copyToClipboard = (text: string, key: string) => {
        navigator.clipboard?.writeText(text)
        setCopiedKey(key)
        showToast(`Copied ${text}`, 'info')
        setTimeout(() => setCopiedKey(null), 1800)
    }

    // Filter cancelled list based on search query
    const filteredList = useMemo(() => {
        const query = searchQuery.trim().toLowerCase()
        if (!query) return cancelledList
        return cancelledList.filter(
            (item) =>
                item.email.toLowerCase().includes(query) ||
                item.license_number.toLowerCase().includes(query) ||
                (item.holder_name && item.holder_name.toLowerCase().includes(query)) ||
                (item.office && item.office.toLowerCase().includes(query))
        )
    }, [cancelledList, searchQuery])

    // Unique emails count
    const uniqueEmailsCount = useMemo(() => {
        return new Set(cancelledList.map((item) => item.email.toLowerCase())).size
    }, [cancelledList])

    const displayLicense = (license: string) => {
        const isPrivate = privacyMode && !unmaskAll
        return maskLicenseNumber(license, isPrivate)
    }

    // Delete single cancelled subscription item
    const handleDeleteSingle = async (id: string, email: string) => {
        if (deletingId || deletingAll) return
        setDeletingId(id)
        try {
            const res = await fetch(`/api/admin/notifications?id=${encodeURIComponent(id)}`, {
                method: 'DELETE',
            })
            if (res.ok) {
                setCancelledList((prev) => prev.filter((item) => item.id !== id))
                showToast(`Deleted cancelled subscription for ${email}`, 'success')
                onSuccess(1, `Deleted cancelled subscription for ${email}`)
            } else {
                showToast(`Failed to delete subscription for ${email}`, 'error')
            }
        } catch {
            showToast('Network error while deleting subscription', 'error')
        } finally {
            setDeletingId(null)
        }
    }

    // Purge all cancelled subscriptions
    const requiredPhrase = 'delete all'
    const isVerificationReady =
        phraseInput.trim().toLowerCase() === requiredPhrase && passwordInput.length > 0

    const handlePurgeAll = async () => {
        if (deletingAll || cancelledList.length === 0 || !isVerificationReady) return
        setDeletingAll(true)
        setVerifyError(null)
        try {
            const res = await fetch('/api/admin/notifications?status=cancelled', {
                method: 'DELETE',
                headers: buildDestructiveAuthHeaders(passwordInput),
            })
            const data = await res.json().catch(() => null)
            if (res.ok) {
                const count = cancelledList.length
                showToast(`Successfully deleted all ${count.toLocaleString()} cancelled email notification subscriptions!`, 'success')
                onSuccess(count, `Purged all ${count} cancelled notifications`)
                setCancelledList([])
                onClose()
            } else {
                const err = data?.error || 'Failed to purge cancelled subscriptions'
                setVerifyError(err)
                showToast(err, 'error')
            }
        } catch {
            setVerifyError('Network error while purging cancelled subscriptions')
            showToast('Network error while purging cancelled subscriptions', 'error')
        } finally {
            setDeletingAll(false)
        }
    }

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 dark:bg-black/85 p-0 sm:p-4 backdrop-blur-xl animate-fade-in"
            onClick={() => {
                if (!deletingAll && !deletingId) onClose()
            }}
            role="dialog"
            aria-modal="true"
        >
            <div
                className="relative w-full max-w-4xl rounded-t-[28px] sm:rounded-3xl border border-white/15 dark:border-white/10 bg-[var(--surface-primary)] shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Mobile grabber bar */}
                <div className="mx-auto mt-2 mb-1 h-1 w-12 rounded-full bg-[var(--border-strong)] sm:hidden shrink-0" />

                {/* MODAL HEADER (Sticky Top) */}
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border-default)] p-4 sm:p-6 shrink-0 bg-[var(--surface-primary)]/90 backdrop-blur-md z-10">
                    <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                        <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-400 shadow-xs">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                                    Review &amp; Purge Cancelled Subscriptions
                                </h2>
                                {!loading && (
                                    <span className="rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 text-[11px] font-mono font-bold text-rose-700 dark:text-rose-300">
                                        {cancelledList.length.toLocaleString()} cancelled records
                                    </span>
                                )}
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                                Below is the complete list of citizen email subscriptions marked as <strong>cancelled / unsubscribed</strong>. Active subscribers in the printing queue are safe and will not be touched.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={deletingAll || Boolean(deletingId)}
                        className="rounded-xl p-2 text-[var(--text-muted)] transition hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
                        title="Close modal (Esc)"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* MODAL BODY (Scrollable) */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5">
                    {/* 1. METRICS OVERVIEW CARDS */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 dark:bg-rose-500/5 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider block">
                                Cancelled To Purge
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-[var(--error)] tabular-nums">
                                {loading ? '...' : cancelledList.length.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-rose-600/80 dark:text-rose-400/80 mt-0.5 block">
                                Unsubscribed by citizen
                            </span>
                        </div>

                        <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/50 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                                Unique Emails
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-[var(--nepal-blue)] tabular-nums">
                                {loading ? '...' : uniqueEmailsCount.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
                                Distinct email recipients
                            </span>
                        </div>

                        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/5 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                                Active In-Queue (Safe)
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-[var(--success)] tabular-nums">
                                {stats ? stats.pending.toLocaleString() : 'Safe'}
                            </span>
                            <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5 block">
                                Not deleted • In queue
                            </span>
                        </div>

                        <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/50 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                                Delivered (Safe)
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-[var(--text-primary)] tabular-nums">
                                {stats ? stats.sent.toLocaleString() : '0'}
                            </span>
                            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
                                Historical print alerts sent
                            </span>
                        </div>
                    </div>

                    {/* 2. SEARCH & PRIVACY CONTROLS */}
                    <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/40 p-3 sm:p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                        <div className="relative flex-1">
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                                aria-hidden="true"
                            >
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search cancelled emails, license numbers, or holder names..."
                                className="h-8.5 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] pl-8.5 pr-8 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                        <line x1="18" y1="6" x2="6" y2="18" />
                                        <line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            {privacyMode && (
                                <button
                                    type="button"
                                    onClick={() => setUnmaskAll((prev) => !prev)}
                                    className={`inline-flex h-8.5 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition active:scale-95 cursor-pointer ${
                                        unmaskAll
                                            ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold'
                                            : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)]'
                                    }`}
                                >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                    <span>{unmaskAll ? 'Mask License' : 'Unmask License'}</span>
                                </button>
                            )}
                            <span className="text-xs font-mono text-[var(--text-muted)] px-1">
                                Showing {filteredList.length} of {cancelledList.length}
                            </span>
                        </div>
                    </div>

                    {/* 3. SCROLLABLE LIST OF CANCELLED SUBSCRIPTIONS */}
                    <div className="space-y-2.5">
                        {loading ? (
                            <div className="py-16 text-center text-xs text-[var(--text-muted)]">
                                <div className="flex flex-col items-center justify-center gap-2.5">
                                    <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                                    <span>Loading cancelled subscriptions...</span>
                                </div>
                            </div>
                        ) : filteredList.length === 0 ? (
                            <div className="py-14 text-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 p-6 text-xs text-[var(--text-muted)]">
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <span className="text-3xl">🎉</span>
                                    <p className="font-bold text-sm text-[var(--text-primary)]">
                                        {searchQuery ? 'No matching cancelled records found' : 'No cancelled subscriptions to delete!'}
                                    </p>
                                    <p className="text-[11px] max-w-sm">
                                        {searchQuery
                                            ? 'Try searching with a different email address or license number.'
                                            : 'There are currently 0 cancelled subscriptions in the database.'}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--surface-primary)] overflow-hidden divide-y divide-[var(--border-default)]/60 shadow-xs">
                                {filteredList.map((item, idx) => {
                                    const isDeletingThis = deletingId === item.id
                                    return (
                                        <div
                                            key={item.id}
                                            className="p-3.5 sm:p-4 hover:bg-[var(--bg-secondary)]/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1">
                                                {/* Top row: SN + Email + Copy */}
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="rounded-lg bg-[var(--bg-secondary)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--text-muted)]">
                                                        #{idx + 1}
                                                    </span>
                                                    <span className="font-mono text-xs font-bold text-[var(--nepal-blue)]">
                                                        {item.email}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => copyToClipboard(item.email, `c-em-${item.id}`)}
                                                        className="text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer p-0.5"
                                                        title="Copy email"
                                                    >
                                                        {copiedKey === `c-em-${item.id}` ? (
                                                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-500">
                                                            <polyline points="20 6 9 17 4 12" />
                                                          </svg>
                                                        ) : (
                                                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                                          </svg>
                                                        )}
                                                    </button>
                                                    <span className="rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                                        Unsubscribed
                                                    </span>
                                                </div>

                                                {/* Middle row: License + Holder info */}
                                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                                                        License: {displayLicense(item.license_number)}
                                                    </span>
                                                    {item.holder_name && (
                                                        <span className="text-[var(--text-secondary)] font-medium">
                                                            • {item.holder_name}
                                                        </span>
                                                    )}
                                                    {item.office && (
                                                        <span className="text-[var(--text-muted)] text-[11px]">
                                                            ({item.office})
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Bottom row: Subscribed & Cancelled timestamps */}
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[var(--text-muted)]">
                                                    <span>Subscribed: {formatNepalDateTime(item.created_at)} ({formatTimeAgo(item.created_at)})</span>
                                                    {item.cancelled_at && (
                                                        <span className="text-rose-600/90 dark:text-rose-400/90 font-medium">
                                                            • Cancelled: {formatNepalDateTime(item.cancelled_at)} ({formatTimeAgo(item.cancelled_at)})
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Single Delete Action */}
                                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                                <button
                                                    type="button"
                                                    disabled={isDeletingThis || deletingAll}
                                                    onClick={() => handleDeleteSingle(item.id, item.email)}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 text-xs font-semibold text-[var(--text-muted)] transition hover:border-[var(--error-border)] hover:bg-[var(--error-bg)] hover:text-[var(--error)] active:scale-95 disabled:opacity-50 cursor-pointer shadow-2xs"
                                                    title="Permanently delete this individual cancelled subscription"
                                                >
                                                    {isDeletingThis ? (
                                                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-[var(--error)] border-t-transparent" />
                                                    ) : (
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                                            <polyline points="3 6 5 6 21 6" />
                                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                                        </svg>
                                                    )}
                                                    <span>Delete</span>
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* 2-Step Verification Panel when Purge Confirm is active */}
                {confirmPhase && cancelledList.length > 0 && (
                    <div className="border-t border-[var(--border-default)] px-4 sm:px-6 py-3.5 bg-[var(--surface-primary)] shrink-0">
                        <DestructiveVerificationBox
                            requiredPhrase={requiredPhrase}
                            phraseInput={phraseInput}
                            onPhraseChange={(val) => {
                                setPhraseInput(val)
                                if (verifyError) setVerifyError(null)
                            }}
                            passwordInput={passwordInput}
                            onPasswordChange={(val) => {
                                setPasswordInput(val)
                                if (verifyError) setVerifyError(null)
                            }}
                            requirePassword={true}
                            error={verifyError}
                            disabled={deletingAll}
                            onSubmitShortcut={handlePurgeAll}
                        />
                    </div>
                )}

                {/* MODAL FOOTER (Sticky Bottom) */}
                <div className="border-t border-[var(--border-default)] p-4 sm:p-5 shrink-0 bg-[var(--surface-primary)]/90 backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="text-xs text-[var(--text-muted)]">
                        {cancelledList.length > 0 ? (
                            <span>
                                Purging will permanently erase these <strong>{cancelledList.length}</strong> unsubscribed records from database storage.
                            </span>
                        ) : (
                            <span>No cancelled records to purge.</span>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={deletingAll || Boolean(deletingId)}
                            className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 text-xs font-bold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] cursor-pointer"
                        >
                            Close
                        </button>

                        {cancelledList.length > 0 && (
                            confirmPhase ? (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setConfirmPhase(false)
                                            setPhraseInput('')
                                            setPasswordInput('')
                                            setVerifyError(null)
                                        }}
                                        disabled={deletingAll}
                                        className="h-9 rounded-xl border border-[var(--border-default)] px-3 text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
                                    >
                                        Back
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handlePurgeAll}
                                        disabled={deletingAll || !isVerificationReady}
                                        className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 text-xs font-bold text-white shadow-xs transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        {deletingAll ? (
                                            <>
                                                <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                                <span>Purging All...</span>
                                            </>
                                        ) : (
                                            <>
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                                    <polyline points="3 6 5 6 21 6" />
                                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                                </svg>
                                                <span>Confirm Purge ({cancelledList.length})</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmPhase(true)}
                                    disabled={deletingAll || cancelledList.length === 0}
                                    className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-600 hover:bg-rose-700 px-4 text-xs font-bold text-white shadow-xs transition active:scale-95 disabled:opacity-50 cursor-pointer"
                                >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                    </svg>
                                    <span>Purge All Cancelled ({cancelledList.length})</span>
                                </button>
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
