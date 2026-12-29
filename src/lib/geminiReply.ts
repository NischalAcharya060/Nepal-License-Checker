// src/lib/geminiReply.ts
import { getActiveOcrConfig } from './ocrSettings'
import { FEEDBACK_CATEGORIES, FeedbackStatus } from './feedback'

export type AiReplyLanguage = 'both' | 'en' | 'ne'
export type AiReplyTone = 'helpful' | 'concise' | 'formal'

export interface AiReplyContext {
    ticketId: string
    name: string
    category: string
    subject: string
    message: string
    licenseNumber?: string | null
    currentStatus?: FeedbackStatus
    language: AiReplyLanguage
    tone?: AiReplyTone
    hint?: string | null
    dbCheckResult?: {
        found: boolean
        holderName?: string | null
        office?: string | null
        category?: string | null
        licenseNumber?: string | null
        error?: string | null
    } | null
    previousQueries?: Array<{
        id: string
        subject: string
        message: string
        status: FeedbackStatus
        adminNotes?: string | null
        createdAt: number
    }>
}

export interface AiReplyResult {
    success: boolean
    reply?: string
    suggestedStatus?: FeedbackStatus
    summary?: string
    modelUsed?: string
    keyUsed?: 'primary' | 'secondary'
    latencyMs: number
    error?: string
    message?: string
}

const MAX_REPLY_LENGTH = 1950

function buildSystemInstruction(language: AiReplyLanguage, tone: AiReplyTone): string {
    const languageRule =
        language === 'en'
            ? 'Write the reply strictly in clear, polite English.'
            : language === 'ne'
            ? 'Write the reply strictly in natural, polite Nepali (Devanagari script).'
            : 'Write the reply first in clear, polite English, then add a blank line, then provide the accurate Nepali (Devanagari script) translation of the same reply.'

    const toneRule =
        tone === 'concise'
            ? 'Keep the reply short, direct, and easy to read (1-2 brief paragraphs).'
            : tone === 'formal'
            ? 'Use a calm, formal, respectful support tone.'
            : 'Use a warm, clear, helpful support tone.'

    return `You are a support assistant drafting a reply for the administrator of "Nepal License Checker", an independent (unofficial) web platform that lets citizens check their Nepal driving license smart card printing status using publicly available Department of Transport Management (DoTM / यातायात व्यवस्था विभाग) data.

Critical platform facts (do NOT contradict these):
- This platform is NOT the official government portal for driving license services.
- We only provide license status-checking and email/push notification alerts based on publicly available DoTM data.
- We do NOT print smart cards, manage DoTM records, fix date-of-birth/personal data errors, or control printing schedules/delays.
- For printing delays, old pre-system records, personal detail corrections, or official verification, advise the citizen to contact or visit their respective Transport Management Office (यातायात व्यवस्था कार्यालय) with their original documents (citizenship card, revenue voucher).

Drafting rules:
1. ${languageRule}
2. ${toneRule}
3. Address the citizen by name when provided (e.g., "Namaste [Name]," / "नमस्ते [Name],").
4. Base factual claims strictly on the provided ticket details, verified DB lookup result (if provided), and previous ticket history (if provided).
5. If NO verified DB lookup result is provided, do NOT claim that a license is printed or not printed; instead respond appropriately to their message (e.g. ask for the license number, explain how status tracking works, or guide them).
6. Never include markdown formatting like **bold**, # headers, or code fences — return clean plain text suitable for an email and tracking portal.
7. Never promise specific printing dates or government actions.
8. Keep the total reply strictly under 1800 characters so it fits inside a 2000-character textarea.
9. Choose the best "suggested_status":
   - "resolved" if the inquiry is fully answered, verified as printed, or closed with clear final guidance (e.g. DOB correction, old pre-system record, suggestion acknowledged).
   - "in_progress" if the user needs to provide more info (license number, trial date, details) or their card is still in the printing queue.
   - "new" only if no actionable response is possible yet.

Respond strictly with valid JSON matching this schema:
{
  "reply": "plain text reply ready for admin review",
  "suggested_status": "new" | "in_progress" | "resolved",
  "summary": "short 5-10 word summary of what the reply addresses"
}`
}

