// src/components/dashboard/SecurityTab.tsx
'use client'

import React, { useState } from 'react'
import type { UserProfile } from '@/lib/userAuth'
import { evaluatePasswordStrength, formatDateShort, formatDateTime } from './dashboardHelpers'

interface SecurityTabProps {
  user: UserProfile
  isNe: boolean
  savedCount: number
  alertsOnCount: number
  currentPassword: string
  setCurrentPassword: (v: string) => void
  newPassword: string
  setNewPassword: (v: string) => void
  confirmPassword: string
  setConfirmPassword: (v: string) => void
  savingPassword: boolean
  passwordFeedback: { type: 'success' | 'error'; message: string } | null
  isCapsLockOn: boolean
  isShiftOn: boolean
  checkModifiers: (e: React.KeyboardEvent | React.MouseEvent | React.FocusEvent) => void
  onClearShift: () => void
  onSavePassword: (e: React.FormEvent) => void
  onLogout: () => void
}

function EyeToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Hide password' : 'Show password'}
      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        {shown ? (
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
  )
}

export default function SecurityTab({
  user,
  isNe,
  savedCount,
  alertsOnCount,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  savingPassword,
  passwordFeedback,
  isCapsLockOn,
  isShiftOn,
  checkModifiers,
  onClearShift,
  onSavePassword,
  onLogout,
}: SecurityTabProps) {
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const strength = evaluatePasswordStrength(newPassword)
  const strengthColors = ['bg-[var(--border-default)]', 'bg-rose-500', 'bg-amber-500', 'bg-sky-500', 'bg-emerald-500']
  const strengthLabels = isNe
    ? ['', 'कमजोर', 'सामान्य', 'बलियो', 'अति बलियो']
    : ['', 'Weak', 'Fair', 'Good', 'Strong']
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left column: Account overview + Session */}
      <div className="lg:col-span-5 space-y-5">
        <section className="public-paper-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {isNe ? 'खाता विवरण' : 'Account details'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {isNe ? 'तपाईंको प्रमाणित नागरिक प्रोफाइल र भल्ट सारांश।' : 'Your verified citizen account and authentication status.'}
            </p>
          </div>

          <dl className="divide-y divide-[var(--border-default)]/70 text-xs">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--text-secondary)]">{isNe ? 'इमेल ठेगाना' : 'Email'}</dt>
              <dd className="font-medium text-[var(--text-primary)] truncate max-w-[220px]">{user.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--text-secondary)]">{isNe ? 'प्रमाणीकरण विधि' : 'Sign-in method'}</dt>
              <dd>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    user.has_password
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${user.has_password ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {user.has_password
                    ? isNe
                      ? 'पासवर्ड + OTP'
                      : 'Password + OTP'
                    : isNe
                    ? 'OTP मात्र'
                    : 'OTP only'}
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--text-secondary)]">{isNe ? 'दर्ता मिति' : 'Member since'}</dt>
              <dd className="font-mono tabular-nums text-[var(--text-primary)]">{formatDateShort(user.created_at, isNe)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--text-secondary)]">{isNe ? 'पछिल्लो लगइन' : 'Last sign-in'}</dt>
              <dd className="font-mono tabular-nums text-[var(--text-primary)]">{formatDateTime(user.last_login_at, isNe)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--text-secondary)]">{isNe ? 'भल्टमा सेभ' : 'Saved licenses'}</dt>
              <dd className="font-mono tabular-nums text-[var(--text-primary)]">{savedCount}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[var(--text-secondary)]">{isNe ? 'सक्रिय इमेल अलर्ट' : 'Active email alerts'}</dt>
              <dd className="font-mono tabular-nums text-[var(--text-primary)]">{alertsOnCount}</dd>
            </div>
          </dl>

          <div className="pt-2 border-t border-[var(--border-default)]/70">
            <button
              type="button"
              onClick={onLogout}
              className="w-full inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>{isNe ? 'यस डिभाइसबाट बाहिरिनुहोस्' : 'Sign out of this device'}</span>
            </button>
          </div>
        </section>

        <section className="public-paper-card rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-[var(--nepal-blue)]">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>{isNe ? 'सुरक्षा सुझावहरू' : 'Security notes'}</span>
          </h3>
          <ul className="space-y-2 text-[var(--text-secondary)] leading-relaxed">
            <li>{isNe ? 'आफ्नो पासवर्ड वा ६-अङ्कको OTP कोड कसैसँग साझा नगर्नुहोस्।' : 'Never share your password or 6-digit email OTP codes.'}</li>
            <li>{isNe ? 'पासवर्ड बिर्सिएमा जुनसुकै बेला इमेल OTP बाट लगइन गर्न सकिन्छ।' : 'Email OTP remains available as a backup sign-in method.'}</li>
            <li>{isNe ? 'सार्वजनिक कम्प्युटर प्रयोग गरेपछि बाहिरिन नबिर्सनुहोस्।' : 'Sign out after checking licenses on shared devices.'}</li>
          </ul>
        </section>
      </div>

      {/* Right column: Password manager */}
      <div className="lg:col-span-7">
        <section className="public-paper-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {user.has_password
                ? isNe
                  ? 'स्थायी पासवर्ड परिवर्तन गर्नुहोस्'
                  : 'Change password'
                : isNe
                ? 'स्थायी पासवर्ड सेट गर्नुहोस्'
                : 'Set permanent password'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              {isNe
                ? 'पासवर्ड सेट गरेपछि इमेल OTP सँगै पासवर्डबाट पनि छिटो लगइन गर्न सकिन्छ।'
                : 'Use a permanent password for quick sign-in alongside your email OTP backup.'}
            </p>
          </div>

          {passwordFeedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                passwordFeedback.type === 'success'
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              {passwordFeedback.message}
            </div>
          )}

          <form onSubmit={onSavePassword} className="space-y-4">
            {user.has_password && (
              <div className="space-y-1.5">
                <label htmlFor="sec-current-pwd" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isNe ? 'हालको पासवर्ड' : 'Current password'}
                </label>
                <div className="relative">
                  <input
                    id="sec-current-pwd"
                    type={showCurrent ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    onKeyDown={checkModifiers}
                    onKeyUp={checkModifiers}
                    onFocus={checkModifiers}
                    onBlur={onClearShift}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 pr-24 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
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
                    <EyeToggle shown={showCurrent} onToggle={() => setShowCurrent(!showCurrent)} />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="sec-new-pwd" className="block text-xs font-medium text-[var(--text-secondary)]">
                {isNe ? 'नयाँ पासवर्ड' : 'New password'}
              </label>
              <div className="relative">
                <input
                  id="sec-new-pwd"
                  type={showNew ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  onKeyDown={checkModifiers}
                  onKeyUp={checkModifiers}
                  onFocus={checkModifiers}
                  onBlur={onClearShift}
                  placeholder={isNe ? 'कम्तिमा ६ अक्षर' : 'Minimum 6 characters'}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 pr-24 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--nepal-blue)] focus:outline-none transition-colors"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {isCapsLockOn && (
                    <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-400">
                      Caps
                    </span>
                  )}
                  <EyeToggle shown={showNew} onToggle={() => setShowNew(!showNew)} />
                </div>
              </div>

              {/* Strength meter */}
              {newPassword && (
                <div className="pt-1.5 space-y-2">
                  <div className="flex items-center gap-2">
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
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {strengthLabels[strength.score]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                    {[
                      { ok: strength.checks.length, label: isNe ? '८+ अक्षर' : '8+ characters' },
                      { ok: strength.checks.caseMix, label: isNe ? 'ठूलो र सानो अक्षर' : 'Upper & lowercase' },
                      { ok: strength.checks.number, label: isNe ? 'अङ्क' : 'Number' },
                      { ok: strength.checks.symbol, label: isNe ? 'चिन्ह' : 'Symbol' },
                    ].map((req) => (
                      <span
                        key={req.label}
                        className={`inline-flex items-center gap-1 ${
                          req.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          {req.ok ? (
                            <polyline points="20 6 9 17 4 12" />
                          ) : (
                            <circle cx="12" cy="12" r="7" />
                          )}
                        </svg>
                        <span>{req.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sec-confirm-pwd" className="block text-xs font-medium text-[var(--text-secondary)]">
                {isNe ? 'नयाँ पासवर्ड पुनः पुष्टि गर्नुहोस्' : 'Confirm new password'}
              </label>
              <div className="relative">
                <input
                  id="sec-confirm-pwd"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onKeyDown={checkModifiers}
                  onKeyUp={checkModifiers}
                  onFocus={checkModifiers}
                  onBlur={onClearShift}
                  placeholder={isNe ? 'पासवर्ड दोहोर्‍याउनुहोस्' : 'Re-enter new password'}
                  className={`w-full rounded-xl border bg-[var(--bg-secondary)] px-3.5 pr-10 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none transition-colors ${
                    passwordsMismatch
                      ? 'border-rose-500 focus:border-rose-500'
                      : passwordsMatch
                      ? 'border-emerald-500 focus:border-emerald-500'
                      : 'border-[var(--border-default)] focus:border-[var(--nepal-blue)]'
                  }`}
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  <EyeToggle shown={showConfirm} onToggle={() => setShowConfirm(!showConfirm)} />
                </div>
              </div>
              {passwordsMismatch && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">
                  {isNe ? 'पासवर्डहरू मिलेनन्' : 'Passwords do not match'}
                </p>
              )}
              {passwordsMatch && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  {isNe ? 'पासवर्ड मिल्यो' : 'Passwords match'}
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingPassword || newPassword.length < 6 || newPassword !== confirmPassword}
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
              >
                {savingPassword && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                <span>
                  {savingPassword
                    ? isNe
                      ? 'सुरक्षित गर्दै...'
                      : 'Saving...'
                    : user.has_password
                    ? isNe
                      ? 'पासवर्ड अपडेट गर्नुहोस्'
                      : 'Update password'
                    : isNe
                    ? 'पासवर्ड सेट गर्नुहोस्'
                    : 'Save password'}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
