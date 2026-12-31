// src/components/dashboard/SupportTab.tsx
'use client'

import { useMemo, useState } from 'react'
import { FEEDBACK_CATEGORIES, type FeedbackItem } from '@/lib/feedback'
import { formatDateTime } from './dashboardHelpers'

interface SupportTabProps {
  tickets: FeedbackItem[]
  loading: boolean
  isNe: boolean
  onOpenNewTicket: () => void
  onReplySubmitted?: () => void
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void
}

type TicketFilter = 'all' | 'new' | 'in_progress' | 'resolved'

export default function SupportTab({
  tickets,
  loading,
  isNe,
  onOpenNewTicket,
  onReplySubmitted,
  onToast,
}: SupportTabProps) {
  const [filter, setFilter] = useState<TicketFilter>('all')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null)

  const handleSendReply = async (ticket: FeedbackItem) => {
    const message = (replyDrafts[ticket.id] || '').trim()
    if (message.length < 2) {
      onToast(isNe ? 'कृपया कम्तीमा २ अक्षरको जवाफ लेख्नुहोस्।' : 'Please enter a reply (at least 2 characters).', 'error')
      return
    }
    setSendingReplyId(ticket.id)
    try {
      const res = await fetch('/api/feedback/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: ticket.id,
          message,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.status === 'success') {
        setReplyDrafts((prev) => ({ ...prev, [ticket.id]: '' }))
        onToast(
          isNe ? 'तपाईंको जवाफ सफलतापूर्वक पठाइयो।' : 'Reply sent to our support team.',
          'success'
        )
        onReplySubmitted?.()
      } else {
        onToast(data.error || (isNe ? 'जवाफ पठाउन सकिएन।' : 'Failed to send reply.'), 'error')
      }
    } catch {
      onToast(isNe ? 'नेटवर्क समस्या भयो। पुनः प्रयास गर्नुहोस्।' : 'Network error. Please try again.', 'error')
    } finally {
      setSendingReplyId(null)
    }
  }

  const counts = useMemo(() => {
    const c = { all: tickets.length, new: 0, in_progress: 0, resolved: 0 }
    for (const t of tickets) {
      if (t.status === 'resolved') c.resolved++
      else if (t.status === 'in_progress') c.in_progress++
      else c.new++
    }
    return c
  }, [tickets])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tickets.filter((t) => {
      if (filter !== 'all' && t.status !== filter) return false
      if (!q) return true
      return (
        t.subject.toLowerCase().includes(q) ||
        t.message.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        (t.license_number && t.license_number.toLowerCase().includes(q))
      )
    })
  }, [tickets, filter, query])

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      onToast(isNe ? 'टिकट आईडी कपी गरियो।' : 'Ticket ID copied.', 'success')
    } catch {
      onToast(isNe ? 'कपी गर्न सकिएन।' : 'Unable to copy ticket ID.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      {/* Header + Stats */}
      <div className="public-paper-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {isNe ? 'सोधपुछ तथा सहायता इतिहास' : 'Support inquiries'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {isNe
                ? 'यस इमेलबाट पठाइएका सबै उजुरी, सोधपुछ र टोलीको आधिकारिक जवाफ यहाँ देखिन्छ।'
                : 'Track every inquiry submitted with your email and read official team replies.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewTicket}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--nepal-blue)] px-4 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>{isNe ? 'नयाँ सोधपुछ' : 'New inquiry'}</span>
          </button>
        </div>

        {/* Summary pills */}
        {tickets.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-default)]/70">
            {[
              { id: 'all' as const, label: isNe ? 'कुल' : 'Total', count: counts.all, dot: 'bg-[var(--nepal-blue)]' },
              { id: 'new' as const, label: isNe ? 'प्राप्त' : 'Received', count: counts.new, dot: 'bg-amber-500' },
              { id: 'in_progress' as const, label: isNe ? 'समीक्षामा' : 'In review', count: counts.in_progress, dot: 'bg-sky-500' },
              { id: 'resolved' as const, label: isNe ? 'समाधान' : 'Resolved', count: counts.resolved, dot: 'bg-emerald-500' },
            ].map((s) => {
              const active = filter === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFilter(s.id)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--nepal-blue)]/50 bg-[var(--nepal-blue-soft)]/50 dark:bg-[#132342]'
                      : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/50 hover:border-[var(--nepal-blue)]/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
                    <span>{s.label}</span>
                  </div>
                  <div className="mt-1 font-mono text-xl font-medium tabular-nums text-[var(--text-primary)]">
                    {s.count}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Search bar */}
      {tickets.length > 0 && (
        <div className="relative">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isNe ? 'विषय, टिकट आईडी वा लाइसेन्स नम्बरबाट खोज्नुहोस्' : 'Search by subject, ticket ID, or license number'}
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] pl-10 pr-9 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--nepal-blue)] border-t-transparent" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="public-paper-card rounded-2xl border-dashed p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--nepal-blue)]/10 text-[var(--nepal-blue)]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {isNe ? 'कुनै सोधपुछ पठाइएको छैन' : 'No inquiries yet'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
            {isNe
              ? 'लाइसेन्स नभेटिएको, इमेल अलर्ट नआएको वा कुनै प्राविधिक प्रश्न भए यहाँबाट सिधै सन्देश पठाउनुहोस्।'
              : 'Questions about a missing license, email alert, or collection office? Send a message directly to our team.'}
          </p>
          <button
            type="button"
            onClick={onOpenNewTicket}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--nepal-blue)] px-4 text-xs font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            <span>{isNe ? 'पहिलो सोधपुछ पठाउनुहोस्' : 'Submit your first inquiry'}</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="public-paper-card rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {isNe ? 'मिल्दो सोधपुछ फेला परेन' : 'No matching inquiries'}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all')
              setQuery('')
            }}
            className="text-xs font-medium text-[var(--nepal-blue)] hover:underline cursor-pointer"
          >
            {isNe ? 'फिल्टर हटाउनुहोस्' : 'Clear filters'}
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((t) => {
            const cat = FEEDBACK_CATEGORIES.find((c) => c.id === t.category)
            const catLabel = isNe && cat?.labelNe ? cat.labelNe : cat?.label || t.category
            const isResolved = t.status === 'resolved'
            const isInProgress = t.status === 'in_progress'
            const stageIndex = isResolved ? 2 : isInProgress ? 1 : 0
            const isLong = t.message.length > 260
            const isExpanded = expandedId === t.id

            return (
              <article
                key={t.id}
                className="public-paper-card rounded-2xl p-5 space-y-4"
              >
                {/* Meta header */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[var(--border-default)]/70">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        isResolved
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : isInProgress
                          ? 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400'
                          : 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isResolved ? 'bg-emerald-500' : isInProgress ? 'bg-sky-500' : 'bg-amber-500'
                        }`}
                      />
                      <span>
                        {isResolved
                          ? isNe
                            ? 'समाधान भयो'
                            : 'Resolved'
                          : isInProgress
                          ? isNe
                            ? 'समीक्षा हुँदैछ'
                            : 'Under review'
                          : isNe
                          ? 'प्राप्त भयो'
                          : 'Received'}
                      </span>
                    </span>

                    <span className="text-xs text-[var(--text-secondary)]">{catLabel}</span>

                    <button
                      type="button"
                      onClick={() => copyId(t.id)}
                      title={isNe ? 'टिकट आईडी कपी गर्नुहोस्' : 'Copy ticket ID'}
                      className="rounded-md border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      #{t.id.slice(0, 14)}
                    </button>
                  </div>

                  <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                    {formatDateTime(t.created_at, isNe)}
                  </span>
                </div>

                {/* Progress Steps */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    isNe ? 'प्राप्त' : 'Received',
                    isNe ? 'समीक्षा' : 'Review',
                    isNe ? 'समाधान' : 'Resolved',
                  ].map((stepLabel, idx) => (
                    <div key={stepLabel} className="space-y-1">
                      <div
                        className={`h-1 rounded-full transition-colors ${
                          idx <= stageIndex
                            ? isResolved
                              ? 'bg-emerald-500'
                              : idx === stageIndex
                              ? 'bg-[var(--nepal-blue)]'
                              : 'bg-[var(--nepal-blue)]/60'
                            : 'bg-[var(--border-default)]'
                        }`}
                      />
                      <span
                        className={`block text-[11px] ${
                          idx <= stageIndex ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {stepLabel}
                      </span>
                    </div>
                  ))}
                </div>

                {/* User Message */}
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <span>{isNe ? 'तपाईंको सन्देश' : 'You sent'}</span>
                    </span>
                    {t.license_number && (
                      <span className="rounded-md border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[var(--nepal-blue)]">
                        {t.license_number}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.subject}</h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                    {isLong && !isExpanded ? `${t.message.slice(0, 260)}...` : t.message}
                  </p>
                  {isLong && (
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : t.id)}
                      className="text-xs font-medium text-[var(--nepal-blue)] hover:underline cursor-pointer"
                    >
                      {isExpanded ? (isNe ? 'कम देखाउनुहोस्' : 'Show less') : isNe ? 'पूरा सन्देश हेर्नुहोस्' : 'Read more'}
                    </button>
                  )}
                </div>

                {/* Conversation Thread & Official Reply */}
                {(() => {
                  const replies = t.replies || []
                  const hasAdminReplyInThread = replies.some((r) => r.sender === 'admin')
                  const draftValue = replyDrafts[t.id] || ''

                  return (
                    <div className="space-y-3">
                      {/* Legacy admin_notes fallback */}
                      {!hasAdminReplyInThread && t.admin_notes && (
                        <div
                          className={`rounded-xl border p-4 space-y-1.5 ${
                            isInProgress
                              ? 'border-sky-500/25 bg-sky-500/5'
                              : 'border-emerald-500/25 bg-emerald-500/5'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span
                              className={`inline-flex items-center gap-1.5 font-semibold ${
                                isInProgress
                                  ? 'text-sky-700 dark:text-sky-300'
                                  : 'text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                              </svg>
                              <span>{isNe ? 'सहायता टोलीको जवाफ' : 'Support team reply'}</span>
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                              {formatDateTime(t.updated_at, isNe)}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                            {t.admin_notes}
                          </p>
                        </div>
                      )}

                      {/* Thread messages */}
                      {replies.length > 0 && (
                        <div className="space-y-2.5">
                          {replies.map((reply) => {
                            const isAdmin = reply.sender === 'admin'
                            return (
                              <div
                                key={reply.id}
                                className={`rounded-xl border p-3.5 space-y-1.5 ${
                                  isAdmin
                                    ? isInProgress
                                      ? 'border-sky-500/25 bg-sky-500/5'
                                      : 'border-emerald-500/25 bg-emerald-500/5'
                                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/50 sm:ml-6'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span
                                    className={`inline-flex items-center gap-1.5 font-semibold ${
                                      isAdmin
                                        ? isInProgress
                                          ? 'text-sky-700 dark:text-sky-300'
                                          : 'text-emerald-700 dark:text-emerald-300'
                                        : 'text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {isAdmin ? (
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                      </svg>
                                    ) : (
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                        <circle cx="12" cy="7" r="4" />
                                      </svg>
                                    )}
                                    <span>
                                      {isAdmin
                                        ? isNe
                                          ? 'सहायता टोलीको जवाफ'
                                          : 'Support team'
                                        : isNe
                                        ? 'तपाईंको जवाफ'
                                        : 'Your reply'}
                                    </span>
                                  </span>
                                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                                    {formatDateTime(reply.created_at, isNe)}
                                  </span>
                                </div>
                                <p className="text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                                  {reply.message}
                                </p>
                              </div>
                            )
                          })}
                        </div>
                      )}

                      {/* Waiting placeholder when no replies exist yet */}
                      {replies.length === 0 && !t.admin_notes && (
                        <div className="rounded-xl border border-dashed border-[var(--border-default)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] flex items-center gap-2">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0 text-[var(--text-muted)]">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          <span>
                            {isNe
                              ? 'टोलीले समीक्षा गरेपछि जवाफ यहाँ देखिनेछ र इमेलमा सूचना आउनेछ।'
                              : 'Awaiting review. Replies appear here and are sent to your email.'}
                          </span>
                        </div>
                      )}

                      {/* Inline Reply Composer (ONLY when status === 'in_progress') */}
                      {isInProgress && (
                        <div className="rounded-xl border border-sky-500/25 bg-[var(--bg-secondary)]/40 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {isNe ? 'थप जवाफ पठाउनुहोस्' : 'Reply to support team'}
                            </span>
                            <span className="font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                              {draftValue.length} / 2000
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            maxLength={2000}
                            value={draftValue}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder={
                              isNe
                                ? 'टोलीले मागेको थप विवरण वा सन्देश यहाँ लेख्नुहोस्...'
                                : 'Share additional details or reply to the support team...'
                            }
                            className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--nepal-blue)] focus:outline-none resize-y leading-relaxed"
                          />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleSendReply(t)}
                              disabled={sendingReplyId === t.id || draftValue.trim().length < 2}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--nepal-blue)] px-3.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            >
                              {sendingReplyId === t.id ? (
                                <>
                                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                  <span>{isNe ? 'पठाउँदै...' : 'Sending...'}</span>
                                </>
                              ) : (
                                <span>{isNe ? 'जवाफ पठाउनुहोस् →' : 'Send reply →'}</span>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
