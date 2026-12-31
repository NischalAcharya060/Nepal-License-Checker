// src/lib/emailTemplateDefaults.ts
// Client-safe definitions, defaults, and template rendering helpers for all user-facing emails.

export type EmailTemplateKey =
    | 'feedback_status_in_progress'
    | 'feedback_status_resolved'
    | 'feedback_status_new'
    | 'feedback_confirmation'
    | 'feedback_tracking'
    | 'license_subscription'
    | 'user_otp'
    | 'license_notification'

export type EmailTemplateMode = 'fields' | 'html'

export interface EmailTemplateVariable {
    name: string
    label: string
    sample: string
}

export interface EmailTemplateFields {
    badgeText: string
    heading: string
    subheading: string
    statusLabel?: string
    statusTitle?: string
    statusNepali?: string
    greeting: string
    intro: string
    buttonText: string
    secondaryNote?: string
    tipText: string
    footerText: string
}

export interface EmailTemplateDefinition {
    key: EmailTemplateKey
    group: 'Support & Feedback' | 'License Alerts' | 'Authentication'
    title: string
    description: string
    defaultSubject: string
    defaultFields: EmailTemplateFields
    variables: EmailTemplateVariable[]
    accent: {
        topBorder: string
        badgeBg: string
        badgeBorder: string
        badgeText: string
        statusBg: string
        statusBorder: string
        statusColor: string
        tagBg: string
        buttonBg: string
    }
}

export function escapeEmailHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

const URL_VAR_NAMES = new Set([
    'siteUrl',
    'trackingUrl',
    'replyUrl',
    'mailtoReplyUrl',
    'checkUrl',
    'unsubscribeUrl',
    'logoUrl',
])

function isSafeUrl(url: string): boolean {
    const trimmed = url.trim().toLowerCase()
    return (
        trimmed.startsWith('https://') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('mailto:') ||
        trimmed === '#'
    )
}

/**
 * Lightweight, safe mustache-style template renderer supporting:
 * - {{#if varName}}...{{/if}} conditional blocks
 * - {{varName}} placeholders (HTML-escaped unless var is a validated URL)
 */
