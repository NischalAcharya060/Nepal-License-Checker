// src/app/api/admin/license/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
    ADMIN_COOKIE,
    getAdminSecret,
    verifyAdminSessionToken,
} from '@/lib/adminAuth'
import { getTurso, type LicenseRow } from '@/lib/turso'
import { sanitizeInput } from '@/utils/sanitize'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const LICENSE_REGEX = /^\d{2}-\d{2}-\d{8}$/

async function checkAuth(request: NextRequest): Promise<boolean> {
    const secret = getAdminSecret()
    if (!secret) return false
    const token = request.cookies.get(ADMIN_COOKIE)?.value
    return verifyAdminSessionToken(token, secret)
}

/**
 * Admin-only license lookup that does NOT save search logs or consume public rate limits.
 */
export async function GET(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json(
            { status: 'error', error: 'Unauthorized' },
            { status: 401, headers: { 'Cache-Control': 'no-store' } }
        )
    }

    const rawNumber = request.nextUrl.searchParams.get('number')
    if (!rawNumber) {
        return NextResponse.json(
            { status: 'error', error: 'License number is required' },
            { status: 400, headers: { 'Cache-Control': 'no-store' } }
        )
    }

    const licenseNumber = sanitizeInput(rawNumber).toUpperCase()
    if (!LICENSE_REGEX.test(licenseNumber)) {
        return NextResponse.json(
            {
                status: 'error',
                error: 'Invalid license number format. Expected XX-XX-XXXXXXXX (e.g. 01-01-12345678)',
            },
            { status: 400, headers: { 'Cache-Control': 'no-store' } }
        )
    }

    try {
        const db = getTurso()
        const result = await db.execute({
            sql: `SELECT license_number, holder_name, office, category, created_at, updated_at
                  FROM licenses WHERE license_number = ? LIMIT 1`,
            args: [licenseNumber],
        })

        if (result.rows.length) {
            const row = result.rows[0] as unknown as LicenseRow
            return NextResponse.json(
                {
                    status: 'success',
                    source: 'database',
                    data: {
                        holder_name: row.holder_name,
                        license_number: row.license_number,
                        office: row.office,
                        category: row.category,
                        createdAt: new Date(Number(row.created_at)),
                        updatedAt: new Date(Number(row.updated_at)),
                    },
                },
                { headers: { 'Cache-Control': 'no-store' } }
            )
        }

        return NextResponse.json(
            {
                status: 'success',
                data: null,
                message: 'License not found in printed records',
            },
            { headers: { 'Cache-Control': 'no-store' } }
        )
    } catch (error) {
        console.error('Admin License Check API Error:', error)
        return NextResponse.json(
            { status: 'error', error: 'Internal server error. Please try again.' },
            { status: 500, headers: { 'Cache-Control': 'no-store' } }
        )
    }
}
