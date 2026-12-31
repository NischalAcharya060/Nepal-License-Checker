// src/app/feedback/page.tsx
'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { FEEDBACK_CATEGORIES, FeedbackReplyItem, FeedbackStatus } from '@/lib/feedback'
import { formatNepalDateTime } from '@/lib/cronHelper'

interface TrackedInquiryItem {
  id: string
  name: string
  email: string
  license_number?: string | null
  category: string
  categoryLabel: string
  categoryLabelNe?: string
  isProblem?: boolean
  subject: string
  message: string
  status: FeedbackStatus
  admin_notes?: string | null
  created_at: number
  updated_at: number
  replies?: FeedbackReplyItem[]
  reply_count?: number
  last_reply_sender?: 'user' | 'admin' | null
  last_reply_at?: number | null
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour}h ago`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 30) return `${diffDay}d ago`
  const diffMonth = Math.floor(diffDay / 30)
  return `${diffMonth}mo ago`
}

function FeedbackContent() {
  const searchParams = useSearchParams()

  const urlEmail = searchParams.get('email') || ''
  const urlRef = searchParams.get('ref') || searchParams.get('id') || ''
  const urlTrack = searchParams.get('track') || ''
  const urlTab = searchParams.get('tab')
  const urlToken = searchParams.get('token') || ''
  const urlReply = searchParams.get('reply') === '1'

  const initialQuery = urlRef || urlEmail || urlTrack || ''

  const [activeTab, setActiveTab] = useState<'submit' | 'track'>(
    urlTab === 'track' || initialQuery ? 'track' : 'submit'
  )

  // Submit Form State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [category, setCategory] = useState<string>('license_not_found')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  const [submittedTicket, setSubmittedTicket] = useState<{ id: string; email: string } | null>(null)

  // Track Status State (Accepts Email OR Reference ID)
  const [trackQuery, setTrackQuery] = useState(initialQuery)
  const [isSearching, setIsSearching] = useState(false)
  const [trackError, setTrackError] = useState('')
  const [hasSearched, setHasSearched] = useState(false)
  const [inquiries, setInquiries] = useState<TrackedInquiryItem[]>([])
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'in_progress' | 'resolved'>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Per-ticket follow-up reply state (enabled only when status === 'in_progress')
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [replyEmails, setReplyEmails] = useState<Record<string, string>>({})
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null)
  const [replyFeedback, setReplyFeedback] = useState<Record<string, { type: 'success' | 'error'; text: string }>>({})
  const [verifiedEmailLookup, setVerifiedEmailLookup] = useState<string>(urlEmail.trim().toLowerCase())

  const handleFetchStatus = async (searchTerm: string) => {
    const clean = searchTerm.trim().replace(/^#/, '')
    if (!clean) {
      setTrackError('Please enter your submitted email address or Reference No (e.g. fb_...).')
      return
    }

    setIsSearching(true)
    setTrackError('')

    try {
      const isEmailSearch = clean.includes('@')
      const param = isEmailSearch ? `email=${encodeURIComponent(clean)}` : `id=${encodeURIComponent(clean)}`
      const url = `/api/feedback/status?${param}`
      const res = await fetch(url, { cache: 'no-store' })
      const data = await res.json()

      if (res.ok && data.status === 'success') {
        setInquiries(data.items || [])
        setHasSearched(true)
        if (isEmailSearch) {
          setVerifiedEmailLookup(clean.toLowerCase())
        } else if (!urlToken) {
          setVerifiedEmailLookup('')
        }
      } else {
        setTrackError(data.error || 'Failed to retrieve inquiry status.')
        setInquiries([])
      }
    } catch {
      setTrackError('Unable to connect to server. Please check your internet connection.')
      setInquiries([])
    } finally {
      setIsSearching(false)
    }
  }

  const handleSendFollowUpReply = async (item: TrackedInquiryItem) => {
    const message = (replyDrafts[item.id] || '').trim()
    if (message.length < 2) {
      setReplyFeedback((prev) => ({
        ...prev,
        [item.id]: { type: 'error', text: 'Please enter a reply message (at least 2 characters).' },
      }))
      return
    }

    const emailProof =
      verifiedEmailLookup && verifiedEmailLookup === item.email.toLowerCase()
        ? verifiedEmailLookup
        : (replyEmails[item.id] || '').trim().toLowerCase()
    const tokenProof = urlRef.replace(/^#/, '') === item.id ? urlToken : ''

    if (!tokenProof && !emailProof) {
      setReplyFeedback((prev) => ({
        ...prev,
        [item.id]: { type: 'error', text: 'Please confirm your email address used for this inquiry before replying.' },
      }))
      return
    }

    setSendingReplyId(item.id)
    setReplyFeedback((prev) => {
      const next = { ...prev }
      delete next[item.id]
      return next
    })

    try {
      const res = await fetch('/api/feedback/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: item.id,
          email: emailProof || undefined,
          token: tokenProof || undefined,
          message,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (res.ok && data.status === 'success') {
        const updatedReplies: FeedbackReplyItem[] = Array.isArray(data.replies)
          ? data.replies
          : [...(item.replies || []), data.reply].filter(Boolean)

        setInquiries((prev) =>
          prev.map((inq) =>
            inq.id === item.id
              ? {
                  ...inq,
                  replies: updatedReplies,
                  reply_count: updatedReplies.length,
                  last_reply_sender: 'user',
                  last_reply_at: data.reply?.created_at || Date.now(),
                  updated_at: data.reply?.created_at || Date.now(),
                }
              : inq
          )
        )
        setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }))
        setReplyFeedback((prev) => ({
          ...prev,
          [item.id]: {
            type: 'success',
            text: 'Reply sent to our support team. We will review it and respond shortly.',
          },
        }))
      } else {
        setReplyFeedback((prev) => ({
          ...prev,
          [item.id]: { type: 'error', text: data.error || 'Failed to send reply. Please try again.' },
        }))
      }
    } catch {
      setReplyFeedback((prev) => ({
        ...prev,
        [item.id]: { type: 'error', text: 'Unable to connect to server. Please try again.' },
      }))
    } finally {
      setSendingReplyId(null)
    }
  }

  // Auto-focus reply box when coming directly from an in_progress email Reply button
  useEffect(() => {
    if (!urlReply || !urlRef || inquiries.length === 0) return
    const targetId = urlRef.trim().replace(/^#/, '')
    const timer = setTimeout(() => {
      const el = document.getElementById(`reply-input-${targetId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.focus()
      }
    }, 150)
    return () => clearTimeout(timer)
  }, [urlReply, urlRef, inquiries.length])

  // Auto-search if query param provided in URL
  useEffect(() => {
    const target = (urlRef || urlEmail || urlTrack).trim().replace(/^#/, '')
    if (!target) return
    let isSubscribed = true

    const isEmailSearch = target.includes('@')
    const param = isEmailSearch
      ? `email=${encodeURIComponent(target)}`
      : urlEmail
      ? `email=${encodeURIComponent(urlEmail)}&id=${encodeURIComponent(target)}`
      : `id=${encodeURIComponent(target)}`

    fetch(`/api/feedback/status?${param}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (isSubscribed && data.status === 'success') {
          setInquiries(data.items || [])
          setHasSearched(true)
          if (urlEmail) {
            setVerifiedEmailLookup(urlEmail.trim().toLowerCase())
          }
        }
      })
      .catch(() => {})

    return () => {
      isSubscribed = false
    }
  }, [urlEmail, urlRef, urlTrack])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    setErrorMessage('')

    if (!name.trim()) {
      setErrorMessage('Please enter your full name.')
      return
    }

    if (!email.trim() || !email.includes('@') || !email.includes('.')) {
      setErrorMessage('Please enter a valid email address.')
      return
    }

    if (!message.trim() || message.trim().length < 5) {
      setErrorMessage('Please describe your problem or suggestion (at least 5 characters).')
      return
    }

    setIsSubmitting(true)

    try {
      const selectedCat = FEEDBACK_CATEGORIES.find((c) => c.id === category)
      const subject = selectedCat?.label || category

      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          licenseNumber: licenseNumber.trim(),
          category,
          subject,
          message: message.trim(),
        }),
      })

      const data = await res.json()

      if (res.ok && data.status === 'success') {
        setIsSuccess(true)
        setSubmittedTicket({
          id: data.id,
          email: email.trim(),
        })
        setName('')
        setEmail('')
        setLicenseNumber('')
        setMessage('')
      } else {
        setErrorMessage(data.error || 'Submission failed. Please try again.')
      }
    } catch {
      setErrorMessage('Unable to connect to the server. Please check your internet connection.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filteredInquiries = inquiries.filter((item) => {
    if (statusFilter === 'all') return true
    return item.status === statusFilter
  })

  return (
    <div className="public-canvas min-h-screen px-4 py-8 sm:px-6 sm:py-12 text-[var(--text-primary)]">
      <div className="mx-auto max-w-2xl">
        {/* Top Branding */}
        <div className="text-center mb-8">
          <Link href="/" prefetch={false} className="inline-flex items-center gap-2.5 mb-4 group">
            <Image
              src="/License-Checker-Nepal-logo.webp"
              alt="Nepal License Checker"
              width={48}
              height={48}
              className="h-12 w-12 object-contain transition group-hover:scale-105"
            />
            <div className="text-left">
              <span className="block text-base font-black tracking-tight text-[var(--text-primary)]">
                Nepal License Checker
              </span>
              <span className="block text-xs font-semibold text-[var(--text-muted)]">
                User Support &amp; Status Tracker
              </span>
            </div>
          </Link>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl text-[var(--text-primary)]">
            Contact &amp; Problem Support
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[var(--text-secondary)] max-w-lg mx-auto">
            Submit a problem report or track real-time inquiry progress using your <strong>Email Address</strong> or <strong>Tracking Reference No</strong>.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="mb-6 flex rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('submit')}
            className={`flex-1 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'submit'
                ? 'bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            <span>Submit Inquiry / Report</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('track')
              if (trackQuery && !hasSearched) {
                handleFetchStatus(trackQuery)
              }
            }}
            className={`flex-1 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'track'
                ? 'bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span>Track Status (Email / Ref No)</span>
          </button>
        </div>

        {/* TAB 1: SUBMIT INQUIRY */}
        {activeTab === 'submit' && (
          <div className="public-paper-card rounded-2xl p-6 sm:p-8">
            {isSuccess ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--success-bg)] text-3xl text-[var(--success)] shadow-xs">
                  ✓
                </div>
                <h2 className="mt-4 text-xl font-bold text-[var(--text-primary)]">
                  Message Received!
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  Thank you for reaching out. We have registered your inquiry in our admin support system. You can track its live progress and read replies at any time using your Reference ID or email.
                </p>

                {submittedTicket && (
                  <div className="mt-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 max-w-md mx-auto text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                      Your Tracking Reference ID:
                    </span>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="font-mono text-sm font-bold text-[var(--nepal-blue)]">
                        {submittedTicket.id}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(submittedTicket.id, 'submitted-id')}
                        className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {copiedId === 'submitted-id' ? '✓ Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                      Confirmation email also sent to <span className="font-semibold text-[var(--text-primary)]">{submittedTicket.email}</span>.
                    </p>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {submittedTicket && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrackQuery(submittedTicket.id)
                        setActiveTab('track')
                        handleFetchStatus(submittedTicket.id)
                      }}
                      className="rounded-xl bg-[var(--nepal-blue)] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--nepal-blue-dark)] cursor-pointer"
                    >
                      🔍 Track with Reference ID →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsSuccess(false)
                      setSubmittedTicket(null)
                    }}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-5 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-primary)] cursor-pointer"
                  >
                    Submit Another Message
                  </button>
                  <Link
                    href="/"
                    prefetch={false}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-5 py-2.5 text-xs font-semibold text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                  >
                    Back to License Search
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="flex items-start gap-2 rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] p-3.5 text-xs text-[var(--error)]">
                    <span>⚠️</span>
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Category / Subject Dropdown */}
                <div>
                  <label htmlFor="category" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                    Subject / Category *
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs sm:text-sm font-semibold text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                  >
                    {FEEDBACK_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label} ({cat.labelNe})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Name & Email */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                      Your Name *
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ram Bahadur"
                      required
                      maxLength={100}
                      className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 text-xs sm:text-sm text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      required
                      maxLength={120}
                      className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 text-xs sm:text-sm text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                    />
                  </div>
                </div>

                {/* License Number (Optional) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="license" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      License Number (Optional)
                    </label>
                    <span className="text-[11px] text-[var(--text-muted)] font-normal">
                      Provide if query is about a specific record
                    </span>
                  </div>
                  <input
                    id="license"
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="e.g. 01-06-00892345"
                    maxLength={40}
                    className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 font-mono text-xs sm:text-sm text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                  />
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="message" className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                    Problem Description / Message *
                  </label>
                  <textarea
                    id="message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={5}
                    required
                    maxLength={2000}
                    placeholder="Describe your issue or suggestion in detail..."
                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3.5 text-xs sm:text-sm text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20 resize-none leading-relaxed"
                  />
                  <div className="mt-1 text-right text-[10px] text-[var(--text-muted)]">
                    {message.length} / 2000 characters
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[var(--nepal-blue-dark)] disabled:opacity-50 active:scale-[0.99] cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        <span>Sending Your Message...</span>
                      </>
                    ) : (
                      <>
                        <span>📨</span>
                        <span>Submit Feedback / Problem Report</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: TRACK STATUS BY EMAIL OR REFERENCE NO */}
        {activeTab === 'track' && (
          <div className="space-y-6">
            {/* Lookup Card */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-6 sm:p-7 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <span className="text-xl">🔍</span>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  Track Your Contact &amp; Problem Inquiries
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mb-4">
                Enter your submitted <strong>Email Address</strong> or <strong>Tracking Reference No</strong> (e.g. <code>fb_1731...</code>) to see current status and official admin replies.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleFetchStatus(trackQuery)
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    placeholder="Enter email address OR Reference ID (e.g. fb_...)..."
                    required
                    className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 text-xs sm:text-sm text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-6 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-[var(--nepal-blue-dark)] disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {isSearching ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      <span>Checking...</span>
                    </>
                  ) : (
                    <>
                      <span>Check Status</span>
                      <span>→</span>
                    </>
                  )}
                </button>
              </form>

              {trackError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] p-3 text-xs text-[var(--error)]">
                  <span>⚠️</span>
                  <span>{trackError}</span>
                </div>
              )}
            </div>

            {/* Results Section */}
            {hasSearched && (
              <div>
                {inquiries.length > 0 ? (
                  <div className="space-y-4">
                    {/* Header Filter Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          Found {inquiries.length} inquiry record{inquiries.length > 1 ? 's' : ''}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] block sm:inline sm:ml-1">
                          for <strong className="text-[var(--text-secondary)] font-mono">{trackQuery}</strong>
                        </span>
                      </div>

                      {/* Filter Pills */}
                      <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs">
                        {(['all', 'new', 'in_progress', 'resolved'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer capitalize ${
                              statusFilter === st
                                ? 'bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-xs font-bold'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {st === 'in_progress' ? 'In Progress' : st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Inquiry Cards List */}
                    <div className="space-y-4">
                      {filteredInquiries.map((item) => {
                        const isResolved = item.status === 'resolved'
                        const isInProgress = item.status === 'in_progress'

                        return (
                          <div
                            key={item.id}
                            id={`inquiry-${item.id}`}
                            className={`rounded-2xl border bg-[var(--surface-primary)] p-5 sm:p-6 shadow-xs transition ${
                              trackQuery.replace(/^#/, '') === item.id
                                ? 'border-[var(--nepal-blue)] ring-2 ring-[var(--nepal-blue)]/20'
                                : 'border-[var(--border-default)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {/* Card Top: Ticket ID + Status Badge + Time */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)]/60 pb-3">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-[var(--nepal-blue)] bg-[var(--nepal-blue)]/10 px-2.5 py-1 rounded-lg">
                                  #{item.id}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(item.id, item.id)}
                                  className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                  title="Copy Ticket ID"
                                >
                                  {copiedId === item.id ? '✓ Copied' : 'Copy ID'}
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                {/* Status Badge */}
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold ${
                                    isResolved
                                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                      : isInProgress
                                      ? 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                                      : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                  }`}
                                >
                                  {isResolved ? (
                                    <>
                                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <polyline points="20 6 9 17 4 12" />
                                      </svg>
                                      <span>Resolved &amp; Answered</span>
                                    </>
                                  ) : isInProgress ? (
                                    <>
                                      <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                                      <span>In Progress</span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                                      <span>Pending Review</span>
                                    </>
                                  )}
                                </span>

                                <span
                                  className="text-[11px] font-mono text-[var(--text-muted)]"
                                  title={`${formatNepalDateTime(item.created_at, 'en', true)} (NPT)`}
                                >
                                  {formatRelativeTime(item.created_at)}
                                </span>
                              </div>
                            </div>

                            {/* Subject & Category */}
                            <div className="mt-3">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider rounded-md bg-[var(--bg-secondary)] px-2 py-0.5 text-[var(--text-secondary)] border border-[var(--border-default)]">
                                  {item.categoryLabel || item.category}
                                </span>
                                {item.license_number && (
                                  <span className="font-mono text-[11px] font-bold text-[var(--nepal-blue)] bg-[var(--nepal-blue)]/5 px-2 py-0.5 rounded-md border border-[var(--nepal-blue)]/20">
                                    Lic: {item.license_number}
                                  </span>
                                )}
                              </div>
                              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                                {item.subject}
                              </h3>
                            </div>

                            {/* User Message */}
                            <div className="mt-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                              <span className="font-bold text-[10px] uppercase text-[var(--text-muted)] block mb-1">
                                Your Message:
                              </span>
                              <p className="whitespace-pre-wrap">{item.message}</p>
                            </div>

                            {/* Conversation Thread & Official Admin Response */}
                            {(() => {
                              const replies = item.replies || []
                              const hasAdminReplyInThread = replies.some((r) => r.sender === 'admin')
                              const needsEmailConfirm =
                                isInProgress &&
                                !(urlRef.replace(/^#/, '') === item.id && Boolean(urlToken)) &&
                                !(verifiedEmailLookup && verifiedEmailLookup === item.email.toLowerCase())
                              const feedbackNotice = replyFeedback[item.id]
                              const draftValue = replyDrafts[item.id] || ''

                              return (
                                <div className="mt-4 space-y-3">
                                  {/* Legacy admin_notes fallback when no admin entry exists in feedback_replies yet */}
                                  {!hasAdminReplyInThread && item.admin_notes?.trim() && (
                                    <div
                                      className={`rounded-xl border p-4 text-xs ${
                                        isInProgress
                                          ? 'border-blue-500/30 bg-blue-500/5'
                                          : 'border-emerald-500/30 bg-emerald-500/5'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 mb-2">
                                        <span
                                          className={`font-bold text-xs sm:text-[13px] ${
                                            isInProgress
                                              ? 'text-blue-800 dark:text-blue-300'
                                              : 'text-emerald-800 dark:text-emerald-300'
                                          }`}
                                        >
                                          Official Response from Support Team
                                        </span>
                                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                          {formatNepalDateTime(item.updated_at, 'en', false)} (NPT)
                                        </span>
                                      </div>
                                      <div className="whitespace-pre-wrap text-[var(--text-primary)] leading-relaxed font-sans text-xs sm:text-[13px] bg-[var(--surface-primary)]/90 p-3 rounded-lg border border-[var(--border-default)]">
                                        {item.admin_notes}
                                      </div>
                                    </div>
                                  )}

                                  {/* Chronological thread messages */}
                                  {replies.length > 0 && (
                                    <div className="space-y-2.5">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                        Conversation ({replies.length})
                                      </div>
                                      {replies.map((reply) => {
                                        const isAdmin = reply.sender === 'admin'
                                        return (
                                          <div
                                            key={reply.id}
                                            className={`rounded-xl border p-3.5 text-xs ${
                                              isAdmin
                                                ? isInProgress
                                                  ? 'border-blue-500/30 bg-blue-500/5'
                                                  : 'border-emerald-500/30 bg-emerald-500/5'
                                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/60 sm:ml-6'
                                            }`}
                                          >
                                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                              <span
                                                className={`font-bold text-[11px] ${
                                                  isAdmin
                                                    ? isInProgress
                                                      ? 'text-blue-700 dark:text-blue-300'
                                                      : 'text-emerald-700 dark:text-emerald-300'
                                                    : 'text-[var(--text-primary)]'
                                                }`}
                                              >
                                                {isAdmin ? 'Support Team' : 'Your Reply'}
                                              </span>
                                              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                                {formatNepalDateTime(reply.created_at, 'en', false)} (NPT)
                                              </span>
                                            </div>
                                            <div className="whitespace-pre-wrap text-[var(--text-primary)] leading-relaxed font-sans text-xs sm:text-[13px]">
                                              {reply.message}
                                            </div>
                                          </div>
                                        )
                                      })}
                                    </div>
                                  )}

                                  {/* Awaiting review notice when no replies and no admin_notes */}
                                  {replies.length === 0 && !item.admin_notes?.trim() && (
                                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs flex items-start gap-2.5">
                                      <div className="h-2 w-2 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                                      <div>
                                        <span className="font-bold text-amber-800 dark:text-amber-300 block">
                                          Awaiting Admin Review
                                        </span>
                                        <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
                                          We have received your inquiry. Our support team will review the issue and post an official response here. You will also receive an update in your email.
                                        </p>
                                      </div>
                                    </div>
                                  )}

                                  {/* Follow-up Reply Form (ONLY when status === 'in_progress') */}
                                  {isInProgress && (
                                    <div
                                      id={`reply-${item.id}`}
                                      className="rounded-xl border border-blue-500/30 bg-[var(--bg-secondary)]/40 p-4 space-y-3"
                                    >
                                      <div>
                                        <span className="text-xs font-bold text-[var(--text-primary)] block">
                                          Reply to Support Team
                                        </span>
                                        <span className="text-[11px] text-[var(--text-muted)]">
                                          Share any extra details requested above. Your reply goes straight to our admin panel.
                                        </span>
                                      </div>

                                      {needsEmailConfirm && (
                                        <div>
                                          <label
                                            htmlFor={`reply-email-${item.id}`}
                                            className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                                          >
                                            Confirm your email address *
                                          </label>
                                          <input
                                            id={`reply-email-${item.id}`}
                                            type="email"
                                            value={replyEmails[item.id] || ''}
                                            onChange={(e) =>
                                              setReplyEmails((prev) => ({ ...prev, [item.id]: e.target.value }))
                                            }
                                            placeholder="Email used when submitting this inquiry"
                                            className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                                          />
                                        </div>
                                      )}

                                      <textarea
                                        id={`reply-input-${item.id}`}
                                        rows={3}
                                        maxLength={2000}
                                        value={draftValue}
                                        onChange={(e) =>
                                          setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                                        }
                                        placeholder="Type your reply here (तपाईंको जवाफ यहाँ लेख्नुहोस्)..."
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3 text-xs sm:text-sm text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20 resize-y leading-relaxed"
                                      />

                                      {feedbackNotice && (
                                        <div
                                          className={`rounded-lg border px-3 py-2 text-xs ${
                                            feedbackNotice.type === 'success'
                                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                              : 'border-[var(--error-border)] bg-[var(--error-bg)] text-[var(--error)]'
                                          }`}
                                          role="status"
                                        >
                                          {feedbackNotice.text}
                                        </div>
                                      )}

                                      <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                          {draftValue.length} / 2000
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleSendFollowUpReply(item)}
                                          disabled={sendingReplyId === item.id || draftValue.trim().length < 2}
                                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--nepal-blue)] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--nepal-blue-dark)] disabled:opacity-50 cursor-pointer"
                                        >
                                          {sendingReplyId === item.id ? (
                                            <>
                                              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                              <span>Sending...</span>
                                            </>
                                          ) : (
                                            <span>Send Reply →</span>
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  {/* Closed notice for resolved inquiries */}
                                  {isResolved && (
                                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3.5 py-2.5 text-[11px] text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
                                      <span>This inquiry is resolved and closed to further replies.</span>
                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('submit')}
                                        className="font-semibold text-[var(--nepal-blue)] hover:underline cursor-pointer"
                                      >
                                        Submit a new inquiry
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )
                            })()}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-8 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--bg-secondary)] text-2xl">
                      📭
                    </div>
                    <h3 className="mt-3 text-base font-bold text-[var(--text-primary)]">
                      No inquiries found
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] max-w-sm mx-auto">
                      We couldn&apos;t find any contact or problem reports matching <strong className="text-[var(--text-primary)] font-mono">{trackQuery}</strong>.
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Please check the reference number or email address spelling and try again.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (trackQuery.includes('@')) {
                          setEmail(trackQuery)
                        }
                        setActiveTab('submit')
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--nepal-blue)] px-4 py-2 text-xs font-bold text-white transition hover:bg-[var(--nepal-blue-dark)] cursor-pointer"
                    >
                      <span>✍️ Submit Inquiry Now →</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer Back Link */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:text-[var(--nepal-blue)]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span>Back to License Search Portal</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function FeedbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-12 flex items-center justify-center text-[var(--text-muted)] text-xs">
          Loading Support &amp; Status Portal...
        </div>
      }
    >
      <FeedbackContent />
    </Suspense>
  )
}
