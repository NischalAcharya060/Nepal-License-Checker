'use client'

import React, { useState, useId } from 'react'

/**
 * Encodes the admin confirmation password into a UTF-8 safe Base64 header
 * so DELETE requests without a JSON body still transmit arbitrary characters safely.
 */
export function buildDestructiveAuthHeaders(adminPassword?: string): Record<string, string> {
    if (!adminPassword) return {}
    try {
        const bytes = new TextEncoder().encode(adminPassword)
        let bin = ''
        for (let i = 0; i < bytes.length; i++) {
            bin += String.fromCharCode(bytes[i])
        }
        return { 'x-admin-password-b64': btoa(bin) }
    } catch {
        return { 'x-admin-password': adminPassword }
    }
}

export interface DestructiveVerificationBoxProps {
    requiredPhrase: string
    phraseInput: string
    onPhraseChange: (value: string) => void
    passwordInput: string
    onPasswordChange: (value: string) => void
    requirePassword?: boolean
    error?: string | null
    disabled?: boolean
    autoFocusPhrase?: boolean
    onSubmitShortcut?: () => void
    className?: string
}

export default function DestructiveVerificationBox({
    requiredPhrase,
    phraseInput,
    onPhraseChange,
    passwordInput,
    onPasswordChange,
    requirePassword = true,
    error = null,
    disabled = false,
    autoFocusPhrase = true,
    onSubmitShortcut,
    className = '',
}: DestructiveVerificationBoxProps) {
    const [showPassword, setShowPassword] = useState(false)
    const [capsLockOn, setCapsLockOn] = useState(false)
    const phraseId = useId()
    const passwordId = useId()

    const isPhraseMatched =
        phraseInput.trim().toLowerCase() === requiredPhrase.trim().toLowerCase()
    const hasPassword = passwordInput.length > 0

    const handleModifierCheck = (e: React.KeyboardEvent | React.FocusEvent) => {
        if ('getModifierState' in e && typeof e.getModifierState === 'function') {
            setCapsLockOn(e.getModifierState('CapsLock'))
        }
    }

    return (
        <div
            className={`rounded-2xl border border-[var(--error-border)]/70 bg-[var(--error-bg)]/30 p-3.5 sm:p-4 space-y-3.5 text-left ${className}`}
        >
            {/* Header Strip */}
            <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--error)]">
                    <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>2-Step Security Verification</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-[var(--text-muted)]">
                    {isPhraseMatched && (!requirePassword || hasPassword)
                        ? 'Ready to execute'
                        : isPhraseMatched
                        ? '1 / 2 verified'
                        : '0 / 2 verified'}
                </span>
            </div>

            {/* Step 1: Confirmation Phrase */}
            <div>
                <label
                    htmlFor={phraseId}
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                    <span className="font-mono text-[10px] font-extrabold uppercase text-[var(--error)] mr-1.5">
                        Step 1:
                    </span>
                    Type{' '}
                    <span className="font-mono font-bold text-[var(--error)] bg-[var(--surface-primary)] px-1.5 py-0.5 rounded-md border border-[var(--error-border)] select-all">
                        {requiredPhrase}
                    </span>{' '}
                    to confirm:
                </label>
                <div className="relative mt-1.5">
                    <input
                        id={phraseId}
                        type="text"
                        autoFocus={autoFocusPhrase}
                        disabled={disabled}
                        value={phraseInput}
                        onChange={(e) => onPhraseChange(e.target.value)}
                        onKeyDown={(e) => {
                            if (
                                e.key === 'Enter' &&
                                isPhraseMatched &&
                                (!requirePassword || hasPassword) &&
                                !disabled &&
                                onSubmitShortcut
                            ) {
                                e.preventDefault()
                                onSubmitShortcut()
                            }
                        }}
                        placeholder={`Type "${requiredPhrase}"`}
                        autoComplete="off"
                        spellCheck={false}
                        className={`h-10 w-full rounded-xl border bg-[var(--surface-primary)] px-3 pr-24 text-xs font-mono font-bold text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:ring-2 disabled:opacity-60 ${
                            isPhraseMatched && phraseInput
                                ? 'border-[var(--success-border)] focus:border-[var(--success)] focus:ring-[var(--success)]/20'
                                : 'border-[var(--border-default)] focus:border-[var(--error)] focus:ring-[var(--error)]/20'
                        }`}
                    />
                    {isPhraseMatched && phraseInput && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[var(--success)] flex items-center gap-1 select-none pointer-events-none font-mono">
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>Matched</span>
                        </span>
                    )}
                </div>
            </div>

            {/* Step 2: Administrator Password */}
            {requirePassword && (
                <div>
                    <label
                        htmlFor={passwordId}
                        className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                        <span className="font-mono text-[10px] font-extrabold uppercase text-[var(--error)] mr-1.5">
                            Step 2:
                        </span>
                        Enter administrator password:
                    </label>
                    <div className="relative mt-1.5">
                        <input
                            id={passwordId}
                            type={showPassword ? 'text' : 'password'}
                            disabled={disabled}
                            value={passwordInput}
                            onChange={(e) => onPasswordChange(e.target.value)}
                            onKeyUp={handleModifierCheck}
                            onFocus={handleModifierCheck}
                            onKeyDown={(e) => {
                                handleModifierCheck(e)
                                if (
                                    e.key === 'Enter' &&
                                    isPhraseMatched &&
                                    hasPassword &&
                                    !disabled &&
                                    onSubmitShortcut
                                ) {
                                    e.preventDefault()
                                    onSubmitShortcut()
                                }
                            }}
                            placeholder="Enter administrator password..."
                            autoComplete="current-password"
                            className={`h-10 w-full rounded-xl border bg-[var(--surface-primary)] px-3 ${
                                capsLockOn ? 'pr-24' : 'pr-11'
                            } text-xs font-medium text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:ring-2 disabled:opacity-60 ${
                                error
                                    ? 'border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error)]/25'
                                    : hasPassword
                                    ? 'border-[var(--nepal-blue)]/50 focus:border-[var(--nepal-blue)] focus:ring-[var(--nepal-blue)]/20'
                                    : 'border-[var(--border-default)] focus:border-[var(--error)] focus:ring-[var(--error)]/20'
                            }`}
                        />
                        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                            {capsLockOn && (
                                <span
                                    className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase text-amber-600 dark:text-amber-400 select-none"
                                    title="Caps Lock is active"
                                >
                                    Caps
                                </span>
                            )}
                            <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                title={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? (
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                        <line x1="1" y1="1" x2="23" y2="23" />
                                    </svg>
                                ) : (
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Inline Server / Validation Error */}
            {error && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] px-3 py-2 text-xs font-semibold text-[var(--error)]"
                >
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="shrink-0"
                        aria-hidden="true"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{error}</span>
                </div>
            )}
        </div>
    )
}