function buildUserPrompt(ctx: AiReplyContext): string {
    const categoryInfo = FEEDBACK_CATEGORIES.find((c) => c.id === ctx.category)
    const categoryLabel = categoryInfo ? `${categoryInfo.label} (${ctx.category})` : ctx.category

    const lines: string[] = [
        `Ticket ID: #${ctx.ticketId}`,
        `Citizen Name: ${ctx.name || 'Citizen'}`,
        `Category: ${categoryLabel}`,
        `Current Status: ${ctx.currentStatus || 'new'}`,
        `Subject: ${ctx.subject}`,
        `License Number Provided: ${ctx.licenseNumber || 'None'}`,
        '',
        'Citizen Message:',
        ctx.message.trim(),
    ]

    if (ctx.dbCheckResult) {
        lines.push('', 'Live Database Verification Result (run by admin):')
        if (ctx.dbCheckResult.found) {
            lines.push(
                'Status: FOUND (PRINTED)',
                `License Number: ${ctx.dbCheckResult.licenseNumber || ctx.licenseNumber || 'N/A'}`,
                `Holder Name: ${ctx.dbCheckResult.holderName || 'N/A'}`,
                `Office: ${ctx.dbCheckResult.office || 'N/A'}`,
                `Category: ${ctx.dbCheckResult.category || 'N/A'}`
            )
        } else {
            lines.push(
                'Status: NOT FOUND in printed records list',
                `Details: ${ctx.dbCheckResult.error || 'Not yet present in the printed smart card records.'}`
            )
        }
    } else {
        lines.push('', 'Live Database Verification Result: Not checked yet.')
    }

    if (ctx.previousQueries && ctx.previousQueries.length > 0) {
        lines.push('', `Previous Tickets From Same Citizen (${ctx.previousQueries.length}):`)
        for (const prev of ctx.previousQueries.slice(0, 5)) {
            lines.push(
                `- [#${prev.id}] (${prev.status}) Subject: ${prev.subject}`,
                `  Message: ${prev.message.slice(0, 300).replace(/\s+/g, ' ')}`
            )
            if (prev.adminNotes) {
                lines.push(`  Prior Admin Reply: ${prev.adminNotes.slice(0, 300).replace(/\s+/g, ' ')}`)
            }
        }
    }

    if (ctx.hint && ctx.hint.trim()) {
        lines.push('', 'Additional Admin Guidance (follow carefully):', ctx.hint.trim())
    }

    lines.push('', 'Draft the plain-text support reply JSON now.')
    return lines.join('\n')
}

function normalizeStatus(raw: unknown, fallback: FeedbackStatus): FeedbackStatus {
    if (raw === 'new' || raw === 'in_progress' || raw === 'resolved') return raw
    return fallback
}

function clampReply(text: string): string {
    const cleaned = text.replace(/\r\n/g, '\n').trim()
    if (cleaned.length <= MAX_REPLY_LENGTH) return cleaned
    return `${cleaned.slice(0, MAX_REPLY_LENGTH - 3).trimEnd()}...`
}

