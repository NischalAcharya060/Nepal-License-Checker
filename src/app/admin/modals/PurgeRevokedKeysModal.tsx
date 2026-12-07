'use client'

import { useState, useMemo, useEffect } from 'react'
import { AdminDeveloper, DeveloperStatsData } from '../types'
import { formatNepalDateTime } from '@/lib/cronHelper'
import DestructiveVerificationBox, { buildDestructiveAuthHeaders } from './DestructiveVerificationBox'

export interface PurgeRevokedKeysModalProps {
    isOpen: boolean
    onClose: () => void
    stats?: DeveloperStatsData | null
    privacyMode?: boolean
    onSuccess?: (deletedCount: number, message: string) => void
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

interface RevokedKeyItem {
    id: string
    name: string
    key_prefix: string
    developer_email: string
    developer_name: string
    app_name: string
    rate_limit_per_minute: number
    total_requests: number
    created_at: number
    is_active: boolean
}

export default function PurgeRevokedKeysModal({
    isOpen,
    onClose,
    stats = null,
    onSuccess,
    showToast = () => {},
}: PurgeRevokedKeysModalProps) {
    const [revokedKeys, setRevokedKeys] = useState<RevokedKeyItem[]>([])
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

        const fetchKeys = async () => {
            try {
                const res = await fetch(`/api/admin/developers?limit=200&page=1`)
                const json = await res.json()
                if (isMounted && json.status === 'success' && Array.isArray(json.data?.developers)) {
                    const list: RevokedKeyItem[] = []
                    json.data.developers.forEach((dev: AdminDeveloper) => {
                        if (Array.isArray(dev.keys)) {
                            dev.keys.forEach((k) => {
                                if (!k.is_active) {
                                    list.push({
                                        id: k.id,
                                        name: k.name,
                                        key_prefix: k.key_prefix,
                                        developer_email: dev.email || 'developer@example.com',
                                        developer_name: dev.name || dev.username || 'Developer',
                                        app_name: dev.username || 'App',
                                        rate_limit_per_minute: k.rate_limit_per_minute,
                                        total_requests: k.total_requests,
                                        created_at: k.created_at,
                                        is_active: !k.is_active,
                                    })
                                }
                            })
                        }
                    })
                    setRevokedKeys(list)
                }
            } catch (err) {
                console.error('Failed to fetch developer keys:', err)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        fetchKeys()
        return () => {
            isMounted = false
        }
    }, [isOpen])

    const filteredKeys = useMemo(() => {
        if (!searchQuery.trim()) return revokedKeys

        const q = searchQuery.toLowerCase().trim()
        return revokedKeys.filter((k) => {
            const name = (k.name || '').toLowerCase()
            const email = (k.developer_email || '').toLowerCase()
            const app = (k.app_name || '').toLowerCase()
            const pref = (k.key_prefix || '').toLowerCase()
            return name.includes(q) || email.includes(q) || app.includes(q) || pref.includes(q)
        })
    }, [revokedKeys, searchQuery])

    const countRevoked = stats?.revokedKeys ?? (stats ? Math.max(0, stats.totalKeys - stats.activeKeys) : revokedKeys.length)
    const countActive = stats?.activeKeys ?? 0
    const countTotal = stats?.totalKeys ?? (countRevoked + countActive)

    const handleDeleteSingle = async (item: RevokedKeyItem) => {
        setDeletingId(item.id)
        try {
            const res = await fetch(`/api/admin/developers?keyId=${encodeURIComponent(item.id)}`, { method: 'DELETE' })
            const json = await res.json()
            if (json.status === 'success') {
                setRevokedKeys((prev) => prev.filter((x) => x.id !== item.id))
                showToast('Revoked key deleted', 'success')
            } else {
                showToast(json.error || 'Failed to delete key', 'error')
            }
        } catch {
            showToast('Network error while deleting key', 'error')
        } finally {
            setDeletingId(null)
        }
    }

    const requiredPhrase = 'delete all'
    const isVerificationReady =
        confirmPhraseInput.trim().toLowerCase() === requiredPhrase && passwordInput.length > 0

    const handlePurgeAllRevoked = async () => {
        if (countRevoked === 0 || isDeleting) return
        if (!showConfirmPhrase) {
            setShowConfirmPhrase(true)
            setVerifyError(null)
            return
        }
        if (!isVerificationReady) return

        setIsDeleting(true)
        setVerifyError(null)
        try {
            const res = await fetch(`/api/admin/developers?status=revoked`, {
                method: 'DELETE',
                headers: buildDestructiveAuthHeaders(passwordInput),
            })
            const json = await res.json().catch(() => null)

            if (res.ok && json?.status === 'success') {
                const affected = json.data?.affected ?? countRevoked
                const msg = `Purged ${affected} revoked API key(s)`
                showToast(msg, 'success')
                if (onSuccess) onSuccess(affected, msg)
                onClose()
            } else {
                const err = json?.error || 'Failed to purge keys'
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
                                <path d="M21 2l-2 2m-2-2l2 2" />
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-[var(--text-primary)]">
                                    Purge Revoked API Keys
                                </h2>
                                <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-500">
                                    Deactivated Access
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                Review and permanently delete all deactivated and revoked developer API tokens.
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
                        <span className="text-[10px] font-bold uppercase text-rose-500">Revoked to Purge</span>
                        <div className="mt-1 text-base font-black text-rose-500 tabular-nums">{countRevoked}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-emerald-500">Active Keys (Safe)</span>
                        <div className="mt-1 text-base font-black text-emerald-500 tabular-nums">{countActive}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Total Keys</span>
                        <div className="mt-1 text-base font-black text-[var(--text-primary)] tabular-nums">{countTotal}</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5">
                        <span className="text-[10px] font-bold uppercase text-sky-500">Developers</span>
                        <div className="mt-1 text-base font-black text-sky-500 tabular-nums">{stats?.totalDevelopers ?? 0}</div>
                    </div>
                </div>

                {/* Search Filter */}
                <div className="mt-3">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by key label, app name, prefix, or developer email..."
                        className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                    />
                </div>

                {/* Keys List */}
                <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 divide-y divide-[var(--border-default)]/60">
                    {loading ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                            Loading revoked API tokens...
                        </div>
                    ) : filteredKeys.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                            No revoked API keys found matching your criteria.
                        </div>
                    ) : (
                        filteredKeys.map((item) => (
                            <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-secondary)]/60 transition">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-[var(--text-primary)]">
                                            {item.name}
                                        </span>
                                        <span className="font-mono text-[10px] bg-[var(--bg-secondary)] px-2 py-0.5 rounded border border-[var(--border-default)] text-[var(--text-secondary)]">
                                            {item.key_prefix}...
                                        </span>
                                        <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-500 uppercase">
                                            Deactivated
                                        </span>
                                        <span className="text-[11px] text-[var(--text-muted)]">
                                            ({item.app_name || 'App'})
                                        </span>
                                    </div>
                                    <div className="mt-1 text-[11px] text-[var(--text-muted)] truncate">
                                        Owner: <strong className="text-[var(--text-primary)]">{item.developer_name}</strong> ({item.developer_email})
                                        • Requests: {item.total_requests.toLocaleString()}
                                    </div>
                                    <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                                        Created: {formatNepalDateTime(item.created_at)}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDeleteSingle(item)}
                                    disabled={deletingId === item.id}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition disabled:opacity-50 cursor-pointer shrink-0"
                                    title="Delete this revoked key"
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
                {showConfirmPhrase && countRevoked > 0 && (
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
                        onSubmitShortcut={handlePurgeAllRevoked}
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
                            onClick={handlePurgeAllRevoked}
                            disabled={countRevoked === 0 || isDeleting || (showConfirmPhrase && !isVerificationReady)}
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
                                            ? `Confirm Purge (${countRevoked})`
                                            : `Purge ${countRevoked} Revoked Keys`}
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
