// src/lib/emailTemplates.ts
// Server-side Turso storage and live rendering for admin-editable email templates.

import { getTurso } from './turso'
import {
    EMAIL_TEMPLATE_DEFINITIONS,
    EmailTemplateDefinition,
    EmailTemplateFields,
    EmailTemplateKey,
    EmailTemplateMode,
    buildTemplateMarkupFromFields,
    getEmailTemplateDefinition,
    getSampleVarsForTemplate,
    renderEmailTemplateString,
} from './emailTemplateDefaults'

export interface StoredEmailTemplateRecord {
    key: EmailTemplateKey
    mode: EmailTemplateMode
    subject: string
    fields: EmailTemplateFields
    htmlBody: string
    textBody: string
    isCustom: boolean
    updatedAt: number | null
}

export interface EmailTemplateView extends StoredEmailTemplateRecord {
    group: EmailTemplateDefinition['group']
    title: string
    description: string
    defaultSubject: string
    defaultFields: EmailTemplateFields
    defaultHtmlBody: string
    defaultTextBody: string
    variables: EmailTemplateDefinition['variables']
    sampleData: Record<string, string>
}

let tableChecked = false

export async function ensureEmailTemplatesTable(): Promise<void> {
    if (tableChecked) return
    const db = getTurso()
    await db.execute(`
        CREATE TABLE IF NOT EXISTS email_templates (
            key TEXT PRIMARY KEY,
            subject TEXT NOT NULL,
            html_body TEXT NOT NULL,
            text_body TEXT NOT NULL,
            fields_json TEXT,
            mode TEXT NOT NULL DEFAULT 'fields',
            updated_at INTEGER NOT NULL
        )
    `)
    tableChecked = true
}

function buildView(def: EmailTemplateDefinition, row?: Record<string, unknown>): EmailTemplateView {
    const defaultMarkup = buildTemplateMarkupFromFields(def.key, def.defaultFields)

    if (!row) {
        return {
            key: def.key,
            group: def.group,
            title: def.title,
            description: def.description,
            mode: 'fields',
            subject: def.defaultSubject,
            fields: { ...def.defaultFields },
            htmlBody: defaultMarkup.html,
            textBody: defaultMarkup.text,
            defaultSubject: def.defaultSubject,
            defaultFields: { ...def.defaultFields },
            defaultHtmlBody: defaultMarkup.html,
            defaultTextBody: defaultMarkup.text,
            variables: def.variables,
            sampleData: getSampleVarsForTemplate(def.key),
            isCustom: false,
            updatedAt: null,
        }
    }

    let parsedFields: EmailTemplateFields = { ...def.defaultFields }
    if (row.fields_json) {
        try {
            const raw = JSON.parse(String(row.fields_json)) as Partial<EmailTemplateFields>
            parsedFields = { ...def.defaultFields, ...raw }
        } catch {
            // fallback to defaults
        }
    }

    const mode: EmailTemplateMode = String(row.mode) === 'html' ? 'html' : 'fields'
    const subject = row.subject ? String(row.subject) : def.defaultSubject
    const htmlBody = row.html_body ? String(row.html_body) : defaultMarkup.html
    const textBody = row.text_body ? String(row.text_body) : defaultMarkup.text

    return {
        key: def.key,
        group: def.group,
        title: def.title,
        description: def.description,
        mode,
        subject,
        fields: parsedFields,
        htmlBody,
        textBody,
        defaultSubject: def.defaultSubject,
        defaultFields: { ...def.defaultFields },
        defaultHtmlBody: defaultMarkup.html,
        defaultTextBody: defaultMarkup.text,
        variables: def.variables,
        sampleData: getSampleVarsForTemplate(def.key),
        isCustom: true,
        updatedAt: row.updated_at ? Number(row.updated_at) : null,
    }
}

