import { formatNepalDateTime } from '@/lib/cronHelper'
import { maskIpAddress, maskLicenseNumber } from './helpers'

export type ExportDatasetKey =
    | 'searches'
    | 'analytics'
    | 'notifications'
    | 'push'
    | 'feedback'
    | 'testimonials'
    | 'developers'
    | 'users'
    | 'ocr'
    | 'updates'

export type ExportFormat = 'pdf' | 'csv'

export interface ExportColumnDef {
    key: string
    label: string
    defaultSelected: boolean
}

export interface ExportOptionItem {
    value: string
    label: string
}

export interface ExportDatasetConfig {
    key: ExportDatasetKey
    label: string
    shortLabel: string
    description: string
    defaultTitle: string
    filenamePrefix: string
    hasPrivacyOption: boolean
    hasSearchFilter: boolean
    hasSourceFilter?: boolean
    hasCategoryFilter?: boolean
    hasFeaturedFilter?: boolean
    statusOptions?: ExportOptionItem[]
    columns: ExportColumnDef[]
    formatCell: (row: Record<string, unknown>, colKey: string, privacyMask: boolean) => string
    buildSummaryCards: (summary: Record<string, unknown> | undefined) => Array<{ label: string; value: string }>
}

const EMPTY_FALLBACK = 'N/A'

const fmtValue = (val: unknown, fallback = EMPTY_FALLBACK): string => {
    if (val === null || val === undefined) return fallback
    if (typeof val === 'string') {
        const trimmed = val.trim()
        return trimmed ? trimmed : fallback
    }
    return String(val)
}

const fmtDate = (val: unknown): string => {
    if (!val) return EMPTY_FALLBACK
    return formatNepalDateTime(val as string | number, 'en', true)
}

const fmtIso = (val: unknown): string => {
    if (!val) return EMPTY_FALLBACK
    const ms = Number(val)
    if (!ms || Number.isNaN(ms)) return EMPTY_FALLBACK
    return new Date(ms).toISOString()
}

const fmtNum = (val: unknown): string => {
    const n = Number(val ?? 0)
    return Number.isFinite(n) ? n.toLocaleString() : '0'
}

