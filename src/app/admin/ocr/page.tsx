'use client'

import { useState } from 'react'
import {
  AdminOcrConfig,
  AdminOcrLog,
  AdminOcrStatsData,
} from '../types'
import { formatNepalDateTime } from '@/lib/cronHelper'
import { formatTimeAgo, maskLicenseNumber, maskIpAddress } from '../helpers'
import AdminPagination from '../AdminPagination'

export interface AdminOcrProps {
  ocrConfig?: AdminOcrConfig | null
  ocrStats?: AdminOcrStatsData | null
  ocrLogs?: AdminOcrLog[]
  ocrTotal?: number
  ocrPage?: number
  ocrLimit?: number
  ocrTotalPages?: number
  ocrSearchFilter?: string
  ocrStatusFilter?: string
  ocrLoading?: boolean
  privacyMode?: boolean
  ocrSelectMode?: boolean
  selectedOcrIds?: number[]
  copiedKey?: string | null
  setOcrPage?: (page: number) => void
  setOcrLimit?: (limit: number) => void
  setOcrSearchFilter?: (filter: string) => void
  setOcrStatusFilter?: (status: string) => void
  setOcrSelectMode?: (mode: boolean) => void
  setSelectedOcrIds?: React.Dispatch<React.SetStateAction<number[]>>
  copyToClipboard?: (text: string, key: string) => void
  handleSaveOcrConfig?: (params: { apiKey?: string; secondaryApiKey?: string; model?: string; enabled?: boolean }) => Promise<void>
  handleTestOcrKey?: (keyToTest?: string, modelToTest?: string) => Promise<{ success: boolean; latencyMs: number; modelVersion?: string; error?: string }>
  handleDeleteSingleOcrLog?: (log: AdminOcrLog) => void
  handleClearOcrByStatus?: (status: 'not_found' | 'errors' | 'success') => void
  handleDeleteOcrLogs?: (ids: number[]) => Promise<void>
  handleClearAllOcrLogs?: () => Promise<void>
  onOpenClearOcrModal?: (status: 'not_found' | 'errors' | 'success' | 'all') => void
  exportOcrCsv?: () => void
  startTransition?: (callback: () => void) => void
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function AdminOcr(props: any) {
  const {
    ocrConfig = null,
    ocrStats = null,
    ocrLogs = [],
    ocrTotal = 0,
    ocrPage = 1,
    ocrLimit = 15,
    ocrTotalPages = 1,
    ocrSearchFilter = '',
    ocrStatusFilter = 'all',
    ocrLoading = false,
    privacyMode = true,
    ocrSelectMode = false,
    selectedOcrIds = [],
    copiedKey = null,
    setOcrPage = () => {},
    setOcrLimit = () => {},
    setOcrSearchFilter = () => {},
    setOcrStatusFilter = () => {},
    setOcrSelectMode = () => {},
    setSelectedOcrIds = () => {},
    copyToClipboard = () => {},
    handleSaveOcrConfig = async () => {},
    handleTestOcrKey = async () => ({ success: false, latencyMs: 0 }),
    handleDeleteSingleOcrLog = () => {},
    handleClearOcrByStatus = () => {},
    handleDeleteOcrLogs = async () => {},
    handleClearAllOcrLogs = async () => {},
    onOpenClearOcrModal,
    exportOcrCsv = () => {},
    startTransition = (cb) => cb(),
  }: AdminOcrProps = props || {}

  // Local form states
  const [editingKey, setEditingKey] = useState(false)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [showKeySecret, setShowKeySecret] = useState(false)
  const [modelOverride, setModelOverride] = useState<string | null>(null)
  const [testingKey, setTestingKey] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    latencyMs: number
    modelVersion?: string
    error?: string
  } | null>(null)
  const [savingConfig, setSavingConfig] = useState(false)

  // Secondary / Backup Key states
  const [editingSecondaryKey, setEditingSecondaryKey] = useState(false)
  const [secondaryApiKeyInput, setSecondaryApiKeyInput] = useState('')
  const [showSecondaryKeySecret, setShowSecondaryKeySecret] = useState(false)
  const [testingSecondaryKey, setTestingSecondaryKey] = useState(false)
  const [secondaryTestResult, setSecondaryTestResult] = useState<{
    success: boolean
    latencyMs: number
    modelVersion?: string
    error?: string
  } | null>(null)

  const selectedModel = modelOverride ?? ocrConfig?.model ?? 'gemini-3.5-flash-lite'

  const activeKey = ocrConfig?.apiKey || ''
  const maskedKey =
    ocrConfig?.maskedApiKey ||
    (activeKey && activeKey.length >= 8
      ? `${activeKey.slice(0, 6)}••••••••${activeKey.slice(-4)}`
      : activeKey || '••••••••')

