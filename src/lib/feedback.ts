// src/lib/feedback.ts
import { getTurso } from './turso'
import { getNepalMidnightTimestamp } from './cronHelper'
import crypto from 'crypto'

export interface FeedbackCategoryItem {
    id: string
    label: string
    labelNe: string
    isProblem: boolean
}

export const FEEDBACK_CATEGORIES: FeedbackCategoryItem[] = [
    { id: 'license_not_found', label: 'Problem: License Not Found / Query Issue', labelNe: 'समस्या: लाइसेन्स फेला परेन / खोजी समस्या', isProblem: true },
    { id: 'notification_issue', label: 'Problem: Email Notification Not Received', labelNe: 'समस्या: इमेल अलर्ट नआएको', isProblem: true },
    { id: 'incorrect_data', label: 'Problem: Incorrect or Outdated Details', labelNe: 'समस्या: विवरण फरक वा गलत देखिएको', isProblem: true },
    { id: 'dotm_collection', label: 'Inquiry: DoTM Card Collection Query', labelNe: 'सोधपुछ: लाइसेन्स कार्ड संकलन सम्बन्धी', isProblem: false },
    { id: 'suggestion', label: 'Suggestion: Website Improvement', labelNe: 'सुझाव: वेबसाइट तथा सेवा सुधारका लागि', isProblem: false },
    { id: 'other', label: 'Other: General Problem or Inquiry', labelNe: 'अन्य: सामान्य समस्या वा प्रश्न', isProblem: true },
]

export type FeedbackCategory = string

export type FeedbackStatus = 'new' | 'in_progress' | 'resolved'

export type FeedbackReplySender = 'user' | 'admin'

export interface FeedbackReplyItem {
    id: string
    feedback_id: string
    sender: FeedbackReplySender
    message: string
    created_at: number
}

export interface FeedbackItem {
    id: string
    name: string
    email: string
    license_number?: string | null
    category: string
    subject: string
    message: string
    status: FeedbackStatus
    admin_notes?: string | null
    ip?: string | null
    created_at: number
    updated_at: number
    previous_count?: number
    replies?: FeedbackReplyItem[]
    reply_count?: number
    last_reply_sender?: FeedbackReplySender | null
    last_reply_at?: number | null
}

export interface FeedbackStats {
    total: number
    newCount: number
    inProgressCount: number
    resolvedCount: number
    problemCount: number
    suggestionCount: number
    todayCount: number
}

export interface FeedbackLogsResult {
    logs: FeedbackItem[]
    total: number
    page: number
    limit: number
    totalPages: number
}

let tableChecked = false

export async function ensureFeedbackTable(): Promise<void> {
    if (tableChecked) return
    const db = getTurso()

    await db.batch(
        [
            `CREATE TABLE IF NOT EXISTS user_feedbacks (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                license_number TEXT,
                category TEXT NOT NULL,
                subject TEXT NOT NULL,
                message TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'new',
                admin_notes TEXT,
                ip TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            )`,
            `CREATE INDEX IF NOT EXISTS idx_user_feedbacks_created_at ON user_feedbacks(created_at DESC)`,
            `CREATE INDEX IF NOT EXISTS idx_user_feedbacks_status ON user_feedbacks(status)`,
            `CREATE INDEX IF NOT EXISTS idx_user_feedbacks_email ON user_feedbacks(email)`,
            `CREATE INDEX IF NOT EXISTS idx_user_feedbacks_category ON user_feedbacks(category)`,
            `CREATE TABLE IF NOT EXISTS feedback_replies (
                id TEXT PRIMARY KEY,
                feedback_id TEXT NOT NULL,
                sender TEXT NOT NULL CHECK(sender IN ('user', 'admin')),
                message TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                FOREIGN KEY (feedback_id) REFERENCES user_feedbacks(id) ON DELETE CASCADE
            )`,
            `CREATE INDEX IF NOT EXISTS idx_feedback_replies_feedback_id ON feedback_replies(feedback_id, created_at ASC)`,
        ],
        'write'
    )
    tableChecked = true
}

