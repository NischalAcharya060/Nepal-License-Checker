import { NextRequest, NextResponse } from 'next/server'
import { getAdminSecret, verifyAdminPasswordConstantTime } from '@/lib/adminAuth'
import { RateLimiter } from '@/lib/rateLimit'

// Brute-force guard for destructive confirmation passwords: 10 failed attempts per IP per 15 min
const destructivePasswordLimiter = new RateLimiter(10, 15 * 60 * 1000)

function extractClientIp(request: NextRequest): string {
    return (
        request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
        request.headers.get('x-real-ip') ||
        'anonymous'
    )
}

export function extractAdminPasswordFromRequest(
    request: NextRequest,
    bodyPassword?: unknown
): string {
    if (typeof bodyPassword === 'string' && bodyPassword.length > 0) {
        return bodyPassword
    }

    const b64Header = request.headers.get('x-admin-password-b64')
    if (b64Header) {
        try {
            return Buffer.from(b64Header, 'base64').toString('utf8')
        } catch {
            // Fall through to plain header
        }
    }

    return request.headers.get('x-admin-password') || ''
}

/**
 * Verifies the administrator password for high-impact destructive operations
 * (Delete All, Clear All, bulk status purges). Returns a NextResponse error if invalid,
 * or `null` when verification succeeds.
 */
export async function requireDestructiveAdminPassword(
    request: NextRequest,
    bodyPassword?: unknown
): Promise<NextResponse | null> {
    const secret = getAdminSecret()
    if (!secret) {
        return NextResponse.json(
            {
                status: 'error',
                code: 'ADMIN_NOT_CONFIGURED',
                error: 'Admin password is not configured on the server.',
            },
            { status: 503 }
        )
    }

    const ip = extractClientIp(request)
    const limitStatus = destructivePasswordLimiter.checkLimit(ip)
    if (!limitStatus.allowed) {
        return NextResponse.json(
            {
                status: 'error',
                code: 'RATE_LIMITED',
                error: `Too many incorrect password attempts. Try again in ${Math.ceil(limitStatus.retryAfter / 60)} minute(s).`,
            },
            {
                status: 429,
                headers: { 'Retry-After': String(limitStatus.retryAfter) },
            }
        )
    }

    const password = extractAdminPasswordFromRequest(request, bodyPassword)
    if (!password) {
        return NextResponse.json(
            {
                status: 'error',
                code: 'PASSWORD_REQUIRED',
                error: 'Administrator password is required to confirm this permanent deletion.',
            },
            { status: 403 }
        )
    }

    const valid = await verifyAdminPasswordConstantTime(password, secret)
    if (!valid) {
        return NextResponse.json(
            {
                status: 'error',
                code: 'INVALID_ADMIN_PASSWORD',
                error: 'Incorrect administrator password. Deletion aborted.',
            },
            { status: 403 }
        )
    }

    // Clear rate limit counter after valid confirmation
    destructivePasswordLimiter.clear(ip)
    return null
}