  const activeSecondaryKey = ocrConfig?.secondaryApiKey || ''
  const maskedSecondaryKey =
    ocrConfig?.maskedSecondaryApiKey ||
    (activeSecondaryKey && activeSecondaryKey.length >= 8
      ? `${activeSecondaryKey.slice(0, 6)}••••••••${activeSecondaryKey.slice(-4)}`
      : activeSecondaryKey || '••••••••')

  const onStartEditKey = () => {
    setApiKeyInput(activeKey)
    setEditingKey(true)
    setTestResult(null)
  }

  const onCancelEdit = () => {
    setEditingKey(false)
    setApiKeyInput('')
  }

  const onSaveKey = async () => {
    setSavingConfig(true)
    try {
      await handleSaveOcrConfig({ apiKey: apiKeyInput, model: selectedModel })
      setEditingKey(false)
    } finally {
      setSavingConfig(false)
    }
  }

  const onModelChange = async (newModel: string) => {
    setModelOverride(newModel)
    await handleSaveOcrConfig({ model: newModel })
  }

  const onToggleEnabled = async () => {
    if (!ocrConfig) return
    await handleSaveOcrConfig({ enabled: !ocrConfig.enabled })
  }

  const onTestConnection = async () => {
    setTestingKey(true)
    setTestResult(null)
    try {
      const keyToUse = editingKey ? apiKeyInput : undefined
      const res = await handleTestOcrKey(keyToUse, selectedModel)
      setTestResult(res)
    } finally {
      setTestingKey(false)
    }
  }

  const onStartEditSecondaryKey = () => {
    setSecondaryApiKeyInput(activeSecondaryKey)
    setEditingSecondaryKey(true)
    setSecondaryTestResult(null)
  }

  const onCancelEditSecondaryKey = () => {
    setEditingSecondaryKey(false)
    setSecondaryApiKeyInput('')
  }

  const onSaveSecondaryKey = async () => {
    setSavingConfig(true)
    try {
      await handleSaveOcrConfig({ secondaryApiKey: secondaryApiKeyInput, model: selectedModel })
      setEditingSecondaryKey(false)
    } finally {
      setSavingConfig(false)
    }
  }

  const onTestSecondaryConnection = async () => {
    setTestingSecondaryKey(true)
    setSecondaryTestResult(null)
    try {
      const keyToUse = editingSecondaryKey ? secondaryApiKeyInput : activeSecondaryKey
      const res = await handleTestOcrKey(keyToUse, selectedModel)
      setSecondaryTestResult(res)
    } finally {
      setTestingSecondaryKey(false)
    }
  }

