// src/components/dashboard/DashboardModals.tsx
'use client'

import React from 'react'
import Image from 'next/image'
import type { UserSavedLicense } from '@/lib/userAuth'
import { FEEDBACK_CATEGORIES } from '@/lib/feedback'
import { getTransportOfficeByOfficeName } from '@/lib/offices'
import { parseCategoryCodes } from '@/lib/categories'
import {
  formatLicenseInput,
  evaluatePasswordStrength,
  LABEL_PRESETS,
  formatDateTime,
} from './dashboardHelpers'

/* -------------------------------------------------------------------------- */
/* Shared Close Icon                                                          */
/* -------------------------------------------------------------------------- */
function CloseButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Add License Modal                                                       */
/* -------------------------------------------------------------------------- */
export function AddLicenseModal({
  open,
  isNe,
  existingNumbers,
  label,
  setLabel,
  number,
  setNumber,
  notify,
  setNotify,
  submitting,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean
  isNe: boolean
  existingNumbers: string[]
  label: string
  setLabel: (v: string) => void
  number: string
  setNumber: (v: string) => void
  notify: boolean
  setNotify: (v: boolean) => void
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}) {
  if (!open) return null
  const formatted = formatLicenseInput(number)
  const digitsCount = formatted.replace(/[^0-9]/g, '').length
  const isValidFormat = /^\d{2}-\d{2}-\d{8}$/.test(formatted)
  const isDuplicate = isValidFormat && existingNumbers.includes(formatted)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-fade-in print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-license-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="public-acrylic-modal w-full max-w-lg rounded-2xl p-6 space-y-5 animate-rise-in">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
          <div>
            <h3 id="add-license-title" className="text-base font-semibold text-[var(--text-primary)]">
              {isNe ? 'नयाँ लाइसेन्स थप्नुहोस्' : 'Add license to vault'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {isNe
                ? 'आफ्नो वा परिवारको स्मार्ट कार्ड नम्बर सेभ गरी छपाइ स्थिति ट्र्याक गर्नुहोस्।'
                : 'Save a personal or family driving license to track DOTM print status.'}
            </p>
          </div>
          <CloseButton onClick={onClose} label={isNe ? 'बन्द गर्नुहोस्' : 'Close dialog'} />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {/* License number */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="add-license-number" className="text-xs font-medium text-[var(--text-secondary)]">
                {isNe ? 'लाइसेन्स नम्बर' : 'License number'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                {digitsCount}/12 {isNe ? 'अङ्क' : 'digits'}
              </span>
            </div>
            <input
              id="add-license-number"
              type="text"
              required
              autoFocus
              value={number}
              onChange={(e) => setNumber(formatLicenseInput(e.target.value))}
              placeholder="01-06-12345678"
              className={`w-full rounded-xl border bg-[var(--bg-secondary)] px-3.5 py-2.5 font-mono text-base font-medium tracking-wider tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none transition-colors ${
                isDuplicate
                  ? 'border-amber-500 focus:border-amber-500'
                  : isValidFormat
                  ? 'border-emerald-500 focus:border-emerald-500'
                  : 'border-[var(--border-default)] focus:border-[var(--nepal-blue)]'
              }`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              {isDuplicate ? (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  {isNe ? 'यो नम्बर पहिले नै भल्टमा सेभ गरिएको छ' : 'This number is already saved in your vault'}
                </span>
              ) : isValidFormat ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  {isNe ? 'सही ढाँचा' : 'Valid format'}
                </span>
              ) : (
                <span className="text-[var(--text-muted)]">
                  {isNe ? 'ढाँचा: XX-XX-XXXXXXXX (अंग्रेजी वा नेपाली अङ्क चल्छ)' : 'Format: XX-XX-XXXXXXXX · English or Nepali digits accepted'}
                </span>
              )}
            </div>
          </div>

          {/* Label / Relationship */}
          <div className="space-y-2">
            <label htmlFor="add-license-label" className="block text-xs font-medium text-[var(--text-secondary)]">
              {isNe ? 'कसको लाइसेन्स हो? (लेबल)' : 'Label or relationship'}
            </label>
            <input
              id="add-license-label"
              type="text"
              required
              maxLength={40}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={isNe ? 'उदा: मेरो, बुबा, आमा' : 'e.g. Mine, Father, Mother'}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
            />
            <div className="flex flex-wrap gap-1.5">
              {LABEL_PRESETS.map((chip) => {
                const selected = label.trim().toLowerCase() === chip.id.toLowerCase()
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setLabel(chip.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue)] text-white'
                        : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--nepal-blue)]/40'
                    }`}
                  >
                    {isNe ? chip.ne : chip.en}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Email alert checkbox */}
          <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/60 p-3.5 transition-colors hover:border-[var(--nepal-blue)]/40">
            <input
              type="checkbox"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[var(--nepal-blue)] shrink-0"
            />
            <span className="text-xs leading-relaxed">
              <span className="block font-medium text-[var(--text-primary)]">
                {isNe ? 'इमेल अलर्ट सक्रिय राख्नुहोस्' : 'Enable automatic email alert'}
              </span>
              <span className="block text-[var(--text-secondary)] mt-0.5">
                {isNe
                  ? 'कार्ड छापिएर नयाँ DOTM सूचीमा आउने बित्तिकै तपाईंलाई इमेल पठाइनेछ।'
                  : 'We will email you as soon as this license appears in a published DOTM print list.'}
              </span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isNe ? 'रद्द' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting || !isValidFormat || isDuplicate}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-4 py-2 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
            >
              {submitting && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
              <span>{submitting ? (isNe ? 'सेभ गर्दै...' : 'Saving...') : (isNe ? 'भल्टमा सेभ गर्नुहोस्' : 'Save license')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Edit Label Modal                                                        */
/* -------------------------------------------------------------------------- */
export function EditLabelModal({
  target,
  isNe,
  value,
  setValue,
  saving,
  onClose,
  onSubmit,
}: {
  target: UserSavedLicense | null
  isNe: boolean
  value: string
  setValue: (v: string) => void
  saving: boolean
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}) {
  if (!target) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-fade-in print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-label-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
      <div className="public-acrylic-modal w-full max-w-md rounded-2xl p-6 space-y-4 animate-rise-in">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-default)]">
          <div>
            <h3 id="edit-label-title" className="text-base font-semibold text-[var(--text-primary)]">
              {isNe ? 'लेबल सम्पादन गर्नुहोस्' : 'Rename license label'}
            </h3>
            <p className="font-mono text-xs tabular-nums text-[var(--text-secondary)] mt-0.5">
              {target.license_number}
            </p>
          </div>
          <CloseButton onClick={onClose} label={isNe ? 'बन्द गर्नुहोस्' : 'Close dialog'} />
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="edit-license-label" className="block text-xs font-medium text-[var(--text-secondary)]">
              {isNe ? 'नयाँ नाम / सम्बन्ध' : 'Label'}
            </label>
            <input
              id="edit-license-label"
              type="text"
              required
              autoFocus
              maxLength={40}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
            />
            <div className="flex flex-wrap gap-1.5">
              {LABEL_PRESETS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setValue(chip.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    value.trim().toLowerCase() === chip.id.toLowerCase()
                      ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue)] text-white'
                      : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isNe ? chip.ne : chip.en}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              {isNe ? 'रद्द' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving || !value.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
            >
              {saving && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              <span>{saving ? (isNe ? 'सेभ गर्दै...' : 'Saving...') : (isNe ? 'अपडेट गर्नुहोस्' : 'Save label')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. New Support Inquiry Modal                                               */
/* -------------------------------------------------------------------------- */
export function NewTicketModal({
  open,
  isNe,
  licenses,
  category,
  setCategory,
  licenseNumber,
  setLicenseNumber,
  subject,
  setSubject,
  message,
  setMessage,
  submitting,
  error,
  success,
  onClose,
  onSubmit,
}: {
  open: boolean
  isNe: boolean
  licenses: UserSavedLicense[]
  category: string
  setCategory: (v: string) => void
  licenseNumber: string
  setLicenseNumber: (v: string) => void
  subject: string
  setSubject: (v: string) => void
  message: string
  setMessage: (v: string) => void
  submitting: boolean
  error: string | null
  success: string | null
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-fade-in print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-ticket-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="public-acrylic-modal w-full max-w-xl rounded-2xl p-6 space-y-5 animate-rise-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
          <div>
            <h3 id="new-ticket-title" className="text-base font-semibold text-[var(--text-primary)]">
              {isNe ? 'नयाँ सोधपुछ पठाउनुहोस्' : 'Submit support inquiry'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {isNe
                ? 'हाम्रो टोलीले समीक्षा गरी ड्यासबोर्ड र इमेलमार्फत जवाफ पठाउनेछ।'
                : 'Our team reviews every inquiry and replies here and by email.'}
            </p>
          </div>
          <CloseButton onClick={onClose} label={isNe ? 'बन्द गर्नुहोस्' : 'Close dialog'} />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {success}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ticket-category" className="block text-xs font-medium text-[var(--text-secondary)]">
                {isNe ? 'विषयको विधा' : 'Category'}
              </label>
              <select
                id="ticket-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
              >
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isNe && c.labelNe ? c.labelNe : c.label}
                  </option>
                ))}
              </select>
            </div>

            {licenses.length > 0 && (
              <div className="space-y-1.5">
                <label htmlFor="ticket-license" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isNe ? 'सम्बन्धित लाइसेन्स (ऐच्छिक)' : 'Related license (optional)'}
                </label>
                <select
                  id="ticket-license"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
                >
                  <option value="">{isNe ? 'कुनै पनि होइन' : 'None selected'}</option>
                  {licenses.map((lic) => (
                    <option key={lic.id} value={lic.license_number}>
                      {lic.label} · {lic.license_number}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ticket-subject" className="block text-xs font-medium text-[var(--text-secondary)]">
              {isNe ? 'शीर्षक' : 'Subject'}
            </label>
            <input
              id="ticket-subject"
              type="text"
              required
              maxLength={140}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isNe ? 'छोटकरीमा समस्या वा प्रश्न लेख्नुहोस्' : 'Brief summary of your question'}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="ticket-message" className="text-xs font-medium text-[var(--text-secondary)]">
                {isNe ? 'विवरण' : 'Message'}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                {message.length}/2000
              </span>
            </div>
            <textarea
              id="ticket-message"
              required
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isNe ? 'तपाईंको समस्या वा सोधपुछ विस्तृत रूपमा लेख्नुहोस्...' : 'Describe your inquiry or issue in detail...'}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--nepal-blue)] focus:outline-none transition-colors leading-relaxed resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              {isNe ? 'रद्द' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting || message.trim().length < 5}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
            >
              {submitting && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              <span>{submitting ? (isNe ? 'पठाउँदै...' : 'Sending...') : (isNe ? 'सोधपुछ पठाउनुहोस्' : 'Submit inquiry')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Delete License Confirmation Modal                                       */
/* -------------------------------------------------------------------------- */
export function DeleteLicenseModal({
  target,
  isNe,
  deleting,
  onClose,
  onConfirm,
}: {
  target: UserSavedLicense | null
  isNe: boolean
  deleting: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  if (!target) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-fade-in print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-license-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose()
      }}
    >
      <div className="public-acrylic-modal w-full max-w-md rounded-2xl p-6 space-y-5 animate-rise-in">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="delete-license-title" className="text-base font-semibold text-[var(--text-primary)]">
              {isNe ? 'लाइसेन्स भल्टबाट हटाउने?' : 'Remove license from vault?'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              {isNe
                ? 'यो लाइसेन्स तपाईंको भल्टबाट हटाइनेछ र सक्रिय इमेल अलर्ट पनि बन्द हुनेछ।'
                : 'This removes the record from your vault and stops any active email print alert.'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 divide-y divide-[var(--border-default)]/60 text-xs">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-[var(--text-secondary)]">{isNe ? 'लाइसेन्स नम्बर' : 'License number'}</span>
            <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">{target.license_number}</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-[var(--text-secondary)]">{isNe ? 'लेबल' : 'Label'}</span>
            <span className="font-medium text-[var(--text-primary)]">{target.label}</span>
          </div>
          {target.holder_name && (
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-[var(--text-secondary)]">{isNe ? 'धारकको नाम' : 'Holder name'}</span>
              <span className="font-medium text-[var(--text-primary)]">{target.holder_name}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isNe ? 'रद्द' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-medium text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {deleting && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            <span>{deleting ? (isNe ? 'हटाउँदै...' : 'Removing...') : (isNe ? 'हटाउनुहोस्' : 'Remove license')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. Unsubscribe Alerts Confirmation Modal                                   */
/* -------------------------------------------------------------------------- */
export function UnsubscribeModal({
  target,
  userEmail,
  isNe,
  reason,
  setReason,
  presetId,
  setPresetId,
  submitting,
  onClose,
  onConfirm,
}: {
  target: UserSavedLicense | null
  userEmail: string
  isNe: boolean
  reason: string
  setReason: (v: string) => void
  presetId: string | null
  setPresetId: (v: string | null) => void
  submitting: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  if (!target) return null

  const presets = isNe
    ? [
        { id: 'already_received', label: 'कार्यालयबाट कार्ड लिइसकेँ' },
        { id: 'printed_on_site', label: 'वेबसाइटमा जाँच गरिसकेँ' },
        { id: 'wrong_info', label: 'गलत नम्बर वा इमेल' },
        { id: 'too_many_emails', label: 'धेरै इमेल आयो' },
        { id: 'other', label: 'अन्य कारण' },
      ]
    : [
        { id: 'already_received', label: 'Already collected card' },
        { id: 'printed_on_site', label: 'Checked online, no longer needed' },
        { id: 'wrong_info', label: 'Entered wrong number' },
        { id: 'too_many_emails', label: 'Too many emails' },
        { id: 'other', label: 'Other reason' },
      ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-fade-in print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unsubscribe-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="public-acrylic-modal w-full max-w-lg rounded-2xl p-6 space-y-5 animate-rise-in">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              <line x1="2" y1="2" x2="22" y2="22" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="unsubscribe-title" className="text-base font-semibold text-[var(--text-primary)]">
              {isNe ? 'इमेल अलर्ट बन्द गर्ने?' : 'Pause email alerts?'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              {isNe
                ? 'DOTM ले कार्ड छापेपछि तपाईंलाई स्वचालित इमेल सूचना आउने छैन।'
                : 'You will stop receiving email notifications when this license is printed.'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 divide-y divide-[var(--border-default)]/60 text-xs">
          <div className="flex items-center justify-between px-3.5 py-2">
            <span className="text-[var(--text-secondary)]">{isNe ? 'लाइसेन्स' : 'License'}</span>
            <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
              {target.license_number} · {target.label}
            </span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2">
            <span className="text-[var(--text-secondary)]">{isNe ? 'इमेल' : 'Email'}</span>
            <span className="font-medium text-[var(--text-primary)] truncate max-w-[220px]">{userEmail}</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            {isNe ? 'बन्द गर्नुको कारण छान्नुहोस्' : 'Reason for unsubscribing'} <span className="text-[var(--error)]">*</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => {
              const selected = presetId === preset.id || reason === preset.label
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (presetId === preset.id) {
                      setPresetId(null)
                      setReason('')
                    } else {
                      setPresetId(preset.id)
                      setReason(preset.label)
                    }
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
          <input
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setPresetId(null)
            }}
            placeholder={isNe ? 'कारण लेख्नुहोस्...' : 'Or enter a custom reason'}
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-amber-500 focus:outline-none transition-colors"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-default)]">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          >
            {isNe ? 'अलर्ट चालु राख्नुहोस्' : 'Keep alerts on'}
          </button>
          <button
            type="button"
            disabled={submitting || !reason.trim()}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 px-4 py-2 text-xs font-medium text-white transition-colors disabled:opacity-45 cursor-pointer"
          >
            {submitting && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            <span>{submitting ? (isNe ? 'बन्द गर्दै...' : 'Pausing...') : (isNe ? 'अलर्ट बन्द गर्नुहोस्' : 'Pause alerts')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 6. Set Permanent Password Prompt (for OTP-only accounts)                   */
/* -------------------------------------------------------------------------- */
export function SetPasswordPromptModal({
  open,
  isNe,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  showConfirm,
  setShowConfirm,
  saving,
  feedback,
  isCapsLockOn,
  isShiftOn,
  checkModifiers,
  onClearShift,
  onDismiss,
  onSubmit,
}: {
  open: boolean
  isNe: boolean
  newPassword: string
  setNewPassword: (v: string) => void
  confirmPassword: string
  setConfirmPassword: (v: string) => void
  showPassword: boolean
  setShowPassword: (v: boolean) => void
  showConfirm: boolean
  setShowConfirm: (v: boolean) => void
  saving: boolean
  feedback: { type: 'success' | 'error'; message: string } | null
  isCapsLockOn: boolean
  isShiftOn: boolean
  checkModifiers: (e: React.KeyboardEvent | React.MouseEvent | React.FocusEvent) => void
  onClearShift: () => void
  onDismiss: () => void
  onSubmit: (e: React.FormEvent) => void
}) {
  if (!open) return null
  const strength = evaluatePasswordStrength(newPassword)
  const strengthColors = ['bg-[var(--border-default)]', 'bg-rose-500', 'bg-amber-500', 'bg-sky-500', 'bg-emerald-500']
  const strengthLabels = isNe
    ? ['', 'कमजोर', 'सामान्य', 'बलियो', 'अति बलियो']
    : ['', 'Weak', 'Fair', 'Good', 'Strong']

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-fade-in print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="set-password-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onDismiss()
      }}
    >
      <div className="public-acrylic-modal w-full max-w-md rounded-2xl p-6 space-y-5 animate-rise-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--nepal-blue)]/10 text-[var(--nepal-blue)] border border-[var(--nepal-blue)]/20">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div>
              <h3 id="set-password-title" className="text-base font-semibold text-[var(--text-primary)]">
                {isNe ? 'स्थायी पासवर्ड सेट गर्नुहोस्' : 'Set a permanent password'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                {isNe
                  ? 'तपाईं हाल ओटीपी कोडबाट लगइन हुनुहुन्छ। अर्को पटक छिटो लगइन गर्न पासवर्ड सेट गर्नुहोस्।'
                  : 'You signed in with an OTP code. Add a password for faster sign-in anytime.'}
              </p>
            </div>
          </div>
          <CloseButton onClick={onDismiss} label={isNe ? 'पछि गर्नुहोस्' : 'Dismiss'} />
        </div>

        {feedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="prompt-new-pwd" className="block text-xs font-medium text-[var(--text-secondary)]">
              {isNe ? 'नयाँ पासवर्ड (कम्तिमा ६ अक्षर)' : 'New password'}
            </label>
            <div className="relative">
              <input
                id="prompt-new-pwd"
                type={showPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                onKeyDown={checkModifiers}
                onKeyUp={checkModifiers}
                onFocus={checkModifiers}
                onBlur={onClearShift}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 pr-20 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {isCapsLockOn && (
                  <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-400">
                    Caps
                  </span>
                )}
                {isShiftOn && (
                  <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-600 dark:text-sky-400">
                    Shift
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {showPassword ? (
                      <>
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </>
                    ) : (
                      <>
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>
            {newPassword && (
              <div className="flex items-center gap-2 pt-1">
                <div className="grid grid-cols-4 gap-1 flex-1">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1 rounded-full transition-colors ${
                        step <= strength.score ? strengthColors[strength.score] : 'bg-[var(--border-default)]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-[var(--text-secondary)]">{strengthLabels[strength.score]}</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prompt-confirm-pwd" className="block text-xs font-medium text-[var(--text-secondary)]">
              {isNe ? 'पासवर्ड पुनः लेख्नुहोस्' : 'Confirm password'}
            </label>
            <div className="relative">
              <input
                id="prompt-confirm-pwd"
                type={showConfirm ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={checkModifiers}
                onKeyUp={checkModifiers}
                onFocus={checkModifiers}
                onBlur={onClearShift}
                placeholder="Repeat password"
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 pr-10 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                aria-label="Toggle confirm password visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  {showConfirm ? (
                    <>
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </>
                  ) : (
                    <>
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              {isNe ? 'पछि' : 'Remind me later'}
            </button>
            <button
              type="submit"
              disabled={saving || newPassword.length < 6 || newPassword !== confirmPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
            >
              {saving && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              <span>{saving ? (isNe ? 'सेभ गर्दै...' : 'Saving...') : (isNe ? 'पासवर्ड सेट गर्नुहोस्' : 'Set password')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 7. Printable Verification Slip (visible only when printing)                */
/* -------------------------------------------------------------------------- */
export function PrintableLicenseSlip({
  license,
  generatedAt,
  isNe,
}: {
  license: UserSavedLicense | null
  generatedAt: number | null
  isNe: boolean
}) {
  if (!license) return null
  const officeInfo = getTransportOfficeByOfficeName(license.office)
  const categories = parseCategoryCodes(license.category || '')
  const isReady = license.status === 'ready'

  return (
    <div id="printable-verification-slip" className="hidden print:block w-full bg-white text-black font-sans">
      <div className="border-2 border-[#003893] rounded-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-300 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <Image
              src="/License-Checker-Nepal-logo.webp"
              alt="Nepal License Checker"
              width={44}
              height={44}
              className="h-11 w-11 rounded-md object-contain"
            />
            <div>
              <h1 className="text-base font-bold text-[#003893] leading-tight">
                {isNe ? 'सवारी चालक अनुमतिपत्र छपाइ प्रमाणीकरण पर्ची' : 'Nepal Driving License Print Verification Slip'}
              </h1>
              <p className="text-[10pt] text-slate-600 mt-0.5">
                {isNe ? 'नेपाल लाइसेन्स जाँच · citizen vault record' : 'Nepal License Checker · Saved Vault Record'}
              </p>
            </div>
          </div>
          <div className="text-right text-[8.5pt] text-slate-600">
            <div>{isNe ? 'प्रिन्ट मिति' : 'Generated'}</div>
            <div className="font-mono font-semibold text-black">{formatDateTime(generatedAt, isNe)}</div>
          </div>
        </div>

        {/* Status Band */}
        <div
          className={`px-5 py-2.5 text-sm font-semibold border-b ${
            isReady ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {isReady
            ? isNe
              ? 'स्थिति: स्मार्ट कार्ड छापिइसकेको छ (संकलनका लागि तयार)'
              : 'Status: Smart card printed and ready for collection'
            : isNe
            ? 'स्थिति: छपाइ प्रक्रियामा (नयाँ सूचीमा देखिएको छैन)'
            : 'Status: In printing queue (not yet in published list)'}
        </div>

        {/* Details Table */}
        <div className="p-5 space-y-4">
          <table className="w-full text-xs border border-slate-300">
            <tbody>
              <tr className="border-b border-slate-200">
                <th className="w-1/3 bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700">
                  {isNe ? 'लाइसेन्स नम्बर' : 'License Number'}
                </th>
                <td className="px-3 py-2.5 font-mono text-sm font-bold tracking-wider text-black">
                  {license.license_number}
                </td>
              </tr>
              <tr className="border-b border-slate-200">
                <th className="bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700">
                  {isNe ? 'भल्ट लेबल' : 'Vault Label'}
                </th>
                <td className="px-3 py-2.5 text-black">{license.label}</td>
              </tr>
              {license.holder_name && (
                <tr className="border-b border-slate-200">
                  <th className="bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700">
                    {isNe ? 'धारकको नाम' : 'Holder Name'}
                  </th>
                  <td className="px-3 py-2.5 font-semibold text-black">{license.holder_name}</td>
                </tr>
              )}
              <tr className="border-b border-slate-200">
                <th className="bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700">
                  {isNe ? 'सवारी वर्ग' : 'Vehicle Categories'}
                </th>
                <td className="px-3 py-2.5 text-black">
                  {categories.length > 0
                    ? categories.map((c) => `${c.code} (${isNe ? c.nameNe : c.nameEn})`).join(', ')
                    : license.category || '—'}
                </td>
              </tr>
              <tr className="border-b border-slate-200">
                <th className="bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700">
                  {isNe ? 'यातायात कार्यालय' : 'Transport Office'}
                </th>
                <td className="px-3 py-2.5 text-black">
                  {officeInfo ? (
                    <>
                      <div className="font-semibold">{isNe ? officeInfo.nameNe : officeInfo.nameEn}</div>
                      <div className="text-[8.5pt] text-slate-600">
                        {isNe ? officeInfo.addressNe : officeInfo.addressEn}
                        {officeInfo.phone ? ` · Tel: ${officeInfo.phone}` : ''}
                      </div>
                    </>
                  ) : (
                    license.office || '—'
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Collection Checklist */}
          <div className="rounded-md border border-slate-300 p-3.5 text-xs space-y-2">
            <div className="font-semibold text-slate-800">
              {isNe ? 'कार्यालय जाँदा साथमा लैजानुपर्ने कागजातहरू:' : 'Documents to bring when collecting your card:'}
            </div>
            <ul className="space-y-1 text-slate-700 list-disc pl-5">
              <li>{isNe ? 'सक्कल नेपाली नागरिकता प्रमाणपत्र' : 'Original Nepali Citizenship Certificate'}</li>
              <li>{isNe ? 'राजस्व तिरेको सक्कल रसिद / प्रवेशपत्र' : 'Original payment receipt / exam pass slip'}</li>
              <li>{isNe ? 'पुरानो सवारी चालक अनुमतिपत्र (नवीकरण वा वर्ग थपको हकमा)' : 'Previous driving license (for renewal or add-category)'}</li>
            </ul>
          </div>

          <p className="text-[8pt] text-slate-500 pt-1">
            {isNe
              ? 'यो स्वतन्त्र सार्वजनिक उपयोगिताद्वारा DOTM (dotm.gov.np) को सार्वजनिक छपाइ सूचीबाट तयार गरिएको सन्दर्भ पर्ची हो।'
              : 'Reference slip generated by Nepal License Checker (license-checker.acharyanischal.com.np) from publicly published DOTM (dotm.gov.np) print lists.'}
          </p>
        </div>
      </div>
    </div>
  )
}