export async function generateSupportReply(ctx: AiReplyContext): Promise<AiReplyResult> {
    const t0 = performance.now()
    const config = await getActiveOcrConfig()

    // Note: Intentionally ignore config.enabled because that toggle controls
    // the public OCR receipt scanner, not admin support reply drafting.
    const keysToAttempt: Array<{ key: string; label: 'primary' | 'secondary' }> = []
    if (config.apiKey && config.apiKey.trim()) {
        keysToAttempt.push({ key: config.apiKey.trim(), label: 'primary' })
    }
    if (
        config.secondaryApiKey &&
        config.secondaryApiKey.trim() &&
        config.secondaryApiKey.trim() !== config.apiKey?.trim()
    ) {
        keysToAttempt.push({ key: config.secondaryApiKey.trim(), label: 'secondary' })
    }

    if (keysToAttempt.length === 0) {
        return {
            success: false,
            latencyMs: Math.round(performance.now() - t0),
            error: 'GEMINI_API_KEY_MISSING',
            message:
                'Gemini API key is not configured. Please add your API key in Admin > OCR / AI Settings.',
        }
    }

    const models = Array.from(
        new Set(
            [
                config.model,
                'gemini-3.5-flash-lite',
                'gemini-flash-lite-latest',
                'gemini-flash-latest',
            ].filter(Boolean) as string[]
        )
    )

    const tone: AiReplyTone = ctx.tone || 'helpful'
    const systemPrompt = buildSystemInstruction(ctx.language, tone)
    const userPrompt = buildUserPrompt(ctx)
    const fallbackStatus: FeedbackStatus = ctx.currentStatus || 'in_progress'

    let lastError: Error | null = null

    for (let keyIdx = 0; keyIdx < keysToAttempt.length; keyIdx++) {
        const { key, label: keyLabel } = keysToAttempt[keyIdx]
        const hasNextKey = keyIdx < keysToAttempt.length - 1

        for (const model of models) {
            try {
                const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`

                const payload = {
                    system_instruction: {
                        parts: [{ text: systemPrompt }],
                    },
                    contents: [
                        {
                            role: 'user',
                            parts: [{ text: userPrompt }],
                        },
                    ],
                    generationConfig: {
                        response_mime_type: 'application/json',
                        temperature: 0.4,
                        maxOutputTokens: 1024,
                    },
                }

                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-goog-api-key': key,
                    },
                    body: JSON.stringify(payload),
                    signal: AbortSignal.timeout(15000),
                })

                if (!response.ok) {
                    const errorText = await response.text()

                    if ((response.status === 429 || response.status === 403) && hasNextKey) {
                        lastError = new Error(
                            `Gemini key (${keyLabel}) quota exceeded (${response.status}). Switching to backup key.`
                        )
                        break
                    }

                    if (response.status === 404 && model !== models[models.length - 1]) {
                        continue
                    }

                    throw new Error(`Gemini API error (${response.status}): ${errorText}`)
                }

                const data = await response.json()
                const textOutput =
                    data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || ''

                const resolvedModelName =
                    keyLabel === 'secondary' ? `${model} (backup key)` : model

                if (!textOutput) {
                    return {
                        success: false,
                        modelUsed: resolvedModelName,
                        keyUsed: keyLabel,
                        latencyMs: Math.round(performance.now() - t0),
                        error: 'EMPTY_RESPONSE',
                        message: 'AI returned an empty reply. Please try again.',
                    }
                }

                let parsed: {
                    reply?: string
                    suggested_status?: string
                    summary?: string
                } | null = null

                try {
                    parsed = JSON.parse(textOutput)
                } catch {
                    // Strip accidental markdown code fences if model returned fenced JSON
                    const unfenced = textOutput
                        .replace(/^```(?:json)?\s*/i, '')
                        .replace(/\s*```$/, '')
                        .trim()
                    try {
                        parsed = JSON.parse(unfenced)
                    } catch {
                        // Fall back to raw text so admin still gets a usable draft
                        return {
                            success: true,
                            reply: clampReply(unfenced),
                            suggestedStatus: fallbackStatus,
                            modelUsed: resolvedModelName,
                            keyUsed: keyLabel,
                            latencyMs: Math.round(performance.now() - t0),
                        }
                    }
                }

                const reply = typeof parsed?.reply === 'string' ? clampReply(parsed.reply) : ''
                if (!reply) {
                    return {
                        success: false,
                        modelUsed: resolvedModelName,
                        keyUsed: keyLabel,
                        latencyMs: Math.round(performance.now() - t0),
                        error: 'INVALID_RESPONSE',
                        message: 'AI response did not include reply text. Please try again.',
                    }
                }

                return {
                    success: true,
                    reply,
                    suggestedStatus: normalizeStatus(parsed?.suggested_status, fallbackStatus),
                    summary: typeof parsed?.summary === 'string' ? parsed.summary.trim() : undefined,
                    modelUsed: resolvedModelName,
                    keyUsed: keyLabel,
                    latencyMs: Math.round(performance.now() - t0),
                }
            } catch (err: unknown) {
                if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
                    return {
                        success: false,
                        latencyMs: Math.round(performance.now() - t0),
                        error: 'TIMEOUT',
                        message: 'AI reply generation timed out. Please try again.',
                    }
                }
                lastError = err instanceof Error ? err : new Error(String(err))
            }
        }
    }

    return {
        success: false,
        latencyMs: Math.round(performance.now() - t0),
        error: 'API_ERROR',
        message: lastError?.message || 'Failed to generate AI reply with Gemini.',
    }
}