export const EXPORT_DATASET_CONFIGS: Record<ExportDatasetKey, ExportDatasetConfig> = {
    searches: {
        key: 'searches',
        label: 'Search Queries',
        shortLabel: 'Searches',
        description: 'Citizen license verification lookups, printed vs not printed outcomes, offices, and telemetry.',
        defaultTitle: 'Nepal License Checker - Search Queries Report',
        filenamePrefix: 'nepal-license-search-logs',
        hasPrivacyOption: true,
        hasSearchFilter: true,
        hasSourceFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Statuses' },
            { value: 'found', label: 'Printed (Found)' },
            { value: 'not_found', label: 'Not Printed' },
            { value: 'error', label: 'Error' },
            { value: 'duplicates', label: 'Duplicates Only' },
        ],
        columns: [
            { key: 'id', label: 'ID', defaultSelected: true },
            { key: 'created_at', label: 'Date & Time (NPT)', defaultSelected: true },
            { key: 'license_number', label: 'License Number', defaultSelected: true },
            { key: 'status', label: 'Print Status', defaultSelected: true },
            { key: 'holder_name', label: 'Holder Name', defaultSelected: true },
            { key: 'office', label: 'Issuing Office', defaultSelected: true },
            { key: 'category', label: 'Category', defaultSelected: true },
            { key: 'source', label: 'Source', defaultSelected: true },
            { key: 'ip', label: 'IP Address', defaultSelected: false },
            { key: 'location', label: 'Location (City / Country)', defaultSelected: false },
            { key: 'iso_date', label: 'Date (ISO)', defaultSelected: false },
        ],
        formatCell: (row, colKey, privacyMask) => {
            switch (colKey) {
                case 'id':
                    return fmtValue(row.id)
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'iso_date':
                    return fmtIso(row.created_at)
                case 'license_number':
                    return row.license_number
                        ? maskLicenseNumber(String(row.license_number), privacyMask)
                        : EMPTY_FALLBACK
                case 'status':
                    return row.status === 'found'
                        ? 'Printed'
                        : row.status === 'not_found'
                        ? 'Not Printed'
                        : fmtValue(row.status, 'Error')
                case 'holder_name':
                    return fmtValue(row.holder_name)
                case 'office':
                    return fmtValue(row.office)
                case 'category':
                    return fmtValue(row.category)
                case 'source':
                    return row.source === 'scanner' ? 'OCR Scanner' : 'Manual'
                case 'ip':
                    return row.ip ? maskIpAddress(String(row.ip), privacyMask) : EMPTY_FALLBACK
                case 'location': {
                    const parts = [row.city, row.region, row.country].filter(Boolean)
                    return parts.length > 0 ? parts.join(', ') : EMPTY_FALLBACK
                }
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Total Matching', value: fmtNum(s?.total) },
            { label: 'Total Printed', value: fmtNum(s?.printed) },
            { label: 'Total Not Printed', value: fmtNum(s?.notPrinted) },
            { label: 'Unique IPs', value: fmtNum(s?.uniqueIps) },
        ],
    },

    analytics: {
        key: 'analytics',
        label: 'Analytics & Telemetry',
        shortLabel: 'Analytics',
        description: 'Daily verification volume, printed vs not printed trends, and top licensing offices.',
        defaultTitle: 'Nepal License Checker - Analytics & Telemetry Report',
        filenamePrefix: 'nepal-license-analytics-report',
        hasPrivacyOption: false,
        hasSearchFilter: false,
        columns: [
            { key: 'date', label: 'Date', defaultSelected: true },
            { key: 'label', label: 'Day / Label', defaultSelected: true },
            { key: 'total', label: 'Total Lookups', defaultSelected: true },
            { key: 'found', label: 'Printed (Found)', defaultSelected: true },
            { key: 'notFound', label: 'Not Printed', defaultSelected: true },
            { key: 'rate', label: 'Printed Rate (%)', defaultSelected: true },
        ],
        formatCell: (row, colKey) => {
            switch (colKey) {
                case 'date':
                    return fmtValue(row.date)
                case 'label':
                    return fmtValue(row.label)
                case 'total':
                    return fmtNum(row.total)
                case 'found':
                    return fmtNum(row.found)
                case 'notFound':
                    return fmtNum(row.notFound)
                case 'rate':
                    return `${Number(row.rate ?? 0)}%`
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Period Lookups', value: fmtNum(s?.periodTotal) },
            { label: 'Period Printed', value: fmtNum(s?.periodPrinted) },
            { label: 'Period Not Printed', value: fmtNum(s?.periodNotPrinted) },
            { label: 'All-Time Total', value: fmtNum(s?.allTimeTotal) },
        ],
    },

    notifications: {
        key: 'notifications',
        label: 'Email Notifications',
        shortLabel: 'Notifications',
        description: 'License print email alert subscriptions, delivery statuses, and recipient details.',
        defaultTitle: 'Nepal License Checker - Email Notifications Report',
        filenamePrefix: 'nepal-license-notification-logs',
        hasPrivacyOption: true,
        hasSearchFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Statuses' },
            { value: 'pending', label: 'Pending' },
            { value: 'sent', label: 'Sent' },
            { value: 'cancelled', label: 'Cancelled' },
            { value: 'failed', label: 'Failed' },
        ],
        columns: [
            { key: 'id', label: 'ID', defaultSelected: false },
            { key: 'created_at', label: 'Subscribed At (NPT)', defaultSelected: true },
            { key: 'license_number', label: 'License Number', defaultSelected: true },
            { key: 'email', label: 'Email Address', defaultSelected: true },
            { key: 'status', label: 'Status', defaultSelected: true },
            { key: 'sent_at', label: 'Delivered At (NPT)', defaultSelected: true },
            { key: 'holder_name', label: 'Holder Name', defaultSelected: true },
            { key: 'office', label: 'Issuing Office', defaultSelected: true },
            { key: 'reason', label: 'Reason', defaultSelected: false },
            { key: 'retry_count', label: 'Retries', defaultSelected: false },
        ],
        formatCell: (row, colKey, privacyMask) => {
            switch (colKey) {
                case 'id':
                    return fmtValue(row.id)
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'license_number':
                    return row.license_number
                        ? maskLicenseNumber(String(row.license_number), privacyMask)
                        : EMPTY_FALLBACK
                case 'email':
                    return fmtValue(row.email)
                case 'status':
                    return fmtValue(row.status, 'pending').toUpperCase()
                case 'sent_at':
                    return row.sent_at ? fmtDate(row.sent_at) : EMPTY_FALLBACK
                case 'holder_name':
                    return fmtValue(row.holder_name)
                case 'office':
                    return fmtValue(row.office)
                case 'reason':
                    return fmtValue(row.reason || row.unsubscribe_reason)
                case 'retry_count':
                    return String(row.retry_count ?? 0)
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Total Alerts', value: fmtNum(s?.total) },
            { label: 'Pending', value: fmtNum(s?.pending) },
            { label: 'Delivered', value: fmtNum(s?.sent) },
            { label: 'Cancelled / Failed', value: fmtNum(Number(s?.cancelled || 0) + Number(s?.failed || 0)) },
        ],
    },

    push: {
        key: 'push',
        label: 'Push Subscriptions',
        shortLabel: 'Push',
        description: 'Browser Web Push subscribers, license targets, and last notification timestamps.',
        defaultTitle: 'Nepal License Checker - Push Subscriptions Report',
        filenamePrefix: 'nepal-license-push-subscriptions',
        hasPrivacyOption: true,
        hasSearchFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Statuses' },
            { value: 'active', label: 'Active' },
            { value: 'unsubscribed', label: 'Unsubscribed' },
            { value: 'expired', label: 'Expired' },
        ],
        columns: [
            { key: 'id', label: 'Subscription ID', defaultSelected: true },
            { key: 'created_at', label: 'Subscribed At (NPT)', defaultSelected: true },
            { key: 'license_number', label: 'Target License', defaultSelected: true },
            { key: 'status', label: 'Status', defaultSelected: true },
            { key: 'user_agent', label: 'Device / Browser', defaultSelected: true },
            { key: 'last_notified_at', label: 'Last Notified (NPT)', defaultSelected: true },
        ],
        formatCell: (row, colKey, privacyMask) => {
            switch (colKey) {
                case 'id':
                    return fmtValue(row.id)
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'license_number':
                    return row.license_number && row.license_number !== 'General'
                        ? maskLicenseNumber(String(row.license_number), privacyMask)
                        : 'General'
                case 'status':
                    return fmtValue(row.status, 'active').toUpperCase()
                case 'user_agent':
                    return fmtValue(row.user_agent)
                case 'last_notified_at':
                    return row.last_notified_at ? fmtDate(row.last_notified_at) : 'Never'
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Total Devices', value: fmtNum(s?.total) },
            { label: 'Active', value: fmtNum(s?.active) },
            { label: 'Unsubscribed', value: fmtNum(s?.unsubscribed) },
            { label: 'Expired', value: fmtNum(s?.expired) },
        ],
    },

    feedback: {
        key: 'feedback',
        label: 'Feedback & Reports',
        shortLabel: 'Feedback',
        description: 'Citizen support tickets, problem reports, suggestions, and admin resolution notes.',
        defaultTitle: 'Nepal License Checker - Feedback & Support Report',
        filenamePrefix: 'nepal-license-feedback-logs',
        hasPrivacyOption: true,
        hasSearchFilter: true,
        hasCategoryFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Statuses' },
            { value: 'new', label: 'New' },
            { value: 'in_progress', label: 'In Progress' },
            { value: 'resolved', label: 'Resolved' },
        ],
        columns: [
            { key: 'id', label: 'Tracking ID', defaultSelected: true },
            { key: 'created_at', label: 'Received At (NPT)', defaultSelected: true },
            { key: 'name', label: 'Sender Name', defaultSelected: true },
            { key: 'email', label: 'Email', defaultSelected: true },
            { key: 'category', label: 'Category', defaultSelected: true },
            { key: 'subject', label: 'Subject', defaultSelected: true },
            { key: 'message', label: 'Message', defaultSelected: true },
            { key: 'status', label: 'Status', defaultSelected: true },
            { key: 'license_number', label: 'License Number', defaultSelected: false },
            { key: 'admin_notes', label: 'Admin Notes', defaultSelected: false },
            { key: 'ip', label: 'IP Address', defaultSelected: false },
        ],
        formatCell: (row, colKey, privacyMask) => {
            switch (colKey) {
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'license_number':
                    return row.license_number
                        ? maskLicenseNumber(String(row.license_number), privacyMask)
                        : EMPTY_FALLBACK
                case 'ip':
                    return row.ip ? maskIpAddress(String(row.ip), privacyMask) : EMPTY_FALLBACK
                case 'status':
                    return fmtValue(row.status, 'new').replace('_', ' ').toUpperCase()
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Total Inquiries', value: fmtNum(s?.total) },
            { label: 'New', value: fmtNum(s?.new) },
            { label: 'In Progress', value: fmtNum(s?.inProgress) },
            { label: 'Resolved', value: fmtNum(s?.resolved) },
        ],
    },

    testimonials: {
        key: 'testimonials',
        label: 'Testimonials',
        shortLabel: 'Testimonials',
        description: 'Citizen reviews, star ratings, approval statuses, and featured showcase flags.',
        defaultTitle: 'Nepal License Checker - Citizen Testimonials Report',
        filenamePrefix: 'nepal-license-testimonials',
        hasPrivacyOption: true,
        hasSearchFilter: true,
        hasFeaturedFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Statuses' },
            { value: 'approved', label: 'Approved' },
            { value: 'pending', label: 'Pending' },
            { value: 'rejected', label: 'Rejected' },
        ],
        columns: [
            { key: 'id', label: 'ID', defaultSelected: false },
            { key: 'created_at', label: 'Submitted At (NPT)', defaultSelected: true },
            { key: 'name', label: 'Name', defaultSelected: true },
            { key: 'role', label: 'Location / Role', defaultSelected: true },
            { key: 'rating', label: 'Rating', defaultSelected: true },
            { key: 'message', label: 'Review Message', defaultSelected: true },
            { key: 'status', label: 'Status', defaultSelected: true },
            { key: 'is_featured', label: 'Featured', defaultSelected: true },
            { key: 'email', label: 'Email', defaultSelected: false },
            { key: 'ip', label: 'IP Address', defaultSelected: false },
        ],
        formatCell: (row, colKey, privacyMask) => {
            switch (colKey) {
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'rating':
                    return `${row.rating ?? 5} / 5`
                case 'is_featured':
                    return row.is_featured ? 'Yes' : 'No'
                case 'status':
                    return fmtValue(row.status, 'pending').toUpperCase()
                case 'ip':
                    return row.ip ? maskIpAddress(String(row.ip), privacyMask) : EMPTY_FALLBACK
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Total Reviews', value: fmtNum(s?.total) },
            { label: 'Approved', value: fmtNum(s?.approved) },
            { label: 'Pending', value: fmtNum(s?.pending) },
            { label: 'Avg Rating', value: `${s?.avgRating ?? 0} / 5` },
        ],
    },

    developers: {
        key: 'developers',
        label: 'Developers & API Keys',
        shortLabel: 'Developers',
        description: 'Registered developer accounts, API key prefixes, rate limits, and request volumes.',
        defaultTitle: 'Nepal License Checker - Developers & API Keys Report',
        filenamePrefix: 'nepal-license-developers',
        hasPrivacyOption: false,
        hasSearchFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Keys' },
            { value: 'active', label: 'Active Keys Only' },
            { value: 'suspended', label: 'Suspended Keys Only' },
        ],
        columns: [
            { key: 'username', label: 'GitHub Username', defaultSelected: true },
            { key: 'name', label: 'Display Name', defaultSelected: true },
            { key: 'email', label: 'Email', defaultSelected: true },
            { key: 'created_at', label: 'Joined At (NPT)', defaultSelected: true },
            { key: 'key_name', label: 'Key Name', defaultSelected: true },
            { key: 'key_prefix', label: 'Key Prefix', defaultSelected: true },
            { key: 'key_status', label: 'Key Status', defaultSelected: true },
            { key: 'rate_limit_per_minute', label: 'Rate Limit / min', defaultSelected: true },
            { key: 'total_requests', label: 'Total Queries', defaultSelected: true },
            { key: 'last_used_at', label: 'Last Used (NPT)', defaultSelected: false },
        ],
        formatCell: (row, colKey) => {
            switch (colKey) {
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'last_used_at':
                    return row.last_used_at ? fmtDate(row.last_used_at) : 'Never'
                case 'rate_limit_per_minute':
                    return row.rate_limit_per_minute != null
                        ? `${row.rate_limit_per_minute}/min`
                        : EMPTY_FALLBACK
                case 'total_requests':
                    return fmtNum(row.total_requests)
                case 'key_status':
                    return fmtValue(row.key_status, 'none').toUpperCase()
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Developers', value: fmtNum(s?.developers) },
            { label: 'Total Keys', value: fmtNum(s?.totalKeys) },
            { label: 'Active Keys', value: fmtNum(s?.activeKeys) },
            { label: 'Total API Queries', value: fmtNum(s?.totalQueries) },
        ],
    },

    users: {
        key: 'users',
        label: 'Citizen Users',
        shortLabel: 'Users',
        description: 'Citizen dashboard accounts, auth method, saved family licenses, and account status.',
        defaultTitle: 'Nepal License Checker - Citizen Users Report',
        filenamePrefix: 'nepal-license-citizen-users',
        hasPrivacyOption: false,
        hasSearchFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Accounts' },
            { value: 'active', label: 'Active Only' },
            { value: 'banned', label: 'Banned Only' },
        ],
        columns: [
            { key: 'id', label: 'User ID', defaultSelected: false },
            { key: 'email', label: 'Email Address', defaultSelected: true },
            { key: 'name', label: 'Display Name', defaultSelected: true },
            { key: 'auth_method', label: 'Auth Method', defaultSelected: true },
            { key: 'saved_licenses_count', label: 'Saved Licenses', defaultSelected: true },
            { key: 'feedbacks_count', label: 'Feedbacks', defaultSelected: true },
            { key: 'status', label: 'Status', defaultSelected: true },
            { key: 'created_at', label: 'Joined At (NPT)', defaultSelected: true },
            { key: 'last_login_at', label: 'Last Active (NPT)', defaultSelected: true },
        ],
        formatCell: (row, colKey) => {
            switch (colKey) {
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'last_login_at':
                    return row.last_login_at ? fmtDate(row.last_login_at) : 'Never'
                case 'status':
                    return fmtValue(row.status, 'active').toUpperCase()
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Total Users', value: fmtNum(s?.total) },
            { label: 'Active Accounts', value: fmtNum(s?.active) },
            { label: 'Banned Accounts', value: fmtNum(s?.banned) },
        ],
    },

    ocr: {
        key: 'ocr',
        label: 'OCR Scan Logs',
        shortLabel: 'OCR Logs',
        description: 'AI Vision card scanner attempts, detected licenses, latency, and confidence metrics.',
        defaultTitle: 'Nepal License Checker - OCR Scanner Telemetry Report',
        filenamePrefix: 'nepal-license-ocr-logs',
        hasPrivacyOption: true,
        hasSearchFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Statuses' },
            { value: 'success', label: 'Detected (Success)' },
            { value: 'not_found', label: 'Not Detected' },
            { value: 'timeout', label: 'Timeout' },
            { value: 'error', label: 'Error' },
        ],
        columns: [
            { key: 'id', label: 'ID', defaultSelected: true },
            { key: 'created_at', label: 'Scanned At (NPT)', defaultSelected: true },
            { key: 'license_number', label: 'Detected License', defaultSelected: true },
            { key: 'status', label: 'Status', defaultSelected: true },
            { key: 'confidence', label: 'Confidence', defaultSelected: true },
            { key: 'latency_ms', label: 'Latency (ms)', defaultSelected: true },
            { key: 'model_used', label: 'AI Model', defaultSelected: true },
            { key: 'detected_source', label: 'Source', defaultSelected: false },
            { key: 'ip', label: 'IP Address', defaultSelected: false },
            { key: 'error_message', label: 'Error Message', defaultSelected: false },
        ],
        formatCell: (row, colKey, privacyMask) => {
            switch (colKey) {
                case 'created_at':
                    return fmtDate(row.created_at)
                case 'license_number':
                    return row.license_number
                        ? maskLicenseNumber(String(row.license_number), privacyMask)
                        : EMPTY_FALLBACK
                case 'ip':
                    return row.ip ? maskIpAddress(String(row.ip), privacyMask) : EMPTY_FALLBACK
                case 'latency_ms':
                    return `${row.latency_ms ?? 0} ms`
                case 'status':
                    return fmtValue(row.status, 'error').toUpperCase()
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Total Scans', value: fmtNum(s?.total) },
            { label: 'Detected', value: fmtNum(s?.success) },
            { label: 'Not Found / Errors', value: fmtNum(Number(s?.notFound || 0) + Number(s?.errors || 0)) },
            { label: 'Avg Latency', value: `${s?.avgLatencyMs ?? 0} ms` },
        ],
    },

    updates: {
        key: 'updates',
        label: 'DOTM Sync History',
        shortLabel: 'Updates',
        description: 'Automated DOTM scraper runs, newly saved license records, PDF counts, and durations.',
        defaultTitle: 'Nepal License Checker - DOTM Sync History Report',
        filenamePrefix: 'nepal-license-sync-history',
        hasPrivacyOption: false,
        hasSearchFilter: true,
        statusOptions: [
            { value: 'all', label: 'All Runs' },
            { value: 'success', label: 'Success' },
            { value: 'partial', label: 'Partial' },
            { value: 'circuit_breaker', label: 'Circuit Breaker' },
            { value: 'empty', label: 'Empty' },
            { value: 'failed', label: 'Failed' },
        ],
        columns: [
            { key: 'dateStr', label: 'Sync Date', defaultSelected: true },
            { key: 'timestamp', label: 'Completed At (NPT)', defaultSelected: true },
            { key: 'status', label: 'Status', defaultSelected: true },
            { key: 'saved', label: 'Records Saved', defaultSelected: true },
            { key: 'newPdfsCount', label: 'New PDFs', defaultSelected: true },
            { key: 'totalPdfsCount', label: 'Total PDFs', defaultSelected: true },
            { key: 'durationSeconds', label: 'Duration (s)', defaultSelected: true },
            { key: 'trigger', label: 'Trigger', defaultSelected: true },
            { key: 'hidden', label: 'Hidden', defaultSelected: false },
        ],
        formatCell: (row, colKey) => {
            switch (colKey) {
                case 'timestamp':
                    return fmtDate(row.timestamp)
                case 'saved':
                    return fmtNum(row.saved)
                case 'durationSeconds':
                    return `${Number(row.durationSeconds ?? 0).toFixed(1)}s`
                case 'hidden':
                    return row.hidden ? 'Yes' : 'No'
                case 'status':
                    return fmtValue(row.status, 'success').toUpperCase()
                default:
                    return fmtValue(row[colKey])
            }
        },
        buildSummaryCards: (s) => [
            { label: 'Sync Runs', value: fmtNum(s?.totalUpdates) },
            { label: 'Publicly Visible', value: fmtNum(s?.visibleUpdates) },
            { label: 'Records Saved', value: fmtNum(s?.totalSavedRecords) },
        ],
    },
}

function escapeCsvCell(val: string): string {
    const clean = val.replace(/\r?\n/g, ' ')
    if (clean.includes(',') || clean.includes('"')) {
        return `"${clean.replace(/"/g, '""')}"`
    }
    return clean
}

export function downloadCsvReport(params: {
    filenamePrefix: string
    headers: string[]
    rows: string[][]
}) {
    const csvLines = [
        params.headers.map(escapeCsvCell).join(','),
        ...params.rows.map((r) => r.map(escapeCsvCell).join(',')),
    ]
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${params.filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
}

const PDF_SPECIAL_CHAR_MAP: Record<string, string> = {
    '—': '-',
    '–': '-',
    '−': '-',
    '•': '-',
    '…': '...',
    '‘': "'",
    '’': "'",
    '“': '"',
    '”': '"',
    'đ': 'd',
    'Đ': 'D',
    'ø': 'o',
    'Ø': 'O',
    'ł': 'l',
    'Ł': 'L',
}

function sanitizePdfText(text: string): string {
    // Normalize dashes, quotes, and Unicode diacritics (e.g. Butwāl -> Butwal) before stripping unsupported glyphs
    const normalized = text
        .replace(/[—–−•…‘’“”đĐøØłŁ]/g, (ch) => PDF_SPECIAL_CHAR_MAP[ch] ?? ch)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '')
        .replace(/\s+/g, ' ')
        .trim()

    return normalized || EMPTY_FALLBACK
}

export interface PdfExportOptions {
    title: string
    subtitle?: string
    filenamePrefix: string
    orientation: 'auto' | 'portrait' | 'landscape'
    dateScopeLabel: string
    filterScopeLabel: string
    privacyMasked: boolean
    includeSummaryCards: boolean
    summaryCards: Array<{ label: string; value: string }>
    headers: string[]
    rows: string[][]
    totalMatching: number
    extraTables?: Array<{
        title: string
        headers: string[]
        rows: string[][]
    }>
}

export async function downloadPdfReport(opts: PdfExportOptions) {
    const { jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

    const resolvedOrientation: 'portrait' | 'landscape' =
        opts.orientation === 'auto'
            ? opts.headers.length > 5
                ? 'landscape'
                : 'portrait'
            : opts.orientation

    const doc = new jsPDF({
        orientation: resolvedOrientation,
        unit: 'mm',
        format: 'a4',
    })

    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const margin = 12
    const usableWidth = pageWidth - margin * 2

    // Top brand header bar (Nepal Blue + Crimson accent stripe)
    doc.setFillColor(18, 56, 114)
    doc.rect(0, 0, pageWidth, 24, 'F')
    doc.setFillColor(220, 20, 60)
    doc.rect(0, 24, pageWidth, 1.4, 'F')

    // Report Title & Subtitle
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(sanitizePdfText(opts.title), margin, 11)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    const sub = opts.subtitle?.trim()
        ? opts.subtitle.trim()
        : 'Nepal License Checker - Administrative Telemetry & Audit Export'
    doc.text(sanitizePdfText(sub), margin, 17.5)

    // Right-side generated timestamp
    const generatedAt = formatNepalDateTime(Date.now(), 'en', true) + ' NPT'
    doc.setFontSize(8)
    doc.text(`Generated: ${generatedAt}`, pageWidth - margin, 11, { align: 'right' })
    doc.text(
        `Privacy: ${opts.privacyMasked ? 'Masked' : 'Full Data'}  |  Rows: ${opts.rows.length.toLocaleString()}${
            opts.totalMatching > opts.rows.length ? ` of ${opts.totalMatching.toLocaleString()}` : ''
        }`,
        pageWidth - margin,
        17.5,
        { align: 'right' }
    )

    let cursorY = 31

    // Metadata filter strip
    doc.setFillColor(244, 246, 250)
    doc.setDrawColor(220, 226, 236)
    doc.roundedRect(margin, cursorY, usableWidth, 10, 1.8, 1.8, 'FD')
    doc.setTextColor(55, 65, 81)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.text('Date Scope:', margin + 3, cursorY + 6.2)
    doc.setFont('helvetica', 'normal')
    doc.text(sanitizePdfText(opts.dateScopeLabel), margin + 22, cursorY + 6.2)

    doc.setFont('helvetica', 'bold')
    doc.text('Filters:', margin + usableWidth * 0.45, cursorY + 6.2)
    doc.setFont('helvetica', 'normal')
    doc.text(
        sanitizePdfText(opts.filterScopeLabel).slice(0, 75),
        margin + usableWidth * 0.45 + 13,
        cursorY + 6.2
    )
    cursorY += 14

    // Summary KPI Cards
    if (opts.includeSummaryCards && opts.summaryCards.length > 0) {
        const cards = opts.summaryCards.slice(0, 4)
        const gap = 3
        const cardW = (usableWidth - gap * (cards.length - 1)) / cards.length
        const cardH = 15

        cards.forEach((card, idx) => {
            const x = margin + idx * (cardW + gap)
            doc.setFillColor(255, 255, 255)
            doc.setDrawColor(214, 222, 234)
            doc.roundedRect(x, cursorY, cardW, cardH, 2, 2, 'FD')

            doc.setTextColor(100, 116, 139)
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(7.2)
            doc.text(sanitizePdfText(card.label.toUpperCase()), x + 3, cursorY + 5.2)

            doc.setTextColor(15, 23, 42)
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(11.5)
            doc.text(sanitizePdfText(card.value), x + 3, cursorY + 11.8)
        })

        cursorY += cardH + 5
    }

    // Main Table
    const cleanHeaders = opts.headers.map(sanitizePdfText)
    const cleanBody = opts.rows.map((r) =>
        r.map((cell) => {
            const s = sanitizePdfText(cell)
            return s.length > 160 ? `${s.slice(0, 157)}...` : s
        })
    )

    autoTable(doc, {
        startY: cursorY,
        head: [cleanHeaders],
        body: cleanBody,
        margin: { left: margin, right: margin, bottom: 14 },
        theme: 'grid',
        styles: {
            font: 'helvetica',
            fontSize: opts.headers.length > 7 ? 7 : 8,
            cellPadding: 2.2,
            textColor: [30, 41, 59],
            lineColor: [226, 232, 240],
            lineWidth: 0.2,
            overflow: 'linebreak',
        },
        headStyles: {
            fillColor: [18, 56, 114],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: opts.headers.length > 7 ? 7.2 : 8.2,
        },
        alternateRowStyles: {
            fillColor: [248, 250, 252],
        },
    })

    // Optional Extra Tables (e.g., Analytics Top Offices / Top Locations)
    if (opts.extraTables && opts.extraTables.length > 0) {
        for (const extra of opts.extraTables) {
            if (extra.rows.length === 0) continue
            const docWithTable = doc as unknown as { lastAutoTable?: { finalY?: number } }
            let nextY = (docWithTable.lastAutoTable?.finalY || cursorY) + 8
            if (nextY > pageHeight - 35) {
                doc.addPage()
                nextY = 16
            }
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(10)
            doc.setTextColor(18, 56, 114)
            doc.text(sanitizePdfText(extra.title), margin, nextY)

            autoTable(doc, {
                startY: nextY + 3,
                head: [extra.headers.map(sanitizePdfText)],
                body: extra.rows.map((r) => r.map(sanitizePdfText)),
                margin: { left: margin, right: margin, bottom: 14 },
                theme: 'grid',
                styles: {
                    font: 'helvetica',
                    fontSize: 8,
                    cellPadding: 2.2,
                    textColor: [30, 41, 59],
                    lineColor: [226, 232, 240],
                    lineWidth: 0.2,
                },
                headStyles: {
                    fillColor: [30, 75, 138],
                    textColor: [255, 255, 255],
                    fontStyle: 'bold',
                },
                alternateRowStyles: {
                    fillColor: [248, 250, 252],
                },
            })
        }
    }

    // Add page numbers footer on every page
    const pageCount = doc.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7.5)
        doc.setTextColor(120, 130, 145)
        doc.text(
            'Nepal License Checker - Confidential Admin Export',
            margin,
            pageHeight - 6
        )
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 6, {
            align: 'right',
        })
    }

    doc.save(`${opts.filenamePrefix}-${new Date().toISOString().slice(0, 10)}.pdf`)
}
