// src/app/admin/email-templates/page.tsx
'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import {
    EmailTemplateFields,
    EmailTemplateKey,
    EmailTemplateMode,
    EmailTemplateVariable,
    buildTemplateMarkupFromFields,
    renderEmailTemplateString,
} from '@/lib/emailTemplateDefaults'
import { formatTimeAgo } from '../helpers'

interface TemplateItem {
    key: EmailTemplateKey
    group: 'Support & Feedback' | 'License Alerts' | 'Authentication'
    title: string
    description: string
    mode: EmailTemplateMode
    subject: string
    fields: EmailTemplateFields
    htmlBody: string
    textBody: string
    defaultSubject: string
    defaultFields: EmailTemplateFields
    defaultHtmlBody: string
    defaultTextBody: string
    variables: EmailTemplateVariable[]
    sampleData: Record<string, string>
    isCustom: boolean
    updatedAt: number | null
}

export interface AdminEmailTemplatesProps {
    showToast?: (message: string, type?: 'success' | 'info' | 'error') => void
    onCountChange?: (total: number, customCount: number) => void
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function AdminEmailTemplates(props: any) {
    const {
        showToast = () => {},
        onCountChange,
    }: AdminEmailTemplatesProps = props || {}

    const [templates, setTemplates] = useState<TemplateItem[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedKey, setSelectedKey] = useState<EmailTemplateKey>('feedback_status_in_progress')
    const [saving, setSaving] = useState(false)
    const [resetting, setResetting] = useState(false)
    const [sendingTest, setSendingTest] = useState(false)
    const [testEmail, setTestEmail] = useState('')
    const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')
    const [activeFieldName, setActiveFieldName] = useState<string>('intro')
    const [errorText, setErrorText] = useState<string | null>(null)

    // Working draft state for the currently selected template
    const [draftMode, setDraftMode] = useState<EmailTemplateMode>('fields')
    const [draftSubject, setDraftSubject] = useState('')
    const [draftFields, setDraftFields] = useState<EmailTemplateFields | null>(null)
    const [draftHtml, setDraftHtml] = useState('')
    const [draftText, setDraftText] = useState('')
    const [isDirty, setIsDirty] = useState(false)

    const htmlTextareaRef = useRef<HTMLTextAreaElement | null>(null)
    const textTextareaRef = useRef<HTMLTextAreaElement | null>(null)
    const subjectInputRef = useRef<HTMLInputElement | null>(null)

    const hydrateDraft = useCallback((tpl: TemplateItem) => {
        setDraftMode(tpl.mode)
        setDraftSubject(tpl.subject)
        setDraftFields({ ...tpl.fields })
        setDraftHtml(tpl.htmlBody)
        setDraftText(tpl.textBody)
        setIsDirty(false)
        setErrorText(null)
    }, [])

    const fetchTemplates = useCallback(async (keepKey?: EmailTemplateKey) => {
        setLoading(true)
        setErrorText(null)
        try {
            const res = await fetch('/api/admin/email-templates', { cache: 'no-store' })
            const data = await res.json()
            if (res.ok && data.status === 'success' && Array.isArray(data.data?.templates)) {
                const list: TemplateItem[] = data.data.templates
                setTemplates(list)
                onCountChange?.(list.length, data.data.customCount || 0)
                const targetKey = keepKey || selectedKey
                const target = list.find((t) => t.key === targetKey) || list[0]
                if (target) {
                    setSelectedKey(target.key)
                    hydrateDraft(target)
                }
            } else {
                setErrorText(data.error || 'Failed to load email templates.')
            }
        } catch {
            setErrorText('Unable to connect to server.')
        } finally {
            setLoading(false)
        }
    }, [hydrateDraft, onCountChange, selectedKey])

    useEffect(() => {
        let isMounted = true
        fetch('/api/admin/email-templates', { cache: 'no-store' })
            .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
            .then(({ ok, data }) => {
                if (!isMounted) return
                if (ok && data.status === 'success' && Array.isArray(data.data?.templates)) {
                    const list: TemplateItem[] = data.data.templates
                    setTemplates(list)
                    onCountChange?.(list.length, data.data.customCount || 0)
                    const target = list.find((t) => t.key === 'feedback_status_in_progress') || list[0]
                    if (target) {
                        setSelectedKey(target.key)
                        hydrateDraft(target)
                    }
                } else {
                    setErrorText(data.error || 'Failed to load email templates.')
                }
            })
            .catch(() => {
                if (isMounted) setErrorText('Unable to connect to server.')
            })
            .finally(() => {
                if (isMounted) setLoading(false)
            })
        return () => {
            isMounted = false
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const activeTemplate = useMemo(
        () => templates.find((t) => t.key === selectedKey) || null,
        [templates, selectedKey]
    )

    const handleSelectTemplate = (tpl: TemplateItem) => {
        setSelectedKey(tpl.key)
        hydrateDraft(tpl)
    }

    const updateField = (name: keyof EmailTemplateFields, value: string) => {
        setDraftFields((prev) => (prev ? { ...prev, [name]: value } : prev))
        setIsDirty(true)
    }

    const handleLoadHtmlFromFields = () => {
        if (!activeTemplate || !draftFields) return
        const generated = buildTemplateMarkupFromFields(activeTemplate.key, draftFields)
        setDraftHtml(generated.html)
        setDraftText(generated.text)
        setDraftMode('html')
        setIsDirty(true)
        showToast('Loaded HTML & plain text from Simple Fields.', 'info')
    }

    const insertVariable = (varName: string) => {
        const token = `{{${varName}}}`
        if (activeFieldName === 'subject') {
            setDraftSubject((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${token}`)
            setIsDirty(true)
            subjectInputRef.current?.focus()
            return
        }
        if (draftMode === 'html') {
            if (activeFieldName === 'textBody') {
                const el = textTextareaRef.current
                if (el) {
                    const start = el.selectionStart ?? draftText.length
                    const end = el.selectionEnd ?? draftText.length
                    setDraftText(draftText.slice(0, start) + token + draftText.slice(end))
                } else {
                    setDraftText((prev) => prev + token)
                }
                setIsDirty(true)
                return
            }
            const el = htmlTextareaRef.current
            if (el) {
                const start = el.selectionStart ?? draftHtml.length
                const end = el.selectionEnd ?? draftHtml.length
                setDraftHtml(draftHtml.slice(0, start) + token + draftHtml.slice(end))
            } else {
                setDraftHtml((prev) => prev + token)
            }
            setIsDirty(true)
            return
        }
        // Simple fields mode
        const key = (activeFieldName as keyof EmailTemplateFields) || 'intro'
        if (draftFields && key in draftFields) {
            setDraftFields({ ...draftFields, [key]: `${draftFields[key] || ''}${token}` })
            setIsDirty(true)
        } else {
            navigator.clipboard?.writeText(token).catch(() => {})
            showToast(`Copied ${token} to clipboard`, 'info')
        }
    }

    const handleSave = async () => {
        if (!activeTemplate || saving) return
        setSaving(true)
        setErrorText(null)
        try {
            const res = await fetch('/api/admin/email-templates', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    key: activeTemplate.key,
                    mode: draftMode,
                    subject: draftSubject.trim(),
                    fields: draftFields || activeTemplate.defaultFields,
                    htmlBody: draftHtml,
                    textBody: draftText,
                }),
            })
            const data = await res.json()
            if (res.ok && data.status === 'success' && data.data?.template) {
                const updated: TemplateItem = data.data.template
                setTemplates((prev) => {
                    const next = prev.map((t) => (t.key === updated.key ? updated : t))
                    onCountChange?.(next.length, next.filter((x) => x.isCustom).length)
                    return next
                })
                hydrateDraft(updated)
                showToast(data.message || 'Template saved!', 'success')
            } else {
                setErrorText(data.error || 'Failed to save template.')
            }
        } catch {
            setErrorText('Network error while saving template.')
        } finally {
            setSaving(false)
        }
    }

    const handleReset = async () => {
        if (!activeTemplate || resetting) return
        setResetting(true)
        setErrorText(null)
        try {
            const res = await fetch(`/api/admin/email-templates?key=${encodeURIComponent(activeTemplate.key)}`, {
                method: 'DELETE',
            })
            const data = await res.json()
            if (res.ok && data.status === 'success') {
                showToast(data.message || 'Template reset to default.', 'success')
                await fetchTemplates(activeTemplate.key)
            } else {
                setErrorText(data.error || 'Failed to reset template.')
            }
        } catch {
            setErrorText('Network error while resetting template.')
        } finally {
            setResetting(false)
        }
    }

    const handleSendTest = async () => {
        if (!activeTemplate || sendingTest) return
        if (!testEmail.trim() || !testEmail.includes('@')) {
            setErrorText('Enter a valid email address to send a test preview.')
            return
        }
        setSendingTest(true)
        setErrorText(null)
        try {
            const res = await fetch('/api/admin/email-templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'test_send',
                    key: activeTemplate.key,
                    mode: draftMode,
                    subject: draftSubject.trim(),
                    fields: draftFields || activeTemplate.defaultFields,
                    htmlBody: draftHtml,
                    textBody: draftText,
                    to: testEmail.trim(),
                }),
            })
            const data = await res.json()
            if (res.ok && data.status === 'success') {
                showToast(data.message || `Test email sent to ${testEmail.trim()}`, 'success')
            } else {
                setErrorText(data.error || 'Failed to send test email.')
            }
        } catch {
            setErrorText('Network error while sending test email.')
        } finally {
            setSendingTest(false)
        }
    }

    // Live instant client-side preview using sample data
    const livePreview = useMemo(() => {
        if (!activeTemplate) return { subject: '', html: '', text: '' }
        const vars = activeTemplate.sampleData
        const markup =
            draftMode === 'html'
                ? { html: draftHtml, text: draftText }
                : buildTemplateMarkupFromFields(
                      activeTemplate.key,
                      draftFields || activeTemplate.defaultFields
                  )
        return {
            subject: renderEmailTemplateString(draftSubject || activeTemplate.defaultSubject, vars, {
                htmlEscape: false,
            }),
            html: renderEmailTemplateString(markup.html, vars, { htmlEscape: true }),
            text: renderEmailTemplateString(markup.text, vars, { htmlEscape: false }),
        }
    }, [activeTemplate, draftMode, draftSubject, draftFields, draftHtml, draftText])

    const groupedTemplates = useMemo(() => {
        const groups: Record<string, TemplateItem[]> = {}
        for (const tpl of templates) {
            if (!groups[tpl.group]) groups[tpl.group] = []
            groups[tpl.group].push(tpl)
        }
        return groups
    }, [templates])

    const customCount = templates.filter((t) => t.isCustom).length

    if (loading && templates.length === 0) {
        return (
            <section className="mt-4 py-16 text-center text-xs text-[var(--text-muted)]">
                <div className="inline-flex items-center gap-2.5">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                    <span>Loading email templates...</span>
                </div>
            </section>
        )
    }

    return (
        <section aria-label="Email Templates" className="mt-4 space-y-4">
            {/* Header Summary */}
            <div className="dev-glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                        Email Templates
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        View and customize every automated email sent to users. Changes apply immediately to all future emails (including cron print alerts).
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-xs">
                    <span className="rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-1 font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                        {templates.length} templates
                    </span>
                    <span
                        className={`rounded-full border px-3 py-1 font-mono tabular-nums font-semibold ${
                            customCount > 0
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                        }`}
                    >
                        {customCount} customized
                    </span>
                </div>
            </div>

            {errorText && (
                <div
                    role="alert"
                    className="rounded-xl border border-[var(--error-border)] bg-[var(--error-bg)] px-4 py-3 text-xs font-medium text-[var(--error)] flex items-center justify-between gap-2"
                >
                    <span>{errorText}</span>
                    <button
                        type="button"
                        onClick={() => setErrorText(null)}
                        className="text-xs font-bold opacity-80 hover:opacity-100 cursor-pointer"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left: Template Selector List */}
                <aside className="lg:col-span-3 dev-glass-card rounded-2xl p-3 space-y-4">
                    {Object.entries(groupedTemplates).map(([groupName, items]) => (
                        <div key={groupName} className="space-y-1.5">
                            <h3 className="px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                {groupName}
                            </h3>
                            <div className="space-y-1">
                                {items.map((tpl) => {
                                    const active = tpl.key === selectedKey
                                    return (
                                        <button
                                            key={tpl.key}
                                            type="button"
                                            onClick={() => handleSelectTemplate(tpl)}
                                            className={`w-full rounded-xl border px-3 py-2.5 text-left transition-all duration-200 cursor-pointer ${
                                                active
                                                    ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue-soft)]/70 dark:bg-[#132342] shadow-xs'
                                                    : 'border-transparent hover:border-[var(--border-default)] hover:bg-[var(--bg-secondary)]/60'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className={`text-xs font-bold truncate ${active ? 'text-[var(--nepal-blue)]' : 'text-[var(--text-primary)]'}`}>
                                                    {tpl.title}
                                                </span>
                                                <span
                                                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${
                                                        tpl.isCustom
                                                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                                            : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                                                    }`}
                                                >
                                                    {tpl.isCustom ? 'Custom' : 'Default'}
                                                </span>
                                            </div>
                                            <span className="mt-0.5 block text-[10.5px] font-mono text-[var(--text-muted)] truncate">
                                                {tpl.key}
                                            </span>
                                            {tpl.updatedAt && (
                                                <span className="mt-0.5 block text-[10px] text-[var(--text-muted)]">
                                                    Updated {formatTimeAgo(tpl.updatedAt)}
                                                </span>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </aside>

                {/* Right: Editor + Live Preview */}
                {activeTemplate && draftFields && (
                    <div className="lg:col-span-9 space-y-4">
                        {/* Editor Toolbar */}
                        <div className="dev-glass-card rounded-2xl p-4 space-y-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[var(--border-default)]/70">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                                            {activeTemplate.title}
                                        </h3>
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                                activeTemplate.isCustom
                                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                                            }`}
                                        >
                                            {activeTemplate.isCustom ? `Custom (${activeTemplate.mode.toUpperCase()})` : 'Built-in Default'}
                                        </span>
                                        {isDirty && (
                                            <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                                Unsaved changes
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                        {activeTemplate.description}
                                    </p>
                                </div>

                                {/* Mode Switcher */}
                                <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setDraftMode('fields')}
                                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-200 cursor-pointer ${
                                            draftMode === 'fields'
                                                ? 'bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-xs'
                                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                        }`}
                                    >
                                        Simple Fields
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDraftMode('html')}
                                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-200 cursor-pointer ${
                                            draftMode === 'html'
                                                ? 'bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-xs'
                                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                        }`}
                                    >
                                        HTML &amp; Text
                                    </button>
                                </div>
                            </div>

                            {/* Subject Line */}
                            <div>
                                <label htmlFor="tpl-subject" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                                    Email Subject Line
                                </label>
                                <input
                                    ref={subjectInputRef}
                                    id="tpl-subject"
                                    type="text"
                                    value={draftSubject}
                                    onFocus={() => setActiveFieldName('subject')}
                                    onChange={(e) => {
                                        setDraftSubject(e.target.value)
                                        setIsDirty(true)
                                    }}
                                    maxLength={300}
                                    className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-3 text-xs sm:text-sm font-medium text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                                />
                            </div>

                            {/* Variable Insert Chips */}
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                        Available Placeholders (click to insert)
                                    </span>
                                    {draftMode === 'fields' && (
                                        <button
                                            type="button"
                                            onClick={handleLoadHtmlFromFields}
                                            className="text-[11px] font-semibold text-[var(--nepal-blue)] hover:underline cursor-pointer"
                                        >
                                            Copy into HTML mode →
                                        </button>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {activeTemplate.variables.map((v) => (
                                        <button
                                            key={v.name}
                                            type="button"
                                            onClick={() => insertVariable(v.name)}
                                            title={`${v.label} (e.g. ${v.sample})`}
                                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 px-2 py-1 text-[11px] font-mono text-[var(--nepal-blue)] hover:border-[var(--nepal-blue)] hover:bg-[var(--nepal-blue-soft)] transition-colors duration-200 cursor-pointer"
                                        >
                                            <span>{`{{${v.name}}}`}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Mode A: Simple Fields Editor */}
                            {draftMode === 'fields' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                    <div>
                                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            Header Badge
                                        </label>
                                        <input
                                            type="text"
                                            value={draftFields.badgeText}
                                            onFocus={() => setActiveFieldName('badgeText')}
                                            onChange={(e) => updateField('badgeText', e.target.value)}
                                            className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            Main Heading
                                        </label>
                                        <input
                                            type="text"
                                            value={draftFields.heading}
                                            onFocus={() => setActiveFieldName('heading')}
                                            onChange={(e) => updateField('heading', e.target.value)}
                                            className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            Subtitle (Nepali / English)
                                        </label>
                                        <input
                                            type="text"
                                            value={draftFields.subheading}
                                            onFocus={() => setActiveFieldName('subheading')}
                                            onChange={(e) => updateField('subheading', e.target.value)}
                                            className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                        />
                                    </div>

                                    {draftFields.statusTitle !== undefined && (
                                        <>
                                            <div>
                                                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                                    Status Pill Label
                                                </label>
                                                <input
                                                    type="text"
                                                    value={draftFields.statusLabel || ''}
                                                    onFocus={() => setActiveFieldName('statusLabel')}
                                                    onChange={(e) => updateField('statusLabel', e.target.value)}
                                                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                                    Status Title
                                                </label>
                                                <input
                                                    type="text"
                                                    value={draftFields.statusTitle || ''}
                                                    onFocus={() => setActiveFieldName('statusTitle')}
                                                    onChange={(e) => updateField('statusTitle', e.target.value)}
                                                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                                />
                                            </div>
                                            <div className="sm:col-span-2">
                                                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                                    Status Nepali Text
                                                </label>
                                                <input
                                                    type="text"
                                                    value={draftFields.statusNepali || ''}
                                                    onFocus={() => setActiveFieldName('statusNepali')}
                                                    onChange={(e) => updateField('statusNepali', e.target.value)}
                                                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                                />
                                            </div>
                                        </>
                                    )}

                                    {activeTemplate.key !== 'user_otp' && (
                                        <div>
                                            <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                                Greeting
                                            </label>
                                            <input
                                                type="text"
                                                value={draftFields.greeting}
                                                onFocus={() => setActiveFieldName('greeting')}
                                                onChange={(e) => updateField('greeting', e.target.value)}
                                                className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                            />
                                        </div>
                                    )}

                                    {activeTemplate.key !== 'user_otp' && (
                                        <div>
                                            <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                                Button Text
                                            </label>
                                            <input
                                                type="text"
                                                value={draftFields.buttonText}
                                                onFocus={() => setActiveFieldName('buttonText')}
                                                onChange={(e) => updateField('buttonText', e.target.value)}
                                                className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                            />
                                        </div>
                                    )}

                                    <div className="sm:col-span-2">
                                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            Intro Message
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={draftFields.intro}
                                            onFocus={() => setActiveFieldName('intro')}
                                            onChange={(e) => updateField('intro', e.target.value)}
                                            className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none resize-y leading-relaxed"
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            Tip / Callout Box
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={draftFields.tipText}
                                            onFocus={() => setActiveFieldName('tipText')}
                                            onChange={(e) => updateField('tipText', e.target.value)}
                                            className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none resize-y leading-relaxed"
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            Footer Text
                                        </label>
                                        <input
                                            type="text"
                                            value={draftFields.footerText}
                                            onFocus={() => setActiveFieldName('footerText')}
                                            onChange={(e) => updateField('footerText', e.target.value)}
                                            className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Mode B: Raw HTML & Plain Text Editor */}
                            {draftMode === 'html' && (
                                <div className="space-y-3 pt-1">
                                    <div>
                                        <label htmlFor="tpl-html" className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            HTML Body (supports <code>{`{{var}}`}</code> and <code>{`{{#if var}}...{{/if}}`}</code>)
                                        </label>
                                        <textarea
                                            ref={htmlTextareaRef}
                                            id="tpl-html"
                                            rows={14}
                                            value={draftHtml}
                                            onFocus={() => setActiveFieldName('htmlBody')}
                                            onChange={(e) => {
                                                setDraftHtml(e.target.value)
                                                setIsDirty(true)
                                            }}
                                            spellCheck={false}
                                            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3 font-mono text-[11.5px] leading-relaxed text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none resize-y"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="tpl-text" className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                                            Plain Text Fallback
                                        </label>
                                        <textarea
                                            ref={textTextareaRef}
                                            id="tpl-text"
                                            rows={6}
                                            value={draftText}
                                            onFocus={() => setActiveFieldName('textBody')}
                                            onChange={(e) => {
                                                setDraftText(e.target.value)
                                                setIsDirty(true)
                                            }}
                                            spellCheck={false}
                                            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3 font-mono text-[11.5px] leading-relaxed text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none resize-y"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Action Bar: Save / Reset / Test Send */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-[var(--border-default)]/70">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:bg-[var(--nepal-blue-dark)] disabled:opacity-50 cursor-pointer"
                                    >
                                        {saving ? 'Saving...' : 'Save Template (Go Live)'}
                                    </button>
                                    {activeTemplate.isCustom && (
                                        <button
                                            type="button"
                                            onClick={handleReset}
                                            disabled={resetting}
                                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--error-border)] hover:text-[var(--error)] transition-colors duration-200 disabled:opacity-50 cursor-pointer"
                                        >
                                            {resetting ? 'Resetting...' : 'Reset to Default'}
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="email"
                                        value={testEmail}
                                        onChange={(e) => setTestEmail(e.target.value)}
                                        placeholder="Send test to email..."
                                        className="h-10 w-52 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-3 text-xs text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleSendTest}
                                        disabled={sendingTest || !testEmail.trim()}
                                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--nepal-blue)]/40 bg-[var(--nepal-blue-soft)] px-3.5 text-xs font-bold text-[var(--nepal-blue)] hover:bg-[var(--nepal-blue)] hover:text-white transition-colors duration-200 disabled:opacity-50 cursor-pointer shrink-0"
                                    >
                                        {sendingTest ? 'Sending...' : 'Send Test'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Live Preview Pane */}
                        <div className="dev-glass-card rounded-2xl overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/50">
                                <div className="min-w-0">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                                        Live Preview (Sample Data)
                                    </span>
                                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate block">
                                        Subject: {livePreview.subject}
                                    </span>
                                </div>
                                <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5 text-[11px] font-semibold">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewDevice('desktop')}
                                        className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                                            previewDevice === 'desktop'
                                                ? 'bg-[var(--nepal-blue)] text-white'
                                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                        }`}
                                    >
                                        Desktop
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewDevice('mobile')}
                                        className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                                            previewDevice === 'mobile'
                                                ? 'bg-[var(--nepal-blue)] text-white'
                                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                        }`}
                                    >
                                        Mobile
                                    </button>
                                </div>
                            </div>
                            <div className="bg-slate-200/70 dark:bg-slate-900/70 p-4 flex justify-center">
                                <iframe
                                    title={`Preview of ${activeTemplate.title}`}
                                    srcDoc={livePreview.html}
                                    sandbox=""
                                    className={`bg-white rounded-xl border border-[var(--border-default)] shadow-md transition-all duration-300 ${
                                        previewDevice === 'mobile' ? 'w-[375px] h-[640px]' : 'w-full h-[640px]'
                                    }`}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    )
}
