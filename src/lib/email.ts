// src/lib/email.ts
import nodemailer from 'nodemailer'
import axios from 'axios'
import { getSiteUrl } from './siteUrl'
import { formatNepalDateTime } from './cronHelper'
import { logSentEmail } from './emailLogs'
import { createFeedbackReplyToken } from './feedback'
import { renderEmailTemplate } from './emailTemplates'
import type { EmailTemplateKey } from './emailTemplateDefaults'

export interface SendMailOptions {
    to: string
    subject: string
    html: string
    text: string
    from?: string
    replyTo?: string
}

function extractEmailAddress(fromAddress: string): string {
    const match = fromAddress.match(/<([^>]+)>/)
    return (match ? match[1] : fromAddress).trim()
}

export function getSupportReplyEmail(): string {
    const configured = process.env.ADMIN_NOTIFY_EMAIL || process.env.SUPPORT_REPLY_EMAIL
    if (configured && configured.includes('@')) {
        return extractEmailAddress(configured)
    }
    const fromEmail = extractEmailAddress(getSanitizedFromAddress())
    return fromEmail.includes('@') ? fromEmail : 'nepallicensechecker@gmail.com'
}

export interface MailDeliveryResult {
    success: boolean
    provider: 'resend' | 'gmail' | 'smtp' | 'simulated'
    id?: string
    messageId?: string
    error?: string
}

function getSanitizedFromAddress(): string {
    const defaultSender = 'Nepal License Checker <nepallicensechecker@gmail.com>'
    let fromAddress = (process.env.SMTP_FROM || defaultSender).trim()

    if (fromAddress.includes('<') && fromAddress.includes('>')) {
        fromAddress = fromAddress.replace(/<\s+/g, '<').replace(/\s+>/g, '>')
        if (!fromAddress.includes('@') && fromAddress.toLowerCase().includes('acharyanischal.com.np')) {
            fromAddress = fromAddress.replace(/<([^@>]+)\.acharyanischal\.com\.np>/i, '<$1@acharyanischal.com.np>')
        }
    }
    return fromAddress
}

/**
 * Universal email sender: checks Resend API, Gmail SMTP, custom SMTP, or simulation mode.
 */
