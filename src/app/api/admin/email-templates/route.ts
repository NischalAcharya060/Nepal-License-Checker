// src/app/api/admin/email-templates/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
    ADMIN_COOKIE,
    getAdminSecret,
    verifyAdminSessionToken,
} from '@/lib/adminAuth'
import {
    EmailTemplateFields,
    EmailTemplateKey,
    EmailTemplateMode,
    buildTemplateMarkupFromFields,
    getEmailTemplateDefinition,
    getSampleVarsForTemplate,
    renderEmailTemplateString,
} from '@/lib/emailTemplateDefaults'
import {
    getAllEmailTemplates,
    resetEmailTemplate,
    saveEmailTemplate,
} from '@/lib/emailTemplates'
import { sendEmail } from '@/lib/email'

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
        return NextResponse.json({ status: 'error', error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const templates = await getAllEmailTemplates()
        const customCount = templates.filter((t) => t.isCustom).length
        return NextResponse.json({
            status: 'success',
            data: {
                templates,
                total: templates.length,
                customCount,
            },
        })
    } catch (err: unknown) {
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error.message || 'Failed to load email templates.' },
            { status: 500 }
        )
    }
}

export async function PUT(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json({ status: 'error', error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const body = await request.json().catch(() => ({}))
        const key = String(body.key || '') as EmailTemplateKey
        const def = getEmailTemplateDefinition(key)
        if (!def) {
            return NextResponse.json(
                { status: 'error', error: 'Invalid email template key.' },
                { status: 400 }
            )
        }

        const mode: EmailTemplateMode = body.mode === 'html' ? 'html' : 'fields'
        const subject = typeof body.subject === 'string' ? body.subject.trim() : def.defaultSubject
        if (!subject) {
            return NextResponse.json(
                { status: 'error', error: 'Email subject cannot be empty.' },
                { status: 400 }
            )
        }

        const fields =
            body.fields && typeof body.fields === 'object'
                ? (body.fields as Partial<EmailTemplateFields>)
                : undefined
        const htmlBody = typeof body.htmlBody === 'string' ? body.htmlBody : undefined
        const textBody = typeof body.textBody === 'string' ? body.textBody : undefined

        if (mode === 'html' && (!htmlBody || htmlBody.trim().length < 20)) {
            return NextResponse.json(
                { status: 'error', error: 'HTML template body is too short or empty.' },
                { status: 400 }
            )
        }

        const saved = await saveEmailTemplate({
            key,
            mode,
            subject,
            fields,
            htmlBody,
            textBody,
        })

        return NextResponse.json({
            status: 'success',
            message: `Saved "${def.title}". Future emails will use this template immediately.`,
            data: { template: saved },
        })
    } catch (err: unknown) {
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error.message || 'Failed to save email template.' },
            { status: 500 }
        )
    }
}

export async function DELETE(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json({ status: 'error', error: 'Unauthorized' }, { status: 401 })
    }

    const key = (request.nextUrl.searchParams.get('key') || '') as EmailTemplateKey
    const def = getEmailTemplateDefinition(key)
    if (!def) {
        return NextResponse.json(
            { status: 'error', error: 'Invalid email template key.' },
            { status: 400 }
        )
    }

    try {
        await resetEmailTemplate(key)
        return NextResponse.json({
            status: 'success',
            message: `"${def.title}" has been reset to the built-in default.`,
        })
    } catch (err: unknown) {
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error.message || 'Failed to reset email template.' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    if (!(await checkAuth(request))) {
        return NextResponse.json({ status: 'error', error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const body = await request.json().catch(() => ({}))
        const action = String(body.action || 'preview')
        const key = String(body.key || '') as EmailTemplateKey
        const def = getEmailTemplateDefinition(key)
        if (!def) {
            return NextResponse.json(
                { status: 'error', error: 'Invalid email template key.' },
                { status: 400 }
            )
        }

        const mode: EmailTemplateMode = body.mode === 'html' ? 'html' : 'fields'
        const subjectTemplate =
            typeof body.subject === 'string' && body.subject.trim()
                ? body.subject.trim()
                : def.defaultSubject
        const mergedFields: EmailTemplateFields = {
            ...def.defaultFields,
            ...(body.fields && typeof body.fields === 'object' ? body.fields : {}),
        }
        const generated = buildTemplateMarkupFromFields(key, mergedFields)
        const htmlTemplate =
            mode === 'html' && typeof body.htmlBody === 'string' && body.htmlBody.trim()
                ? body.htmlBody
                : generated.html
        const textTemplate =
            mode === 'html' && typeof body.textBody === 'string' && body.textBody.trim()
                ? body.textBody
                : generated.text

        const sampleVars = getSampleVarsForTemplate(key)
        const renderedSubject = renderEmailTemplateString(subjectTemplate, sampleVars, {
            htmlEscape: false,
        }).trim()
        const renderedHtml = renderEmailTemplateString(htmlTemplate, sampleVars, {
            htmlEscape: true,
        })
        const renderedText = renderEmailTemplateString(textTemplate, sampleVars, {
            htmlEscape: false,
        })

        if (action === 'preview') {
            return NextResponse.json({
                status: 'success',
                data: {
                    subject: renderedSubject,
                    html: renderedHtml,
                    text: renderedText,
                },
            })
        }

        if (action === 'test_send') {
            const to = typeof body.to === 'string' ? body.to.trim() : ''
            if (!to || !to.includes('@') || !to.includes('.')) {
                return NextResponse.json(
                    { status: 'error', error: 'Please enter a valid recipient email address.' },
                    { status: 400 }
                )
            }

            const result = await sendEmail({
                to,
                subject: `[TEST] ${renderedSubject}`,
                html: renderedHtml,
                text: renderedText,
            })

            if (!result.success) {
                return NextResponse.json(
                    { status: 'error', error: result.error || 'Failed to send test email.' },
                    { status: 500 }
                )
            }

            return NextResponse.json({
                status: 'success',
                message: `Test email sent to ${to} via ${result.provider}.`,
                provider: result.provider,
            })
        }

        return NextResponse.json({ status: 'error', error: `Unknown action: ${action}` }, { status: 400 })
    } catch (err: unknown) {
        const error = err as Error
        return NextResponse.json(
            { status: 'error', error: error.message || 'Failed to process template request.' },
            { status: 500 }
        )
    }
}
