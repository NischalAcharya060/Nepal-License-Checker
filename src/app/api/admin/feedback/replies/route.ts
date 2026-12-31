// src/app/api/admin/feedback/replies/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
    ADMIN_COOKIE,
    getAdminSecret,
    verifyAdminSessionToken,
} from '@/lib/adminAuth'
import { getFeedbackReplies } from '@/lib/feedback'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function checkAuth(request: NextRequest): Promise<boolean> {
    const secret = getAdminSecret()
    if (!secret) return false
    const token = request.cookies.get(ADMIN_COOKIE)?.value
    return verifyAdminSessionToken(token, secret)
}

export async function GET(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json(
            { status: 'error', error: 'Unauthorized' },
            { status: 401 }
        )
    }

    const feedbackId =
        request.nextUrl.searchParams.get('feedbackId') ||
        request.nextUrl.searchParams.get('id') ||
        ''

    if (!feedbackId.trim()) {
        return NextResponse.json(
            { status: 'error', error: 'Feedback ID is required.' },
            { status: 400 }
        )
    }

    try {
        const replies = await getFeedbackReplies(feedbackId)
        return NextResponse.json({
            status: 'success',
            data: {
                feedbackId: feedbackId.trim(),
                replies,
            },
        })
    } catch (err: unknown) {
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error.message || 'Failed to load replies.' },
            { status: 500 }
        )
    }
}
