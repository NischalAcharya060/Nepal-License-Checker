// src/app/api/admin/feedback/history/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
    ADMIN_COOKIE,
    getAdminSecret,
    verifyAdminSessionToken,
} from '@/lib/adminAuth'
import { getUserFeedbackHistory } from '@/lib/feedback'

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

    const { searchParams } = request.nextUrl
    const email = searchParams.get('email') || ''
    const licenseNumber = searchParams.get('licenseNumber') || searchParams.get('license') || ''
    const excludeId = searchParams.get('excludeId') || searchParams.get('ticketId') || ''

    if (!email.trim() && !licenseNumber.trim()) {
        return NextResponse.json(
            { status: 'error', error: 'Email or license number is required.' },
            { status: 400 }
        )
    }

    try {
        const logs = await getUserFeedbackHistory({
            email,
            licenseNumber,
            excludeId,
        })

        return NextResponse.json({
            status: 'success',
            data: {
                email,
                licenseNumber,
                excludeId,
                total: logs.length,
                logs,
            },
        })
    } catch (err: unknown) {
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error.message || 'Failed to fetch user feedback history' },
            { status: 500 }
        )
    }
}
