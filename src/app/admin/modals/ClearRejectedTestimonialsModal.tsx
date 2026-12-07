'use client'

import { useState, useMemo, useEffect } from 'react'
import { TestimonialLog, TestimonialStatsData } from '../types'
import { formatNepalDateTime } from '@/lib/cronHelper'
import DestructiveVerificationBox, { buildDestructiveAuthHeaders } from './DestructiveVerificationBox'

export interface ClearRejectedTestimonialsModalProps {
    isOpen: boolean
    onClose: () => void
    initialLogs?: TestimonialLog[]
    stats?: TestimonialStatsData | null
    privacyMode?: boolean
    onSuccess?: (deletedCount: number, message: string) => void
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

export default function ClearRejectedTestimonialsModal({
    isOpen,
    onClose,
    initialLogs = [],
    stats = null,
    onSuccess,
    showToast = () => {},
}: ClearRejectedTestimonialsModalProps) {
    const [logs, setLogs] = useState<TestimonialLog[]>(() => initialLogs.filter((l) => l.status === 'rejected'))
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

        const fetchRejected = async () => {
            try {
                const res = await fetch(`/api/admin/testimonials?limit=300&page=1&status=rejected`)
                const json = await res.json()
                if (isMounted && json.status === 'success' && Array.isArray(json.data?.testimonials)) {
                    setLogs(json.data.testimonials)
                }
            } catch (err) {
                console.error('Failed to fetch rejected testimonials:', err)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        fetchRejected()
        return () => {
            isMounted = false
        }
    }, [isOpen])

    const filteredLogs = useMemo(() => {
        if (!searchQuery.trim()) return logs

        const q = searchQuery.toLowerCase().trim()
        return logs.filter((l) => {
            const name = (l.name || '').toLowerCase()
            const role = (l.role || '').toLowerCase()
            const msg = (l.message || '').toLowerCase()
            return name.includes(q) || role.includes(q) || msg.includes(q)
        })
    }, [logs, searchQuery])

    const countRejected = stats?.rejectedCount ?? logs.length
    const countApproved = stats?.approvedCount ?? 0
    const countPending = stats?.pendingCount ?? 0
    const totalCount = stats?.total ?? 0

    const handleDeleteSingle = async (item: TestimonialLog) => {
        setDeletingId(item.id)
        try {
            const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' })
            const json = await res.json()
            if (json.status === 'success') {
                setLogs((prev) => prev.filter((x) => x.id !== item.id))
                showToast('Rejected testimonial deleted', 'success')
            } else {
                showToast(json.error || 'Failed to delete testimonial', 'error')
            }
        } catch {
            showToast('Network error while deleting testimonial', 'error')
        } finally {
            setDeletingId(null)
        }
    }

    const requiredPhrase = 'clear all'
    const isVerificationReady =
        confirmPhraseInput.trim().toLowerCase() === requiredPhrase && passwordInput.length > 0

    const handlePurgeAllRejected = async () => {
        if (countRejected === 0 || isDeleting) return
        if (!showConfirmPhrase) {
            setShowConfirmPhrase(true)
            setVerifyError(null)
            return
        }
        if (!isVerificationReady) return

        setIsDeleting(true)
        setVerifyError(null)
        try {
            const res = await fetch(`/api/admin/testimonials?status=rejected`, {
                method: 'DELETE',
                headers: buildDestructiveAuthHeaders(passwordInput),
            })
            const json = await res.json().catch(() => null)

            if (res.ok && json?.status === 'success') {
                const count = countRejected
                const msg = `Purged ${count} rejected testimonial(s)`
                showToast(msg, 'success')
                if (onSuccess) onSuccess(count, msg)
                onClose()
            } else {
                const err = json?.error || 'Failed to purge testimonials'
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
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 shadow-xs">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                <line x1="2" y1="2" x2="22" y2="22" className="text-rose-500" strokeWidth="2.5" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                                    Clear Rejected Testimonials
                                </h2>
                                <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-500">
                                    Declined Reviews
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                Inspect and safely delete citizen testimonials marked as rejected or spam.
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
                        <span className="text-[10px] font-bold uppercase text-rose-500">Rejected to Purge</span>
                        <div className="mt-1 text-base font-black text-rose-500 tabular-nums">{countRejected}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-emerald-500">Approved (Safe)</span>
                        <div className="mt-1 text-base font-black text-emerald-500 tabular-nums">{countApproved}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-amber-500">Pending Review</span>
                        <div className="mt-1 text-base font-black text-amber-500 tabular-nums">{countPending}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Total Submissions</span>
                        <div className="mt-1 text-base font-black text-[var(--text-primary)] tabular-nums">{totalCount}</div>
                    </div>
                </div>

                {/* Search Filter */}
                <div className="mt-3">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by author, role, or review text..."
                        className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                    />
                </div>

                {/* Rejected List */}
                <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 divide-y divide-[var(--border-default)]/60">
                    {loading ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                            Loading rejected testimonials...
                        </div>
                    ) : filteredLogs.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            No rejected testimonials found.
                        </div>
                    ) : (
                        filteredLogs.map((item) => (
                            <div key={item.id} className="p-3 flex items-start justify-between gap-3 text-xs hover:bg-[var(--bg-secondary)]/60 transition">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-[var(--text-primary)]">
                                            {item.name}
                                        </span>
                                        {item.role && (
                                            <span className="text-[11px] text-[var(--text-muted)]">
                                                ({item.role})
                                            </span>
                                        )}
                                        <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-500 uppercase">
                                            Rejected
                                        </span>
                                        <span className="text-amber-500 font-bold text-[11px]">
                                            {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                                        </span>
                                    </div>

                                    <p className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                                        &ldquo;{item.message}&rdquo;
                                    </p>

                                    <div className="mt-1 text-[10px] text-[var(--text-muted)]">
                                        Submitted: {formatNepalDateTime(item.created_at)}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteSingle(item)}
                                    disabled={deletingId === item.id}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition disabled:opacity-50 cursor-pointer shrink-0 mt-0.5"
                                    title="Delete this rejected testimonial"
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
                {showConfirmPhrase && countRejected > 0 && (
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
                        onSubmitShortcut={handlePurgeAllRejected}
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
                            onClick={handlePurgeAllRejected}
                            disabled={countRejected === 0 || isDeleting || (showConfirmPhrase && !isVerificationReady)}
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
                                            ? `Confirm Purge (${countRejected})`
                                            : `Purge ${countRejected} Rejected Testimonials`}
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
