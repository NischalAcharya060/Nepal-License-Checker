// src/app/api/notifications/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createNotification } from '@/lib/notifications'
import { sendSubscriptionConfirmationEmail } from '@/lib/email'
import { getTurso } from '@/lib/turso'
import { RateLimiter } from '@/lib/rateLimit'
import { extractGeo } from '@/lib/geo'
import { sanitizeInput } from '@/utils/sanitize'
import { formatLicenseNumber } from '@/utils/validation'
import { analyzeEmailAddress } from '@/utils/emailValidation'
import { verifyEmailDomainAcceptsMail } from '@/lib/emailDomainCheck'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Allow up to 8 notification registrations per 5 minutes per IP
const rateLimiter = new RateLimiter(8, 5 * 60 * 1000, 10 * 60 * 1000)

export async function POST(request: NextRequest) {
  try {
    const geo = extractGeo(request)
    const rateStatus = rateLimiter.checkLimit(geo.ip)
    if (!rateStatus.allowed) {
      return NextResponse.json(
        {
          error: 'Too many notification requests. Please wait a few minutes before trying again.',
          retryAfter: rateStatus.retryAfter,
        },
        { status: 429 }
      )
    }

    const body = await request.json().catch(() => null)
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request payload' },
        { status: 400 }
      )
    }

    const { reason } = body
    let { licenseNumber, email } = body
    if (!licenseNumber || typeof licenseNumber !== 'string') {
      return NextResponse.json(
        { error: 'License number is required' },
        { status: 400 }
      )
    }
    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email address is required' },
        { status: 400 }
      )
    }

    licenseNumber = formatLicenseNumber(sanitizeInput(licenseNumber).toUpperCase())
    email = email.trim().toLowerCase()
    const cleanReason = reason && typeof reason === 'string' ? sanitizeInput(reason).trim().slice(0, 300) || undefined : undefined

    const licenseRegex = /^\d{2}-\d{2}-\d{8}$/
    if (!licenseRegex.test(licenseNumber)) {
      return NextResponse.json(
        { error: 'Invalid license number format. Expected XX-XX-XXXXXXXX' },
        { status: 400 }
      )
    }

    const emailAnalysis = analyzeEmailAddress(email)
    if (!emailAnalysis.isValidSyntax) {
      return NextResponse.json(
        { error: 'Invalid email address format' },
        { status: 400 }
      )
    }

    if (emailAnalysis.isBlockedTypo) {
      return NextResponse.json(
        {
          error: emailAnalysis.suggestedEmail
            ? `Invalid email domain "${emailAnalysis.domain}". Did you mean "${emailAnalysis.suggestedEmail}"?`
            : `Invalid email domain "${emailAnalysis.domain}". Please check your email address for typos.`,
          suggestedEmail: emailAnalysis.suggestedEmail || undefined,
        },
        { status: 400 }
      )
    }

    const domainCheck = await verifyEmailDomainAcceptsMail(emailAnalysis.domain)
    if (!domainCheck.valid) {
      return NextResponse.json(
        {
          error: emailAnalysis.suggestedEmail
            ? `The email domain "${emailAnalysis.domain}" cannot receive emails. Did you mean "${emailAnalysis.suggestedEmail}"?`
            : `The email domain "${emailAnalysis.domain}" does not exist or cannot receive emails. Please check for typos.`,
          suggestedEmail: emailAnalysis.suggestedEmail || undefined,
        },
        { status: 400 }
      )
    }

    email = emailAnalysis.normalizedEmail

    const result = await createNotification({ licenseNumber, email, reason: cleanReason })

    if (result.status === 'already_printed') {
      return NextResponse.json({
        status: 'already_printed',
        message: result.message,
        data: result.license,
      })
    }

    if (result.status === 'already_subscribed') {
      return NextResponse.json({
        status: 'already_subscribed',
        message: result.message,
        unsubscribeToken: result.unsubscribeToken,
      })
    }

    // Fresh successful subscription: send immediate confirmation email with 1-click unsubscribe link once
    if (result.unsubscribeToken && result.id) {
      try {
        const sendRes = await sendSubscriptionConfirmationEmail({
          to: email,
          licenseNumber,
          unsubscribeToken: result.unsubscribeToken,
          reason: cleanReason,
        })

        // Record that confirmation email was sent for this subscription
        if (sendRes.success) {
          try {
            const db = getTurso()
            await db.execute({
              sql: `UPDATE license_notifications SET confirmation_sent_at = ? WHERE id = ?`,
              args: [Date.now(), result.id],
            })
          } catch (dbErr) {
            console.error('Failed to update confirmation_sent_at:', dbErr)
          }
        }
      } catch (emailErr) {
        console.error('Failed to send subscription confirmation email:', emailErr)
      }
    }

    return NextResponse.json({
      status: 'success',
      message: result.message,
      data: {
        id: result.id,
        licenseNumber: result.licenseNumber,
        email: result.email,
        reason: result.reason || cleanReason,
        unsubscribeToken: result.unsubscribeToken,
      },
    })
  } catch (error: unknown) {
    console.error('API Error in /api/notifications:', error)
    const err = error as Error
    return NextResponse.json(
      { error: err?.message || 'Failed to process notification request' },
      { status: 500 }
    )
  }
}
