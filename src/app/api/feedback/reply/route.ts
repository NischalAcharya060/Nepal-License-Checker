// src/app/api/feedback/reply/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
    addFeedbackReply,
    getFeedbackById,
    getFeedbackReplies,
    verifyFeedbackReplyToken,
} from '@/lib/feedback'
import { sendAdminUserReplyNotificationEmail } from '@/lib/email'
import { getCurrentUser } from '@/lib/userAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// In-memory rate limiting map (IP -> timestamps[])
const rateLimitMap = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
    const now = Date.now()
    const windowMs = 10 * 60 * 1000 // 10 minutes
    const maxReplies = 10

    const timestamps = (rateLimitMap.get(ip) || []).filter((t) => now - t < windowMs)
    if (timestamps.length >= maxReplies) {
        return true
    }
    timestamps.push(now)
    rateLimitMap.set(ip, timestamps)

    if (rateLimitMap.size > 1000) {
        for (const [key, times] of rateLimitMap.entries()) {
            if (times.every((t) => now - t >= windowMs)) {
                rateLimitMap.delete(key)
            }
        }
    }

    return false
}

export async function POST(request: NextRequest) {
    try {
        const ip =
            request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
            request.headers.get('x-real-ip') ||
            '127.0.0.1'

        if (isRateLimited(ip)) {
            return NextResponse.json(
                {
                    status: 'error',
                    error: 'Too many replies sent recently. Please wait a few minutes and try again.',
                },
                { status: 429 }
            )
        }

        const body = await request.json().catch(() => ({}))
        const rawTicketId = typeof body.ticketId === 'string' ? body.ticketId : typeof body.id === 'string' ? body.id : ''
        const ticketId = rawTicketId.trim().replace(/^#/, '')
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
        const token = typeof body.token === 'string' ? body.token.trim() : ''
        const message = typeof body.message === 'string' ? body.message.trim() : ''

        if (!ticketId) {
            return NextResponse.json(
                { status: 'error', error: 'Ticket reference ID is required.' },
                { status: 400 }
            )
        }

        if (message.length < 2) {
            return NextResponse.json(
                { status: 'error', error: 'Please enter a reply message (at least 2 characters).' },
                { status: 400 }
            )
        }

        if (message.length > 2000) {
            return NextResponse.json(
                { status: 'error', error: 'Reply message must be 2000 characters or fewer.' },
                { status: 400 }
            )
        }

        const ticket = await getFeedbackById(ticketId)
        if (!ticket) {
            return NextResponse.json(
                { status: 'error', error: 'Inquiry not found.' },
                { status: 404 }
            )
        }

        // Verify ownership via authenticated dashboard session, signed email token, or matching email
        const sessionUser = await getCurrentUser(request).catch(() => null)
        const sessionMatches =
            Boolean(sessionUser?.email) &&
            sessionUser!.email.trim().toLowerCase() === ticket.email.trim().toLowerCase()
        const tokenMatches = Boolean(token) && verifyFeedbackReplyToken(ticket.id, ticket.email, token)
        const emailMatches = Boolean(email) && email === ticket.email.trim().toLowerCase()

        if (!sessionMatches && !tokenMatches && !emailMatches) {
            return NextResponse.json(
                {
                    status: 'error',
                    error: 'Verification failed. Please use the link from your email or enter the email address used for this inquiry.',
                },
                { status: 403 }
            )
        }

        // Only allow replies while ticket is in_progress
        if (ticket.status !== 'in_progress') {
            return NextResponse.json(
                {
                    status: 'error',
                    error:
                        ticket.status === 'resolved'
                            ? 'This inquiry has been resolved and no longer accepts replies.'
                            : 'Replies are enabled once our team marks your inquiry as In Progress.',
                },
                { status: 409 }
            )
        }

        const reply = await addFeedbackReply({
            feedbackId: ticket.id,
            sender: 'user',
            message,
        })

        // Notify admin inbox asynchronously (never blocks user response)
        sendAdminUserReplyNotificationEmail({
            ticketId: ticket.id,
            subject: ticket.subject,
            userName: ticket.name,
            userEmail: ticket.email,
            licenseNumber: ticket.license_number,
            replyMessage: reply.message,
            createdAt: reply.created_at,
        }).catch((err) => {
            console.error('[Feedback Reply] Failed to notify admin email:', err)
        })

        const replies = await getFeedbackReplies(ticket.id)

        return NextResponse.json({
            status: 'success',
            message: 'Your reply has been sent to our support team.',
            reply,
            replies,
        })
    } catch (err: unknown) {
        console.error('Failed to submit feedback reply:', err)
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error?.message || 'Failed to send reply.' },
            { status: 500 }
        )
    }
}
