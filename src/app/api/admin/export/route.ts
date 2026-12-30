import { NextRequest, NextResponse } from 'next/server'
import {
    ADMIN_COOKIE,
    getAdminSecret,
    verifyAdminSessionToken,
} from '@/lib/adminAuth'
import { getTurso } from '@/lib/turso'
import { ensureSearchLogsTable, getSearchStats } from '@/lib/searchLogger'
import { ensureNotificationsTable } from '@/lib/notifications'
import { ensurePushTable } from '@/lib/push'
import { ensureFeedbackTable } from '@/lib/feedback'
import { ensureTestimonialsTable } from '@/lib/testimonials'
import { ensureDeveloperTables } from '@/lib/developerAuth'
import { ensureUserTables } from '@/lib/userAuth'
import { ensureOcrLogsTable } from '@/lib/ocrSettings'
import { getAdminUpdatesList } from '@/lib/updates'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const DAY_MS = 24 * 60 * 60 * 1000

async function checkAuth(request: NextRequest): Promise<boolean> {
    const secret = getAdminSecret()
    if (!secret) return false
    const token = request.cookies.get(ADMIN_COOKIE)?.value
    return verifyAdminSessionToken(token, secret)
}

function parseNepalDateBounds(startDate?: string | null, endDate?: string | null): {
    startMs: number | null
    endMs: number | null
} {
    let startMs: number | null = null
    let endMs: number | null = null

    if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) {
        const ts = new Date(`${startDate.trim()}T00:00:00+05:45`).getTime()
        if (!Number.isNaN(ts)) startMs = ts
    }

    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate.trim())) {
        const ts = new Date(`${endDate.trim()}T00:00:00+05:45`).getTime()
        if (!Number.isNaN(ts)) endMs = ts + DAY_MS
    }

    return { startMs, endMs }
}

