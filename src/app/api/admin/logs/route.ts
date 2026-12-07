import { NextRequest, NextResponse } from 'next/server'
import {
    ADMIN_COOKIE,
    getAdminSecret,
    verifyAdminSessionToken,
} from '@/lib/adminAuth'
import { requireDestructiveAdminPassword } from '@/lib/adminDestructiveAuth'
import {
    getSearchLogs,
    getSearchStats,
    deduplicateSearchLogs,
    deleteSearchLogsByLicense,
    getDuplicateLicenseSummary,
    getPruneLogsPreview,
} from '@/lib/searchLogger'
import { getNotificationStats } from '@/lib/notifications'
import { getFeedbackStats } from '@/lib/feedback'
import { getTurso } from '@/lib/turso'
import { DEFAULT_CRON_SCHEDULE, getNextCronRun } from '@/lib/cronHelper'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function checkAuth(request: NextRequest): Promise<boolean> {
    const secret = getAdminSecret()
    if (!secret) return false
    const token = request.cookies.get(ADMIN_COOKIE)?.value
    return verifyAdminSessionToken(token, secret)
}

async function getAdminScraperMeta(db: ReturnType<typeof getTurso>) {
    const now = Date.now()
    let scraperLastRunRaw: string | null = null
    let nextScraperRunMs: number | null = null
    let scraperSchedule = DEFAULT_CRON_SCHEDULE
    let totalRecords = 0

    try {
        const statsRes = await db.execute(
            "SELECT key, value, updated_at FROM site_stats WHERE key IN ('total_records', 'scraper_last_run', 'next_scraper_run', 'scraper_schedule')"
        )
        for (const row of statsRes.rows) {
            const key = String(row.key)
            if (key === 'total_records') {
                totalRecords = Number(row.value) || 0
            } else if (key === 'scraper_last_run') {
                scraperLastRunRaw = String(row.value)
            } else if (key === 'next_scraper_run') {
                nextScraperRunMs = Number(row.value)
            } else if (key === 'scraper_schedule') {
                if (row.value && String(row.value).trim()) {
                    scraperSchedule = String(row.value).trim()
                }
            }
        }
    } catch {
        // Ignore fallback
    }

    let lastRun: Record<string, unknown> | null = null
    if (scraperLastRunRaw) {
        try {
            lastRun = JSON.parse(scraperLastRunRaw) as Record<string, unknown>
        } catch {
            // Ignore
        }
    }

    let nextRunDate: Date | null = null
    if (nextScraperRunMs && nextScraperRunMs > now) {
        nextRunDate = new Date(nextScraperRunMs)
    } else {
        nextRunDate = getNextCronRun(scraperSchedule, new Date())
    }

    const nextRunTimestamp = nextRunDate ? nextRunDate.getTime() : now + 30 * 24 * 60 * 60 * 1000

    return {
        totalRecords,
        lastRun,
        nextRun: {
            timestamp: nextRunTimestamp,
            iso: new Date(nextRunTimestamp).toISOString(),
        },
        schedule: scraperSchedule,
    }
}

export async function GET(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json(
            { status: 'error', error: 'Unauthorized' },
            { status: 401 }
        )
    }

    const { searchParams } = request.nextUrl
    const duplicatesParam = searchParams.get('duplicates')

    // Fast preview of duplicate licenses with grouped search entries
    if (duplicatesParam === 'preview' || duplicatesParam === 'summary') {
        try {
            const previewData = await getDuplicateLicenseSummary(200)
            return NextResponse.json({
                status: 'success',
                data: previewData,
            })
        } catch (err) {
            console.error('Failed to retrieve duplicate license summary:', err)
            return NextResponse.json(
                { status: 'error', error: 'Failed to retrieve duplicate summary.' },
                { status: 500 }
            )
        }
    }

    // Fast preview of historical search logs to prune by days
    const pruneDaysParam = searchParams.get('prune_days')
    if (pruneDaysParam) {
        try {
            const daysNum = Math.max(1, parseInt(pruneDaysParam, 10) || 7)
            const previewData = await getPruneLogsPreview(daysNum, 100)
            return NextResponse.json({
                status: 'success',
                data: previewData,
            })
        } catch (err) {
            console.error('Failed to retrieve prune preview:', err)
            return NextResponse.json(
                { status: 'error', error: 'Failed to retrieve prune preview.' },
                { status: 500 }
            )
        }
    }

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
    const limit = Math.min(200, Math.max(10, parseInt(searchParams.get('limit') || '10', 10) || 10))
    const search = searchParams.get('search') || ''
    const statusParam = searchParams.get('status') || 'all'
    const sourceParam = searchParams.get('source') || 'all'
    const source = sourceParam === 'scanner' || sourceParam === 'manual' ? sourceParam : 'all'
    const isDuplicates = searchParams.get('duplicates') === 'true' || statusParam === 'duplicates'
    const status = isDuplicates
        ? 'duplicates'
        : statusParam === 'found' || statusParam === 'not_found' || statusParam === 'error'
        ? statusParam
        : 'all'

    const statsOnly = searchParams.get('stats_only') === 'true'
    const daysParam = searchParams.get('days')
    const startDateParam = searchParams.get('startDate') || undefined
    const endDateParam = searchParams.get('endDate') || undefined
    const daysOption = daysParam ? parseInt(daysParam, 10) : undefined

    try {
        if (statsOnly) {
            const stats = await getSearchStats({
                days: daysOption,
                startDate: startDateParam,
                endDate: endDateParam,
            })
            return NextResponse.json({
                status: 'success',
                data: { stats },
            })
        }

        const db = getTurso()
        const [logsData, stats, scraper, notificationStats, feedbackStats] = await Promise.all([
            getSearchLogs({ page, limit, search, status, source }),
            getSearchStats({
                days: daysOption,
                startDate: startDateParam,
                endDate: endDateParam,
            }),
            getAdminScraperMeta(db),
            getNotificationStats().catch(() => ({ total: 0, pending: 0, sent: 0, cancelled: 0, deliveryRate: 0 })),
            getFeedbackStats().catch(() => ({ total: 0, newCount: 0, resolvedCount: 0, problemCount: 0, suggestionCount: 0 })),
        ])

        return NextResponse.json({
            status: 'success',
            data: {
                ...logsData,
                stats,
                scraper,
                notificationStats,
                feedbackStats,
            },
        })
    } catch (err) {
        console.error('Failed to retrieve search logs:', err)
        return NextResponse.json(
            { status: 'error', error: 'Failed to retrieve search logs.' },
            { status: 500 }
        )
    }
}

