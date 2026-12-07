'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { formatTimeAgo, maskLicenseNumber, maskIpAddress } from '../helpers'
import { formatNepalDateTime } from '@/lib/cronHelper'
import { AdminOcrLog, AdminOcrStatsData } from '../types'
import DestructiveVerificationBox, { buildDestructiveAuthHeaders } from './DestructiveVerificationBox'

interface ClearOcrLogsModalProps {
    isOpen: boolean
    onClose: () => void
    initialStatus?: 'not_found' | 'errors' | 'success' | 'all'
    stats?: AdminOcrStatsData | null
    privacyMode?: boolean
    onSuccess?: (deletedCount: number, message: string) => void
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

export default function ClearOcrLogsModal({
    isOpen,
    onClose,
    initialStatus = 'not_found',
    stats = null,
    privacyMode = true,
    onSuccess = () => {},
    showToast = () => {},
}: ClearOcrLogsModalProps) {
    const [activeCategory, setActiveCategory] = useState<'not_found' | 'errors' | 'success' | 'all'>(initialStatus)
    const [logs, setLogs] = useState<AdminOcrLog[]>([])
    const [loading, setLoading] = useState(true)
    const [deletingAll, setDeletingAll] = useState(false)
    const [deletingId, setDeletingId] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [unmaskAll, setUnmaskAll] = useState(false)
    const [confirmPhase, setConfirmPhase] = useState(false)
    const [phraseInput, setPhraseInput] = useState('')
    const [passwordInput, setPasswordInput] = useState('')
    const [verifyError, setVerifyError] = useState<string | null>(null)

    // Load matching logs from API
    useEffect(() => {
        if (!isOpen) return

        let ignore = false
        const loadLogs = async () => {
            setLoading(true)
            try {
                // Determine status query param
                const statusParam = activeCategory === 'errors' ? 'error' : activeCategory
                const res = await fetch(`/api/admin/ocr?status=${statusParam}&limit=500`)
                const json = await res.json().catch(() => null)
                if (!ignore) {
                    if (res.ok && json?.logs) {
                        setLogs(json.logs)
                    } else if (res.ok && json?.data?.logs) {
                        setLogs(json.data.logs)
                    } else {
                        showToast('Failed to load OCR scan logs preview', 'error')
                    }
                    setLoading(false)
                }
            } catch {
                if (!ignore) {
                    setLoading(false)
                }
            }
        }

        loadLogs()
        return () => {
            ignore = true
        }
    }, [isOpen, activeCategory, showToast])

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

    // Filter logs based on search query
    const filteredLogs = useMemo(() => {
        const query = searchQuery.trim().toLowerCase()
        if (!query) return logs
        return logs.filter(
            (log) =>
                (log.license_number && log.license_number.toLowerCase().includes(query)) ||
                (log.ip && log.ip.toLowerCase().includes(query)) ||
                (log.model_used && log.model_used.toLowerCase().includes(query)) ||
                (log.detected_source && log.detected_source.toLowerCase().includes(query)) ||
                (log.error_message && log.error_message.toLowerCase().includes(query))
        )
    }, [logs, searchQuery])

    const displayLicense = (license: string | null) => {
        if (!license) return 'None detected'
        const isPrivate = privacyMode && !unmaskAll
        return maskLicenseNumber(license, isPrivate)
    }

    const displayIp = (ip: string | null) => {
        if (!ip) return '—'
        const isPrivate = privacyMode && !unmaskAll
        return maskIpAddress(ip, isPrivate)
    }

    // Delete single scan log item
    const handleDeleteSingle = async (id: number) => {
        if (deletingId !== null || deletingAll) return
        setDeletingId(id)
        try {
            const res = await fetch(`/api/admin/ocr?id=${id}`, {
                method: 'DELETE',
            })
            if (res.ok) {
                setLogs((prev) => prev.filter((item) => item.id !== id))
                showToast('OCR scan log deleted', 'success')
                onSuccess(1, 'Deleted 1 scan log')
            } else {
                showToast('Failed to delete OCR scan log', 'error')
            }
        } catch {
            showToast('Network error while deleting OCR scan log', 'error')
        } finally {
            setDeletingId(null)
        }
    }

    // Purge all matching scan logs
    // Only require 2-step phrase + password verification for Extracted ('success') and All Scans ('all')
    const requiresExtraSecurity = activeCategory === 'all' || activeCategory === 'success'
    const requiredPhrase = 'clear all'
    const isVerificationReady =
        !requiresExtraSecurity ||
        (phraseInput.trim().toLowerCase() === requiredPhrase && passwordInput.length > 0)

    const handlePurgeCategory = async () => {
        if (deletingAll || logs.length === 0 || !isVerificationReady) return
        setDeletingAll(true)
        setVerifyError(null)
        try {
            const endpoint =
                activeCategory === 'all'
                    ? '/api/admin/ocr?all=true'
                    : `/api/admin/ocr?status=${activeCategory}`
            const res = await fetch(endpoint, {
                method: 'DELETE',
                headers: requiresExtraSecurity ? buildDestructiveAuthHeaders(passwordInput) : undefined,
            })
            const data = await res.json().catch(() => null)
            if (res.ok) {
                const count = logs.length
                showToast(`Successfully cleared all ${count.toLocaleString()} ${activeCategory.replace('_', ' ')} scan logs!`, 'success')
                onSuccess(count, `Purged ${count} ${activeCategory} scan logs`)
                setLogs([])
                onClose()
            } else {
                const err = data?.error || 'Failed to clear scan logs'
                setVerifyError(err)
                showToast(err, 'error')
            }
        } catch {
            setVerifyError('Network error while clearing scan logs')
            showToast('Network error while clearing scan logs', 'error')
        } finally {
            setDeletingAll(false)
        }
    }

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 dark:bg-black/85 p-0 sm:p-4 backdrop-blur-xl animate-fade-in"
            onClick={() => {
                if (!deletingAll && deletingId === null) onClose()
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
                        <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400 shadow-xs">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                                <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                                <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                                <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                                    Review &amp; Clear OCR Scan Logs
                                </h2>
                                {!loading && (
                                    <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300">
                                        {logs.length.toLocaleString()} matching records
                                    </span>
                                )}
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                                Review individual scan logs before purging. Successful extractions can be safely preserved while cleaning unrecognized images and timeout errors.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={deletingAll || deletingId !== null}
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
                    {/* 1. CATEGORY SELECTOR TABS */}
                    <div className="flex items-center gap-2 border-b border-[var(--border-default)]/70 pb-3">
                        <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider mr-1 hidden sm:inline">
                            Clear Target:
                        </span>
                        <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-semibold gap-0.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveCategory('not_found')
                                    setConfirmPhase(false)
                                    setPhraseInput('')
                                    setPasswordInput('')
                                    setVerifyError(null)
                                }}
                                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                                    activeCategory === 'not_found'
                                        ? 'bg-amber-500 text-white shadow-xs font-bold'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                No DL Found ({stats?.notFoundCount ?? 0})
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveCategory('errors')
                                    setConfirmPhase(false)
                                    setPhraseInput('')
                                    setPasswordInput('')
                                    setVerifyError(null)
                                }}
                                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                                    activeCategory === 'errors'
                                        ? 'bg-rose-600 text-white shadow-xs font-bold'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                Errors &amp; Timeouts ({((stats?.errorCount ?? 0) + (stats?.timeoutCount ?? 0))})
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveCategory('success')
                                    setConfirmPhase(false)
                                    setPhraseInput('')
                                    setPasswordInput('')
                                    setVerifyError(null)
                                }}
                                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                                    activeCategory === 'success'
                                        ? 'bg-emerald-600 text-white shadow-xs font-bold'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                Extracted ({stats?.successCount ?? 0})
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveCategory('all')
                                    setConfirmPhase(false)
                                    setPhraseInput('')
                                    setPasswordInput('')
                                    setVerifyError(null)
                                }}
                                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                                    activeCategory === 'all'
                                        ? 'bg-red-700 text-white shadow-xs font-bold'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                All Scans ({stats?.totalScans ?? 0})
                            </button>
                        </div>
                    </div>

                    {/* 2. METRICS OVERVIEW CARDS */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/5 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
                                Matching To Purge
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-amber-700 dark:text-amber-300 tabular-nums">
                                {loading ? '...' : logs.length.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-amber-600/80 dark:text-amber-400/80 mt-0.5 block">
                                In {activeCategory.replace('_', ' ')}
                            </span>
                        </div>

                        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/5 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                                Extracted Scans (Safe)
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-[var(--success)] tabular-nums">
                                {stats ? stats.successCount.toLocaleString() : 'Safe'}
                            </span>
                            <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5 block">
                                {requiresExtraSecurity ? 'Will be cleared' : 'Safely preserved'}
                            </span>
                        </div>

                        <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/50 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                                Success Rate
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-[var(--nepal-blue)] tabular-nums">
                                {stats ? `${stats.successRate}%` : '100%'}
                            </span>
                            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
                                Overall recognition rate
                            </span>
                        </div>

                        <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/50 p-3 shadow-2xs">
                            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                                Total All-Time
                            </span>
                            <span className="mt-1 block font-mono text-base sm:text-lg font-black text-[var(--text-primary)] tabular-nums">
                                {stats ? stats.totalScans.toLocaleString() : '0'}
                            </span>
                            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
                                All scan requests
                            </span>
                        </div>
                    </div>

                    {/* 3. SEARCH & PRIVACY CONTROLS */}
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
                                placeholder="Search by license number, IP, model, or error message..."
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
                                    <span>{unmaskAll ? 'Mask Data' : 'Unmask Data'}</span>
                                </button>
                            )}
                            <span className="text-xs font-mono text-[var(--text-muted)] px-1">
                                Showing {filteredLogs.length} of {logs.length}
                            </span>
                        </div>
                    </div>

                    {/* 4. SCROLLABLE LIST OF SCAN LOGS */}
                    <div className="space-y-2.5">
                        {loading ? (
                            <div className="py-16 text-center text-xs text-[var(--text-muted)]">
                                <div className="flex flex-col items-center justify-center gap-2.5">
                                    <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                                    <span>Loading scan logs preview...</span>
                                </div>
                            </div>
                        ) : filteredLogs.length === 0 ? (
                            <div className="py-14 text-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 p-6 text-xs text-[var(--text-muted)]">
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <span className="text-3xl">📸</span>
                                    <p className="font-bold text-sm text-[var(--text-primary)]">
                                        {searchQuery ? 'No matching scan logs found' : 'No logs to clear in this category!'}
                                    </p>
                                    <p className="text-[11px] max-w-sm">
                                        {searchQuery
                                            ? 'Try searching with a different keyword or IP.'
                                            : 'There are currently 0 records matching this filter.'}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--surface-primary)] overflow-hidden divide-y divide-[var(--border-default)]/60 shadow-xs">
                                {filteredLogs.map((log, idx) => {
                                    const isDeletingThis = deletingId === log.id
                                    return (
                                        <div
                                            key={log.id}
                                            className="p-3.5 sm:p-4 hover:bg-[var(--bg-secondary)]/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1">
                                                {/* Top row: SN + Status + Latency */}
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="rounded-lg bg-[var(--bg-secondary)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--text-muted)]">
                                                        #{idx + 1}
                                                    </span>
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                                            log.status === 'success'
                                                                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                                : log.status === 'not_found'
                                                                ? 'border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                                : log.status === 'timeout'
                                                                ? 'border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                                                : 'border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
                                                        }`}
                                                    >
                                                        {log.status === 'success' ? (
                                                            'Extracted'
                                                        ) : log.status === 'not_found' ? (
                                                            'No DL Found'
                                                        ) : log.status === 'timeout' ? (
                                                            'Timeout'
                                                        ) : (
                                                            'Error'
                                                        )}
                                                    </span>
                                                    <span className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] font-bold">
                                                        {log.latency_ms} ms
                                                    </span>
                                                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                                                        {log.model_used || 'gemini-3.5-flash-lite'}
                                                    </span>
                                                </div>

                                                {/* Middle row: License / Error info */}
                                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                                    {log.license_number ? (
                                                        <span className="font-mono font-bold text-[var(--text-primary)]">
                                                            License: {displayLicense(log.license_number)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[var(--text-muted)] italic text-xs">
                                                            No license number detected in uploaded receipt
                                                        </span>
                                                    )}
                                                    {log.detected_source && (
                                                        <span className="text-[var(--text-secondary)] capitalize text-[11px]">
                                                            • Source: {log.detected_source.replace(/_/g, ' ')}
                                                        </span>
                                                    )}
                                                    {log.error_message && (
                                                        <span className="text-red-500 text-[11px] truncate max-w-md font-mono" title={log.error_message}>
                                                            • {log.error_message}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Bottom row: IP & Timestamps */}
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[var(--text-muted)]">
                                                    <span>Scanned: {formatNepalDateTime(log.created_at)} ({formatTimeAgo(log.created_at)})</span>
                                                    <span>• IP: {displayIp(log.ip)}</span>
                                                </div>
                                            </div>

                                            {/* Single Delete Action */}
                                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                                <button
                                                    type="button"
                                                    disabled={isDeletingThis || deletingAll}
                                                    onClick={() => handleDeleteSingle(log.id)}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 text-xs font-semibold text-[var(--text-muted)] transition hover:border-[var(--error-border)] hover:bg-[var(--error-bg)] hover:text-[var(--error)] active:scale-95 disabled:opacity-50 cursor-pointer shadow-2xs"
                                                    title="Permanently delete this individual scan log"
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

                {/* 2-Step Verification Panel (only shown for Extracted or All Scans) */}
                {confirmPhase && requiresExtraSecurity && logs.length > 0 && (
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
                            onSubmitShortcut={handlePurgeCategory}
                        />
                    </div>
                )}

                {/* MODAL FOOTER (Sticky Bottom) */}
                <div className="border-t border-[var(--border-default)] p-4 sm:p-5 shrink-0 bg-[var(--surface-primary)]/90 backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="text-xs text-[var(--text-muted)]">
                        {logs.length > 0 ? (
                            <span>
                                Purging will permanently delete <strong>{logs.length}</strong> matching scan records from database telemetry.
                            </span>
                        ) : (
                            <span>No scan records to purge.</span>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={deletingAll || deletingId !== null}
                            className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 text-xs font-bold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] cursor-pointer"
                        >
                            Close
                        </button>

                        {logs.length > 0 && (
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
                                        onClick={handlePurgeCategory}
                                        disabled={deletingAll || !isVerificationReady}
                                        className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 text-xs font-bold text-white shadow-xs transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        {deletingAll ? (
                                            <>
                                                <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                                <span>Purging...</span>
                                            </>
                                        ) : (
                                            <>
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                                    <polyline points="3 6 5 6 21 6" />
                                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                                </svg>
                                                <span>Confirm Purge ({logs.length})</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmPhase(true)}
                                    disabled={deletingAll || logs.length === 0}
                                    className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-600 hover:bg-rose-700 px-4 text-xs font-bold text-white shadow-xs transition active:scale-95 disabled:opacity-50 cursor-pointer"
                                >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                    </svg>
                                    <span>Purge All ({logs.length})</span>
                                </button>
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
