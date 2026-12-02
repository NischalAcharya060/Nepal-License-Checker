'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
    EXPORT_DATASET_CONFIGS,
    ExportDatasetKey,
    ExportFormat,
    downloadCsvReport,
    downloadPdfReport,
} from '../exportUtils'
import { FEEDBACK_CATEGORIES } from '@/lib/feedback'

export interface ExportModalProps {
    isOpen: boolean
    onClose: () => void
    initialDataset?: ExportDatasetKey
    privacyMode?: boolean
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void
}

type DatePreset = 'all' | 'today' | '7d' | '30d' | '90d' | 'custom'

function getNepalYMD(offsetDays = 0): string {
    const now = new Date()
    // Shift to Nepal Standard Time (+05:45) before extracting calendar date
    const nptMs = now.getTime() + (5 * 60 + 45) * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000
    const d = new Date(nptMs)
    const y = d.getUTCFullYear()
    const m = String(d.getUTCMonth() + 1).padStart(2, '0')
    const day = String(d.getUTCDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
}

const DATASET_ORDER: ExportDatasetKey[] = [
    'searches',
    'analytics',
    'notifications',
    'push',
    'feedback',
    'testimonials',
    'developers',
    'users',
    'ocr',
    'updates',
]

export default function ExportModal({
    isOpen,
    onClose,
    initialDataset = 'searches',
    privacyMode = true,
    showToast = () => {},
}: ExportModalProps) {
    const [dataset, setDataset] = useState<ExportDatasetKey>(initialDataset)
    const [format, setFormat] = useState<ExportFormat>('pdf')
    const [datePreset, setDatePreset] = useState<DatePreset>('all')
    const [startDate, setStartDate] = useState<string>('')
    const [endDate, setEndDate] = useState<string>('')
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [sourceFilter, setSourceFilter] = useState<string>('all')
    const [categoryFilter, setCategoryFilter] = useState<string>('all')
    const [featuredFilter, setFeaturedFilter] = useState<string>('all')
    const [searchQuery, setSearchQuery] = useState<string>('')
    const [maskSensitive, setMaskSensitive] = useState<boolean>(privacyMode)
    const [maxRows, setMaxRows] = useState<number>(1000)

    // Column selection
    const [selectedCols, setSelectedCols] = useState<string[]>(() =>
        EXPORT_DATASET_CONFIGS[initialDataset].columns
            .filter((c) => c.defaultSelected)
            .map((c) => c.key)
    )

    // PDF-specific options
    const [reportTitle, setReportTitle] = useState<string>(
        EXPORT_DATASET_CONFIGS[initialDataset].defaultTitle
    )
    const [reportSubtitle, setReportSubtitle] = useState<string>('')
    const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto')
    const [includeSummaryCards, setIncludeSummaryCards] = useState<boolean>(true)
    const [includeAnalyticsExtras, setIncludeAnalyticsExtras] = useState<boolean>(true)

    const [exporting, setExporting] = useState<boolean>(false)
    const [errorMsg, setErrorMsg] = useState<string>('')
    const [prevOpen, setPrevOpen] = useState<boolean>(false)

    // Reset state cleanly when modal opens
    if (isOpen && !prevOpen) {
        setPrevOpen(true)
        const cfg = EXPORT_DATASET_CONFIGS[initialDataset] || EXPORT_DATASET_CONFIGS.searches
        setDataset(cfg.key)
        setStatusFilter('all')
        setSourceFilter('all')
        setCategoryFilter('all')
        setFeaturedFilter('all')
        setSearchQuery('')
        setMaskSensitive(privacyMode)
        setSelectedCols(cfg.columns.filter((c) => c.defaultSelected).map((c) => c.key))
        setReportTitle(cfg.defaultTitle)
        setReportSubtitle('')
        setErrorMsg('')
    } else if (!isOpen && prevOpen) {
        setPrevOpen(false)
    }

    // Escape key to close
    useEffect(() => {
        if (!isOpen) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !exporting) {
                onClose()
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [isOpen, exporting, onClose])

    const config = EXPORT_DATASET_CONFIGS[dataset]

    const handleDatasetChange = (nextKey: ExportDatasetKey) => {
        const nextCfg = EXPORT_DATASET_CONFIGS[nextKey]
        setDataset(nextKey)
        setStatusFilter('all')
        setSourceFilter('all')
        setCategoryFilter('all')
        setFeaturedFilter('all')
        setSelectedCols(nextCfg.columns.filter((c) => c.defaultSelected).map((c) => c.key))
        setReportTitle(nextCfg.defaultTitle)
        setErrorMsg('')
    }

    const handlePresetClick = (preset: DatePreset) => {
        setDatePreset(preset)
        setErrorMsg('')
        if (preset === 'all') {
            setStartDate('')
            setEndDate('')
        } else if (preset === 'today') {
            const today = getNepalYMD(0)
            setStartDate(today)
            setEndDate(today)
        } else if (preset === '7d') {
            setStartDate(getNepalYMD(-6))
            setEndDate(getNepalYMD(0))
        } else if (preset === '30d') {
            setStartDate(getNepalYMD(-29))
            setEndDate(getNepalYMD(0))
        } else if (preset === '90d') {
            setStartDate(getNepalYMD(-89))
            setEndDate(getNepalYMD(0))
        } else if (preset === 'custom') {
            if (!startDate) setStartDate(getNepalYMD(-6))
            if (!endDate) setEndDate(getNepalYMD(0))
        }
    }

    const toggleColumn = (colKey: string) => {
        setSelectedCols((prev) =>
            prev.includes(colKey) ? prev.filter((k) => k !== colKey) : [...prev, colKey]
        )
    }

    const activeColumns = useMemo(
        () => config.columns.filter((c) => selectedCols.includes(c.key)),
        [config.columns, selectedCols]
    )

    if (!isOpen) return null

    const handleExport = async () => {
        if (exporting) return
        setErrorMsg('')

        if (startDate && endDate && startDate > endDate) {
            setErrorMsg('Start date must be before or equal to end date.')
            return
        }
        if (activeColumns.length === 0) {
            setErrorMsg('Please select at least one column/detail to include in the export.')
            return
        }

        setExporting(true)
        try {
            const params = new URLSearchParams()
            params.set('dataset', dataset)
            if (startDate) params.set('startDate', startDate)
            if (endDate) params.set('endDate', endDate)
            if (statusFilter !== 'all') params.set('status', statusFilter)
            if (config.hasSourceFilter && sourceFilter !== 'all') params.set('source', sourceFilter)
            if (config.hasCategoryFilter && categoryFilter !== 'all') params.set('category', categoryFilter)
            if (config.hasFeaturedFilter && featuredFilter !== 'all') params.set('featured', featuredFilter)
            if (config.hasSearchFilter && searchQuery.trim()) params.set('search', searchQuery.trim())
            params.set('limit', String(maxRows))

            const res = await fetch(`/api/admin/export?${params.toString()}`, { cache: 'no-store' })
            const json = await res.json().catch(() => null)

            if (!res.ok || json?.status !== 'success' || !json?.data) {
                throw new Error(json?.error || 'Failed to fetch export data from server.')
            }

            const {
                rows: rawRows = [],
                totalMatching = 0,
                summary = {},
                extras = {},
            } = json.data as {
                rows: Record<string, unknown>[]
                totalMatching: number
                summary: Record<string, unknown>
                extras?: {
                    topOffices?: Array<{ office: string; count: number }>
                    topLocations?: Array<{ city: string; country: string; count: number }>
                    topLicenses?: Array<{ license_number: string; status: string; count: number }>
                }
            }

            if (rawRows.length === 0) {
                setErrorMsg('No matching records found for the selected date range and filters.')
                setExporting(false)
                return
            }

            const headers = activeColumns.map((c) => c.label)
            const formattedRows = rawRows.map((row) =>
                activeColumns.map((col) => config.formatCell(row, col.key, maskSensitive))
            )

            if (format === 'csv') {
                downloadCsvReport({
                    filenamePrefix: config.filenamePrefix,
                    headers,
                    rows: formattedRows,
                })
                showToast(
                    `Exported ${rawRows.length.toLocaleString()} ${config.shortLabel.toLowerCase()} record(s) to CSV`,
                    'success'
                )
            } else {
                const dateScopeLabel =
                    startDate && endDate
                        ? `${startDate} to ${endDate} (NPT)`
                        : startDate
                        ? `From ${startDate} (NPT)`
                        : endDate
                        ? `Up to ${endDate} (NPT)`
                        : 'All Time'

                const filterParts: string[] = []
                if (statusFilter !== 'all') filterParts.push(`Status: ${statusFilter}`)
                if (config.hasSourceFilter && sourceFilter !== 'all') filterParts.push(`Source: ${sourceFilter}`)
                if (config.hasCategoryFilter && categoryFilter !== 'all') filterParts.push(`Category: ${categoryFilter}`)
                if (config.hasFeaturedFilter && featuredFilter !== 'all') filterParts.push(`Featured: ${featuredFilter}`)
                if (searchQuery.trim()) filterParts.push(`Query: "${searchQuery.trim()}"`)
                const filterScopeLabel = filterParts.length > 0 ? filterParts.join(' | ') : 'None (All records)'

                const extraTables: Array<{ title: string; headers: string[]; rows: string[][] }> = []
                if (dataset === 'analytics' && includeAnalyticsExtras) {
                    if (extras?.topOffices && extras.topOffices.length > 0) {
                        extraTables.push({
                            title: 'Top Licensing Offices (Verified Printed)',
                            headers: ['Licensing Office', 'Printed Count'],
                            rows: extras.topOffices.map((o) => [o.office, o.count.toLocaleString()]),
                        })
                    }
                    if (extras?.topLocations && extras.topLocations.length > 0) {
                        extraTables.push({
                            title: 'Top Geographic Origins',
                            headers: ['City', 'Country', 'Lookups'],
                            rows: extras.topLocations.map((l) => [l.city, l.country, l.count.toLocaleString()]),
                        })
                    }
                }

                await downloadPdfReport({
                    title: reportTitle.trim() || config.defaultTitle,
                    subtitle: reportSubtitle.trim() || undefined,
                    filenamePrefix: config.filenamePrefix,
                    orientation,
                    dateScopeLabel,
                    filterScopeLabel,
                    privacyMasked: config.hasPrivacyOption ? maskSensitive : false,
                    includeSummaryCards,
                    summaryCards: config.buildSummaryCards(summary),
                    headers,
                    rows: formattedRows,
                    totalMatching,
                    extraTables,
                })
                showToast(
                    `Exported ${rawRows.length.toLocaleString()} ${config.shortLabel.toLowerCase()} record(s) to PDF`,
                    'success'
                )
            }

            onClose()
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Export failed. Please try again.'
            setErrorMsg(msg)
            showToast(msg, 'error')
        } finally {
            setExporting(false)
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 dark:bg-black/85 p-0 sm:p-4 backdrop-blur-xl animate-fade-in"
            onClick={() => {
                if (!exporting) onClose()
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
        >
            <div
                className="relative w-full max-w-3xl rounded-t-[28px] sm:rounded-3xl border border-white/15 dark:border-white/10 bg-[var(--surface-primary)] shadow-2xl animate-in zoom-in-95 duration-200 max-h-[94vh] sm:max-h-[90vh] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Top Accent Bar */}
                <div className="h-1.5 w-full bg-gradient-to-r from-[var(--nepal-blue)] via-sky-500 to-[var(--nepal-red)] shrink-0" />

                {/* Mobile Grabber */}
                <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-[var(--border-strong)] sm:hidden shrink-0" />

                {/* Modal Header */}
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-default)] p-4 sm:p-5 shrink-0 bg-[var(--bg-secondary)]/40 backdrop-blur-md">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--nepal-blue)]/30 bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] shadow-xs">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                                <path d="M12 18v-6" />
                                <path d="m9 15 3 3 3-3" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 id="export-modal-title" className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)]">
                                    Custom Report &amp; Data Export
                                </h2>
                                <span className="rounded-full border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-[var(--nepal-blue)]">
                                    PDF &amp; CSV
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                Choose date range, filters, and exact columns to include in your export
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            if (!exporting) onClose()
                        }}
                        disabled={exporting}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer disabled:opacity-50"
                        aria-label="Close export modal"
                    >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                    {/* 1. Format & Dataset Selection */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Export Format */}
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                                Export Format
                            </label>
                            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/60 p-1">
                                <button
                                    type="button"
                                    onClick={() => setFormat('pdf')}
                                    className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition cursor-pointer ${
                                        format === 'pdf'
                                            ? 'bg-[var(--nepal-blue)] text-white shadow-sm'
                                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                        <polyline points="14 2 14 8 20 8" />
                                    </svg>
                                    <span>PDF Document</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFormat('csv')}
                                    className={`flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition cursor-pointer ${
                                        format === 'csv'
                                            ? 'bg-[var(--nepal-blue)] text-white shadow-sm'
                                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M3 6h18" />
                                        <path d="M3 12h18" />
                                        <path d="M3 18h18" />
                                    </svg>
                                    <span>CSV Spreadsheet</span>
                                </button>
                            </div>
                        </div>

                        {/* Dataset Selection */}
                        <div className="space-y-1.5">
                            <label htmlFor="export-dataset-select" className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                                Data Source
                            </label>
                            <select
                                id="export-dataset-select"
                                value={dataset}
                                onChange={(e) => handleDatasetChange(e.target.value as ExportDatasetKey)}
                                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)] shadow-2xs cursor-pointer"
                            >
                                {DATASET_ORDER.map((key) => (
                                    <option key={key} value={key}>
                                        {EXPORT_DATASET_CONFIGS[key].label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] -mt-2">
                        {config.description}
                    </p>

                    {/* 2. Date Range Selection */}
                    <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/40 p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                    <line x1="16" y1="2" x2="16" y2="6" />
                                    <line x1="8" y1="2" x2="8" y2="6" />
                                    <line x1="3" y1="10" x2="21" y2="10" />
                                </svg>
                                Date Range (Nepal Time NPT)
                            </span>

                            <div className="flex flex-wrap gap-1.5">
                                {([
                                    { id: 'all', label: 'All Time' },
                                    { id: 'today', label: 'Today' },
                                    { id: '7d', label: '7 Days' },
                                    { id: '30d', label: '30 Days' },
                                    { id: '90d', label: '90 Days' },
                                    { id: 'custom', label: 'Custom' },
                                ] as const).map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => handlePresetClick(p.id)}
                                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                            datePreset === p.id
                                                ? 'bg-[var(--nepal-blue)] text-white shadow-xs'
                                                : 'border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="space-y-1 text-xs">
                                <span className="text-[11px] font-medium text-[var(--text-muted)] block">From Date</span>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => {
                                        setStartDate(e.target.value)
                                        setDatePreset('custom')
                                    }}
                                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                />
                            </label>
                            <label className="space-y-1 text-xs">
                                <span className="text-[11px] font-medium text-[var(--text-muted)] block">To Date</span>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => {
                                        setEndDate(e.target.value)
                                        setDatePreset('custom')
                                    }}
                                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                />
                            </label>
                        </div>
                    </div>

                    {/* 3. Filters & Scope */}
                    <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/40 p-3.5 sm:p-4 space-y-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
                            Filters &amp; Details
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {config.statusOptions && (
                                <label className="space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Status</span>
                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    >
                                        {config.statusOptions.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}

                            {config.hasSourceFilter && (
                                <label className="space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Lookup Source</span>
                                    <select
                                        value={sourceFilter}
                                        onChange={(e) => setSourceFilter(e.target.value)}
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    >
                                        <option value="all">All Sources</option>
                                        <option value="manual">Manual Search</option>
                                        <option value="scanner">OCR Scanner</option>
                                    </select>
                                </label>
                            )}

                            {config.hasCategoryFilter && (
                                <label className="space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Category</span>
                                    <select
                                        value={categoryFilter}
                                        onChange={(e) => setCategoryFilter(e.target.value)}
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    >
                                        <option value="all">All Categories</option>
                                        {FEEDBACK_CATEGORIES.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}

                            {config.hasFeaturedFilter && (
                                <label className="space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Featured</span>
                                    <select
                                        value={featuredFilter}
                                        onChange={(e) => setFeaturedFilter(e.target.value)}
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    >
                                        <option value="all">All</option>
                                        <option value="true">Featured Only</option>
                                        <option value="false">Standard Only</option>
                                    </select>
                                </label>
                            )}

                            {config.hasSearchFilter && (
                                <label className="space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Keyword Filter</span>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="License, name, email, IP..."
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    />
                                </label>
                            )}

                            {dataset !== 'analytics' && (
                                <label className="space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Max Rows</span>
                                    <select
                                        value={maxRows}
                                        onChange={(e) => setMaxRows(Number(e.target.value))}
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    >
                                        <option value={100}>Up to 100 rows</option>
                                        <option value={500}>Up to 500 rows</option>
                                        <option value={1000}>Up to 1,000 rows</option>
                                        <option value={2500}>Up to 2,500 rows</option>
                                        <option value={5000}>Up to 5,000 rows</option>
                                    </select>
                                </label>
                            )}
                        </div>

                        {config.hasPrivacyOption && (
                            <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-default)]/70 bg-[var(--surface-primary)] px-3 py-2 text-xs cursor-pointer">
                                <div>
                                    <span className="font-semibold text-[var(--text-primary)] block">
                                        Mask Sensitive Fields (Privacy Mode)
                                    </span>
                                    <span className="text-[11px] text-[var(--text-muted)]">
                                        Hide full license numbers and IP addresses in the exported file
                                    </span>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={maskSensitive}
                                    onChange={(e) => setMaskSensitive(e.target.checked)}
                                    className="h-4 w-4 accent-[var(--nepal-blue)] cursor-pointer"
                                />
                            </label>
                        )}
                    </div>

                    {/* 4. Columns / Details Picker */}
                    <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/40 p-3.5 sm:p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                                Columns to Include ({activeColumns.length}/{config.columns.length})
                            </span>
                            <div className="flex items-center gap-2 text-[11px]">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCols(config.columns.map((c) => c.key))}
                                    className="font-semibold text-[var(--nepal-blue)] hover:underline cursor-pointer"
                                >
                                    Select All
                                </button>
                                <span className="text-[var(--text-muted)]">•</span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSelectedCols(
                                            config.columns.filter((c) => c.defaultSelected).map((c) => c.key)
                                        )
                                    }
                                    className="font-semibold text-[var(--text-secondary)] hover:underline cursor-pointer"
                                >
                                    Reset Defaults
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {config.columns.map((col) => {
                                const checked = selectedCols.includes(col.key)
                                return (
                                    <button
                                        key={col.key}
                                        type="button"
                                        onClick={() => toggleColumn(col.key)}
                                        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                                            checked
                                                ? 'border-[var(--nepal-blue)]/50 bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] font-semibold'
                                                : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                        }`}
                                    >
                                        <span
                                            className={`flex h-3.5 w-3.5 items-center justify-center rounded border text-[9px] ${
                                                checked
                                                    ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue)] text-white'
                                                    : 'border-[var(--border-strong)] bg-transparent'
                                            }`}
                                        >
                                            {checked ? '✓' : ''}
                                        </span>
                                        <span>{col.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* 5. PDF Document Customization */}
                    {format === 'pdf' && (
                        <div className="rounded-2xl border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/40 p-3.5 sm:p-4 space-y-3">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
                                PDF Layout &amp; Branding
                            </span>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <label className="sm:col-span-2 space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Report Title</span>
                                    <input
                                        type="text"
                                        value={reportTitle}
                                        onChange={(e) => setReportTitle(e.target.value)}
                                        placeholder={config.defaultTitle}
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    />
                                </label>
                                <label className="space-y-1 text-xs">
                                    <span className="text-[11px] font-medium text-[var(--text-muted)] block">Orientation</span>
                                    <select
                                        value={orientation}
                                        onChange={(e) =>
                                            setOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')
                                        }
                                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                    >
                                        <option value="auto">Auto (Smart Fit)</option>
                                        <option value="portrait">Portrait (A4)</option>
                                        <option value="landscape">Landscape (A4)</option>
                                    </select>
                                </label>
                            </div>

                            <label className="space-y-1 text-xs block">
                                <span className="text-[11px] font-medium text-[var(--text-muted)] block">
                                    Subtitle / Audit Note (Optional)
                                </span>
                                <input
                                    type="text"
                                    value={reportSubtitle}
                                    onChange={(e) => setReportSubtitle(e.target.value)}
                                    placeholder="e.g., Monthly DOTM verification summary prepared by Admin"
                                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                                />
                            </label>

                            <div className="flex flex-wrap gap-3 pt-1">
                                <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={includeSummaryCards}
                                        onChange={(e) => setIncludeSummaryCards(e.target.checked)}
                                        className="h-4 w-4 accent-[var(--nepal-blue)] cursor-pointer"
                                    />
                                    <span>Include Summary KPI Cards</span>
                                </label>

                                {dataset === 'analytics' && (
                                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={includeAnalyticsExtras}
                                            onChange={(e) => setIncludeAnalyticsExtras(e.target.checked)}
                                            className="h-4 w-4 accent-[var(--nepal-blue)] cursor-pointer"
                                        />
                                        <span>Include Top Offices &amp; Locations Tables</span>
                                    </label>
                                )}
                            </div>
                        </div>
                    )}

                    {errorMsg && (
                        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            {errorMsg}
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-default)] p-4 sm:p-5 shrink-0 bg-[var(--bg-secondary)]/40">
                    <span className="text-[11px] text-[var(--text-muted)]">
                        {format === 'pdf'
                            ? 'Generates a formatted A4 PDF report with summary metrics.'
                            : 'Generates a UTF-8 CSV spreadsheet compatible with Excel & Google Sheets.'}
                    </span>
                    <div className="flex items-center gap-2 ml-auto">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={exporting}
                            className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleExport}
                            disabled={exporting || activeColumns.length === 0}
                            className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] hover:bg-[var(--nepal-blue-dark)] px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                            {exporting ? (
                                <>
                                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                    <span>Generating {format.toUpperCase()}...</span>
                                </>
                            ) : (
                                <>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <polyline points="7 10 12 15 17 10" />
                                        <line x1="12" y1="15" x2="12" y2="3" />
                                    </svg>
                                    <span>Export {format.toUpperCase()}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