export async function DELETE(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json(
            { status: 'error', error: 'Unauthorized' },
            { status: 401 }
        )
    }

    try {
        const { searchParams } = request.nextUrl
        const id = searchParams.get('id')
        const idsParam = searchParams.get('ids')
        const days = parseInt(searchParams.get('days') || '0', 10)
        const duplicatesParam = searchParams.get('duplicates')
        const action = searchParams.get('action')
        const keep = (searchParams.get('keep') || 'newest') as 'newest' | 'oldest'
        const license = searchParams.get('license')
        const db = getTurso()

        if (duplicatesParam === 'auto' || action === 'deduplicate') {
            const result = await deduplicateSearchLogs({
                keep,
                license: license || undefined,
                mode: duplicatesParam === 'all' ? 'delete_all' : 'keep_one',
            })
            return NextResponse.json({
                status: 'success',
                deletedCount: result.deletedCount,
                message: `Cleaned ${result.deletedCount} older duplicate search records. Latest search record was kept.`,
            })
        } else if (license && !id && !idsParam) {
            const keepLatest = duplicatesParam !== 'all'
            const result = await deleteSearchLogsByLicense(license, keepLatest)
            return NextResponse.json({
                status: 'success',
                deletedCount: result.deletedCount,
                message: keepLatest
                    ? `Deleted ${result.deletedCount} older duplicate search records for license. The latest search record was preserved.`
                    : `Deleted ${result.deletedCount} search records for license.`,
            })
        } else if (id) {
            const res = await db.execute({
                sql: 'DELETE FROM search_logs WHERE id = ?',
                args: [Number(id)],
            })
            return NextResponse.json({ status: 'success', deletedCount: res.rowsAffected || 1 })
        } else if (idsParam) {
            const ids = idsParam
                .split(',')
                .map((x) => Number(x.trim()))
                .filter((n) => Number.isFinite(n) && n > 0)
            if (ids.length > 0) {
                const placeholders = ids.map(() => '?').join(', ')
                const res = await db.execute({
                    sql: `DELETE FROM search_logs WHERE id IN (${placeholders})`,
                    args: ids,
                })
                return NextResponse.json({ status: 'success', deletedCount: res.rowsAffected || ids.length })
            }
            return NextResponse.json({ status: 'success', deletedCount: 0 })
        } else if (days > 0) {
            const pwErr = await requireDestructiveAdminPassword(request)
            if (pwErr) return pwErr
            const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
            const res = await db.execute({
                sql: 'DELETE FROM search_logs WHERE created_at < ?',
                args: [cutoff],
            })
            return NextResponse.json({ status: 'success', deletedCount: res.rowsAffected })
        } else {
            // Delete all logs
            const pwErr = await requireDestructiveAdminPassword(request)
            if (pwErr) return pwErr
            const res = await db.execute('DELETE FROM search_logs')
            return NextResponse.json({ status: 'success', deletedCount: res.rowsAffected })
        }
    } catch (err) {
        console.error('Failed to delete search logs:', err)
        return NextResponse.json(
            { status: 'error', error: 'Failed to delete logs.' },
            { status: 500 }
        )
    }
}