export function renderEmailTemplateString(
    template: string,
    vars: Record<string, string | number | null | undefined>,
    options?: { htmlEscape?: boolean }
): string {
    const shouldEscape = Boolean(options?.htmlEscape)

    // Process simple {{#if var}}...{{/if}} blocks (innermost-safe via non-nested pattern)
    let output = template.replace(
        /\{\{#if\s+([a-zA-Z0-9_]+)\s*\}\}([\s\S]*?)\{\{\/if\}\}/g,
        (_, key: string, inner: string) => {
            const val = vars[key]
            return val !== undefined && val !== null && String(val).trim() !== '' ? inner : ''
        }
    )

    output = output.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => {
        const raw = vars[key]
        if (raw === undefined || raw === null) return ''
        const str = String(raw)
        if (!shouldEscape) return str
        if (URL_VAR_NAMES.has(key)) {
            return isSafeUrl(str) ? escapeEmailHtml(str) : '#'
        }
        return escapeEmailHtml(str)
    })

    return output
}

export const EMAIL_TEMPLATE_DEFINITIONS: EmailTemplateDefinition[] = [
    {
        key: 'feedback_status_in_progress',
        group: 'Support & Feedback',
        title: 'Support Reply: In Progress',
        description: 'Sent when an admin replies with status In Progress (includes Reply Online & email reply options).',
        defaultSubject: 'Update on your inquiry [{{subject}}] - Nepal License Checker',
        defaultFields: {
            badgeText: '🇳🇵 Nepal License Checker Support',
            heading: 'Support Response to Your Inquiry',
            subheading: 'तपाईंको समस्या वा सोधपुछ सम्बन्धी एड्मिन टोलीबाट नयाँ जानकारी उपलब्ध छ।',
            statusLabel: 'STATUS UPDATE',
            statusTitle: 'UNDER INVESTIGATION / IN PROGRESS',
            statusNepali: 'सोधपुछ अनुसन्धान तथा प्रक्रियामा',
            greeting: 'Namaste {{name}},',
            intro: 'Our team has reviewed your inquiry and needs your follow-up or is actively investigating. Below is the latest message from our support team.',
            buttonText: 'Reply to Support Team →',
            secondaryNote: 'Or reply directly via email ({{supportEmail}}) with Ref ID {{ticketId}}.',
            tipText: 'Reply Tip: Click the button above to reply directly inside your ticket thread (recommended) — your message will go straight to our admin team. तपाईं माथिको बटनमा क्लिक गरी सिधै जवाफ पठाउन सक्नुहुन्छ।',
            footerText: 'Nepal Driving License Checker · Real-time Smart License Print Verification Platform (DoTM Nepal)',
        },
        variables: [
            { name: 'name', label: 'User Name', sample: 'Dawa Sherpa' },
            { name: 'to', label: 'User Email', sample: 'user@example.com' },
            { name: 'ticketId', label: 'Reference ID', sample: 'fb_1798726075433_1cbc0444' },
            { name: 'subject', label: 'Inquiry Subject', sample: 'Problem: License Not Found / Query Issue' },
            { name: 'licenseNumber', label: 'License Number', sample: '03-30-12853324' },
            { name: 'userMessage', label: 'Original Message', sample: 'I have checked with my email and it still shows not verified.' },
            { name: 'adminNotes', label: 'Admin Reply', sample: 'Could you please share your trial pass date or application token number so we can investigate further?' },
            { name: 'date', label: 'Updated Date (NPT)', sample: 'Dec 31, 2026, 09:34:11 PM' },
            { name: 'replyUrl', label: 'Reply Thread Link', sample: 'https://license-checker.acharyanischal.com.np/feedback?email=user%40example.com&id=fb_1798726075433_1cbc0444&reply=1' },
            { name: 'mailtoReplyUrl', label: 'Mailto Reply Link', sample: 'mailto:nepallicensechecker@gmail.com?subject=Re%3A%20%5Bfb_1798726075433_1cbc0444%5D' },
            { name: 'supportEmail', label: 'Support Inbox Email', sample: 'nepallicensechecker@gmail.com' },
            { name: 'trackingUrl', label: 'Tracking URL', sample: 'https://license-checker.acharyanischal.com.np/feedback?email=user%40example.com&id=fb_1798726075433_1cbc0444' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#e0f2fe',
            badgeBorder: '#bae6fd',
            badgeText: '#0369a1',
            statusBg: '#eff6ff',
            statusBorder: '#bfdbfe',
            statusColor: '#1e40af',
            tagBg: '#2563eb',
            buttonBg: '#003893',
        },
    },
    {
        key: 'feedback_status_resolved',
        group: 'Support & Feedback',
        title: 'Support Reply: Resolved',
        description: 'Sent when an admin replies and marks an inquiry as Resolved.',
        defaultSubject: 'Update on your inquiry [{{subject}}] - Nepal License Checker',
        defaultFields: {
            badgeText: '🇳🇵 Nepal License Checker Support',
            heading: 'Support Response to Your Inquiry',
            subheading: 'तपाईंको समस्या वा सोधपुछ सम्बन्धी एड्मिन टोलीबाट नयाँ जानकारी उपलब्ध छ।',
            statusLabel: 'STATUS UPDATE',
            statusTitle: 'RESOLVED & ANSWERED',
            statusNepali: 'समस्या समाधान / जवाफ पठाइयो',
            greeting: 'Namaste {{name}},',
            intro: 'Our team has reviewed your inquiry submitted on the Nepal Driving License Checker portal. Below is the official response regarding your reported issue.',
            buttonText: 'Track Inquiry Status Online →',
            tipText: 'Quick Note: You can enter your email anytime on our Contact & Support page to view real-time status and replies of all your inquiries.',
            footerText: 'Nepal Driving License Checker · Real-time Smart License Print Verification Platform (DoTM Nepal)',
        },
        variables: [
            { name: 'name', label: 'User Name', sample: 'Dawa Sherpa' },
            { name: 'to', label: 'User Email', sample: 'user@example.com' },
            { name: 'ticketId', label: 'Reference ID', sample: 'fb_1798726075433_1cbc0444' },
            { name: 'subject', label: 'Inquiry Subject', sample: 'Problem: License Not Found / Query Issue' },
            { name: 'licenseNumber', label: 'License Number', sample: '03-30-12853324' },
            { name: 'userMessage', label: 'Original Message', sample: 'I have checked with my email and it still shows not verified.' },
            { name: 'adminNotes', label: 'Admin Reply', sample: 'Good news! Your smart license card is printed and ready for collection.' },
            { name: 'date', label: 'Updated Date (NPT)', sample: 'Dec 31, 2026, 09:34:11 PM' },
            { name: 'trackingUrl', label: 'Tracking URL', sample: 'https://license-checker.acharyanischal.com.np/feedback?email=user%40example.com&id=fb_1798726075433_1cbc0444' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#e0f2fe',
            badgeBorder: '#bae6fd',
            badgeText: '#0369a1',
            statusBg: '#ecfdf5',
            statusBorder: '#a7f3d0',
            statusColor: '#065f46',
            tagBg: '#059669',
            buttonBg: '#003893',
        },
    },
    {
        key: 'feedback_status_new',
        group: 'Support & Feedback',
        title: 'Support Reply: Pending / Update',
        description: 'Sent when an admin updates an inquiry while its status is Pending (new).',
        defaultSubject: 'Update on your inquiry [{{subject}}] - Nepal License Checker',
        defaultFields: {
            badgeText: '🇳🇵 Nepal License Checker Support',
            heading: 'Support Response to Your Inquiry',
            subheading: 'तपाईंको समस्या वा सोधपुछ सम्बन्धी एड्मिन टोलीबाट नयाँ जानकारी उपलब्ध छ।',
            statusLabel: 'STATUS UPDATE',
            statusTitle: 'SUPPORT UPDATE',
            statusNepali: 'प्रतिक्रिया सम्बन्धी जानकारी',
            greeting: 'Namaste {{name}},',
            intro: 'Our team has updated your inquiry submitted on the Nepal Driving License Checker portal.',
            buttonText: 'Track Inquiry Status Online →',
            tipText: 'Quick Note: You can enter your email anytime on our Contact & Support page to view real-time status and replies of all your inquiries.',
            footerText: 'Nepal Driving License Checker · Real-time Smart License Print Verification Platform (DoTM Nepal)',
        },
        variables: [
            { name: 'name', label: 'User Name', sample: 'Dawa Sherpa' },
            { name: 'to', label: 'User Email', sample: 'user@example.com' },
            { name: 'ticketId', label: 'Reference ID', sample: 'fb_1798726075433_1cbc0444' },
            { name: 'subject', label: 'Inquiry Subject', sample: 'Problem: License Not Found / Query Issue' },
            { name: 'licenseNumber', label: 'License Number', sample: '03-30-12853324' },
            { name: 'userMessage', label: 'Original Message', sample: 'Checking status of my license.' },
            { name: 'adminNotes', label: 'Admin Reply', sample: 'We have queued your inquiry for review.' },
            { name: 'date', label: 'Updated Date (NPT)', sample: 'Dec 31, 2026, 09:34:11 PM' },
            { name: 'trackingUrl', label: 'Tracking URL', sample: 'https://license-checker.acharyanischal.com.np/feedback?email=user%40example.com&id=fb_1798726075433_1cbc0444' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#e0f2fe',
            badgeBorder: '#bae6fd',
            badgeText: '#0369a1',
            statusBg: '#f8fafc',
            statusBorder: '#e2e8f0',
            statusColor: '#334155',
            tagBg: '#475569',
            buttonBg: '#003893',
        },
    },
    {
        key: 'feedback_confirmation',
        group: 'Support & Feedback',
        title: 'Inquiry Received Confirmation',
        description: 'Sent automatically right after a user submits a feedback or support form.',
        defaultSubject: 'Inquiry Received [{{subject}}] - Nepal License Checker',
        defaultFields: {
            badgeText: '🇳🇵 Inquiry Received · सन्देश प्राप्त भयो',
            heading: 'We Received Your Message',
            subheading: 'तपाईंको समस्या वा सोधपुछ दर्ता गरिएको छ। हाम्रो टोलीले यसको समीक्षा गर्नेछ।',
            statusTitle: 'Pending Review (नयाँ दर्ता)',
            greeting: 'Namaste {{name}},',
            intro: 'Thank you for contacting Nepal License Checker. Your inquiry has been successfully registered under the tracking reference below.',
            buttonText: 'Track Status with Your Email →',
            tipText: 'You will receive another email as soon as an admin reviews or responds to your inquiry.',
            footerText: 'Nepal Driving License Checker',
        },
        variables: [
            { name: 'name', label: 'User Name', sample: 'Dawa Sherpa' },
            { name: 'to', label: 'User Email', sample: 'user@example.com' },
            { name: 'ticketId', label: 'Reference ID', sample: 'fb_1798726075433_1cbc0444' },
            { name: 'subject', label: 'Inquiry Subject', sample: 'Problem: License Not Found / Query Issue' },
            { name: 'licenseNumber', label: 'License Number', sample: '03-30-12853324' },
            { name: 'userMessage', label: 'Original Message', sample: 'My license is not showing in the search results.' },
            { name: 'trackingUrl', label: 'Tracking URL', sample: 'https://license-checker.acharyanischal.com.np/feedback?email=user%40example.com&id=fb_1798726075433_1cbc0444' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#e0f2fe',
            badgeBorder: '#bae6fd',
            badgeText: '#0369a1',
            statusBg: '#f0f7ff',
            statusBorder: '#93c5fd',
            statusColor: '#1e3a8a',
            tagBg: '#003893',
            buttonBg: '#003893',
        },
    },
    {
        key: 'feedback_tracking',
        group: 'Support & Feedback',
        title: 'Tracking Reference Email',
        description: 'Sent manually when an admin clicks Resend Tracking Link.',
        defaultSubject: 'Your Tracking Reference No. [{{ticketId}}] - Nepal License Checker',
        defaultFields: {
            badgeText: '🇳🇵 Tracking Information · ट्र्याकिङ विवरण',
            heading: 'Your Inquiry Tracking Reference',
            subheading: 'तपाईंको सोधपुछ ट्र्याक गर्ने आधिकारिक सन्दर्भ नम्बर र पोर्टल लिङ्क।',
            greeting: 'Namaste {{name}},',
            intro: 'Here is your official tracking reference number for your inquiry regarding {{subject}}.',
            buttonText: 'Track Inquiry Status Online →',
            tipText: 'Tip: You can enter your email ({{to}}) or this reference ID anytime on our Contact & Support page to check status and replies.',
            footerText: 'Nepal Driving License Checker',
        },
        variables: [
            { name: 'name', label: 'User Name', sample: 'Dawa Sherpa' },
            { name: 'to', label: 'User Email', sample: 'user@example.com' },
            { name: 'ticketId', label: 'Reference ID', sample: 'fb_1798726075433_1cbc0444' },
            { name: 'subject', label: 'Inquiry Subject', sample: 'Problem: License Not Found / Query Issue' },
            { name: 'statusTitle', label: 'Current Status Label', sample: 'In Progress (प्रक्रियामा)' },
            { name: 'licenseNumber', label: 'License Number', sample: '03-30-12853324' },
            { name: 'adminNotes', label: 'Admin Note', sample: 'We are reviewing your record with DoTM.' },
            { name: 'userMessage', label: 'Original Message', sample: 'Please help verify my license.' },
            { name: 'trackingUrl', label: 'Tracking URL', sample: 'https://license-checker.acharyanischal.com.np/feedback?email=user%40example.com&id=fb_1798726075433_1cbc0444' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#e0f2fe',
            badgeBorder: '#bae6fd',
            badgeText: '#0369a1',
            statusBg: '#f0f7ff',
            statusBorder: '#93c5fd',
            statusColor: '#1e3a8a',
            tagBg: '#003893',
            buttonBg: '#003893',
        },
    },
    {
        key: 'license_subscription',
        group: 'License Alerts',
        title: 'Alert Subscription Confirmed',
        description: 'Sent when a user subscribes to automatic email notifications for a license number.',
        defaultSubject: '🇳🇵 Notification Confirmed: Driving License {{licenseNumber}} - Nepal License Checker',
        defaultFields: {
            badgeText: '🇳🇵 Nepal License Verification · आधिकारिक सूचना',
            heading: 'License Notification Alert Activated',
            subheading: 'तपाईंको लाइसेन्स विभागको सूचीमा छापिएर आउनासाथ तुरुन्त इमेलमा सूचना पठाइनेछ।',
            statusLabel: 'MONITORING ACTIVE',
            statusTitle: '⏳ WAITING FOR DOTM PRINT RECORD',
            statusNepali: 'लाइसेन्स हाल छपाइ प्रक्रियामा छ, प्रणालीले नियमित रूपमा जाँच गरिरहनेछ।',
            greeting: 'Namaste,',
            intro: 'You have successfully subscribed to receive automatic email notifications for Nepal Driving License {{licenseNumber}}.',
            buttonText: 'Check Current Status Online →',
            tipText: 'You do not need to check the website manually every day. As soon as DoTM prints your smart license card, we will send you an immediate email alert.',
            footerText: 'Notice: Nepal License Checker is an independent public utility portal indexing publicly published records from dotm.gov.np. This notification is purely informational and holds no legal authority.',
        },
        variables: [
            { name: 'to', label: 'Recipient Email', sample: 'user@example.com' },
            { name: 'licenseNumber', label: 'License Number', sample: '01-06-00892345' },
            { name: 'reason', label: 'Tracking Reason', sample: 'New smart card print wait' },
            { name: 'checkUrl', label: 'Check Status Link', sample: 'https://license-checker.acharyanischal.com.np/?number=01-06-00892345' },
            { name: 'unsubscribeUrl', label: 'Unsubscribe Link', sample: 'https://license-checker.acharyanischal.com.np/unsubscribe?token=sample' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#e0f2fe',
            badgeBorder: '#bae6fd',
            badgeText: '#0369a1',
            statusBg: '#eff6ff',
            statusBorder: '#bfdbfe',
            statusColor: '#1e3a8a',
            tagBg: '#2563eb',
            buttonBg: '#003893',
        },
    },
    {
        key: 'license_notification',
        group: 'License Alerts',
        title: 'License Printed & Ready Alert',
        description: 'Sent by the automated scraper cron script when a user’s smart license card is printed.',
        defaultSubject: 'Your Nepal Driving License ({{licenseNumber}}) is Printed & Ready to Collect! 🇳🇵',
        defaultFields: {
            badgeText: '🇳🇵 Nepal License Verification · आधिकारिक सूचना',
            heading: 'Good News! Your License is Printed',
            subheading: 'यातायात व्यवस्था विभाग (DoTM) को अभिलेखमा तपाईंको लाइसेन्स छापिएको भेटिएको छ।',
            statusLabel: 'DoTM Official Status',
            statusTitle: '✓ PRINTED & READY FOR COLLECTION',
            statusNepali: 'कार्ड मुद्रण भइसकेको छ, अब कार्यालयबाट संकलन गर्न सकिन्छ।',
            greeting: 'Namaste {{holderName}},',
            intro: 'Good news! Your smart driving license record has been published by the Department of Transport Management (DoTM).',
            buttonText: 'View Official Print Slip Online →',
            tipText: 'Office Hours Tip: आइतबारदेखि शुक्रबारसम्म (बिहान १०:०० - दिउँसो ३:००) सम्बन्धित यातायात कार्यालयको वितरण काउन्टरबाट कार्ड लिन सक्नुहुन्छ।',
            footerText: 'Notice: Nepal License Checker is an independent public utility portal indexing publicly published records from dotm.gov.np. This notification is purely informational and holds no legal authority.',
        },
        variables: [
            { name: 'licenseNumber', label: 'License Number', sample: '01-06-00892345' },
            { name: 'holderName', label: 'Holder Name', sample: 'RAM BAHADUR THAPA' },
            { name: 'office', label: 'Issuing Office', sample: 'Ekantakuna, Lalitpur' },
            { name: 'category', label: 'Vehicle Category', sample: 'A, B' },
            { name: 'reason', label: 'Tracking Reason', sample: 'New license' },
            { name: 'checkUrl', label: 'Verification Slip Link', sample: 'https://license-checker.acharyanischal.com.np/?number=01-06-00892345' },
            { name: 'unsubscribeUrl', label: 'Unsubscribe Link', sample: 'https://license-checker.acharyanischal.com.np/unsubscribe?token=sample' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#e0f2fe',
            badgeBorder: '#bae6fd',
            badgeText: '#0369a1',
            statusBg: '#ecfdf5',
            statusBorder: '#a7f3d0',
            statusColor: '#047857',
            tagBg: '#059669',
            buttonBg: '#003893',
        },
    },
    {
        key: 'user_otp',
        group: 'Authentication',
        title: 'Login OTP Verification Code',
        description: 'Sent when a user requests a 6-digit passwordless login code.',
        defaultSubject: '🔐 Your Nepal License Checker Login Code: {{otp}}',
        defaultFields: {
            badgeText: 'Nepal License Checker 🇳🇵',
            heading: 'Your 6-Digit Verification Code',
            subheading: 'सुरक्षित लगइन प्रमाणीकरण कोड • Secure Login Verification',
            greeting: '',
            intro: 'Use this single-use code to sign in to your Nepal License Checker user dashboard. It will expire in {{expiryMinutes}} minutes.',
            buttonText: '',
            tipText: 'सुरक्षा सुझाव (Security Warning): Never share this code with anyone. Nepal License Checker team will never ask for your code.',
            footerText: 'Nepal License Checker • Department of Transport Management (DoTM) Public Mirror',
        },
        variables: [
            { name: 'to', label: 'Recipient Email', sample: 'user@example.com' },
            { name: 'otp', label: '6-Digit OTP Code', sample: '482913' },
            { name: 'expiryMinutes', label: 'Expiry Minutes', sample: '10' },
            { name: 'siteUrl', label: 'Site URL', sample: 'https://license-checker.acharyanischal.com.np' },
        ],
        accent: {
            topBorder: '#003893',
            badgeBg: '#ffffff',
            badgeBorder: '#e2e8f0',
            badgeText: '#003893',
            statusBg: '#f8fafc',
            statusBorder: '#003893',
            statusColor: '#003893',
            tagBg: '#003893',
            buttonBg: '#003893',
        },
    },
]

export function getEmailTemplateDefinition(key: string): EmailTemplateDefinition | undefined {
    return EMAIL_TEMPLATE_DEFINITIONS.find((def) => def.key === key)
}

export function getSampleVarsForTemplate(key: EmailTemplateKey): Record<string, string> {
    const def = getEmailTemplateDefinition(key)
    const vars: Record<string, string> = {}
    if (!def) return vars
    for (const v of def.variables) {
        vars[v.name] = v.sample
    }
    return vars
}

/**
 * Generates the default HTML template string (containing {{var}} and {{#if var}} tokens)
 * from a template's simple fields. Used both as the Simple Fields renderer AND the
 * starter template when switching to Raw HTML mode.
 */
export function buildTemplateMarkupFromFields(
    key: EmailTemplateKey,
    fields: EmailTemplateFields
): { html: string; text: string } {
    const def = getEmailTemplateDefinition(key)!
    const a = def.accent
    const safeField = (v?: string) => escapeEmailHtml(v || '')

    if (key === 'user_otp') {
        const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeField(def.defaultSubject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <div style="max-width: 540px; margin: 30px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05);">
    <div style="background: linear-gradient(135deg, #003893 0%, #002666 100%); padding: 28px 24px; text-align: center;">
      <div style="display: inline-block; background-color: #ffffff; border-radius: 12px; padding: 6px; margin-bottom: 12px;">
        <img src="{{siteUrl}}/License-Checker-Nepal-logo.webp" alt="Nepal License Checker" width="48" height="48" style="display: block; border-radius: 8px;">
      </div>
      <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800;">${safeField(fields.badgeText)}</h1>
      <p style="margin: 6px 0 0; color: #cbd5e1; font-size: 13px; font-weight: 500;">${safeField(fields.subheading)}</p>
    </div>
    <div style="padding: 30px 24px; text-align: center;">
      <h2 style="margin: 0 0 10px; font-size: 17px; font-weight: 700; color: #0f172a;">${safeField(fields.heading)}</h2>
      <p style="margin: 0 0 24px; font-size: 14px; color: #475569; line-height: 1.5;">${safeField(fields.intro)}</p>
      <div style="background-color: #f8fafc; border: 2px dashed #003893; border-radius: 14px; padding: 18px 24px; margin: 0 auto 26px; display: inline-block; min-width: 260px;">
        <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 36px; font-weight: 800; letter-spacing: 0.25em; color: #003893; margin-left: 0.25em; display: block;">{{otp}}</span>
      </div>
      <div style="background-color: #fef2f2; border: 1px solid #fee2e2; border-radius: 10px; padding: 12px 16px; margin-bottom: 24px; text-align: left;">
        <p style="margin: 0; font-size: 12px; color: #991b1b; line-height: 1.5;">⚠️ ${safeField(fields.tipText)}</p>
      </div>
      <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">If you did not request this login code, you can safely ignore this email.</p>
    </div>
    <div style="background-color: #f8fafc; border-top: 1px solid #f1f5f9; padding: 18px 24px; text-align: center; font-size: 11px; color: #94a3b8;">
      <p style="margin: 0 0 6px;">${safeField(fields.footerText)}</p>
      <p style="margin: 0;"><a href="{{siteUrl}}" style="color: #003893; text-decoration: none; font-weight: 600;">Visit Website</a></p>
    </div>
  </div>
</body>
</html>`

        const text = `${fields.badgeText}\n\n${fields.heading}\n\n${fields.intro}\n\nOTP Code: {{otp}}\n\n${fields.tipText}\n\n---\n${fields.footerText}\n{{siteUrl}}`
        return { html, text }
    }

    if (
        key === 'feedback_status_in_progress' ||
        key === 'feedback_status_resolved' ||
        key === 'feedback_status_new'
    ) {
        const isInProgress = key === 'feedback_status_in_progress'
        const ctaUrl = isInProgress ? '{{replyUrl}}' : '{{trackingUrl}}'

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Support Response</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background-color: #f1f5f9; color: #1e293b; }
    table { border-collapse: collapse; }
    td { vertical-align: top; }
  </style>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%); border-top: 5px solid ${a.topBorder}; border-bottom: 1px solid #e2e8f0; padding: 30px 24px 24px; text-align: center;">
      <div style="display: inline-block; background: ${a.badgeBg}; border: 1px solid ${a.badgeBorder}; border-radius: 20px; padding: 5px 14px; font-size: 11px; font-weight: 800; color: ${a.badgeText}; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 12px;">
        ${safeField(fields.badgeText)}
      </div>
      <h1 style="margin: 0 0 6px 0; font-size: 22px; font-weight: 800; line-height: 1.3; color: #003893;">
        ${safeField(fields.heading)}
      </h1>
      <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5; font-weight: 500;">
        ${safeField(fields.subheading)}
      </p>
    </div>
    <div style="padding: 24px 24px;">
      <div style="background-color: ${a.statusBg}; border: 1px solid ${a.statusBorder}; border-radius: 12px; padding: 16px 20px; margin-bottom: 22px; text-align: center;">
        <span style="display: inline-block; background-color: ${a.tagBg}; color: #ffffff; font-size: 10px; font-weight: 800; padding: 3px 10px; border-radius: 20px; letter-spacing: 0.05em; margin-bottom: 6px;">
          ${safeField(fields.statusLabel || 'STATUS UPDATE')}
        </span>
        <div style="color: ${a.statusColor}; font-size: 17px; font-weight: 800;">
          ${safeField(fields.statusTitle)}
        </div>
        <div style="color: ${a.statusColor}; font-size: 12px; margin-top: 4px; font-weight: 600;">
          ${safeField(fields.statusNepali)}
        </div>
      </div>

      <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #1e293b;">${safeField(fields.greeting)}</p>
      <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #334155;">${safeField(fields.intro)}</p>

      {{#if adminNotes}}
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid #003893; border-radius: 10px; padding: 18px 20px; margin-bottom: 24px;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
          <h3 style="margin: 0; font-size: 13px; font-weight: 800; color: #003893; text-transform: uppercase; letter-spacing: 0.04em;">🛡️ Official Admin Response:</h3>
          <span style="font-size: 11px; color: #64748b; font-weight: 600;">{{date}} (NPT)</span>
        </div>
        <div style="font-size: 14px; color: #0f172a; line-height: 1.7; white-space: pre-wrap; word-break: break-word;">{{adminNotes}}</div>
      </div>
      {{/if}}

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: separate; border-spacing: 0; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
        <tbody>
          <tr style="background-color: #f8fafc;">
            <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #e2e8f0; width: 35%;">Reference ID :</td>
            <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; font-family: monospace; color: #003893; border-bottom: 1px solid #e2e8f0;">{{ticketId}}</td>
          </tr>
          <tr>
            <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">Inquiry Subject :</td>
            <td style="padding: 12px 16px; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #f1f5f9;">{{subject}}</td>
          </tr>
          {{#if licenseNumber}}
          <tr>
            <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">License Number :</td>
            <td style="padding: 12px 16px; font-size: 13px; font-weight: 800; font-family: monospace; color: #003893; border-bottom: 1px solid #f1f5f9;">{{licenseNumber}}</td>
          </tr>
          {{/if}}
          <tr>
            <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569;">Your Original Message :</td>
            <td style="padding: 12px 16px; font-size: 12px; font-style: italic; color: #64748b; line-height: 1.5;">"{{userMessage}}"</td>
          </tr>
        </tbody>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: ${isInProgress ? '12px' : '24px'};">
        <tr>
          <td align="center">
            <a href="${ctaUrl}" target="_blank" rel="noopener" style="display: inline-block; background: ${a.buttonBg}; color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 12px; font-size: 14px; font-weight: 800; letter-spacing: 0.02em; box-shadow: 0 4px 14px rgba(0, 56, 147, 0.3); text-align: center;">
              ${safeField(fields.buttonText)}
            </a>
          </td>
        </tr>
      </table>

      ${
          isInProgress
              ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 22px;">
        <tr>
          <td align="center" style="font-size: 12px; color: #475569; line-height: 1.6;">
            Or <a href="{{mailtoReplyUrl}}" style="color: #003893; font-weight: 700; text-decoration: underline;">reply directly via email</a> ({{supportEmail}}) with Ref ID <strong style="font-family: monospace;">{{ticketId}}</strong>.
          </td>
        </tr>
      </table>`
              : ''
      }

      <div style="background-color: #f1f5f9; border-radius: 10px; padding: 12px 16px; font-size: 12px; color: #475569; line-height: 1.6; text-align: center;">
        💡 ${safeField(fields.tipText)}
      </div>
    </div>
    <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; font-size: 11px; color: #64748b; line-height: 1.6;">
      <div>${safeField(fields.footerText)}</div>
      <div style="margin-top: 6px;">Portal: <a href="{{siteUrl}}" style="color: #003893; text-decoration: none;">{{siteUrl}}</a></div>
    </div>
  </div>
</body>
</html>`

        const text = `${fields.badgeText}\n\n${fields.greeting}\n\n${fields.intro}\n` +
            `Ref ID : {{ticketId}}\nSubject: {{subject}}\nStatus : ${fields.statusTitle || ''}\n` +
            `{{#if licenseNumber}}License: {{licenseNumber}}\n{{/if}}` +
            `Updated: {{date}} (NPT)\n\n` +
            `{{#if adminNotes}}Admin Response:\n{{adminNotes}}\n\n{{/if}}` +
            (isInProgress
                ? `Reply directly online: {{replyUrl}}\nOr email {{supportEmail}} with Ref ID {{ticketId}}.\n\n`
                : `Track status online: {{trackingUrl}}\n\n`) +
            `---\n${fields.footerText}\n{{siteUrl}}`

        return { html, text }
    }

    if (key === 'feedback_confirmation') {
        const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%); border-top: 5px solid ${a.topBorder}; border-bottom: 1px solid #e2e8f0; padding: 30px 24px 24px; text-align: center;">
      <div style="display: inline-block; background: ${a.badgeBg}; border: 1px solid ${a.badgeBorder}; border-radius: 20px; padding: 5px 14px; font-size: 11px; font-weight: 800; color: ${a.badgeText}; text-transform: uppercase; margin-bottom: 12px;">${safeField(fields.badgeText)}</div>
      <h1 style="margin: 0 0 6px 0; font-size: 22px; font-weight: 800; color: #003893;">${safeField(fields.heading)}</h1>
      <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">${safeField(fields.subheading)}</p>
    </div>
    <div style="padding: 24px;">
      <p style="margin: 0 0 14px 0; font-size: 14px; color: #1e293b;">${safeField(fields.greeting)}</p>
      <p style="margin: 0 0 20px 0; font-size: 14px; color: #334155; line-height: 1.6;">${safeField(fields.intro)}</p>
      <div style="background-color: #f0f7ff; border: 1px dashed #93c5fd; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 22px;">
        <span style="font-size: 11px; font-weight: 700; color: #1e3a8a; text-transform: uppercase;">Your Tracking Reference ID:</span>
        <div style="font-family: monospace; font-size: 18px; font-weight: 800; color: #003893; margin-top: 4px;">{{ticketId}}</div>
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9; width: 35%;">Subject :</td>
          <td style="padding: 12px 16px; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #f1f5f9;">{{subject}}</td>
        </tr>
        {{#if licenseNumber}}
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">License Number :</td>
          <td style="padding: 12px 16px; font-size: 13px; font-weight: 800; font-family: monospace; color: #003893; border-bottom: 1px solid #f1f5f9;">{{licenseNumber}}</td>
        </tr>
        {{/if}}
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569;">Initial Status :</td>
          <td style="padding: 12px 16px; font-size: 13px; font-weight: 700; color: #d97706;">${safeField(fields.statusTitle || 'Pending Review (नयाँ दर्ता)')}</td>
        </tr>
      </table>
      <div style="text-align: center; margin-bottom: 20px;">
        <a href="{{trackingUrl}}" target="_blank" rel="noopener" style="display: inline-block; background: ${a.buttonBg}; color: #ffffff !important; text-decoration: none; padding: 13px 30px; border-radius: 12px; font-size: 14px; font-weight: 800;">${safeField(fields.buttonText)}</a>
      </div>
      <div style="background-color: #f8fafc; border-radius: 10px; padding: 12px 16px; font-size: 12px; color: #64748b; text-align: center;">${safeField(fields.tipText)}</div>
    </div>
    <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 24px; text-align: center; font-size: 11px; color: #64748b;">
      ${safeField(fields.footerText)} · <a href="{{siteUrl}}" style="color: #003893;">{{siteUrl}}</a>
    </div>
  </div>
</body>
</html>`

        const text = `Inquiry Received: {{subject}}\nTracking ID: {{ticketId}}\n\n${fields.greeting}\n${fields.intro}\n\nTrack status: {{trackingUrl}}\n`
        return { html, text }
    }

    if (key === 'feedback_tracking') {
        const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%); border-top: 5px solid ${a.topBorder}; border-bottom: 1px solid #e2e8f0; padding: 30px 24px 24px; text-align: center;">
      <div style="display: inline-block; background: ${a.badgeBg}; border: 1px solid ${a.badgeBorder}; border-radius: 20px; padding: 5px 14px; font-size: 11px; font-weight: 800; color: ${a.badgeText}; text-transform: uppercase; margin-bottom: 12px;">${safeField(fields.badgeText)}</div>
      <h1 style="margin: 0 0 6px 0; font-size: 22px; font-weight: 800; color: #003893;">${safeField(fields.heading)}</h1>
      <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">${safeField(fields.subheading)}</p>
    </div>
    <div style="padding: 24px;">
      <p style="margin: 0 0 14px 0; font-size: 14px; color: #1e293b;">${safeField(fields.greeting)}</p>
      <p style="margin: 0 0 18px 0; font-size: 14px; color: #334155; line-height: 1.6;">${safeField(fields.intro)}</p>
      <div style="background-color: #f0f7ff; border: 2px dashed #93c5fd; border-radius: 14px; padding: 18px; text-align: center; margin-bottom: 22px;">
        <span style="font-size: 11px; font-weight: 800; color: #1e3a8a; text-transform: uppercase;">Tracking Reference Number:</span>
        <div style="font-family: monospace; font-size: 20px; font-weight: 900; color: #003893; margin: 6px 0;">{{ticketId}}</div>
        <div style="display: inline-block; background: #e0e7ff; color: #3730a3; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 9999px;">Current Status: {{statusTitle}}</div>
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9; width: 35%;">Subject :</td>
          <td style="padding: 12px 16px; font-size: 13px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #f1f5f9;">{{subject}}</td>
        </tr>
        {{#if licenseNumber}}
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">License Number :</td>
          <td style="padding: 12px 16px; font-size: 13px; font-weight: 800; font-family: monospace; color: #003893; border-bottom: 1px solid #f1f5f9;">{{licenseNumber}}</td>
        </tr>
        {{/if}}
        {{#if adminNotes}}
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">Admin Response :</td>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 600; color: #003893; border-bottom: 1px solid #f1f5f9; line-height: 1.5;">{{adminNotes}}</td>
        </tr>
        {{/if}}
        {{#if userMessage}}
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; font-weight: 700; color: #475569;">Original Inquiry :</td>
          <td style="padding: 12px 16px; font-size: 12px; font-style: italic; color: #64748b; line-height: 1.5;">"{{userMessage}}"</td>
        </tr>
        {{/if}}
      </table>
      <div style="text-align: center; margin-bottom: 22px;">
        <a href="{{trackingUrl}}" target="_blank" rel="noopener" style="display: inline-block; background: ${a.buttonBg}; color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 12px; font-size: 14px; font-weight: 800;">${safeField(fields.buttonText)}</a>
      </div>
      <div style="background-color: #f1f5f9; border-radius: 10px; padding: 12px 16px; font-size: 12px; color: #475569; text-align: center;">💡 ${safeField(fields.tipText)}</div>
    </div>
    <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 24px; text-align: center; font-size: 11px; color: #64748b;">
      ${safeField(fields.footerText)} · <a href="{{siteUrl}}" style="color: #003893; text-decoration: none;">{{siteUrl}}</a>
    </div>
  </div>
</body>
</html>`

        const text = `Your Tracking Reference No: {{ticketId}}\n\n${fields.greeting}\n${fields.intro}\n\nCurrent Status: {{statusTitle}}\n{{#if licenseNumber}}License Number: {{licenseNumber}}\n{{/if}}{{#if adminNotes}}Admin Note: {{adminNotes}}\n{{/if}}\nTrack live status online:\n{{trackingUrl}}\n\n---\n${fields.footerText}`
        return { html, text }
    }

    if (key === 'license_subscription') {
        const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%); border-top: 5px solid ${a.topBorder}; border-bottom: 1px solid #e2e8f0; padding: 32px 24px 26px; text-align: center;">
      <div style="display: inline-block; background: ${a.badgeBg}; border: 1px solid ${a.badgeBorder}; border-radius: 20px; padding: 5px 16px; font-size: 11px; font-weight: 800; color: ${a.badgeText}; text-transform: uppercase; margin-bottom: 12px;">${safeField(fields.badgeText)}</div>
      <h1 style="margin: 0 0 8px 0; font-size: 22px; font-weight: 800; color: #003893;">${safeField(fields.heading)}</h1>
      <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">${safeField(fields.subheading)}</p>
    </div>
    <div style="padding: 26px 24px;">
      <div style="background-color: ${a.statusBg}; border: 1px solid ${a.statusBorder}; border-radius: 12px; padding: 16px 20px; margin-bottom: 22px; text-align: center;">
        <span style="display: inline-block; background-color: ${a.tagBg}; color: #ffffff; font-size: 10px; font-weight: 800; padding: 3px 10px; border-radius: 20px; margin-bottom: 6px;">${safeField(fields.statusLabel)}</span>
        <div style="color: ${a.statusColor}; font-size: 17px; font-weight: 800;">${safeField(fields.statusTitle)}</div>
        <div style="color: ${a.statusColor}; font-size: 12px; margin-top: 4px;">${safeField(fields.statusNepali)}</div>
      </div>
      <p style="margin: 0 0 14px 0; font-size: 14px; color: #1e293b;">${safeField(fields.greeting)}</p>
      <p style="margin: 0 0 18px 0; font-size: 14px; color: #334155; line-height: 1.6;">${safeField(fields.intro)}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 22px;">
        <tr style="background-color: #f0f7ff;">
          <td style="padding: 13px 18px; width: 38%; font-size: 13px; font-weight: 700; color: #1e3a8a; border-bottom: 1px solid #e2e8f0;">License Number :</td>
          <td style="padding: 13px 18px; font-size: 15px; font-weight: 800; color: #003893; font-family: monospace; border-bottom: 1px solid #e2e8f0;">{{licenseNumber}}</td>
        </tr>
        <tr>
          <td style="padding: 12px 18px; font-size: 13px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">Notification Email :</td>
          <td style="padding: 12px 18px; font-size: 13px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #f1f5f9;">{{to}}</td>
        </tr>
        {{#if reason}}
        <tr>
          <td style="padding: 12px 18px; font-size: 13px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">Tracking Reason :</td>
          <td style="padding: 12px 18px; font-size: 13px; font-weight: 600; color: #1e3a8a; border-bottom: 1px solid #f1f5f9;">{{reason}}</td>
        </tr>
        {{/if}}
        <tr>
          <td style="padding: 12px 18px; font-size: 13px; font-weight: 700; color: #475569;">Current Status :</td>
          <td style="padding: 12px 18px; font-size: 13px; font-weight: 700; color: #d97706;">Not Yet Printed (छपाइ हुन बाँकी)</td>
        </tr>
      </table>
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 5px solid #003893; padding: 16px 18px; border-radius: 10px; margin-bottom: 22px;">
        <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.6;">💡 ${safeField(fields.tipText)}</p>
      </div>
      <div style="text-align: center; margin-bottom: 24px;">
        <a href="{{checkUrl}}" target="_blank" rel="noopener" style="display: inline-block; background: ${a.buttonBg}; color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 12px; font-size: 14px; font-weight: 800;">${safeField(fields.buttonText)}</a>
      </div>
      <div style="background-color: #fffaf0; border: 1px solid #fed7aa; border-radius: 12px; padding: 18px 20px; text-align: center;">
        <div style="font-size: 11px; font-weight: 800; color: #9a3412; text-transform: uppercase; margin-bottom: 8px;">No Longer Need This Alert?</div>
        <a href="{{unsubscribeUrl}}" target="_blank" rel="noopener" style="display: inline-block; background: #ffffff; color: #b91c1c !important; text-decoration: none; padding: 10px 22px; border-radius: 10px; font-size: 13px; font-weight: 800; border: 1px solid #fca5a5;">✕ Unsubscribe / Cancel Alert</a>
      </div>
    </div>
    <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; font-size: 10px; color: #94a3b8; line-height: 1.6;">
      <p style="margin: 0 0 8px;"><a href="{{unsubscribeUrl}}" style="color: #dc2626; font-weight: 600;">1-Click Unsubscribe</a> · <a href="{{siteUrl}}" style="color: #003893; font-weight: 600;">Visit Nepal License Checker</a></p>
      <p style="margin: 0;">${safeField(fields.footerText)}</p>
    </div>
  </div>
</body>
</html>`

        const text = `${fields.heading}\n\n${fields.greeting}\n${fields.intro}\n\nLicense Number: {{licenseNumber}}\nRecipient: {{to}}\n{{#if reason}}Tracking Reason: {{reason}}\n{{/if}}\n${fields.tipText}\n\nCheck status: {{checkUrl}}\nUnsubscribe: {{unsubscribeUrl}}\n\n---\n${fields.footerText}`
        return { html, text }
    }

    // license_notification
    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
    <div style="background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%); border-top: 5px solid ${a.topBorder}; border-bottom: 1px solid #e2e8f0; padding: 34px 24px 28px; text-align: center;">
      <div style="display: inline-block; background: ${a.badgeBg}; border: 1px solid ${a.badgeBorder}; border-radius: 20px; padding: 5px 16px; font-size: 11px; font-weight: 800; color: ${a.badgeText}; text-transform: uppercase; margin-bottom: 12px;">${safeField(fields.badgeText)}</div>
      <h1 style="margin: 0 0 8px 0; font-size: 23px; font-weight: 800; color: #003893;">${safeField(fields.heading)}</h1>
      <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.5;">${safeField(fields.subheading)}</p>
    </div>
    <div style="padding: 28px 24px;">
      <div style="background-color: ${a.statusBg}; border: 1px solid ${a.statusBorder}; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; text-align: center;">
        <div style="color: ${a.statusColor}; font-size: 11px; font-weight: 800; text-transform: uppercase; margin-bottom: 4px;">${safeField(fields.statusLabel)}</div>
        <div style="color: ${a.statusColor}; font-size: 18px; font-weight: 800;">${safeField(fields.statusTitle)}</div>
        <div style="color: ${a.statusColor}; font-size: 12px; margin-top: 4px;">${safeField(fields.statusNepali)}</div>
      </div>
      <p style="margin: 0 0 12px 0; font-size: 14px; color: #1e293b;">${safeField(fields.greeting)}</p>
      <p style="margin: 0 0 20px 0; font-size: 14px; color: #334155; line-height: 1.6;">${safeField(fields.intro)}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
        <tr style="background-color: #f0f7ff;">
          <td style="padding: 14px 18px; width: 38%; font-size: 13px; font-weight: 700; color: #1e3a8a; border-bottom: 1px solid #e2e8f0;">License Number :</td>
          <td style="padding: 14px 18px; font-size: 15px; font-weight: 800; color: #003893; font-family: monospace; border-bottom: 1px solid #e2e8f0;">{{licenseNumber}}</td>
        </tr>
        <tr>
          <td style="padding: 13px 18px; font-size: 13px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">Holder Name :</td>
          <td style="padding: 13px 18px; font-size: 14px; font-weight: 700; color: #0f172a; border-bottom: 1px solid #f1f5f9;">{{holderName}}</td>
        </tr>
        <tr>
          <td style="padding: 13px 18px; font-size: 13px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">Issuing Office :</td>
          <td style="padding: 13px 18px; font-size: 14px; font-weight: 600; color: #1e293b; border-bottom: 1px solid #f1f5f9;">{{office}}</td>
        </tr>
        <tr>
          <td style="padding: 13px 18px; font-size: 13px; font-weight: 700; color: #475569; border-bottom: 1px solid #f1f5f9;">Vehicle Category :</td>
          <td style="padding: 13px 18px; font-size: 14px; font-weight: 700; font-family: monospace; border-bottom: 1px solid #f1f5f9;">{{category}}</td>
        </tr>
        {{#if reason}}
        <tr>
          <td style="padding: 13px 18px; font-size: 13px; font-weight: 700; color: #475569;">Tracking Reason :</td>
          <td style="padding: 13px 18px; font-size: 13px; font-weight: 600; color: #1e293b;">{{reason}}</td>
        </tr>
        {{/if}}
      </table>
      <div style="background-color: #fefce8; border: 1px solid #fef08a; border-left: 5px solid #eab308; padding: 18px 20px; border-radius: 10px; margin-bottom: 24px;">
        <h4 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 800; color: #854d0e;">📋 लाइसेन्स लिन जाँदा लैजानुपर्ने कागजातहरू (Checklist):</h4>
        <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #713f12; line-height: 1.7;">
          <li><strong>सक्कल नेपाली नागरिकता</strong> (Original Nepali Citizenship Certificate)</li>
          <li><strong>राजस्व तिरेको सक्कल रसिद</strong> (Original Revenue Payment Voucher)</li>
          <li><strong>पुरानो लाइसेन्स कार्ड</strong> (Old Driving License Card - नवीकरण वा वर्ग थप भएमा)</li>
          <li><strong>प्रिन्ट स्लिप</strong> (Online Verification Slip or Token screenshot)</li>
        </ul>
      </div>
      <div style="text-align: center; margin-bottom: 20px;">
        <a href="{{checkUrl}}" target="_blank" rel="noopener" style="display: inline-block; background: ${a.buttonBg}; color: #ffffff !important; text-decoration: none; padding: 15px 36px; border-radius: 12px; font-size: 15px; font-weight: 800;">${safeField(fields.buttonText)}</a>
      </div>
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; text-align: center; font-size: 12px; color: #64748b;">💡 ${safeField(fields.tipText)}</div>
    </div>
    <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; font-size: 10px; color: #94a3b8; line-height: 1.6;">
      <p style="margin: 0 0 8px;"><a href="{{unsubscribeUrl}}" style="color: #dc2626; font-weight: 600;">Cancel or Unsubscribe</a> · <a href="{{siteUrl}}" style="color: #003893; font-weight: 600;">Visit Nepal License Checker</a></p>
      <p style="margin: 0;">${safeField(fields.footerText)}</p>
    </div>
  </div>
</body>
</html>`

    const text = `${fields.heading}\n\n${fields.greeting}\n${fields.intro}\n\nStatus: ${fields.statusTitle}\nLicense Number: {{licenseNumber}}\nHolder Name: {{holderName}}\nIssuing Office: {{office}}\nVehicle Category: {{category}}\n{{#if reason}}Tracking Reason: {{reason}}\n{{/if}}\n${fields.tipText}\n\nView print slip: {{checkUrl}}\nUnsubscribe: {{unsubscribeUrl}}\n\n---\n${fields.footerText}`
    return { html, text }
}
