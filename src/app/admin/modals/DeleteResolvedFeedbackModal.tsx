'use client'

import { useState, useMemo, useEffect } from 'react'
import { FeedbackLog, FeedbackStatsData } from '../types'
import { formatNepalDateTime } from '@/lib/cronHelper'
import DestructiveVerificationBox, { buildDestructiveAuthHeaders } from './DestructiveVerificationBox'

export interface DeleteResolvedFeedbackModalProps {
    isOpen: boolean
    onClose: () => void
    initialLogs?: FeedbackLog[]
    stats?: FeedbackStatsData | null
    privacyMode?: boolean
    onSuccess?: (deletedCount: number, message: string) => void
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

export default function DeleteResolvedFeedbackModal({
    isOpen,
    onClose,
    initialLogs = [],
    stats = null,
    onSuccess,
    showToast = () => {},
}: DeleteResolvedFeedbackModalProps) {
    const [logs, setLogs] = useState<FeedbackLog[]>(() => initialLogs.filter((l) => l.status === 'resolved'))
    const [loading, setLoading] = useState(true)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [showConfirmPhrase, setShowConfirmPhrase] = useState(false)
    const [confirmPhraseInput, setConfirmPhraseInput] = useState('')
    const [passwordInput, setPasswordInput] = useState('')
    const [verifyError, setVerifyError] = useState<string | null>(null)

    useEffect(() => {
        if (!isOpen) return

        let isMounted = true

        const fetchResolved = async () => {
            try {
                const res = await fetch(`/api/admin/feedback?limit=300&page=1&status=resolved`)
                const json = await res.json()
                if (isMounted && json.status === 'success' && Array.isArray(json.data?.logs)) {
                    setLogs(json.data.logs)
                }
            } catch (err) {
                console.error('Failed to fetch resolved feedbacks:', err)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        fetchResolved()
        return () => {
            isMounted = false
        }
    }, [isOpen])

    const filteredLogs = useMemo(() => {
        if (!searchQuery.trim()) return logs

        const q = searchQuery.toLowerCase().trim()
        return logs.filter((l) => {
            const subj = (l.subject || '').toLowerCase()
            const name = (l.name || '').toLowerCase()
            const email = (l.email || '').toLowerCase()
            const msg = (l.message || '').toLowerCase()
            const cat = (l.category || '').toLowerCase()
            return subj.includes(q) || name.includes(q) || email.includes(q) || msg.includes(q) || cat.includes(q)
        })
    }, [logs, searchQuery])

    const countResolved = stats?.resolvedCount ?? logs.length
    const countNew = stats?.newCount ?? 0
    const countInProgress = stats?.inProgressCount ?? 0
    const totalCount = stats?.total ?? (countResolved + countNew + countInProgress)

    const handleDeleteSingle = async (item: FeedbackLog) => {
        setDeletingId(item.id)
        try {
            const res = await fetch(`/api/admin/feedback?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' })
            const json = await res.json()
            if (json.status === 'success') {
                setLogs((prev) => prev.filter((x) => x.id !== item.id))
                showToast('Resolved feedback deleted', 'success')
            } else {
                showToast(json.error || 'Failed to delete feedback', 'error')
            }
        } catch {
            showToast('Network error while deleting feedback', 'error')
        } finally {
            setDeletingId(null)
        }
    }

    const requiredPhrase = 'delete all'
    const isVerificationReady =
        confirmPhraseInput.trim().toLowerCase() === requiredPhrase && passwordInput.length > 0

    const handlePurgeAllResolved = async () => {
        if (countResolved === 0 || isDeleting) return
        if (!showConfirmPhrase) {
            setShowConfirmPhrase(true)
            setVerifyError(null)
            return
        }
        if (!isVerificationReady) return

        setIsDeleting(true)
        setVerifyError(null)
        try {
            const res = await fetch(`/api/admin/feedback?status=resolved`, {
                method: 'DELETE',
                headers: buildDestructiveAuthHeaders(passwordInput),
            })
            const json = await res.json().catch(() => null)

            if (res.ok && json?.status === 'success') {
                const count = countResolved
                const msg = `Purged ${count} resolved feedback entries`
                showToast(msg, 'success')
                if (onSuccess) onSuccess(count, msg)
                onClose()
            } else {
                const err = json?.error || 'Failed to purge resolved feedback'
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
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-xs">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                <polyline points="9 11 12 14 22 4" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                                    Delete Resolved Feedback
                                </h2>
                                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-500">
                                    Resolved Inquiries
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                Inspect all solved and answered feedback tickets before permanently purging them.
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

                {/* KPI Metrics */}
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-rose-500">Resolved to Purge</span>
                        <div className="mt-1 text-base font-black text-rose-500 tabular-nums">{countResolved}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-emerald-500">New Pending (Safe)</span>
                        <div className="mt-1 text-base font-black text-emerald-500 tabular-nums">{countNew}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-amber-500">In Progress (Safe)</span>
                        <div className="mt-1 text-base font-black text-amber-500 tabular-nums">{countInProgress}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Total Feedback</span>
                        <div className="mt-1 text-base font-black text-[var(--text-primary)] tabular-nums">{totalCount}</div>
                    </div>
                </div>

                {/* Search Filter */}
                <div className="mt-3">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by subject, citizen email, sender name, or inquiry details..."
                        className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                    />
                </div>

                {/* Resolved Items List */}
                <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 divide-y divide-[var(--border-default)]/60">
                    {loading ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                            Loading resolved feedback records...
                        </div>
                    ) : filteredLogs.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            No resolved feedback records found matching your filter.
                        </div>
                    ) : (
                        filteredLogs.map((item) => (
                            <div key={item.id} className="p-3 flex items-start justify-between gap-3 text-xs hover:bg-[var(--bg-secondary)]/60 transition">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-[var(--text-primary)]">
                                            {item.subject}
                                        </span>
                                        <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                            {item.category || 'general'}
                                        </span>
                                        <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-500 uppercase">
                                            Resolved
                                        </span>
                                    </div>

                                    <p className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                                        {item.message}
                                    </p>

                                    <div className="mt-1 flex items-center gap-3 text-[10px] text-[var(--text-muted)]">
                                        <span>From: <strong className="text-[var(--text-primary)]">{item.name || 'Anonymous'}</strong> ({item.email})</span>
                                        <span>•</span>
                                        <span>Date: {formatNepalDateTime(item.created_at)}</span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteSingle(item)}
                                    disabled={deletingId === item.id}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition disabled:opacity-50 cursor-pointer shrink-0 mt-0.5"
                                    title="Delete this resolved entry"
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
                {showConfirmPhrase && countResolved > 0 && (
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
                        onSubmitShortcut={handlePurgeAllResolved}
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
                            onClick={handlePurgeAllResolved}
                            disabled={countResolved === 0 || isDeleting || (showConfirmPhrase && !isVerificationReady)}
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
                                            ? `Confirm Purge (${countResolved})`
                                            : `Purge ${countResolved} Resolved Feedback`}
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