  const allSelected = ocrLogs.length > 0 && ocrLogs.every((log) => selectedOcrIds.includes(log.id))

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedOcrIds([])
    } else {
      setSelectedOcrIds(ocrLogs.map((l) => l.id))
    }
  }

  const toggleSelectLog = (id: number) => {
    setSelectedOcrIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  return (
    <section aria-label="AI OCR & Gemini Management">
      {/* KPI Metrics */}
      <div className="mt-4 sm:mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
        {/* Total Scans */}
        <div className="dev-glass-card hover-lift rounded-2xl p-4 sm:p-5 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[var(--nepal-blue)] to-cyan-500 opacity-60 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Total Scans</span>
            <span className="rounded-xl bg-[var(--nepal-blue-soft)] p-2 text-[var(--nepal-blue)] shadow-xs">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </span>
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-black font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
            {ocrStats ? ocrStats.totalScans.toLocaleString() : ocrTotal.toLocaleString()}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-[var(--text-muted)]">All time receipt OCR requests</p>
        </div>

        {/* Scans Today & Daily Quota */}
        <div className="dev-glass-card hover-lift rounded-2xl p-4 sm:p-5 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 to-teal-400 opacity-80 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Daily Quota</span>
            <span className="rounded-xl bg-[var(--success-bg)] p-2 text-[var(--success)] shadow-xs">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
              {ocrStats ? ocrStats.todayScans.toLocaleString() : 0}
            </span>
            <span className="text-xs font-mono font-medium text-[var(--text-muted)]">/ 1,500 RPD</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${ocrStats ? ocrStats.dailyQuotaPercent : 0}%` }}
            />
          </div>
        </div>

        {/* Success Rate */}
        <div className="dev-glass-card hover-lift rounded-2xl p-4 sm:p-5 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 opacity-80 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Recognition Rate</span>
            <span className="rounded-xl bg-blue-500/10 p-2 text-blue-500 shadow-xs">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
              {ocrStats ? `${ocrStats.successRate}%` : '100%'}
            </span>
            {ocrStats?.checkedCount !== undefined && ocrStats.checkedCount > 0 && (
              <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded-md" title={`${ocrStats.checkedCount} extracted licenses checked in DOTM searches`}>
                {ocrStats.checkedCount} checked ({ocrStats.checkedRate}%)
              </span>
            )}
          </div>
          <p className="mt-1 text-[10px] sm:text-[11px] text-[var(--text-muted)]">Valid Nepal license extracted</p>
        </div>

        {/* Avg Processing Latency */}
        <div className="dev-glass-card hover-lift rounded-2xl p-4 sm:p-5 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-amber-500 to-orange-400 opacity-80 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Avg Latency</span>
            <span className="rounded-xl bg-amber-500/10 p-2 text-amber-500 shadow-xs">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
              {ocrStats && ocrStats.avgLatencyMs > 0 ? (ocrStats.avgLatencyMs / 1000).toFixed(1) : '1.4'}s
            </span>
            <span className="text-xs font-mono font-medium text-[var(--text-muted)]">
              ({ocrStats?.avgLatencyMs || 1440}ms)
            </span>
          </div>
          <p className="mt-1 text-[10px] sm:text-[11px] text-[var(--text-muted)]">Max timeout: 10 seconds</p>
        </div>
      </div>

      {/* Main Gemini API Key & Model Configuration Card */}
      <div className="mt-5 dev-glass-card rounded-2xl p-5 sm:p-6 border border-[var(--border-default)] relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-default)]/60 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--nepal-blue)]">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                Google Gemini API Key & AI Engine
              </h2>
              {ocrConfig && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    ocrConfig.enabled
                      ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${ocrConfig.enabled ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  {ocrConfig.enabled ? 'Scanner Active' : 'Scanner Disabled'}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Change the AI key, switch vision model tiers, and inspect quota usage directly without touching server code.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Kill switch toggle */}
            <button
              type="button"
              onClick={onToggleEnabled}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition shadow-xs cursor-pointer ${
                ocrConfig?.enabled
                  ? 'border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20'
                  : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
              }`}
            >
              {ocrConfig?.enabled ? 'Disable Scanner' : 'Enable Scanner'}
            </button>

            {/* Test Connection Button */}
            <button
              type="button"
              disabled={testingKey || (!activeKey && !apiKeyInput)}
              onClick={onTestConnection}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] shadow-xs transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-97 disabled:opacity-50 cursor-pointer"
            >
              {testingKey ? (
                <>
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  <span>Testing...</span>
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                  <span>Test Connection</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Test Status Banner */}
        {testResult && (
          <div
            className={`mt-4 rounded-xl p-3 border text-xs font-medium animate-fade-in flex items-center justify-between ${
              testResult.success
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-base">{testResult.success ? '✅' : '❌'}</span>
              <span>
                {testResult.success
                  ? `Successfully connected to Gemini API in ${testResult.latencyMs} ms! (Active Model: ${testResult.modelVersion})`
                  : `Gemini Test Failed: ${testResult.error}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTestResult(null)}
              className="text-xs font-bold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Key Display & Editor */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: API Key Details */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                Current Active Key
              </span>
              <span
                className={`text-[10px] font-bold uppercase rounded-md px-1.5 py-0.5 border ${
                  ocrConfig?.keySource === 'database'
                    ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-500'
                    : ocrConfig?.keySource === 'environment'
                    ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
                }`}
              >
                {ocrConfig?.keySource === 'database'
                  ? 'Database Override'
                  : ocrConfig?.keySource === 'environment'
                  ? 'Environment (.env)'
                  : 'Not Configured'}
              </span>
            </div>

            {editingKey ? (
              <div className="mt-3 space-y-2">
                <input
                  type="text"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste your Google Gemini API Key here (starts with AIza... or AQ...)"
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-mono font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingConfig || !apiKeyInput.trim()}
                    onClick={onSaveKey}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--nepal-blue)] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:brightness-110 active:scale-97 disabled:opacity-50 cursor-pointer"
                  >
                    {savingConfig ? 'Saving...' : 'Save & Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={onCancelEdit}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] transition hover:bg-[var(--surface-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)]/60 bg-[var(--surface-primary)] px-3 py-2">
                <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate">
                  {showKeySecret ? activeKey : maskedKey}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowKeySecret((prev) => !prev)}
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition"
                    title={showKeySecret ? 'Hide Key' : 'Reveal Key'}
                  >
                    {showKeySecret ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeKey, 'ocr-api-key')}
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--nepal-blue)] hover:bg-[var(--bg-secondary)] transition"
                    title="Copy Key"
                  >
                    {copiedKey === 'ocr-api-key' ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onStartEditKey}
                    className="ml-1 inline-flex items-center gap-1 rounded-md bg-[var(--nepal-blue-soft)] px-2 py-1 text-xs font-bold text-[var(--nepal-blue)] transition hover:bg-[var(--nepal-blue)] hover:text-white cursor-pointer"
                  >
                    Change Key
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Model Selection & Free Tier Info */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  Active Vision Engine
                </span>
                <span className="text-[11px] font-bold text-emerald-500">Free Tier (15 RPM / 1.5K RPD)</span>
              </div>
              <div className="mt-2.5">
                <select
                  value={selectedModel}
                  onChange={(e) => onModelChange(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)] cursor-pointer"
                >
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Recommended · ~1.4s · Low Latency)</option>
                  <option value="gemini-flash-lite-latest">gemini-flash-lite-latest (~2.2s · Fast & Efficient)</option>
                  <option value="gemini-flash-latest">gemini-flash-latest (Full Multimodal Flash Engine)</option>
                </select>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)] border-t border-[var(--border-default)]/60 pt-2.5">
              <span>Cost Estimate: <strong>$0.00 / month</strong></span>
              <span>Timeout Limit: <strong>10.0 seconds max</strong></span>
            </div>
          </div>
        </div>

        {/* Secondary / Backup Key Fallback Section */}
        <div className="mt-4 pt-4 border-t border-[var(--border-default)]/60">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  Secondary / Backup API Key (Automatic 429 Failover)
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase rounded-md px-2 py-0.5 border ${
                    activeSecondaryKey
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                      : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-muted)]'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${activeSecondaryKey ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                  {activeSecondaryKey ? 'Failover Ready' : 'Not Configured'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={testingSecondaryKey || (!activeSecondaryKey && !secondaryApiKeyInput)}
                  onClick={onTestSecondaryConnection}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)] shadow-xs transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-97 disabled:opacity-50 cursor-pointer"
                >
                  {testingSecondaryKey ? (
                    <>
                      <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      <span>Testing Backup...</span>
                    </>
                  ) : (
                    <>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                      </svg>
                      <span>Test Backup Key</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="mt-1 text-xs text-[var(--text-muted)]">
              When Google returns HTTP 429 (quota or rate-limit exceeded) on the primary key, scans automatically fail over to this key seamlessly.
            </p>

            {/* Backup Key Test Status Banner */}
            {secondaryTestResult && (
              <div
                className={`mt-3 rounded-xl p-3 border text-xs font-medium animate-fade-in flex items-center justify-between ${
                  secondaryTestResult.success
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{secondaryTestResult.success ? '✅' : '❌'}</span>
                  <span>
                    {secondaryTestResult.success
                      ? `Backup Key verified successfully in ${secondaryTestResult.latencyMs} ms! (Active Model: ${secondaryTestResult.modelVersion})`
                      : `Backup Key Test Failed: ${secondaryTestResult.error}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSecondaryTestResult(null)}
                  className="text-xs font-bold hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Backup Key Input / Display */}
            {editingSecondaryKey ? (
              <div className="mt-3 space-y-2">
                <input
                  type="text"
                  value={secondaryApiKeyInput}
                  onChange={(e) => setSecondaryApiKeyInput(e.target.value)}
                  placeholder="Paste your Secondary Gemini API Key (AQ... or AIza...)"
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3 py-2 text-xs font-mono font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--nepal-blue)]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingConfig || !secondaryApiKeyInput.trim()}
                    onClick={onSaveSecondaryKey}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--nepal-blue)] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:brightness-110 active:scale-97 disabled:opacity-50 cursor-pointer"
                  >
                    {savingConfig ? 'Saving...' : 'Save Backup Key'}
                  </button>
                  <button
                    type="button"
                    onClick={onCancelEditSecondaryKey}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] transition hover:bg-[var(--surface-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)]/60 bg-[var(--surface-primary)] px-3 py-2">
                <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate">
                  {showSecondaryKeySecret ? activeSecondaryKey : maskedSecondaryKey}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowSecondaryKeySecret((prev) => !prev)}
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition"
                    title={showSecondaryKeySecret ? 'Hide Key' : 'Reveal Key'}
                  >
                    {showSecondaryKeySecret ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeSecondaryKey, 'ocr-backup-key')}
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--nepal-blue)] hover:bg-[var(--bg-secondary)] transition"
                    title="Copy Key"
                  >
                    {copiedKey === 'ocr-backup-key' ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onStartEditSecondaryKey}
                    className="ml-1 inline-flex items-center gap-1 rounded-md bg-[var(--nepal-blue-soft)] px-2 py-1 text-xs font-bold text-[var(--nepal-blue)] transition hover:bg-[var(--nepal-blue)] hover:text-white cursor-pointer"
                  >
                    Change Backup Key
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* OCR Scan Activity Logs Header & Controls */}
      <div className="mt-6 flex flex-col gap-3 dev-glass-card rounded-2xl p-3 sm:p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs backdrop-blur-md">
        <div className="relative flex-1">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={ocrSearchFilter}
            onChange={(e) => {
              setOcrSearchFilter(e.target.value)
              startTransition(() => setOcrPage(1))
            }}
            placeholder="Search by license number, IP, or model..."
            className="h-9 sm:h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] pl-9.5 pr-9 text-xs text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20 sm:text-sm"
          />
          {ocrSearchFilter && (
            <button
              type="button"
              onClick={() => {
                setOcrSearchFilter('')
                setOcrPage(1)
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filters */}
          <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-semibold">
            {(['all', 'success', 'not_found', 'timeout', 'error'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setOcrStatusFilter(st)
                  startTransition(() => setOcrPage(1))
                }}
                className={`rounded-lg px-2.5 py-1 text-[11px] sm:text-xs capitalize transition cursor-pointer ${
                  ocrStatusFilter === st
                    ? 'bg-[var(--surface-primary)] text-[var(--nepal-blue)] shadow-xs font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {st === 'success' ? 'Extracted' : st === 'not_found' ? 'No DL' : st === 'timeout' ? 'Timeout' : st === 'error' ? 'Error' : 'All'}
              </button>
            ))}
          </div>

          {/* Limit Selector */}
          <select
            value={ocrLimit}
            onChange={(e) => {
              setOcrLimit(Number(e.target.value))
              startTransition(() => setOcrPage(1))
            }}
            className="h-8.5 sm:h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)] focus:outline-none cursor-pointer"
          >
            <option value={10}>10 rows</option>
            <option value={15}>15 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
            <option value={100}>100 rows</option>
          </select>

          {/* Export CSV */}
          <button
            type="button"
            onClick={exportOcrCsv}
            disabled={ocrLogs.length === 0 || ocrLoading}
            className="inline-flex h-8.5 sm:h-9 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-95 disabled:opacity-50 cursor-pointer shadow-xs"
            title="Export OCR scan history to CSV"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Toggle Multi-Select Mode */}
          <button
            type="button"
            disabled={ocrLogs.length === 0 || ocrLoading}
            onClick={() => {
              if (ocrSelectMode) {
                setOcrSelectMode(false)
                setSelectedOcrIds([])
              } else {
                setOcrSelectMode(true)
              }
            }}
            className={`inline-flex h-8.5 sm:h-9 items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold shadow-xs transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
              ocrSelectMode
                ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] font-bold'
                : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]'
            }`}
            title={ocrSelectMode ? 'Exit row selection mode' : 'Select multiple scan rows to delete'}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="9 11 12 14 22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span>{ocrSelectMode ? 'Cancel' : 'Select'}</span>
          </button>

          {/* Delete Selected Button */}
          {ocrSelectMode && selectedOcrIds.length > 0 && (
            <button
              type="button"
              onClick={() => handleDeleteOcrLogs(selectedOcrIds)}
              disabled={ocrLoading}
              className="inline-flex h-8.5 sm:h-9 items-center gap-1.5 rounded-xl border border-[var(--error-border)] bg-[var(--error)] px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold text-white shadow-xs transition hover:opacity-90 active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Delete selected OCR scan logs"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              <span>Delete Selected ({selectedOcrIds.length})</span>
            </button>
          )}

          {/* Clear No DL Found Button */}
          <button
            type="button"
            onClick={() => onOpenClearOcrModal ? onOpenClearOcrModal('not_found') : handleClearOcrByStatus('not_found')}
            disabled={(ocrStats?.notFoundCount ?? 0) === 0 || ocrLoading}
            className="inline-flex h-8.5 sm:h-9 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)] transition hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            title="Clear all scans where no driver license was detected"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            <span>Clear No DL ({(ocrStats?.notFoundCount ?? 0).toLocaleString()})</span>
          </button>

          {/* Clear Errors Button */}
          <button
            type="button"
            onClick={() => onOpenClearOcrModal ? onOpenClearOcrModal('errors') : handleClearOcrByStatus('errors')}
            disabled={((ocrStats?.errorCount ?? 0) + (ocrStats?.timeoutCount ?? 0)) === 0 || ocrLoading}
            className="inline-flex h-8.5 sm:h-9 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--error-border)] hover:text-[var(--error)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            title="Clear all failed and timed-out scan records"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            <span>Clear Errors ({((ocrStats?.errorCount ?? 0) + (ocrStats?.timeoutCount ?? 0)).toLocaleString()})</span>
          </button>

          {/* Clear Extracted Button (shown when Extracted status filter is selected) */}
          {ocrStatusFilter === 'success' && (
            <button
              type="button"
              onClick={() => onOpenClearOcrModal ? onOpenClearOcrModal('success') : handleClearOcrByStatus('success')}
              disabled={(ocrStats?.successCount ?? 0) === 0 || ocrLoading}
              className="inline-flex h-8.5 sm:h-9 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-emerald-700 dark:text-emerald-400 transition hover:bg-emerald-500/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              title="Clear extracted license scan logs (requires 2-step security verification)"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              <span>Clear Extracted ({(ocrStats?.successCount ?? 0).toLocaleString()})</span>
            </button>
          )}

          {/* Clear All Logs Button */}
          <button
            type="button"
            onClick={() => onOpenClearOcrModal ? onOpenClearOcrModal('all') : handleClearAllOcrLogs()}
            disabled={ocrTotal === 0 || ocrLoading}
            className="inline-flex h-8.5 sm:h-9 items-center gap-1.5 rounded-xl border border-[var(--error-border)]/80 bg-[var(--error-bg)] px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[var(--error)] shadow-xs transition hover:bg-[var(--error-border)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            title="Clear all OCR logs"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Logs Table & Mobile Cards */}
      <div className="mt-4 relative overflow-hidden rounded-2xl border border-[var(--border-default)]/80 bg-[var(--surface-primary)] shadow-sm backdrop-blur-md transition-all">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[var(--nepal-blue)] to-transparent opacity-70" />

        {/* Mobile Card List (Visible on < md) */}
        <div className="block md:hidden">
          {ocrLoading && !ocrLogs.length ? (
            <div className="py-16 text-center text-xs text-[var(--text-muted)]">
              <div className="flex flex-col items-center justify-center gap-2.5">
                <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                <span>Loading OCR scan records...</span>
              </div>
            </div>
          ) : ocrLogs.length === 0 ? (
            <div className="py-16 px-4 text-center text-xs text-[var(--text-muted)]">
              <div className="flex flex-col items-center justify-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--nepal-blue-soft)] text-[var(--nepal-blue)] shadow-xs">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                    <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                    <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                    <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
                <span className="font-semibold text-sm text-[var(--text-secondary)]">No OCR scans found.</span>
                <p className="text-[11px] max-w-sm">Scan requests will appear here with live latency, accuracy and detection details.</p>
              </div>
            </div>
          ) : (
            <div>
              {/* Mobile Select-All Header if in select mode */}
              {ocrSelectMode && (
                <div className="flex items-center justify-between border-b border-[var(--border-default)]/70 bg-[var(--bg-secondary)]/70 px-4 py-3 text-xs">
                  <label className="flex items-center gap-2 font-semibold text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 cursor-pointer rounded border-[var(--border-default)] accent-[var(--nepal-blue)]"
                    />
                    <span>Select All on this page ({ocrLogs.length})</span>
                  </label>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono font-semibold">
                    {selectedOcrIds.length} selected
                  </span>
                </div>
              )}

              <div className="divide-y divide-[var(--border-default)]/50">
                {ocrLogs.map((log, idx) => {
                  const isSelected = selectedOcrIds.includes(log.id)
                  const sn = (ocrPage - 1) * ocrLimit + idx + 1
                  return (
                    <div
                      key={log.id}
                      className={`p-4 transition-colors duration-150 space-y-3 ${isSelected ? 'bg-[var(--nepal-blue-soft)]/20' : 'hover:bg-[var(--bg-secondary)]/30'}`}
                    >
                      {/* Top Row: Select/SN + Status Badge + Time ago */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {ocrSelectMode && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectLog(log.id)}
                              className="h-4 w-4 cursor-pointer rounded border-[var(--border-default)] accent-[var(--nepal-blue)]"
                            />
                          )}
                          <span className="rounded-lg bg-[var(--bg-secondary)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--text-muted)]">
                            #{sn}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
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
                              <>
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                <span>Extracted</span>
                              </>
                            ) : log.status === 'not_found' ? (
                              <>
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                <span>No DL Found</span>
                              </>
                            ) : log.status === 'timeout' ? (
                              <span>⏱ Timeout</span>
                            ) : (
                              <span>✕ Error</span>
                            )}
                          </span>
                        </div>
                        <span
                          className="font-mono text-xs text-[var(--text-muted)]"
                          title={`Scanned: ${formatNepalDateTime(log.created_at, 'en', true)}`}
                        >
                          {formatTimeAgo(log.created_at)}
                        </span>
                      </div>

                      {/* Middle Row: License & Actions */}
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 font-mono text-sm font-bold tracking-tight text-[var(--text-primary)]">
                            {log.license_number ? (
                              <>
                                <span>{maskLicenseNumber(log.license_number, privacyMode)}</span>
                                {!privacyMode && (
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(log.license_number!, `m-ocr-${log.id}`)}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--nepal-blue)] transition cursor-pointer"
                                    title="Copy license number"
                                  >
                                    {copiedKey === `m-ocr-${log.id}` ? (
                                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500" aria-hidden="true">
                                        <polyline points="20 6 9 17 4 12" />
                                      </svg>
                                    ) : (
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                      </svg>
                                    )}
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="text-[var(--text-muted)] font-normal italic text-xs">No DL number detected</span>
                            )}
                          </div>

                          {/* DoTM Check Badge */}
                          <div className="mt-1.5">
                            {log.license_number ? (
                              (log.search_count ?? 0) > 0 ? (
                                log.search_status === 'found' ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Checked • Printed {log.search_count && log.search_count > 1 ? `(${log.search_count}×)` : ''}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <line x1="18" y1="6" x2="6" y2="18" />
                                      <line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                    <span>Checked • Pending {log.search_count && log.search_count > 1 ? `(${log.search_count}×)` : ''}</span>
                                  </span>
                                )
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]/50" />
                                  <span>Not Checked Yet</span>
                                </span>
                              )
                            ) : null}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDeleteSingleOcrLog(log)}
                            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-[var(--border-default)]/80 bg-[var(--surface-primary)] text-[var(--text-muted)] transition hover:border-[var(--error-border)] hover:bg-[var(--error-bg)] hover:text-[var(--error)] active:scale-95 cursor-pointer shadow-2xs"
                            title="Delete scan record"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {/* Details Sub-row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)]/40 pt-2 text-[10.5px] text-[var(--text-muted)] font-mono">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[var(--text-secondary)] font-semibold">
                            {log.latency_ms} ms
                          </span>
                          <span>{log.model_used || 'gemini-3.5-flash-lite'}</span>
                        </div>
                        <div>
                          <span>IP: {maskIpAddress(log.ip, privacyMode)}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Table View (Hidden on < md, visible on md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="admin-data-table w-full text-left text-xs">
            <thead className="border-b border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/60 backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <tr>
                {ocrSelectMode && (
                  <th scope="col" className="py-3.5 pl-4 pr-1 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded accent-[var(--nepal-blue)] cursor-pointer"
                    />
                  </th>
                )}
                <th scope="col" className="w-12 py-3.5 pl-3 pr-2 text-center">SN</th>
                <th scope="col" className="py-3.5 px-4">Time (NPT)</th>
                <th scope="col" className="py-3.5 px-4">Detected License</th>
                <th scope="col" className="py-3.5 px-4">OCR Status</th>
                <th scope="col" className="py-3.5 px-4">DOTM Check</th>
                <th scope="col" className="py-3.5 px-4 text-right">Latency</th>
                <th scope="col" className="py-3.5 px-4">Source Type</th>
                <th scope="col" className="py-3.5 px-4">Model Engine</th>
                <th scope="col" className="py-3.5 px-4">IP Address</th>
                <th scope="col" className="py-3.5 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)]/50 font-medium">
              {ocrLoading && !ocrLogs.length ? (
                <tr>
                  <td colSpan={ocrSelectMode ? 11 : 10} className="py-16 text-center text-[var(--text-muted)]">
                    <div className="flex items-center justify-center gap-2.5">
                      <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                      <span>Loading OCR scan records...</span>
                    </div>
                  </td>
                </tr>
              ) : ocrLogs.length === 0 ? (
                <tr>
                  <td colSpan={ocrSelectMode ? 11 : 10} className="py-16 text-center text-[var(--text-muted)]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">📸</span>
                      <p className="font-bold text-sm text-[var(--text-primary)]">No OCR scans found</p>
                      <p className="text-xs max-w-sm text-[var(--text-muted)]">Scan requests will appear here with live latency, accuracy and detection details.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                ocrLogs.map((log, idx) => {
                  const sn = (ocrPage - 1) * ocrLimit + idx + 1
                  return (
                    <tr
                      key={log.id}
                      className={`group transition-colors duration-150 hover:bg-[var(--bg-secondary)]/50 ${selectedOcrIds.includes(log.id) ? 'bg-[var(--nepal-blue-soft)]/20 hover:bg-[var(--nepal-blue-soft)]/30' : ''}`}
                    >
                      {ocrSelectMode && (
                        <td className="py-3.5 pl-4 pr-1">
                          <input
                            type="checkbox"
                            checked={selectedOcrIds.includes(log.id)}
                            onChange={() => toggleSelectLog(log.id)}
                            className="h-4 w-4 rounded accent-[var(--nepal-blue)] cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="w-12 whitespace-nowrap py-3.5 pl-3 pr-2 text-center font-mono text-[10px] font-semibold tabular-nums text-[var(--text-muted)]">
                        #{sn}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[var(--text-muted)] font-mono text-[10.5px]">
                        <div className="flex flex-col gap-0 leading-tight">
                          <span className="font-semibold text-[var(--text-primary)]">{formatNepalDateTime(log.created_at)}</span>
                          <span className="text-[10px] font-sans opacity-75">{formatTimeAgo(log.created_at)}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[12px] tracking-tight text-[var(--text-primary)]">
                        {log.license_number ? (
                          <div className="flex items-center gap-1">
                            <span>{maskLicenseNumber(log.license_number, privacyMode)}</span>
                            {!privacyMode && (
                              <button
                                type="button"
                                onClick={() => copyToClipboard(log.license_number!, `ocr-${log.id}`)}
                                className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-muted)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-150 hover:bg-[var(--bg-secondary)] hover:text-[var(--nepal-blue)] active:scale-90 cursor-pointer"
                                title="Copy number"
                              >
                                {copiedKey === `ocr-${log.id}` ? (
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                ) : (
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                  </svg>
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[var(--text-muted)] font-normal italic text-[11px]">None detected</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex min-w-[96px] items-center justify-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-4 ${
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
                            <>
                              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              <span>Extracted</span>
                            </>
                          ) : log.status === 'not_found' ? (
                            <>
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              <span>No DL Found</span>
                            </>
                          ) : log.status === 'timeout' ? (
                            <>
                              <span>⏱</span>
                              <span>Timeout</span>
                            </>
                          ) : (
                            <>
                              <span>✕</span>
                              <span>Error</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {log.license_number ? (
                          (log.search_count ?? 0) > 0 ? (
                            log.search_status === 'found' ? (
                              <span
                                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shadow-2xs"
                                title={`Citizen queried DOTM status for this license (${log.search_count} search${log.search_count === 1 ? '' : 'es'}). Card is PRINTED in DOTM.`}
                              >
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                <span>Checked • Printed</span>
                                {(log.search_count ?? 0) > 1 && (
                                  <span className="opacity-80 font-mono">({log.search_count}×)</span>
                                )}
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 shadow-2xs"
                                title={`Citizen queried DOTM status for this license (${log.search_count} search${log.search_count === 1 ? '' : 'es'}). Card is PENDING print.`}
                              >
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <line x1="18" y1="6" x2="6" y2="18" />
                                  <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                                <span>Checked • Pending</span>
                                {(log.search_count ?? 0) > 1 && (
                                  <span className="opacity-80 font-mono">({log.search_count}×)</span>
                                )}
                              </span>
                            )
                          ) : (
                            <span
                              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)]/80 bg-[var(--bg-secondary)]/80 px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]"
                              title="License was extracted from image but citizen has not clicked Check Status yet"
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]/50" />
                              <span>Not Checked Yet</span>
                            </span>
                          )
                        ) : (
                          <span className="text-[var(--text-muted)] italic text-[11px]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[10px] whitespace-nowrap text-right tabular-nums">
                        <span className="rounded-md bg-[var(--bg-secondary)]/70 border border-[var(--border-default)]/60 px-1.5 py-0.5 leading-4 text-[var(--text-secondary)]">
                          {log.latency_ms} ms
                        </span>
                      </td>
                      <td className="py-3.5 px-4 capitalize text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                        {log.detected_source ? log.detected_source.replace(/_/g, ' ') : '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[10px] text-[var(--text-muted)] whitespace-nowrap">
                        <span className="rounded-md bg-[var(--surface-primary)] px-1.5 py-0.5 border border-[var(--border-default)]/60 leading-4">
                          {log.model_used || 'gemini-3.5-flash-lite'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[10.5px] text-[var(--text-secondary)] whitespace-nowrap">
                        {maskIpAddress(log.ip, privacyMode)}
                      </td>
                      <td className="whitespace-nowrap py-3.5 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSingleOcrLog(log)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-default)]/80 bg-[var(--surface-primary)] text-[var(--text-muted)] transition-all duration-150 hover:-translate-y-px hover:border-[var(--error-border)] hover:bg-[var(--error-bg)] hover:text-[var(--error)] active:scale-95 cursor-pointer shadow-2xs"
                          title="Delete scan log record"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {ocrTotalPages > 1 && (
          <div className="border-t border-[var(--border-default)] px-4 py-3">
            <AdminPagination
              currentPage={ocrPage}
              totalPages={ocrTotalPages}
              pageSize={ocrLimit}
              totalItems={ocrTotal}
              itemLabel="scan logs"
              onPageChange={(p: number) => startTransition(() => setOcrPage(p))}
              onPageSizeChange={(l: number) => startTransition(() => setOcrLimit(l))}
            />
          </div>
        )}
      </div>
    </section>
  )
}