export async function getAllEmailTemplates(): Promise<EmailTemplateView[]> {
    const rowMap = new Map<string, Record<string, unknown>>()
    try {
        await ensureEmailTemplatesTable()
        const db = getTurso()
        const res = await db.execute(
            `SELECT key, subject, html_body, text_body, fields_json, mode, updated_at FROM email_templates`
        )
        for (const row of res.rows || []) {
            rowMap.set(String(row.key), row as Record<string, unknown>)
        }
    } catch (err) {
        console.error('[EmailTemplates] Failed to read templates:', err)
    }

    return EMAIL_TEMPLATE_DEFINITIONS.map((def) => buildView(def, rowMap.get(def.key)))
}

export async function getEmailTemplate(key: EmailTemplateKey): Promise<EmailTemplateView | null> {
    const def = getEmailTemplateDefinition(key)
    if (!def) return null

    try {
        await ensureEmailTemplatesTable()
        const db = getTurso()
        const res = await db.execute({
            sql: `SELECT key, subject, html_body, text_body, fields_json, mode, updated_at FROM email_templates WHERE key = ? LIMIT 1`,
            args: [key],
        })
        if (res.rows && res.rows.length > 0) {
            return buildView(def, res.rows[0] as Record<string, unknown>)
        }
    } catch (err) {
        console.error(`[EmailTemplates] Failed to read template ${key}:`, err)
    }

    return buildView(def)
}

export async function saveEmailTemplate(params: {
    key: EmailTemplateKey
    mode: EmailTemplateMode
    subject: string
    fields?: Partial<EmailTemplateFields>
    htmlBody?: string
    textBody?: string
}): Promise<EmailTemplateView> {
    const def = getEmailTemplateDefinition(params.key)
    if (!def) {
        throw new Error(`Unknown email template key: ${params.key}`)
    }

    await ensureEmailTemplatesTable()
    const db = getTurso()

    const mergedFields: EmailTemplateFields = {
        ...def.defaultFields,
        ...(params.fields || {}),
    }
    const mode: EmailTemplateMode = params.mode === 'html' ? 'html' : 'fields'
    const subject = (params.subject || def.defaultSubject).trim().slice(0, 300)

    const generated = buildTemplateMarkupFromFields(params.key, mergedFields)
    const htmlBody = mode === 'html' && params.htmlBody?.trim() ? params.htmlBody : generated.html
    const textBody = mode === 'html' && params.textBody?.trim() ? params.textBody : generated.text
    const now = Date.now()

    await db.execute({
        sql: `INSERT INTO email_templates (key, subject, html_body, text_body, fields_json, mode, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(key) DO UPDATE SET
                subject = excluded.subject,
                html_body = excluded.html_body,
                text_body = excluded.text_body,
                fields_json = excluded.fields_json,
                mode = excluded.mode,
                updated_at = excluded.updated_at`,
        args: [params.key, subject, htmlBody, textBody, JSON.stringify(mergedFields), mode, now],
    })

    return buildView(def, {
        key: params.key,
        subject,
        html_body: htmlBody,
        text_body: textBody,
        fields_json: JSON.stringify(mergedFields),
        mode,
        updated_at: now,
    })
}

export async function resetEmailTemplate(key: EmailTemplateKey): Promise<boolean> {
    await ensureEmailTemplatesTable()
    const db = getTurso()
    const res = await db.execute({
        sql: `DELETE FROM email_templates WHERE key = ?`,
        args: [key],
    })
    return res.rowsAffected > 0
}

/**
 * Renders the latest saved version of a template (or default if uncustomized)
 * with safe variable substitution.
 */
export async function renderEmailTemplate(
    key: EmailTemplateKey,
    vars: Record<string, string | number | null | undefined>
): Promise<{ subject: string; html: string; text: string }> {
    const tpl = await getEmailTemplate(key)
    if (!tpl) {
        throw new Error(`Unknown email template key: ${key}`)
    }

    const activeMarkup =
        tpl.mode === 'html'
            ? { html: tpl.htmlBody, text: tpl.textBody }
            : buildTemplateMarkupFromFields(key, tpl.fields)

    return {
        subject: renderEmailTemplateString(tpl.subject, vars, { htmlEscape: false }).trim(),
        html: renderEmailTemplateString(activeMarkup.html, vars, { htmlEscape: true }),
        text: renderEmailTemplateString(activeMarkup.text, vars, { htmlEscape: false }),
    }
}