export async function createFeedback(params: {
    name: string
    email: string
    licenseNumber?: string
    category: string
    subject?: string
    message: string
    ip?: string
}): Promise<{ status: 'success'; id: string; message: string }> {
    await ensureFeedbackTable()
    const db = getTurso()

    const cleanName = params.name.trim().slice(0, 100)
    const cleanEmail = params.email.trim().toLowerCase().slice(0, 120)
    const cleanLicense = params.licenseNumber ? params.licenseNumber.trim().toUpperCase().slice(0, 40) : null
    const cleanCategory = params.category.trim().slice(0, 60)
    const categoryObj = FEEDBACK_CATEGORIES.find((c) => c.id === cleanCategory)
    const cleanSubject = (params.subject || categoryObj?.label || cleanCategory).trim().slice(0, 150)
    const cleanMessage = params.message.trim().slice(0, 2000)
    const cleanIp = params.ip ? params.ip.slice(0, 50) : null

    const id = `fb_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
    const now = Date.now()

    await db.execute({
        sql: `INSERT INTO user_feedbacks (
            id, name, email, license_number, category, subject, message, status, admin_notes, ip, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'new', NULL, ?, ?, ?)`,
        args: [
            id,
            cleanName,
            cleanEmail,
            cleanLicense,
            cleanCategory,
            cleanSubject,
            cleanMessage,
            cleanIp,
            now,
            now,
        ],
    })

    return {
        status: 'success',
        id,
        message: 'Feedback received successfully.',
    }
}

export async function getFeedbackStats(): Promise<FeedbackStats> {
    await ensureFeedbackTable()
    const db = getTurso()

    const res = await db.execute(`
        SELECT status, category, COUNT(*) as count
        FROM user_feedbacks
        GROUP BY status, category
    `)

    let total = 0
    let newCount = 0
    let inProgressCount = 0
    let resolvedCount = 0
    let problemCount = 0
    let suggestionCount = 0

    const problemIds = new Set(FEEDBACK_CATEGORIES.filter((c) => c.isProblem).map((c) => c.id))

    for (const row of res.rows || []) {
        const status = String(row.status)
        const category = String(row.category)
        const count = Number(row.count) || 0

        total += count
        if (status === 'new') newCount += count
        else if (status === 'in_progress') inProgressCount += count
        else if (status === 'resolved') resolvedCount += count

        if (problemIds.has(category as FeedbackCategory) || category.startsWith('problem')) {
            problemCount += count
        } else if (category === 'suggestion') {
            suggestionCount += count
        }
    }

    const todayTimestamp = getNepalMidnightTimestamp()

    const todayRes = await db.execute({
        sql: 'SELECT COUNT(*) as count FROM user_feedbacks WHERE created_at >= ?',
        args: [todayTimestamp],
    })
    const todayCount = Number(todayRes.rows?.[0]?.count) || 0

    return {
        total,
        newCount,
        inProgressCount,
        resolvedCount,
        problemCount,
        suggestionCount,
        todayCount,
    }
}

export async function getFeedbackLogs(params?: {
    page?: number
    limit?: number
    search?: string
    status?: string
    category?: string
}): Promise<FeedbackLogsResult> {
    await ensureFeedbackTable()
    const db = getTurso()

    const page = Math.max(1, params?.page || 1)
    const limit = Math.min(100, Math.max(10, params?.limit || 50))
    const offset = (page - 1) * limit
    const search = params?.search?.trim() || ''
    const status = params?.status || 'all'
    const category = params?.category || 'all'

    const whereClauses: string[] = []
    const args: (string | number)[] = []

    if (status && status !== 'all') {
        whereClauses.push('status = ?')
        args.push(status)
    }

    if (category && category !== 'all') {
        whereClauses.push('category = ?')
        args.push(category)
    }

    if (search) {
        const term = `%${search.toLowerCase()}%`
        whereClauses.push('(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(license_number) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(message) LIKE ?)')
        args.push(term, term, term, term, term)
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''

    // Count
    const countSql = `SELECT COUNT(*) as total FROM user_feedbacks ${whereSql}`
    const countRes = await db.execute({ sql: countSql, args })
    const total = Number(countRes.rows?.[0]?.total || 0)

    // Data
    const dataSql = `
        SELECT id, name, email, license_number, category, subject, message, status, admin_notes, ip, created_at, updated_at
        FROM user_feedbacks
        ${whereSql}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
    `
    const dataRes = await db.execute({ sql: dataSql, args: [...args, limit, offset] })

    const logs: FeedbackItem[] = (dataRes.rows || []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        license_number: row.license_number ? String(row.license_number) : null,
        category: String(row.category),
        subject: String(row.subject),
        message: String(row.message),
        status: (String(row.status) as FeedbackStatus) || 'new',
        admin_notes: row.admin_notes ? String(row.admin_notes) : null,
        ip: row.ip ? String(row.ip) : null,
        created_at: Number(row.created_at),
        updated_at: Number(row.updated_at),
        previous_count: 0,
    }))

    if (logs.length > 0) {
        try {
            const idPlaceholders = logs.map(() => '?').join(', ')
            const prevRes = await db.execute({
                sql: `SELECT a.id, COUNT(b.id) as previous_count
                      FROM user_feedbacks a
                      JOIN user_feedbacks b
                        ON LOWER(b.email) = LOWER(a.email)
                       AND b.id != a.id
                       AND b.created_at <= a.created_at
                      WHERE a.id IN (${idPlaceholders})
                      GROUP BY a.id`,
                args: logs.map((l) => l.id),
            })
            const prevMap = new Map<string, number>()
            for (const row of prevRes.rows || []) {
                prevMap.set(String(row.id), Number(row.previous_count) || 0)
            }
            for (const log of logs) {
                log.previous_count = prevMap.get(log.id) ?? 0
            }
        } catch {
            // Non-critical enrichment; ignore if query fails
        }

        try {
            const idPlaceholders = logs.map(() => '?').join(', ')
            const replyRes = await db.execute({
                sql: `SELECT feedback_id, sender, created_at
                      FROM feedback_replies
                      WHERE feedback_id IN (${idPlaceholders})
                      ORDER BY created_at ASC`,
                args: logs.map((l) => l.id),
            })
            const summaryMap = new Map<string, { count: number; lastSender: FeedbackReplySender; lastAt: number }>()
            for (const row of replyRes.rows || []) {
                const fid = String(row.feedback_id)
                const sender = String(row.sender) === 'admin' ? 'admin' : 'user'
                const createdAt = Number(row.created_at) || 0
                const prev = summaryMap.get(fid)
                if (!prev) {
                    summaryMap.set(fid, { count: 1, lastSender: sender, lastAt: createdAt })
                } else {
                    prev.count += 1
                    if (createdAt >= prev.lastAt) {
                        prev.lastSender = sender
                        prev.lastAt = createdAt
                    }
                }
            }
            for (const log of logs) {
                const summary = summaryMap.get(log.id)
                log.reply_count = summary?.count ?? 0
                log.last_reply_sender = summary?.lastSender ?? null
                log.last_reply_at = summary?.lastAt ?? null
            }
        } catch {
            // Non-critical enrichment; ignore if query fails
        }
    }

    return {
        logs,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
    }
}

export async function getFeedbackById(id: string): Promise<FeedbackItem | null> {
    await ensureFeedbackTable()
    const db = getTurso()

    const cleanId = id.trim().replace(/^#/, '')
    if (!cleanId) return null

    const res = await db.execute({
        sql: `SELECT id, name, email, license_number, category, subject, message, status, admin_notes, ip, created_at, updated_at
              FROM user_feedbacks
              WHERE id = ?
              LIMIT 1`,
        args: [cleanId],
    })

    if (!res.rows || res.rows.length === 0) return null
    const row = res.rows[0]

    return {
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        license_number: row.license_number ? String(row.license_number) : null,
        category: String(row.category),
        subject: String(row.subject),
        message: String(row.message),
        status: (String(row.status) as FeedbackStatus) || 'new',
        admin_notes: row.admin_notes ? String(row.admin_notes) : null,
        ip: row.ip ? String(row.ip) : null,
        created_at: Number(row.created_at),
        updated_at: Number(row.updated_at),
    }
}

export async function getFeedbackByEmail(email: string): Promise<FeedbackItem[]> {
    await ensureFeedbackTable()
    const db = getTurso()

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) return []

    const res = await db.execute({
        sql: `SELECT id, name, email, license_number, category, subject, message, status, admin_notes, ip, created_at, updated_at
              FROM user_feedbacks
              WHERE LOWER(email) = LOWER(?)
              ORDER BY created_at DESC
              LIMIT 50`,
        args: [cleanEmail],
    })

    return (res.rows || []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        license_number: row.license_number ? String(row.license_number) : null,
        category: String(row.category),
        subject: String(row.subject),
        message: String(row.message),
        status: (String(row.status) as FeedbackStatus) || 'new',
        admin_notes: row.admin_notes ? String(row.admin_notes) : null,
        ip: row.ip ? String(row.ip) : null,
        created_at: Number(row.created_at),
        updated_at: Number(row.updated_at),
    }))
}

export async function getUserFeedbackHistory(params: {
    email?: string | null
    licenseNumber?: string | null
    excludeId?: string | null
    limit?: number
}): Promise<FeedbackItem[]> {
    await ensureFeedbackTable()
    const db = getTurso()

    const cleanEmail = params.email?.trim().toLowerCase() || ''
    const cleanLicense = params.licenseNumber?.trim().toUpperCase() || ''
    const excludeId = params.excludeId?.trim().replace(/^#/, '') || ''
    const limit = Math.min(50, Math.max(1, params.limit || 25))

    const matchClauses: string[] = []
    const args: (string | number)[] = []

    if (cleanEmail) {
        matchClauses.push('LOWER(email) = ?')
        args.push(cleanEmail)
    }

    if (cleanLicense && cleanLicense.length >= 5) {
        matchClauses.push('(license_number IS NOT NULL AND UPPER(TRIM(license_number)) = ?)')
        args.push(cleanLicense)
    }

    if (matchClauses.length === 0) return []

    const whereParts: string[] = [`(${matchClauses.join(' OR ')})`]
    if (excludeId) {
        whereParts.push('id != ?')
        args.push(excludeId)
    }

    const res = await db.execute({
        sql: `SELECT id, name, email, license_number, category, subject, message, status, admin_notes, ip, created_at, updated_at
              FROM user_feedbacks
              WHERE ${whereParts.join(' AND ')}
              ORDER BY created_at DESC
              LIMIT ?`,
        args: [...args, limit],
    })

    return (res.rows || []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        license_number: row.license_number ? String(row.license_number) : null,
        category: String(row.category),
        subject: String(row.subject),
        message: String(row.message),
        status: (String(row.status) as FeedbackStatus) || 'new',
        admin_notes: row.admin_notes ? String(row.admin_notes) : null,
        ip: row.ip ? String(row.ip) : null,
        created_at: Number(row.created_at),
        updated_at: Number(row.updated_at),
    }))
}

export async function updateFeedbackStatus(
    id: string,
    status: FeedbackStatus,
    adminNotes?: string | null
): Promise<boolean> {
    await ensureFeedbackTable()
    const db = getTurso()

    const now = Date.now()
    const res = await db.execute({
        sql: `UPDATE user_feedbacks 
              SET status = ?, admin_notes = CASE WHEN ? IS NOT NULL THEN ? ELSE admin_notes END, updated_at = ? 
              WHERE id = ?`,
        args: [status, adminNotes !== undefined ? adminNotes : null, adminNotes !== undefined ? adminNotes : null, now, id],
    })

    return res.rowsAffected > 0
}

export async function deleteFeedback(id: string): Promise<boolean> {
    await ensureFeedbackTable()
    const db = getTurso()

    await db.execute({
        sql: `DELETE FROM feedback_replies WHERE feedback_id = ?`,
        args: [id],
    })

    const res = await db.execute({
        sql: `DELETE FROM user_feedbacks WHERE id = ?`,
        args: [id],
    })

    return res.rowsAffected > 0
}

function getFeedbackReplySecret(): string {
    return (
        process.env.FEEDBACK_REPLY_SECRET ||
        process.env.CRON_SECRET ||
        process.env.ADMIN_PASSWORD ||
        process.env.MAINTENANCE_PASSWORD ||
        process.env.TURSO_AUTH_TOKEN ||
        ''
    )
}

export function createFeedbackReplyToken(ticketId: string, email: string): string {
    const secret = getFeedbackReplySecret()
    if (!secret) return ''
    const payload = `${ticketId.trim()}:${email.trim().toLowerCase()}`
    return crypto.createHmac('sha256', secret).update(payload).digest('base64url')
}

export function verifyFeedbackReplyToken(ticketId: string, email: string, token: string): boolean {
    const cleanToken = token.trim()
    if (!cleanToken) return false
    const expected = createFeedbackReplyToken(ticketId, email)
    if (!expected) return false
    const a = Buffer.from(cleanToken)
    const b = Buffer.from(expected)
    if (a.length !== b.length) return false
    return crypto.timingSafeEqual(a, b)
}

export async function getFeedbackRepliesByIds(
    feedbackIds: string[]
): Promise<Map<string, FeedbackReplyItem[]>> {
    await ensureFeedbackTable()
    const map = new Map<string, FeedbackReplyItem[]>()
    const cleanIds = Array.from(new Set(feedbackIds.map((id) => id.trim()).filter(Boolean)))
    if (cleanIds.length === 0) return map

    const db = getTurso()
    const placeholders = cleanIds.map(() => '?').join(', ')
    const res = await db.execute({
        sql: `SELECT id, feedback_id, sender, message, created_at
              FROM feedback_replies
              WHERE feedback_id IN (${placeholders})
              ORDER BY created_at ASC`,
        args: cleanIds,
    })

    for (const row of res.rows || []) {
        const fid = String(row.feedback_id)
        const item: FeedbackReplyItem = {
            id: String(row.id),
            feedback_id: fid,
            sender: String(row.sender) === 'admin' ? 'admin' : 'user',
            message: String(row.message),
            created_at: Number(row.created_at),
        }
        const list = map.get(fid)
        if (list) list.push(item)
        else map.set(fid, [item])
    }

    return map
}

export async function getFeedbackReplies(feedbackId: string): Promise<FeedbackReplyItem[]> {
    const cleanId = feedbackId.trim().replace(/^#/, '')
    if (!cleanId) return []
    const map = await getFeedbackRepliesByIds([cleanId])
    return map.get(cleanId) || []
}

export async function addFeedbackReply(params: {
    feedbackId: string
    sender: FeedbackReplySender
    message: string
    createdAt?: number
}): Promise<FeedbackReplyItem> {
    await ensureFeedbackTable()
    const db = getTurso()

    const cleanFeedbackId = params.feedbackId.trim().replace(/^#/, '')
    const cleanMessage = params.message.trim().slice(0, 2000)
    const id = `fbr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
    const createdAt = params.createdAt ?? Date.now()

    await db.execute({
        sql: `INSERT INTO feedback_replies (id, feedback_id, sender, message, created_at)
              VALUES (?, ?, ?, ?, ?)`,
        args: [id, cleanFeedbackId, params.sender, cleanMessage, createdAt],
    })

    if (params.sender === 'admin') {
        await db.execute({
            sql: `UPDATE user_feedbacks SET admin_notes = ?, updated_at = ? WHERE id = ?`,
            args: [cleanMessage, createdAt, cleanFeedbackId],
        })
    } else {
        await db.execute({
            sql: `UPDATE user_feedbacks SET updated_at = ? WHERE id = ?`,
            args: [createdAt, cleanFeedbackId],
        })
    }

    return {
        id,
        feedback_id: cleanFeedbackId,
        sender: params.sender,
        message: cleanMessage,
        created_at: createdAt,
    }
}

export async function deleteFeedbackRepliesByIds(feedbackIds: string[]): Promise<void> {
    await ensureFeedbackTable()
    const cleanIds = Array.from(new Set(feedbackIds.map((id) => id.trim()).filter(Boolean)))
    if (cleanIds.length === 0) return
    const db = getTurso()
    const placeholders = cleanIds.map(() => '?').join(', ')
    await db.execute({
        sql: `DELETE FROM feedback_replies WHERE feedback_id IN (${placeholders})`,
        args: cleanIds,
    })
}
