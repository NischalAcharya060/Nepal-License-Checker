// src/app/api/admin/feedback/ai-reply/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
    ADMIN_COOKIE,
    getAdminSecret,
    verifyAdminSessionToken,
} from '@/lib/adminAuth'
import { getFeedbackById, getUserFeedbackHistory } from '@/lib/feedback'
import {
    AiReplyLanguage,
    AiReplyTone,
    generateSupportReply,
} from '@/lib/geminiReply'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function checkAuth(request: NextRequest): Promise<boolean> {
    const secret = getAdminSecret()
    if (!secret) return false
    const token = request.cookies.get(ADMIN_COOKIE)?.value
    return verifyAdminSessionToken(token, secret)
}

export async function POST(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json(
            { status: 'error', error: 'Unauthorized' },
            { status: 401 }
        )
    }

    try {
        const body = await request.json()
        const id = typeof body?.id === 'string' ? body.id.trim() : ''
        if (!id) {
            return NextResponse.json(
                { status: 'error', error: 'Feedback ID is required.' },
                { status: 400 }
            )
        }

        const language: AiReplyLanguage =
            body?.language === 'en' || body?.language === 'ne' || body?.language === 'both'
                ? body.language
                : 'both'

        const tone: AiReplyTone =
            body?.tone === 'concise' || body?.tone === 'formal' || body?.tone === 'helpful'
                ? body.tone
                : 'helpful'

        const hint =
            typeof body?.hint === 'string' ? body.hint.trim().slice(0, 300) : null

        const item = await getFeedbackById(id)
        if (!item) {
            return NextResponse.json(
                { status: 'error', error: 'Feedback record not found.' },
                { status: 404 }
            )
        }

        const previous = await getUserFeedbackHistory({
            email: item.email,
            licenseNumber: item.license_number,
            excludeId: item.id,
            limit: 5,
        }).catch(() => [])

        let dbCheckResult = null
        if (body?.dbCheckResult && typeof body.dbCheckResult === 'object') {
            const raw = body.dbCheckResult
            dbCheckResult = {
                found: Boolean(raw.found),
                holderName: typeof raw.holderName === 'string' ? raw.holderName : null,
                office: typeof raw.office === 'string' ? raw.office : null,
                category: typeof raw.category === 'string' ? raw.category : null,
                licenseNumber: typeof raw.licenseNumber === 'string' ? raw.licenseNumber : null,
                error: typeof raw.error === 'string' ? raw.error : null,
            }
        }

        const result = await generateSupportReply({
            ticketId: item.id,
            name: item.name,
            category: item.category,
            subject: item.subject,
            message: item.message,
            licenseNumber: item.license_number,
            currentStatus: item.status,
            language,
            tone,
            hint,
            dbCheckResult,
            previousQueries: previous.map((p) => ({
                id: p.id,
                subject: p.subject,
                message: p.message,
                status: p.status,
                adminNotes: p.admin_notes,
                createdAt: p.created_at,
            })),
        })

        if (!result.success) {
            const statusCode =
                result.error === 'GEMINI_API_KEY_MISSING'
                    ? 503
                    : result.error === 'TIMEOUT'
                    ? 504
                    : 500
            return NextResponse.json(
                {
                    status: 'error',
                    code: result.error,
                    error: result.message || 'Failed to generate AI reply.',
                },
                { status: statusCode }
            )
        }

        return NextResponse.json({
            status: 'success',
            data: {
                reply: result.reply,
                suggestedStatus: result.suggestedStatus,
                summary: result.summary,
                modelUsed: result.modelUsed,
                latencyMs: result.latencyMs,
            },
        })
    } catch (err: unknown) {
        console.error('[Admin Feedback AI Reply] Error:', err)
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error?.message || 'Internal server error' },
            { status: 500 }
        )
    }
}