function appendDateClauses(
    whereClauses: string[],
    args: (string | number)[],
    col: string,
    startMs: number | null,
    endMs: number | null
) {
    if (startMs !== null) {
        whereClauses.push(`${col} >= ?`)
        args.push(startMs)
    }
    if (endMs !== null) {
        whereClauses.push(`${col} < ?`)
        args.push(endMs)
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
    const dataset = (searchParams.get('dataset') || 'searches').trim()
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const status = (searchParams.get('status') || 'all').trim()
    const source = (searchParams.get('source') || 'all').trim()
    const category = (searchParams.get('category') || 'all').trim()
    const featured = (searchParams.get('featured') || 'all').trim()
    const search = (searchParams.get('search') || '').trim()
    const limit = Math.min(5000, Math.max(10, parseInt(searchParams.get('limit') || '1000', 10) || 1000))

    const { startMs, endMs } = parseNepalDateBounds(startDate, endDate)
    const db = getTurso()

    try {
        if (dataset === 'searches') {
            await ensureSearchLogsTable()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'created_at', startMs, endMs)

            if (status === 'duplicates') {
                whereClauses.push(
                    `license_number IN (
                        SELECT license_number
                        FROM search_logs
                        WHERE TRIM(license_number) != ''
                        GROUP BY license_number
                        HAVING COUNT(*) > 1
                    )`
                )
            } else if (status !== 'all') {
                whereClauses.push('status = ?')
                args.push(status)
            }

            if (source === 'scanner' || source === 'manual') {
                whereClauses.push("COALESCE(source, 'manual') = ?")
                args.push(source)
            }

            if (search) {
                whereClauses.push(
                    '(license_number LIKE ? OR ip LIKE ? OR holder_name LIKE ? OR office LIKE ? OR city LIKE ? OR country LIKE ?)'
                )
                const pat = `%${search}%`
                args.push(pat, pat, pat, pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''

            const [summaryRes, listRes] = await Promise.all([
                db.execute({
                    sql: `SELECT
                            COUNT(*) as total,
                            SUM(CASE WHEN status = 'found' THEN 1 ELSE 0 END) as printed_count,
                            SUM(CASE WHEN status != 'found' THEN 1 ELSE 0 END) as not_printed_count,
                            COUNT(DISTINCT ip) as unique_ips
                          FROM search_logs ${whereSql}`,
                    args: [...args],
                }),
                db.execute({
                    sql: `SELECT id, license_number, status, holder_name, office, category, ip, country, city, region, source, created_at
                          FROM search_logs ${whereSql}
                          ORDER BY created_at DESC
                          LIMIT ?`,
                    args: [...args, limit],
                }),
            ])

            const sRow = summaryRes.rows[0]
            const totalMatching = Number(sRow?.total || 0)
            const printedCount = Number(sRow?.printed_count || 0)
            const notPrintedCount = Number(sRow?.not_printed_count || 0)
            const uniqueIps = Number(sRow?.unique_ips || 0)

            const rows = listRes.rows.map((r) => ({
                id: Number(r.id),
                created_at: Number(r.created_at || 0),
                license_number: String(r.license_number || ''),
                status: String(r.status || 'not_found'),
                holder_name: r.holder_name ? String(r.holder_name) : null,
                office: r.office ? String(r.office) : null,
                category: r.category ? String(r.category) : null,
                source: r.source ? String(r.source) : 'manual',
                ip: String(r.ip || ''),
                country: r.country ? String(r.country) : null,
                city: r.city ? String(r.city) : null,
                region: r.region ? String(r.region) : null,
            }))

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching,
                    returnedCount: rows.length,
                    summary: {
                        total: totalMatching,
                        printed: printedCount,
                        notPrinted: notPrintedCount,
                        uniqueIps,
                    },
                    rows,
                },
            })
        }

        if (dataset === 'notifications') {
            await ensureNotificationsTable()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'created_at', startMs, endMs)
            if (status !== 'all') {
                whereClauses.push('status = ?')
                args.push(status)
            }
            if (search) {
                whereClauses.push('(license_number LIKE ? OR email LIKE ? OR id LIKE ?)')
                const pat = `%${search}%`
                args.push(pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''
            const [summaryRes, listRes] = await Promise.all([
                db.execute({
                    sql: `SELECT
                            COUNT(*) as total,
                            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
                            SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_count,
                            SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count,
                            SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count
                          FROM license_notifications ${whereSql}`,
                    args: [...args],
                }),
                db.execute({
                    sql: `SELECT n.id, n.license_number, n.email, n.status, n.reason, n.unsubscribe_reason,
                                 n.retry_count, n.created_at, n.sent_at, n.cancelled_at,
                                 l.holder_name, l.office
                          FROM license_notifications n
                          LEFT JOIN licenses l ON l.license_number = n.license_number
                          ${whereSql.replace(/\b(created_at|status|license_number|email|id)\b/g, 'n.$1')}
                          ORDER BY n.created_at DESC
                          LIMIT ?`,
                    args: [...args, limit],
                }),
            ])

            const sRow = summaryRes.rows[0]
            const rows = listRes.rows.map((r) => ({
                id: String(r.id),
                created_at: Number(r.created_at || 0),
                license_number: String(r.license_number || ''),
                email: String(r.email || ''),
                status: String(r.status || 'pending'),
                sent_at: r.sent_at ? Number(r.sent_at) : null,
                cancelled_at: r.cancelled_at ? Number(r.cancelled_at) : null,
                holder_name: r.holder_name ? String(r.holder_name) : null,
                office: r.office ? String(r.office) : null,
                reason: r.reason ? String(r.reason) : null,
                unsubscribe_reason: r.unsubscribe_reason ? String(r.unsubscribe_reason) : null,
                retry_count: Number(r.retry_count || 0),
            }))

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: Number(sRow?.total || 0),
                    returnedCount: rows.length,
                    summary: {
                        total: Number(sRow?.total || 0),
                        pending: Number(sRow?.pending_count || 0),
                        sent: Number(sRow?.sent_count || 0),
                        cancelled: Number(sRow?.cancelled_count || 0),
                        failed: Number(sRow?.failed_count || 0),
                    },
                    rows,
                },
            })
        }

        if (dataset === 'push') {
            await ensurePushTable()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'created_at', startMs, endMs)
            if (status !== 'all') {
                whereClauses.push('status = ?')
                args.push(status)
            }
            if (search) {
                whereClauses.push('(license_number LIKE ? OR user_agent LIKE ? OR id LIKE ?)')
                const pat = `%${search}%`
                args.push(pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''
            const [summaryRes, listRes] = await Promise.all([
                db.execute({
                    sql: `SELECT
                            COUNT(*) as total,
                            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_count,
                            SUM(CASE WHEN status = 'unsubscribed' THEN 1 ELSE 0 END) as unsubscribed_count,
                            SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) as expired_count
                          FROM push_subscriptions ${whereSql}`,
                    args: [...args],
                }),
                db.execute({
                    sql: `SELECT id, license_number, user_agent, status, created_at, last_notified_at, last_status_code, last_error, expired_at
                          FROM push_subscriptions ${whereSql}
                          ORDER BY created_at DESC
                          LIMIT ?`,
                    args: [...args, limit],
                }),
            ])

            const sRow = summaryRes.rows[0]
            const rows = listRes.rows.map((r) => ({
                id: String(r.id),
                created_at: Number(r.created_at || 0),
                license_number: r.license_number ? String(r.license_number) : 'General',
                status: String(r.status || 'active'),
                user_agent: r.user_agent ? String(r.user_agent) : null,
                last_notified_at: r.last_notified_at ? Number(r.last_notified_at) : null,
                last_status_code: r.last_status_code != null ? Number(r.last_status_code) : null,
                last_error: r.last_error ? String(r.last_error) : null,
                expired_at: r.expired_at ? Number(r.expired_at) : null,
            }))

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: Number(sRow?.total || 0),
                    returnedCount: rows.length,
                    summary: {
                        total: Number(sRow?.total || 0),
                        active: Number(sRow?.active_count || 0),
                        unsubscribed: Number(sRow?.unsubscribed_count || 0),
                        expired: Number(sRow?.expired_count || 0),
                    },
                    rows,
                },
            })
        }

        if (dataset === 'feedback') {
            await ensureFeedbackTable()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'created_at', startMs, endMs)
            if (status !== 'all') {
                whereClauses.push('status = ?')
                args.push(status)
            }
            if (category !== 'all') {
                whereClauses.push('category = ?')
                args.push(category)
            }
            if (search) {
                whereClauses.push('(id LIKE ? OR name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ? OR license_number LIKE ?)')
                const pat = `%${search}%`
                args.push(pat, pat, pat, pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''
            const [summaryRes, listRes] = await Promise.all([
                db.execute({
                    sql: `SELECT
                            COUNT(*) as total,
                            SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_count,
                            SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_count,
                            SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved_count
                          FROM user_feedbacks ${whereSql}`,
                    args: [...args],
                }),
                db.execute({
                    sql: `SELECT id, name, email, license_number, category, subject, message, status, admin_notes, ip, created_at, updated_at
                          FROM user_feedbacks ${whereSql}
                          ORDER BY created_at DESC
                          LIMIT ?`,
                    args: [...args, limit],
                }),
            ])

            const sRow = summaryRes.rows[0]
            const rows = listRes.rows.map((r) => ({
                id: String(r.id),
                created_at: Number(r.created_at || 0),
                updated_at: Number(r.updated_at || 0),
                name: String(r.name || ''),
                email: String(r.email || ''),
                license_number: r.license_number ? String(r.license_number) : null,
                category: String(r.category || ''),
                subject: String(r.subject || ''),
                message: String(r.message || ''),
                admin_notes: r.admin_notes ? String(r.admin_notes) : null,
                status: String(r.status || 'new'),
                ip: r.ip ? String(r.ip) : null,
            }))

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: Number(sRow?.total || 0),
                    returnedCount: rows.length,
                    summary: {
                        total: Number(sRow?.total || 0),
                        new: Number(sRow?.new_count || 0),
                        inProgress: Number(sRow?.in_progress_count || 0),
                        resolved: Number(sRow?.resolved_count || 0),
                    },
                    rows,
                },
            })
        }

        if (dataset === 'testimonials') {
            await ensureTestimonialsTable()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'created_at', startMs, endMs)
            if (status !== 'all') {
                whereClauses.push('status = ?')
                args.push(status)
            }
            if (featured === 'true') {
                whereClauses.push('is_featured = 1')
            } else if (featured === 'false') {
                whereClauses.push('is_featured = 0')
            }
            if (search) {
                whereClauses.push('(name LIKE ? OR role LIKE ? OR message LIKE ? OR email LIKE ?)')
                const pat = `%${search}%`
                args.push(pat, pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''
            const [summaryRes, listRes] = await Promise.all([
                db.execute({
                    sql: `SELECT
                            COUNT(*) as total,
                            SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
                            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
                            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
                            AVG(rating) as avg_rating
                          FROM testimonials ${whereSql}`,
                    args: [...args],
                }),
                db.execute({
                    sql: `SELECT id, name, role, rating, message, email, license_number, status, is_featured, ip, created_at
                          FROM testimonials ${whereSql}
                          ORDER BY created_at DESC
                          LIMIT ?`,
                    args: [...args, limit],
                }),
            ])

            const sRow = summaryRes.rows[0]
            const rows = listRes.rows.map((r) => ({
                id: String(r.id),
                created_at: Number(r.created_at || 0),
                name: String(r.name || ''),
                role: r.role ? String(r.role) : null,
                rating: Number(r.rating || 5),
                message: String(r.message || ''),
                email: r.email ? String(r.email) : null,
                license_number: r.license_number ? String(r.license_number) : null,
                status: String(r.status || 'pending'),
                is_featured: Boolean(Number(r.is_featured || 0)),
                ip: r.ip ? String(r.ip) : null,
            }))

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: Number(sRow?.total || 0),
                    returnedCount: rows.length,
                    summary: {
                        total: Number(sRow?.total || 0),
                        approved: Number(sRow?.approved_count || 0),
                        pending: Number(sRow?.pending_count || 0),
                        rejected: Number(sRow?.rejected_count || 0),
                        avgRating: sRow?.avg_rating ? Number(Number(sRow.avg_rating).toFixed(1)) : 0,
                    },
                    rows,
                },
            })
        }

        if (dataset === 'developers') {
            await ensureDeveloperTables()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'd.created_at', startMs, endMs)
            if (status === 'active') {
                whereClauses.push('k.is_active = 1')
            } else if (status === 'suspended') {
                whereClauses.push('k.is_active = 0')
            }
            if (search) {
                whereClauses.push('(d.username LIKE ? OR d.name LIKE ? OR d.email LIKE ? OR k.name LIKE ? OR k.key_prefix LIKE ?)')
                const pat = `%${search}%`
                args.push(pat, pat, pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''
            const listRes = await db.execute({
                sql: `SELECT d.id as developer_id, d.username, d.name, d.email, d.created_at,
                             k.id as key_id, k.name as key_name, k.key_prefix, k.is_active,
                             k.rate_limit_per_minute, k.total_requests, k.last_used_at
                      FROM developers d
                      LEFT JOIN developer_api_keys k ON k.developer_id = d.id
                      ${whereSql}
                      ORDER BY d.created_at DESC
                      LIMIT ?`,
                args: [...args, limit],
            })

            const devIds = new Set<string>()
            let activeKeys = 0
            let totalQueries = 0
            let totalKeys = 0

            const rows = listRes.rows.map((r) => {
                const devId = String(r.developer_id)
                devIds.add(devId)
                const hasKey = Boolean(r.key_id)
                if (hasKey) {
                    totalKeys += 1
                    if (Number(r.is_active || 0) === 1) activeKeys += 1
                }
                const reqs = Number(r.total_requests || 0)
                totalQueries += reqs
                return {
                    developer_id: devId,
                    username: String(r.username || ''),
                    name: r.name ? String(r.name) : null,
                    email: r.email ? String(r.email) : null,
                    created_at: Number(r.created_at || 0),
                    key_id: r.key_id ? String(r.key_id) : null,
                    key_name: r.key_name ? String(r.key_name) : null,
                    key_prefix: r.key_prefix ? `${String(r.key_prefix)}...` : null,
                    key_status: hasKey ? (Number(r.is_active || 0) === 1 ? 'active' : 'suspended') : 'none',
                    rate_limit_per_minute: hasKey ? Number(r.rate_limit_per_minute || 60) : null,
                    total_requests: reqs,
                    last_used_at: r.last_used_at ? Number(r.last_used_at) : null,
                }
            })

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: rows.length,
                    returnedCount: rows.length,
                    summary: {
                        developers: devIds.size,
                        totalKeys,
                        activeKeys,
                        totalQueries,
                    },
                    rows,
                },
            })
        }

        if (dataset === 'users') {
            await ensureUserTables()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'u.created_at', startMs, endMs)
            if (status === 'active') {
                whereClauses.push('COALESCE(u.is_banned, 0) = 0')
            } else if (status === 'banned') {
                whereClauses.push('COALESCE(u.is_banned, 0) = 1')
            }
            if (search) {
                whereClauses.push('(u.email LIKE ? OR u.name LIKE ? OR u.id LIKE ?)')
                const pat = `%${search}%`
                args.push(pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''
            const [summaryRes, listRes] = await Promise.all([
                db.execute({
                    sql: `SELECT
                            COUNT(*) as total,
                            SUM(CASE WHEN COALESCE(u.is_banned, 0) = 0 THEN 1 ELSE 0 END) as active_count,
                            SUM(CASE WHEN COALESCE(u.is_banned, 0) = 1 THEN 1 ELSE 0 END) as banned_count
                          FROM users u ${whereSql}`,
                    args: [...args],
                }),
                db.execute({
                    sql: `SELECT u.id, u.email, u.name, u.password_hash, u.created_at, u.last_login_at,
                                 COALESCE(u.is_banned, 0) as is_banned,
                                 (SELECT COUNT(*) FROM user_saved_licenses s WHERE s.user_id = u.id) as saved_licenses_count,
                                 (SELECT COUNT(*) FROM user_feedbacks f WHERE LOWER(f.email) = LOWER(u.email)) as feedbacks_count
                          FROM users u ${whereSql}
                          ORDER BY u.created_at DESC
                          LIMIT ?`,
                    args: [...args, limit],
                }),
            ])

            const sRow = summaryRes.rows[0]
            const rows = listRes.rows.map((r) => ({
                id: String(r.id),
                email: String(r.email || ''),
                name: r.name ? String(r.name) : null,
                auth_method: r.password_hash ? 'Password + OTP' : 'OTP Only',
                saved_licenses_count: Number(r.saved_licenses_count || 0),
                feedbacks_count: Number(r.feedbacks_count || 0),
                status: Number(r.is_banned || 0) === 1 ? 'banned' : 'active',
                created_at: Number(r.created_at || 0),
                last_login_at: r.last_login_at ? Number(r.last_login_at) : null,
            }))

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: Number(sRow?.total || 0),
                    returnedCount: rows.length,
                    summary: {
                        total: Number(sRow?.total || 0),
                        active: Number(sRow?.active_count || 0),
                        banned: Number(sRow?.banned_count || 0),
                    },
                    rows,
                },
            })
        }

        if (dataset === 'ocr') {
            await ensureOcrLogsTable()
            const whereClauses: string[] = []
            const args: (string | number)[] = []

            appendDateClauses(whereClauses, args, 'created_at', startMs, endMs)
            if (status !== 'all') {
                whereClauses.push('status = ?')
                args.push(status)
            }
            if (search) {
                whereClauses.push('(license_number LIKE ? OR ip LIKE ? OR model_used LIKE ? OR detected_source LIKE ?)')
                const pat = `%${search}%`
                args.push(pat, pat, pat, pat)
            }

            const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''
            const [summaryRes, listRes] = await Promise.all([
                db.execute({
                    sql: `SELECT
                            COUNT(*) as total,
                            SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as success_count,
                            SUM(CASE WHEN status = 'not_found' THEN 1 ELSE 0 END) as not_found_count,
                            SUM(CASE WHEN status IN ('error', 'timeout') THEN 1 ELSE 0 END) as error_count,
                            AVG(latency_ms) as avg_latency
                          FROM ocr_logs ${whereSql}`,
                    args: [...args],
                }),
                db.execute({
                    sql: `SELECT id, license_number, status, latency_ms, confidence, detected_source, model_used, ip, error_message, created_at
                          FROM ocr_logs ${whereSql}
                          ORDER BY created_at DESC
                          LIMIT ?`,
                    args: [...args, limit],
                }),
            ])

            const sRow = summaryRes.rows[0]
            const rows = listRes.rows.map((r) => ({
                id: Number(r.id),
                created_at: Number(r.created_at || 0),
                license_number: r.license_number ? String(r.license_number) : null,
                status: String(r.status || 'error'),
                confidence: r.confidence ? String(r.confidence) : null,
                latency_ms: Number(r.latency_ms || 0),
                model_used: r.model_used ? String(r.model_used) : null,
                detected_source: r.detected_source ? String(r.detected_source) : null,
                ip: r.ip ? String(r.ip) : null,
                error_message: r.error_message ? String(r.error_message) : null,
            }))

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: Number(sRow?.total || 0),
                    returnedCount: rows.length,
                    summary: {
                        total: Number(sRow?.total || 0),
                        success: Number(sRow?.success_count || 0),
                        notFound: Number(sRow?.not_found_count || 0),
                        errors: Number(sRow?.error_count || 0),
                        avgLatencyMs: Math.round(Number(sRow?.avg_latency || 0)),
                    },
                    rows,
                },
            })
        }

        if (dataset === 'updates') {
            const { updates } = await getAdminUpdatesList()
            const filtered = updates.filter((u) => {
                if (startMs !== null && u.timestamp < startMs) return false
                if (endMs !== null && u.timestamp >= endMs) return false
                if (status !== 'all' && u.status !== status) return false
                if (search) {
                    const q = search.toLowerCase()
                    const hay = `${u.dateStr} ${u.status} ${u.trigger || ''}`.toLowerCase()
                    if (!hay.includes(q)) return false
                }
                return true
            })

            const sliced = filtered.slice(0, limit)
            const totalSaved = filtered.reduce((acc, u) => acc + (u.saved || 0), 0)
            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: filtered.length,
                    returnedCount: sliced.length,
                    summary: {
                        totalUpdates: filtered.length,
                        visibleUpdates: filtered.filter((u) => !u.hidden).length,
                        totalSavedRecords: totalSaved,
                    },
                    rows: sliced.map((u) => ({
                        dateStr: u.dateStr,
                        timestamp: u.timestamp,
                        status: u.status,
                        saved: u.saved || 0,
                        newPdfsCount: u.newPdfsCount || 0,
                        totalPdfsCount: u.totalPdfsCount ?? null,
                        durationSeconds: u.durationSeconds || 0,
                        trigger: u.trigger || 'scheduled',
                        hidden: Boolean(u.hidden),
                    })),
                },
            })
        }

        if (dataset === 'analytics') {
            const stats = await getSearchStats({
                startDate: startDate || undefined,
                endDate: endDate || undefined,
            })
            const trend = stats.dailyTrend || []
            const totalPeriod = trend.reduce((acc, d) => acc + d.total, 0)
            const foundPeriod = trend.reduce((acc, d) => acc + d.found, 0)
            const notFoundPeriod = Math.max(0, totalPeriod - foundPeriod)

            return NextResponse.json({
                status: 'success',
                data: {
                    dataset,
                    totalMatching: trend.length,
                    returnedCount: trend.length,
                    summary: {
                        allTimeTotal: stats.total,
                        allTimePrinted: stats.found,
                        allTimeNotPrinted: Math.max(0, stats.total - stats.found),
                        periodTotal: totalPeriod,
                        periodPrinted: foundPeriod,
                        periodNotPrinted: notFoundPeriod,
                        today: stats.today,
                    },
                    rows: trend.map((d) => ({
                        date: d.date,
                        label: d.label,
                        total: d.total,
                        found: d.found,
                        notFound: d.notFound,
                        rate: d.total > 0 ? Math.round((d.found / d.total) * 100) : 0,
                    })),
                    extras: {
                        topOffices: stats.topOffices,
                        topLocations: stats.topLocations,
                        topLicenses: stats.topLicenses,
                    },
                },
            })
        }

        return NextResponse.json(
            { status: 'error', error: `Unsupported dataset: ${dataset}` },
            { status: 400 }
        )
    } catch (err: unknown) {
        console.error('[API admin/export GET] Error:', err)
        return NextResponse.json(
            {
                status: 'error',
                error: err instanceof Error ? err.message : 'Failed to generate export dataset.',
            },
            { status: 500 }
        )
    }
}
