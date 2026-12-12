import { NextRequest, NextResponse } from 'next/server'
import {
    hasMaintenanceBypassAuth,
    isMaintenanceEnabled,
} from '@/lib/maintenanceAuth'
import { getSystemMode } from '@/lib/systemMode'

const PUBLIC_PATHS = new Set([
    '/maintenance',
    '/maintenance/login',
    '/api/maintenance/auth',
    '/api/maintenance/status',
    '/admin',
    '/api/admin/auth',
    '/api/admin/logs',
    '/api/admin/system-mode',
])

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl

    // 1. Fetch live system mode (cached in memory, edge-compatible HTTP fetch)
    const systemModeConfig = await getSystemMode().catch(() => ({
        mode: (isMaintenanceEnabled() ? 'maintenance' : 'normal') as 'normal' | 'maintenance' | 'degraded',
        message: '',
        updated_at: 0,
        updated_by: 'system',
    }))

    const maintenanceActive =
        systemModeConfig.mode === 'maintenance' || isMaintenanceEnabled()

    // 2. If maintenance is inactive and user visits /maintenance, smoothly redirect home
    if (!maintenanceActive) {
        if (pathname === '/maintenance') {
            return NextResponse.redirect(new URL('/', request.url))
        }
        const res = NextResponse.next()
        if (systemModeConfig.mode === 'degraded') {
            res.headers.set('x-system-mode', 'degraded')
        }
        return res
    }

    // 3. Always allow public maintenance pages, auth endpoints, and admin portal
    if (
        PUBLIC_PATHS.has(pathname) ||
        pathname.startsWith('/admin') ||
        pathname.startsWith('/api/admin/')
    ) {
        return NextResponse.next()
    }

    // 4. Allow authorized administrators with a cryptographically verified cookie (maint or admin session)
    if (await hasMaintenanceBypassAuth(request)) {
        return NextResponse.next()
    }

    // 5. API callers get a standard RFC 503 response with Retry-After header
    if (pathname.startsWith('/api/')) {
        return NextResponse.json(
            {
                status: 'error',
                error:
                    systemModeConfig.message ||
                    'Service is temporarily unavailable while maintenance or database synchronization is in progress.',
                mode: 'maintenance',
            },
            {
                status: 503,
                headers: {
                    'Retry-After': '3600',
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                },
            }
        )
    }

    // 6. All matched page requests rewrite to the maintenance notice with search-engine protection
    const url = request.nextUrl.clone()
    url.pathname = '/maintenance'
    return NextResponse.rewrite(url, {
        headers: {
            'Retry-After': '3600',
            'X-Robots-Tag': 'noindex, nofollow, noarchive',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
    })
}

export default proxy

export const config = {
    // Only invoke proxy on routes that actually require maintenance gating;
    // keep `/` and CDN-cached `/api/license`, `/api/meta`, `/api/testimonials`, etc. off proxy to avoid Edge/Fluid CPU overhead.
    matcher: [
        '/maintenance',
        '/dashboard/:path*',
        '/login/:path*',
        '/developer',
        '/developer/login',
        '/feedback',
        '/api/notifications/:path*',
        '/api/ocr/:path*',
        '/api/feedback/:path*',
        '/api/user/auth/login-password',
        '/api/user/auth/otp',
        '/api/user/auth/verify',
        '/api/user/auth/set-password',
        '/api/user/auth/logout',
        '/api/user/licenses/:path*',
        '/api/user/support/:path*',
        '/api/developer/analytics/:path*',
        '/api/developer/auth/:path*',
        '/api/developer/keys/:path*',
        '/api/push/subscribe',
        '/api/push/unsubscribe',
        '/api/push/test',
    ],
}