export async function sendEmail(options: SendMailOptions): Promise<MailDeliveryResult> {
    const { to, subject, html, text, from, replyTo } = options
    const fromAddress = from || getSanitizedFromAddress()

    // 1. Resend API (HTTP REST)
    if (process.env.RESEND_API_KEY) {
        try {
            const payload: Record<string, unknown> = {
                from: fromAddress.includes('<') ? fromAddress : `Nepal License Checker <${fromAddress}>`,
                to: [to],
                subject,
                html,
                text,
            }
            if (replyTo) {
                payload.reply_to = replyTo
            }

            const res = await axios.post('https://api.resend.com/emails', payload, {
                headers: {
                    Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                timeout: 15000,
            })

            return {
                success: true,
                provider: 'resend',
                id: res.data?.id,
            }
        } catch (err: unknown) {
            console.error('[Email] Resend API error:', err)
            // Fall through to SMTP if configured
        }
    }

    // 2. SMTP with Nodemailer (Gmail, Brevo, AWS SES, etc.)
    if (process.env.SMTP_HOST || process.env.SMTP_SERVICE || process.env.SMTP_USER) {
        try {
            const isGmail =
                process.env.SMTP_SERVICE === 'gmail' ||
                (process.env.SMTP_HOST && process.env.SMTP_HOST.includes('gmail'))

            const rawPass = process.env.SMTP_PASS ? String(process.env.SMTP_PASS).trim() : ''
            const cleanPass = isGmail ? rawPass.replace(/\s+/g, '') : rawPass
            const port = Number(process.env.SMTP_PORT) || (isGmail ? 465 : 587)

            const transportConfig =
                process.env.SMTP_SERVICE === 'gmail' && !process.env.SMTP_HOST
                    ? {
                          service: 'gmail',
                          auth: {
                              user: process.env.SMTP_USER,
                              pass: cleanPass,
                          },
                      }
                    : {
                          host: process.env.SMTP_HOST || 'smtp.gmail.com',
                          port,
                          secure: port === 465,
                          auth: process.env.SMTP_USER
                              ? {
                                    user: process.env.SMTP_USER,
                                    pass: cleanPass,
                                }
                              : undefined,
                      }

            const transporter = nodemailer.createTransport(transportConfig)

            const info = await transporter.sendMail({
                from: fromAddress,
                to,
                subject,
                html,
                text,
                ...(replyTo ? { replyTo } : {}),
            })

            return {
                success: true,
                provider: isGmail ? 'gmail' : 'smtp',
                messageId: info.messageId,
            }
        } catch (err: unknown) {
            const error = err as Error
            console.error('[Email] SMTP send error:', error.message)
            return {
                success: false,
                provider: 'smtp',
                error: error.message,
            }
        }
    }

    // 3. Fallback: Simulation Mode for Local Development without credentials
    console.log(`\n======================================================`)
    console.log(`[SIMULATED EMAIL - NO SMTP CONFIGURED]`)
    console.log(`To: ${to}`)
    console.log(`Subject: ${subject}`)
    console.log(`Text preview: ${text.slice(0, 160)}...`)
    console.log(`======================================================\n`)

    return {
        success: true,
        provider: 'simulated',
    }
}

/**
 * Format and send an email notification when an Admin replies or changes status on a contact/problem inquiry.
 */
export async function sendFeedbackStatusEmail(params: {
    to: string
    name: string
    ticketId: string
    subject: string
    category: string
    licenseNumber?: string | null
    userMessage: string
    status: 'new' | 'in_progress' | 'resolved'
    adminNotes?: string | null
    updatedAt?: number
}): Promise<MailDeliveryResult> {
    const siteUrl = getSiteUrl()
    const isInProgress = params.status === 'in_progress'
    const replyToken = isInProgress ? createFeedbackReplyToken(params.ticketId, params.to) : ''
    const trackingUrl = `${siteUrl}/feedback?email=${encodeURIComponent(params.to)}&id=${encodeURIComponent(params.ticketId)}`
    const replyUrl = `${trackingUrl}&reply=1${replyToken ? `&token=${encodeURIComponent(replyToken)}` : ''}#reply-${encodeURIComponent(params.ticketId)}`
    const supportEmail = getSupportReplyEmail()
    const mailtoReplyUrl = `mailto:${supportEmail}?subject=${encodeURIComponent(`Re: [${params.ticketId}] ${params.subject || 'Support'}`)}`
    const formattedDate = formatNepalDateTime(params.updatedAt || Date.now(), 'en', true)
    const truncatedUserMessage =
        params.userMessage.length > 250 ? `${params.userMessage.slice(0, 250)}...` : params.userMessage

    const templateKey: EmailTemplateKey =
        params.status === 'resolved'
            ? 'feedback_status_resolved'
            : params.status === 'in_progress'
            ? 'feedback_status_in_progress'
            : 'feedback_status_new'

    const rendered = await renderEmailTemplate(templateKey, {
        name: params.name || 'User',
        to: params.to,
        ticketId: params.ticketId,
        subject: params.subject || 'Support',
        licenseNumber: params.licenseNumber || '',
        userMessage: truncatedUserMessage,
        adminNotes: params.adminNotes || '',
        date: formattedDate,
        trackingUrl,
        replyUrl,
        mailtoReplyUrl,
        supportEmail,
        siteUrl,
    })

    const res = await sendEmail({
        to: params.to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: supportEmail,
    })

    // Record email in email_logs table for administrative history
    await logSentEmail({
        recipient: params.to,
        recipientName: params.name,
        subject: rendered.subject,
        templateType: 'feedback_status',
        referenceId: params.ticketId,
        status: res.success ? 'sent' : 'failed',
        provider: res.provider,
        messageId: res.messageId || res.id,
        errorMessage: res.error,
        snippet: params.adminNotes || `Status updated to ${params.status}`,
        metadata: {
            status: params.status,
            adminNotes: params.adminNotes,
            licenseNumber: params.licenseNumber,
        },
        createdAt: params.updatedAt || Date.now(),
    })

    return res
}

/**
 * Send an immediate auto-acknowledgment email when a user submits a contact/problem report.
 */
export async function sendFeedbackConfirmationEmail(params: {
    to: string
    name: string
    ticketId: string
    subject: string
    category: string
    licenseNumber?: string | null
    userMessage: string
}): Promise<MailDeliveryResult> {
    const siteUrl = getSiteUrl()
    const trackingUrl = `${siteUrl}/feedback?email=${encodeURIComponent(params.to)}&id=${encodeURIComponent(params.ticketId)}`

    const rendered = await renderEmailTemplate('feedback_confirmation', {
        name: params.name || 'User',
        to: params.to,
        ticketId: params.ticketId,
        subject: params.subject || 'Support',
        licenseNumber: params.licenseNumber || '',
        userMessage: params.userMessage || '',
        trackingUrl,
        siteUrl,
    })

    const res = await sendEmail({
        to: params.to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
    })

    // Record email in email_logs table for administrative history
    await logSentEmail({
        recipient: params.to,
        recipientName: params.name,
        subject: rendered.subject,
        templateType: 'feedback_confirmation',
        referenceId: params.ticketId,
        status: res.success ? 'sent' : 'failed',
        provider: res.provider,
        messageId: res.messageId || res.id,
        errorMessage: res.error,
        snippet: params.userMessage ? params.userMessage.slice(0, 150) : null,
        metadata: {
            subject: params.subject,
            licenseNumber: params.licenseNumber,
            category: params.category,
        },
        createdAt: Date.now(),
    })

    return res
}

/**
 * Manually send / resend tracking reference number and status link to the user's email.
 */
export async function sendFeedbackTrackingEmail(params: {
    to: string
    name: string
    ticketId: string
    subject: string
    category?: string
    status?: 'new' | 'in_progress' | 'resolved'
    licenseNumber?: string | null
    userMessage?: string
    adminNotes?: string | null
}): Promise<MailDeliveryResult> {
    const siteUrl = getSiteUrl()
    const trackingUrl = `${siteUrl}/feedback?email=${encodeURIComponent(params.to)}&id=${encodeURIComponent(params.ticketId)}`

    const statusTitle =
        params.status === 'resolved'
            ? 'Resolved (समाधान भयो)'
            : params.status === 'in_progress'
            ? 'In Progress (प्रक्रियामा)'
            : 'Pending Review (नयाँ दर्ता)'

    const truncatedMessage = params.userMessage
        ? params.userMessage.length > 200
            ? `${params.userMessage.slice(0, 200)}...`
            : params.userMessage
        : ''

    const rendered = await renderEmailTemplate('feedback_tracking', {
        name: params.name || 'User',
        to: params.to,
        ticketId: params.ticketId,
        subject: params.subject || 'Support',
        statusTitle,
        licenseNumber: params.licenseNumber || '',
        adminNotes: params.adminNotes || '',
        userMessage: truncatedMessage,
        trackingUrl,
        siteUrl,
    })

    const res = await sendEmail({
        to: params.to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
    })

    // Record email in email_logs table for administrative history
    await logSentEmail({
        recipient: params.to,
        recipientName: params.name,
        subject: rendered.subject,
        templateType: 'feedback_tracking',
        referenceId: params.ticketId,
        status: res.success ? 'sent' : 'failed',
        provider: res.provider,
        messageId: res.messageId || res.id,
        errorMessage: res.error,
        snippet: `Manual tracking reference email sent for #${params.ticketId}`,
        metadata: {
            status: params.status,
            licenseNumber: params.licenseNumber,
            adminNotes: params.adminNotes,
        },
        createdAt: Date.now(),
    })

    return res
}

/**
 * Send an immediate confirmation email when a user subscribes for license print notifications.
 * Includes license details, explanation of automated monitoring, and a prominent 1-click unsubscribe button.
 */
export async function sendSubscriptionConfirmationEmail(params: {
    to: string
    licenseNumber: string
    unsubscribeToken: string
    isResend?: boolean
    reason?: string | null
}): Promise<MailDeliveryResult> {
    const siteUrl = getSiteUrl()
    const checkUrl = `${siteUrl}/?number=${encodeURIComponent(params.licenseNumber)}`
    const unsubscribeUrl = `${siteUrl}/unsubscribe?token=${encodeURIComponent(params.unsubscribeToken)}`

    const rendered = await renderEmailTemplate('license_subscription', {
        to: params.to,
        licenseNumber: params.licenseNumber,
        reason: params.reason || '',
        checkUrl,
        unsubscribeUrl,
        siteUrl,
    })

    const emailSubject = params.isResend
        ? `[Alert Details] ${rendered.subject}`
        : rendered.subject

    const res = await sendEmail({
        to: params.to,
        subject: emailSubject,
        html: rendered.html,
        text: rendered.text,
    })

    // Record email in email_logs table for administrative history
    await logSentEmail({
        recipient: params.to,
        subject: emailSubject,
        templateType: 'license_subscription',
        referenceId: params.licenseNumber,
        status: res.success ? 'sent' : 'failed',
        provider: res.provider,
        messageId: res.messageId || res.id,
        errorMessage: res.error,
        snippet: `Subscription confirmation email sent for license #${params.licenseNumber}`,
        metadata: {
            licenseNumber: params.licenseNumber,
            unsubscribeToken: params.unsubscribeToken,
            isResend: Boolean(params.isResend),
        },
        createdAt: Date.now(),
    })

    return res
}

/**
 * Sends a 6-digit one-time password (OTP) email for passwordless user login.
 */
export async function sendOtpEmail(params: {
    to: string
    otp: string
    expiryMinutes?: number
}): Promise<MailDeliveryResult> {
    const siteUrl = getSiteUrl()
    const expiryMinutes = params.expiryMinutes || 10

    const rendered = await renderEmailTemplate('user_otp', {
        to: params.to,
        otp: params.otp,
        expiryMinutes,
        siteUrl,
    })

    const res = await sendEmail({
        to: params.to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
    })

    // Log the OTP email
    await logSentEmail({
        recipient: params.to,
        subject: rendered.subject,
        templateType: 'user_otp',
        referenceId: params.to,
        status: res.success ? 'sent' : 'failed',
        provider: res.provider,
        messageId: res.messageId || res.id,
        errorMessage: res.error,
        snippet: `Login OTP sent to ${params.to}`,
        metadata: {
            expiryMinutes,
        },
        createdAt: Date.now(),
    }).catch(() => {})

    return res
}
