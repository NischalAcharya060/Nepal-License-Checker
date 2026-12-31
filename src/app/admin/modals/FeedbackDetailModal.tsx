// src/app/admin/modals/FeedbackDetailModal.tsx
'use client'

import { useState, useEffect } from 'react'
import { FeedbackLog, FeedbackReplyItem, FeedbackStatus } from '../types'
import { FEEDBACK_CATEGORIES } from '@/lib/feedback'
import { formatNepalDateTime } from '@/lib/cronHelper'
import { formatTimeAgo, maskLicenseNumber, maskIpAddress } from '../helpers'

export interface FeedbackDetailModalProps {
    feedback: FeedbackLog | null
    onClose: () => void
    onSelectFeedback?: (feedback: FeedbackLog) => void
    privacyMode?: boolean
    onToggleStatus?: (id: string, currentStatus: FeedbackStatus) => Promise<void>
    onSetStatus?: (id: string, status: FeedbackStatus) => Promise<void>
    onSendTrackingEmail?: (id: string) => Promise<boolean>
    onSaveReply?: (params: {
        id: string
        status: FeedbackStatus
        adminNotes: string
        sendEmail: boolean
    }) => Promise<boolean>
}

interface EmailHistoryItem {
    id: string
    recipient: string
    subject: string
    template_type: string
    reference_id?: string | null
    status: string
    provider: string
    message_id?: string | null
    snippet?: string | null
    created_at: number
}

const QUICK_TEMPLATES = [
    {
        label: 'DoTM Verified',
        badge: 'In Progress',
        text: 'Namaste! We have verified your driving license details with the Department of Transport Management (DoTM) records. Your record is confirmed and printing/distribution is in progress. Please check the portal periodically for updates.',
        textNe: 'नमस्ते! हामीले यातायात व्यवस्था विभाग (DoTM) को अभिलेखमा तपाईंको सवारी चालक अनुमतिपत्र विवरण प्रमाणित गरिसकेका छौं। तपाईंको विवरण पुष्टि भएको छ र कार्ड छपाइ तथा वितरण प्रक्रियामा छ। कृपया समय-समयमा पोर्टलमा अद्यावधिक जाँच गर्नुहोला।',
        status: 'in_progress' as FeedbackStatus,
    },
    {
        label: 'Ready for Collection',
        badge: 'Resolved',
        text: 'Good news! Your driving license smart card is printed and ready for collection. Please visit your designated Transport Management Office with your original Nepali citizenship and revenue payment voucher to collect your card.',
        textNe: 'खुसीको खबर! तपाईंको स्मार्ट सवारी चालक अनुमतिपत्र कार्ड छपाइ भई संकलनका लागि तयार भइसकेको छ। कृपया आफ्नो सक्कल नेपाली नागरिकता प्रमाणपत्र र राजस्व भुक्तानी रसिदसहित सम्बन्धित यातायात व्यवस्था कार्यालयमा गई कार्ड संकलन गर्नुहोला।',
        status: 'resolved' as FeedbackStatus,
    },
    {
        label: 'Printing in Queue',
        badge: 'In Progress',
        text: 'Your driving license smart card printing is currently in queue at the central DoTM facility. You can track updates on our portal. We will notify you as soon as the status changes.',
        textNe: 'तपाईंको स्मार्ट सवारी चालक अनुमतिपत्र कार्ड हाल केन्द्रीय यातायात व्यवस्था विभाग (DoTM) मा छपाइको प्रतीक्षा सूची (Queue) मा रहेको छ। तपाईंले हाम्रो पोर्टलमार्फत अद्यावधिक अवस्था हेर्न सक्नुहुन्छ। अवस्था परिवर्तन हुनेबित्तिकै हामी तपाईंलाई जानकारी गराउनेछौं।',
        status: 'in_progress' as FeedbackStatus,
    },
    {
        label: 'Email Alert Active',
        badge: 'Resolved',
        text: 'We have checked our email notification system. Your email subscription is active. As soon as your smart license card is printed by DoTM, you will receive an automatic email notification.',
        textNe: 'हामीले हाम्रो इमेल सूचना प्रणाली जाँच गरिसकेका छौं। तपाईंको इमेल अलर्ट सदस्यता सक्रिय छ। यातायात व्यवस्था विभाग (DoTM) बाट तपाईंको स्मार्ट लाइसेन्स कार्ड छपाइ हुनेबित्तिकै तपाईंलाई स्वचालित इमेल सूचना प्राप्त हुनेछ।',
        status: 'resolved' as FeedbackStatus,
    },
    {
        label: 'Investigated & Fixed',
        badge: 'Resolved',
        text: 'Thank you for reporting this issue. Our technical team has investigated and resolved the issue. Please verify again on the license search portal. If you still encounter issues, feel free to reply or submit another inquiry.',
        textNe: 'यो समस्या जानकारी गराउनुभएकोमा धन्यवाद। हाम्रो प्राविधिक टोलीले जाँच गरी समस्या समाधान गरिसकेको छ। कृपया लाइसेन्स खोजी पोर्टलमा पुनः जाँच गर्नुहोला। यदि अझै समस्या देखिएमा कृपया जवाफ पठाउनुहोस् वा अर्को सोधपुछ पेश गर्नुहोला।',
        status: 'resolved' as FeedbackStatus,
    },
    {
        label: 'More Info Needed',
        badge: 'In Progress',
        text: 'To help investigate your inquiry further, could you please provide your Application/Token number, registered mobile number, or date of biometric verification? You can reply directly to this email.',
        textNe: 'तपाईंको सोधपुछबारे थप जाँच गर्नका लागि कृपया तपाईंको आवेदन/टोकन नम्बर, दर्ता भएको मोबाइल नम्बर, वा बायोमेट्रिक प्रमाणीकरण मिति उपलब्ध गराउन सक्नुहुन्छ? तपाईंले यसै इमेलमा सिधै जवाफ पठाउन सक्नुहुन्छ।',
        status: 'in_progress' as FeedbackStatus,
    },
    {
        label: 'Pre-System / Old Record',
        badge: 'Resolved',
        text: 'If you applied for your driving license before this system was launched, your license may have already been printed. However, your license number may not be available in our system because we do not have records from previous dates.\n\nPlease note that this is not the official government portal for driving license services. It is only a license status-checking platform designed to help users check their license status.\n\nYou can directly visit your respective Transport Management Office to inquire about your license status and get further information.',
        textNe: 'यदि तपाईंले यो प्रणाली सञ्चालनमा आउनुभन्दा अगाडि नै सवारी चालक अनुमतिपत्रका लागि आवेदन दिनुभएको हो भने, तपाईंको लाइसेन्स छापिइसकेको हुन सक्छ। तर, पुराना मितिहरूको विवरण हाम्रो प्रणालीमा उपलब्ध नभएकाले तपाईंको लाइसेन्स नम्बर यहाँ देखिएको नहुन सक्छ।\n\nकृपया ध्यान दिनुहोस्, यो सवारी चालक अनुमतिपत्रसम्बन्धी सरकारी आधिकारिक पोर्टल होइन। यो केवल लाइसेन्सको अवस्था (छापिएको वा नछापिएको) जाँच गर्न सहयोग गर्ने एउटा प्लेटफर्म मात्र हो।\n\nआफ्नो लाइसेन्सको अवस्थाबारे थप जानकारी लिन तपाईं आफ्नो सम्बन्धित यातायात व्यवस्था कार्यालयमा सिधै सम्पर्क गर्न वा कार्यालयमा उपस्थित भई बुझ्न सक्नुहुन्छ।',
        status: 'resolved' as FeedbackStatus,
    },
    {
        label: 'DOB Correction',
        badge: 'Resolved',
        text: 'This system does not provide services for correcting date of birth on driving licenses. To correct your date of birth, kindly visit your respective Transport Management Office with the necessary documents. They will guide you through the correction process.',
        textNe: 'यस प्रणालीबाट सवारी चालक अनुमतिपत्रमा जन्ममिति सच्याउने सेवा उपलब्ध छैन। जन्ममिति सच्याउन आवश्यक कागजातसहित आफ्नो सम्बन्धित यातायात व्यवस्था कार्यालयमा जानुहोस्। त्यहाँबाट तपाईंलाई आवश्यक प्रक्रिया र जानकारी उपलब्ध गराइनेछ।',
        status: 'resolved' as FeedbackStatus,
    },
    {
        label: 'Printing Delay',
        badge: 'In Progress',
        text: 'Your driving license smart card is currently in the printing queue at the central Department of Transport Management (DoTM) facility. You can continue tracking its status through our portal. We will notify you as soon as there is any status update.\n\nWe understand your concern regarding the delay in printing your license. However, please note that this platform is only a driving license status checker, not an official government portal. We do not handle the printing process or have any control over printing schedules.\n\nFor further information regarding the printing delay, you can contact or directly visit your respective Transport Management Office.',
        textNe: 'तपाईंको सवारी चालक अनुमतिपत्रको स्मार्ट कार्ड हाल यातायात व्यवस्था विभागको केन्द्रीय कार्यालयमा छपाइको प्रतीक्षामा रहेको छ। तपाईं हाम्रो पोर्टलमार्फत आफ्नो लाइसेन्सको अवस्था जाँच गरिरहन सक्नुहुन्छ। अवस्थाबारे कुनै नयाँ जानकारी प्राप्त हुनासाथ हामी तपाईंलाई सूचित गर्नेछौँ।\n\nलाइसेन्स छपाइमा भएको ढिलाइप्रति हामी तपाईंको चिन्ता बुझ्छौँ। तर, कृपया ध्यान दिनुहोस्, यो प्लेटफर्म केवल सवारी चालक अनुमतिपत्रको अवस्था जाँच गर्ने माध्यम मात्र हो, सरकारी आधिकारिक पोर्टल होइन। हामीले लाइसेन्स छपाइ गर्ने वा छपाइ प्रक्रियालाई नियन्त्रण गर्ने काम गर्दैनौँ।\n\nछपाइमा भएको ढिलाइबारे थप जानकारी लिन आफ्नो सम्बन्धित यातायात व्यवस्था कार्यालयमा सम्पर्क गर्नुहोस् वा सिधै कार्यालयमा गएर बुझ्नुहोस्।',
        status: 'in_progress' as FeedbackStatus,
    },
    {
        label: 'Not Printed / Backlog',
        badge: 'In Progress',
        text: 'Your driving license is currently in the printing queue at the central Department of Transport Management (DoTM) facility. This does not necessarily mean there is any problem with your license. Printing may take time due to processing delays or a backlog.\n\nPlease note that our platform only provides license status-checking services. We do not handle or control the printing process.\n\nYou can contact or visit your respective Transport Management Office for more details. We will notify you as soon as your license status is updated.',
        textNe: 'तपाईंको सवारी चालक अनुमतिपत्र हाल यातायात व्यवस्था विभागको केन्द्रीय कार्यालयमा छपाइको प्रतीक्षामा रहेको छ। यसको अर्थ तपाईंको लाइसेन्समा कुनै समस्या छ भन्ने होइन। प्रक्रिया पूरा हुन समय लाग्ने वा छपाइको चाप बढी हुने कारणले ढिलाइ भएको हुन सक्छ।\n\nकृपया ध्यान दिनुहोस्, हाम्रो प्लेटफर्मले लाइसेन्सको अवस्था जाँच गर्ने सेवा मात्र प्रदान गर्दछ। हामीले लाइसेन्स छपाइ गर्ने वा छपाइ प्रक्रियालाई नियन्त्रण गर्ने काम गर्दैनौँ।\n\nथप जानकारीका लागि आफ्नो सम्बन्धित यातायात व्यवस्था कार्यालयमा सम्पर्क गर्नुहोस् वा सिधै कार्यालयमा जानुहोस्। लाइसेन्सको अवस्थामा कुनै परिवर्तन आएमा हामी तपाईंलाई सूचित गर्नेछौँ।',
        status: 'in_progress' as FeedbackStatus,
    },
    {
        label: 'Ask Trial Date',
        badge: 'In Progress',
        text: 'When did you pass your driving license trial examination? Please share the date so we can better understand your issue and guide you accordingly.\n\nAlso, please note that this is not an official government portal. Our platform is only a driving license status checker that provides information based on publicly available data from the Department of Transport Management (DoTM). We do not manage license records or control the license issuance and printing process.',
        textNe: 'तपाईंले सवारी चालक अनुमतिपत्रको ट्रायल परीक्षा कहिले पास गर्नुभएको हो? कृपया मिति उपलब्ध गराउनुहोस्, जसले गर्दा हामी तपाईंको समस्या अझ राम्ररी बुझेर उपयुक्त मार्गदर्शन गर्न सकौँ।\n\nसाथै, कृपया ध्यान दिनुहोस् कि यो सरकारी आधिकारिक पोर्टल होइन। हाम्रो प्लेटफर्म यातायात व्यवस्था विभाग (DoTM) बाट सार्वजनिक रूपमा उपलब्ध विवरणका आधारमा लाइसेन्सको अवस्था जाँच गर्ने सेवा मात्र हो। हामीले लाइसेन्सको अभिलेख व्यवस्थापन गर्ने वा लाइसेन्स जारी तथा छपाइ प्रक्रियालाई नियन्त्रण गर्ने काम गर्दैनौँ।',
        status: 'in_progress' as FeedbackStatus,
    },
    {
        label: 'Describe Issue',
        badge: 'In Progress',
        text: 'To help us investigate your inquiry further, could you please describe your issue in detail?',
        textNe: 'तपाईंको समस्याबारे थप जानकारी लिन कृपया आफ्नो समस्या विस्तृत रूपमा बताइदिनुहोस्।',
        status: 'in_progress' as FeedbackStatus,
    },
    {
        label: 'Maintenance Notice',
        badge: 'Resolved',
        text: '📢 Scheduled Maintenance Notice\n\nWe are currently receiving a high number of daily requests, so we are upgrading and migrating our website to a new hosting server to improve performance, stability, and reliability.\n\nAs part of this process, our website will be temporarily unavailable for approximately 1 hour tomorrow.\n\nWe apologize for the inconvenience and appreciate your patience and understanding.\n\nThank you for using our Driving License Status Checker!\n— Team License Checker',
        textNe: '📢 निर्धारित मर्मतसम्भार सूचना\n\nहामीले दैनिक रूपमा धेरै अनुरोधहरू प्राप्त गरिरहेका छौँ। त्यसैले वेबसाइटको कार्यक्षमता, गति र स्थिरता अझ राम्रो बनाउन हाल हामी वेबसाइटलाई नयाँ होस्टिङ सर्भरमा स्थानान्तरण गर्दैछौँ।\n\nयस प्रक्रियाका कारण भोलि करिब १ घण्टाका लागि हाम्रो वेबसाइट अस्थायी रूपमा बन्द रहनेछ।\n\nयसबाट पर्न जाने असुविधाप्रति हामी क्षमाप्रार्थी छौँ। तपाईंहरूको धैर्यता र सहयोगका लागि धन्यवाद।\n\nहाम्रो Driving License Status Checker प्रयोग गर्नुभएकोमा धन्यवाद!\n— Team License Checker',
        status: 'resolved' as FeedbackStatus,
    },
]

export default function FeedbackDetailModal({
    feedback,
    onClose,
    onSelectFeedback,
    privacyMode = true,
    onToggleStatus,
    onSetStatus,
    onSendTrackingEmail,
    onSaveReply,
}: FeedbackDetailModalProps) {
    const [selectedStatus, setSelectedStatus] = useState<FeedbackStatus>('new')
    const [replyText, setReplyText] = useState('')
    const [sendEmail, setSendEmail] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [isSendingTracking, setIsSendingTracking] = useState(false)
    const [isFetchingEmails, setIsFetchingEmails] = useState(false)
    const [isFetchingPrevious, setIsFetchingPrevious] = useState(false)
    const [statusMessage, setStatusMessage] = useState<{ text: string; isError?: boolean } | null>(null)
    const [emailHistory, setEmailHistory] = useState<EmailHistoryItem[]>([])
    const [threadReplies, setThreadReplies] = useState<FeedbackReplyItem[]>([])
    const [isFetchingReplies, setIsFetchingReplies] = useState(false)
    const [showThreadReplies, setShowThreadReplies] = useState(true)
    const [previousQueries, setPreviousQueries] = useState<FeedbackLog[]>([])
    const [showEmailHistory, setShowEmailHistory] = useState(true)
    const [showPreviousQueries, setShowPreviousQueries] = useState(true)
    const [copiedField, setCopiedField] = useState<string | null>(null)
    const [localRevealPrivacy, setLocalRevealPrivacy] = useState(false)
    const [templateLang, setTemplateLang] = useState<'both' | 'en' | 'ne'>('both')

    // AI Reply Generator state
    const [isGeneratingAi, setIsGeneratingAi] = useState(false)
    const [aiError, setAiError] = useState<string | null>(null)
    const [aiMeta, setAiMeta] = useState<{
        modelUsed?: string
        suggestedStatus?: FeedbackStatus
        summary?: string
    } | null>(null)
    const [aiHint, setAiHint] = useState('')
    const [showAiHint, setShowAiHint] = useState(false)
    const [previousReplyBeforeAi, setPreviousReplyBeforeAi] = useState<string | null>(null)

    // Live DOTM Database Verification Bridge
    const [dbCheckLoading, setDbCheckLoading] = useState(false)
    const [dbCheckResult, setDbCheckResult] = useState<{
        searched: boolean
        found: boolean
        data?: {
            holder_name: string
            office: string
            category: string
            license_number: string
        } | null
        error?: string | null
    } | null>(null)

    // Adjust state when feedback selection changes
    const [prevFeedbackId, setPrevFeedbackId] = useState<string | null>(null)
    if (feedback && feedback.id !== prevFeedbackId) {
        setPrevFeedbackId(feedback.id)
        setSelectedStatus(feedback.status || 'new')
        // Start with a fresh composer when replying to a user follow-up so admin sees history above
        setReplyText(feedback.last_reply_sender === 'user' ? '' : feedback.admin_notes || '')
        setSendEmail(true)
        setStatusMessage(null)
        setLocalRevealPrivacy(false)
        setDbCheckResult(null)
        setThreadReplies([])
        setShowThreadReplies(true)
        setIsFetchingReplies(true)
        setPreviousQueries([])
        setShowPreviousQueries(true)
        setIsFetchingPrevious(Boolean(feedback.email || feedback.license_number))
        setIsGeneratingAi(false)
        setAiError(null)
        setAiMeta(null)
        setAiHint('')
        setShowAiHint(false)
        setPreviousReplyBeforeAi(null)
    }

    // Handle Escape key to close modal
    useEffect(() => {
        if (!feedback) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [feedback, onClose])

    // Prevent background scrolling while modal is open
    useEffect(() => {
        if (!feedback) return
        const originalOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = originalOverflow
        }
    }, [feedback])

    // Copy to clipboard helper
    const handleCopy = (text: string, fieldName: string) => {
        if (!text) return
        navigator.clipboard.writeText(text)
        setCopiedField(fieldName)
        setTimeout(() => setCopiedField(null), 2000)
    }

    // Live DB Verification query
    const handleCheckLiveDb = async () => {
        if (!feedback?.license_number || dbCheckLoading) return
        setDbCheckLoading(true)
        try {
            const res = await fetch(`/api/admin/license?number=${encodeURIComponent(feedback.license_number)}`, {
                cache: 'no-store',
            })
            const data = await res.json()
            if (res.ok && data.status === 'success' && data.data) {
                setDbCheckResult({
                    searched: true,
                    found: true,
                    data: data.data,
                })
            } else {
                setDbCheckResult({
                    searched: true,
                    found: false,
                    error: data.error || data.message || 'License not found in printed records',
                })
            }
        } catch {
            setDbCheckResult({
                searched: true,
                found: false,
                error: 'Could not connect to database',
            })
        } finally {
            setDbCheckLoading(false)
        }
    }

    const applyDbResultToReply = () => {
        if (dbCheckResult?.found && dbCheckResult.data) {
            const tpl = `Namaste ${feedback?.name || 'Citizen'}! We verified your driving license (${dbCheckResult.data.license_number}) in the official DOTM database. Your smart card has been PRINTED and is ready for collection at ${dbCheckResult.data.office} for vehicle categories: ${dbCheckResult.data.category}. Please bring your original citizenship card and revenue payment voucher.`
            setReplyText(tpl)
            setSelectedStatus('resolved')
        } else if (dbCheckResult?.searched && !dbCheckResult.found) {
            const name = feedback?.name?.trim()
            const greetingEn = name ? `Namaste ${name}!` : 'Namaste!'
            const greetingNe = name ? `नमस्ते ${name}!` : 'नमस्ते!'
            const licenseNo = feedback?.license_number?.trim() || 'provided'
            const textEn = `${greetingEn} We checked your driving license number (${licenseNo}) in our system, and it is not found in the printed list yet.\n\nThis usually means your smart card has not been printed yet and may still be in the printing queue at DoTM. Please check again on our portal later, and make sure the license number you entered is correct.\n\nPlease note that this is only a license status-checking platform, not the official government portal. For more details, you can visit or contact your respective Transport Management Office.`
            const textNe = `${greetingNe} हामीले तपाईंको सवारी चालक अनुमतिपत्र नम्बर (${licenseNo}) हाम्रो प्रणालीमा जाँच गर्यौँ, तर यो हाल छापिएको सूचीमा भेटिएन।\n\nयसको अर्थ तपाईंको स्मार्ट कार्ड अझै छापिएको छैन र यातायात व्यवस्था विभाग (DoTM) मा छपाइको प्रतीक्षामा हुन सक्छ। कृपया पछि हाम्रो पोर्टलमा पुनः जाँच गर्नुहोला र तपाईंले हाल्नुभएको लाइसेन्स नम्बर सही छ भनी सुनिश्चित गर्नुहोला।\n\nकृपया ध्यान दिनुहोस्, यो केवल लाइसेन्सको अवस्था जाँच गर्ने प्लेटफर्म मात्र हो, सरकारी आधिकारिक पोर्टल होइन। थप जानकारीका लागि तपाईं आफ्नो सम्बन्धित यातायात व्यवस्था कार्यालयमा सम्पर्क गर्न वा सिधै कार्यालयमा गई बुझ्न सक्नुहुन्छ।`
            const formattedText =
                templateLang === 'en'
                    ? textEn
                    : templateLang === 'ne'
                    ? textNe
                    : `${textEn}\n\n${textNe}`
            setReplyText(formattedText)
            setSelectedStatus('in_progress')
        }
    }

    // Fetch conversation thread replies for this ticket
    useEffect(() => {
        if (!feedback?.id) return
        let isMounted = true
        fetch(`/api/admin/feedback/replies?feedbackId=${encodeURIComponent(feedback.id)}`, {
            cache: 'no-store',
        })
            .then((res) => res.json())
            .then((data) => {
                if (!isMounted) return
                if (data.status === 'success' && Array.isArray(data.data?.replies)) {
                    setThreadReplies(data.data.replies)
                } else {
                    setThreadReplies([])
                }
            })
            .catch(() => {
                if (isMounted) setThreadReplies([])
            })
            .finally(() => {
                if (isMounted) setIsFetchingReplies(false)
            })

        return () => {
            isMounted = false
        }
    }, [feedback?.id])

    const loadThreadReplies = async () => {
        if (!feedback?.id || isFetchingReplies) return
        setIsFetchingReplies(true)
        try {
            const res = await fetch(`/api/admin/feedback/replies?feedbackId=${encodeURIComponent(feedback.id)}`, {
                cache: 'no-store',
            })
            const data = await res.json()
            if (data.status === 'success' && Array.isArray(data.data?.replies)) {
                setThreadReplies(data.data.replies)
            }
        } catch {
            // ignore
        } finally {
            setIsFetchingReplies(false)
        }
    }

    // Fetch previous emails sent to this recipient/ticket on load or feedback change
    useEffect(() => {
        if (!feedback?.email || !feedback?.id) return
        const email = feedback.email
        const ticketId = feedback.id

        let isMounted = true
        fetch(`/api/admin/feedback/emails?email=${encodeURIComponent(email)}&ticketId=${encodeURIComponent(ticketId)}`)
            .then((res) => res.json())
            .then((data) => {
                if (!isMounted) return
                if (data.status === 'success' && Array.isArray(data.data?.logs)) {
                    setEmailHistory(data.data.logs)
                } else {
                    setEmailHistory([])
                }
            })
            .catch(() => {
                if (isMounted) setEmailHistory([])
            })

        return () => {
            isMounted = false
        }
    }, [feedback?.id, feedback?.email])

    // Fetch user's previous feedback/queries by email (and license number if present)
    useEffect(() => {
        if (!feedback?.id || (!feedback?.email && !feedback?.license_number)) return
        const params = new URLSearchParams()
        if (feedback.email) params.set('email', feedback.email)
        if (feedback.license_number) params.set('licenseNumber', feedback.license_number)
        params.set('excludeId', feedback.id)

        let isMounted = true
        fetch(`/api/admin/feedback/history?${params.toString()}`)
            .then((res) => res.json())
            .then((data) => {
                if (!isMounted) return
                if (data.status === 'success' && Array.isArray(data.data?.logs)) {
                    setPreviousQueries(data.data.logs)
                } else {
                    setPreviousQueries([])
                }
            })
            .catch(() => {
                if (isMounted) setPreviousQueries([])
            })
            .finally(() => {
                if (isMounted) setIsFetchingPrevious(false)
            })

        return () => {
            isMounted = false
        }
    }, [feedback?.id, feedback?.email, feedback?.license_number])

    const loadPreviousQueries = async () => {
        if (!feedback?.id || (!feedback?.email && !feedback?.license_number) || isFetchingPrevious) return
        setIsFetchingPrevious(true)
        try {
            const params = new URLSearchParams()
            if (feedback.email) params.set('email', feedback.email)
            if (feedback.license_number) params.set('licenseNumber', feedback.license_number)
            params.set('excludeId', feedback.id)

            const res = await fetch(`/api/admin/feedback/history?${params.toString()}`)
            const data = await res.json()
            if (data.status === 'success' && Array.isArray(data.data?.logs)) {
                setPreviousQueries(data.data.logs)
            } else {
                setPreviousQueries([])
            }
        } catch {
            setPreviousQueries([])
        } finally {
            setIsFetchingPrevious(false)
        }
    }

    // Manual reload for refresh button or after sending emails
    const loadEmailHistory = async () => {
        if (!feedback?.email || !feedback?.id || isFetchingEmails) return
        setIsFetchingEmails(true)
        try {
            const res = await fetch(
                `/api/admin/feedback/emails?email=${encodeURIComponent(feedback.email)}&ticketId=${encodeURIComponent(feedback.id)}`
            )
            const data = await res.json()
            if (data.status === 'success' && Array.isArray(data.data?.logs)) {
                setEmailHistory(data.data.logs)
            } else {
                setEmailHistory([])
            }
        } catch {
            setEmailHistory([])
        } finally {
            setIsFetchingEmails(false)
        }
    }

    const handleSendTracking = async () => {
        if (!feedback || isSendingTracking) return
        setIsSendingTracking(true)
        setStatusMessage(null)

        try {
            if (onSendTrackingEmail) {
                const ok = await onSendTrackingEmail(feedback.id)
                if (ok) {
                    setStatusMessage({
                        text: `Tracking reference number (${feedback.id}) successfully emailed to ${feedback.email}!`,
                    })
                    loadEmailHistory()
                } else {
                    setStatusMessage({ text: 'Failed to send tracking email.', isError: true })
                }
            }
        } catch {
            setStatusMessage({ text: 'An unexpected error occurred while sending tracking email.', isError: true })
        } finally {
            setIsSendingTracking(false)
        }
    }

    if (!feedback) return null

    const categoryItem = FEEDBACK_CATEGORIES.find((c) => c.id === feedback.category)
    const categoryLabel = categoryItem?.label || feedback.category
    const isProblemType = categoryItem?.isProblem ?? (feedback.category.includes('problem') || feedback.category.includes('issue'))

    // Effective privacy mode for this modal
    const effectivePrivacy = privacyMode && !localRevealPrivacy

    // Public tracking link
    const trackingPublicUrl = `/feedback?email=${encodeURIComponent(feedback.email)}&id=${encodeURIComponent(feedback.id)}`

    // Avatar initials
    const initials = feedback.name
        ? feedback.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2)
        : 'U'

    const handleApplyTemplate = (tpl: typeof QUICK_TEMPLATES[0]) => {
        const formattedText =
            templateLang === 'en'
                ? tpl.text
                : templateLang === 'ne'
                ? tpl.textNe
                : `${tpl.text}\n\n${tpl.textNe}`
        setReplyText(formattedText)
        setSelectedStatus(tpl.status)
    }

    const handleStatusOnly = async (statusToSet: FeedbackStatus) => {
        if (!feedback) return
        setIsSaving(true)
        setStatusMessage(null)

        try {
            const trimmedReply = replyText.trim()
            const existingNotes = (feedback.admin_notes || '').trim()

            if (onSaveReply && trimmedReply.length > 0 && trimmedReply !== existingNotes) {
                const ok = await onSaveReply({
                    id: feedback.id,
                    status: statusToSet,
                    adminNotes: trimmedReply,
                    sendEmail: false,
                })
                if (ok) {
                    setSelectedStatus(statusToSet)
                    setStatusMessage({
                        text: `Status updated to "${statusToSet === 'in_progress' ? 'In Progress' : statusToSet === 'resolved' ? 'Resolved' : 'Pending'}"!`,
                    })
                    setTimeout(() => {
                        onClose()
                    }, 800)
                } else {
                    setStatusMessage({ text: 'Failed to update status.', isError: true })
                }
            } else if (onSetStatus) {
                await onSetStatus(feedback.id, statusToSet)
                setSelectedStatus(statusToSet)
                setStatusMessage({
                    text: `Status updated to "${statusToSet === 'in_progress' ? 'In Progress' : statusToSet === 'resolved' ? 'Resolved' : 'Pending'}"!`,
                })
                setTimeout(() => {
                    onClose()
                }, 800)
            } else if (onSaveReply) {
                const ok = await onSaveReply({
                    id: feedback.id,
                    status: statusToSet,
                    adminNotes: trimmedReply || feedback.admin_notes || '',
                    sendEmail: false,
                })
                if (ok) {
                    setSelectedStatus(statusToSet)
                    setStatusMessage({
                        text: `Status updated to "${statusToSet === 'in_progress' ? 'In Progress' : statusToSet === 'resolved' ? 'Resolved' : 'Pending'}"!`,
                    })
                    setTimeout(() => {
                        onClose()
                    }, 800)
                } else {
                    setStatusMessage({ text: 'Failed to update status.', isError: true })
                }
            } else if (onToggleStatus) {
                await onToggleStatus(feedback.id, statusToSet)
                onClose()
            }
        } catch {
            setStatusMessage({ text: 'An unexpected error occurred while updating status.', isError: true })
        } finally {
            setIsSaving(false)
        }
    }

    const handleGenerateAiReply = async () => {
        if (!feedback || isGeneratingAi || isSaving) return
        setIsGeneratingAi(true)
        setAiError(null)

        try {
            const res = await fetch('/api/admin/feedback/ai-reply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: feedback.id,
                    language: templateLang,
                    hint: aiHint.trim() || undefined,
                    dbCheckResult: dbCheckResult?.searched
                        ? {
                              found: dbCheckResult.found,
                              holderName: dbCheckResult.data?.holder_name || null,
                              office: dbCheckResult.data?.office || null,
                              category: dbCheckResult.data?.category || null,
                              licenseNumber: dbCheckResult.data?.license_number || null,
                              error: dbCheckResult.error || null,
                          }
                        : undefined,
                }),
            })

            const data = await res.json().catch(() => null)
            if (!res.ok || data?.status !== 'success' || !data?.data?.reply) {
                setAiError(data?.error || 'Could not generate an AI reply. Please try again.')
                return
            }

            const generatedReply = String(data.data.reply)
            if (replyText.trim() && replyText !== generatedReply) {
                setPreviousReplyBeforeAi(replyText)
            }
            setReplyText(generatedReply)
            setAiMeta({
                modelUsed: data.data.modelUsed,
                suggestedStatus: data.data.suggestedStatus,
                summary: data.data.summary,
            })
        } catch {
            setAiError('Network error while contacting AI reply service. Please try again.')
        } finally {
            setIsGeneratingAi(false)
        }
    }

    const handleUndoAiReply = () => {
        if (previousReplyBeforeAi === null) return
        setReplyText(previousReplyBeforeAi)
        setPreviousReplyBeforeAi(null)
        setAiMeta(null)
    }

    const handleSave = async () => {
        if (!feedback) return
        setIsSaving(true)
        setStatusMessage(null)

        try {
            if (onSaveReply) {
                const effectiveNotes = replyText.trim() || feedback.admin_notes || ''
                const ok = await onSaveReply({
                    id: feedback.id,
                    status: selectedStatus,
                    adminNotes: effectiveNotes,
                    sendEmail,
                })
                if (ok) {
                    setStatusMessage({
                        text: `Saved successfully!${sendEmail ? ` Notification email sent to ${feedback.email}.` : ''}`,
                    })
                    loadEmailHistory()
                    loadThreadReplies()
                    setTimeout(() => {
                        onClose()
                    }, 1200)
                } else {
                    setStatusMessage({ text: 'Failed to save reply.', isError: true })
                }
            } else if (onToggleStatus) {
                await onToggleStatus(feedback.id, selectedStatus)
                onClose()
            }
        } catch {
            setStatusMessage({ text: 'An unexpected error occurred.', isError: true })
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 dark:bg-black/85 p-2 sm:p-4 lg:p-6 backdrop-blur-xl animate-fade-in"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-modal-title"
        >
            <div
                className="relative w-full max-w-6xl xl:max-w-7xl h-full max-h-[94vh] sm:max-h-[92vh] flex flex-col rounded-2xl sm:rounded-3xl border border-white/15 dark:border-white/10 bg-[var(--surface-primary)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Visual Accent Top Line */}
                <div
                    className={`h-1.5 w-full shrink-0 transition-colors duration-300 ${
                        feedback.status === 'new'
                            ? 'bg-amber-500'
                            : feedback.status === 'in_progress'
                            ? 'bg-blue-500'
                            : 'bg-emerald-500'
                    }`}
                />

                {/* Visual Grabber Bar for Mobile */}
                <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-[var(--border-strong)] sm:hidden shrink-0" />

                {/* ─────────────────────────────────────────────────────────────
                    HEADER BAR (Fixed at top)
                ───────────────────────────────────────────────────────────── */}
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-5 sm:px-6 py-3.5 shrink-0">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                            {/* Status Badge */}
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                    feedback.status === 'new'
                                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                        : feedback.status === 'in_progress'
                                        ? 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                }`}
                            >
                                <span className={`h-1.5 w-1.5 rounded-full ${
                                    feedback.status === 'new'
                                        ? 'bg-amber-500 animate-pulse'
                                        : feedback.status === 'in_progress'
                                        ? 'bg-blue-500 animate-pulse'
                                        : 'bg-emerald-500'
                                }`} />
                                <span>{feedback.status === 'new' ? 'Pending' : feedback.status === 'in_progress' ? 'In Progress' : 'Resolved'}</span>
                            </span>

                            {/* Ticket Reference Chip with Copy */}
                            <button
                                type="button"
                                onClick={() => handleCopy(feedback.id, 'ticket_id')}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-0.5 text-xs font-mono font-bold text-[var(--nepal-blue)] hover:border-[var(--nepal-blue)] transition cursor-pointer shadow-2xs"
                                title="Click to copy Tracking Reference ID"
                            >
                                <span>#{feedback.id}</span>
                                {copiedField === 'ticket_id' ? (
                                    <span className="text-[10px] text-emerald-600 font-sans font-bold">✓ Copied</span>
                                ) : (
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                    </svg>
                                )}
                            </button>

                            {/* Category Badge */}
                            <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                                    isProblemType
                                        ? 'border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400'
                                        : 'border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                }`}
                            >
                                <span>{isProblemType ? '⚠️ Issue' : '💬 Inquiry'}</span>
                            </span>

                            {/* Public Tracking Portal Link */}
                            <a
                                href={trackingPublicUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] hover:border-[var(--nepal-blue)] transition shadow-2xs"
                                title="Open live public tracking portal in new tab"
                            >
                                <span>Track Online</span>
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                    <polyline points="15 3 21 3 21 9" />
                                    <line x1="10" y1="14" x2="21" y2="3" />
                                </svg>
                            </a>

                            {/* Time Received */}
                            <span
                                className="text-xs text-[var(--text-muted)] font-mono ml-auto sm:ml-0"
                                title={`${formatNepalDateTime(feedback.created_at, 'en', true)} (NPT)`}
                            >
                                {formatTimeAgo(feedback.created_at)}
                            </span>
                        </div>

                        {/* Subject Heading */}
                        <h2
                            id="feedback-modal-title"
                            className="text-base sm:text-lg font-black text-[var(--text-primary)] tracking-tight truncate"
                            title={feedback.subject}
                        >
                            {feedback.subject}
                        </h2>
                    </div>

                    {/* Close Button */}
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-muted)] hover:border-[var(--nepal-blue)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-xs active:scale-95"
                            aria-label="Close modal (Esc)"
                            title="Close modal (Esc)"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* ─────────────────────────────────────────────────────────────
                    SCROLLABLE BODY (Two-Column Support Studio)
                ───────────────────────────────────────────────────────────── */}
                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">

                        {/* ─────────────────────────────────────────────────────
                            LEFT COLUMN: Submitter Profile, DB Bridge & History (lg:col-span-5)
                        ───────────────────────────────────────────────────── */}
                        <div className="lg:col-span-5 space-y-4">
                            {/* Card 1: Citizen Profile & DB Bridge */}
                            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4 shadow-xs">
                                <div className="flex items-center justify-between pb-3 border-b border-[var(--border-default)]">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nepal-blue)]/10 border border-[var(--nepal-blue)]/25 text-xs font-black text-[var(--nepal-blue)]">
                                            {initials}
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-bold text-[var(--text-primary)] leading-tight">
                                                {feedback.name}
                                            </h3>
                                            <p className="text-[11px] text-[var(--text-muted)]">
                                                Inquiry Submitter
                                            </p>
                                        </div>
                                    </div>

                                    {/* Privacy Toggle */}
                                    {privacyMode && (
                                        <button
                                            type="button"
                                            onClick={() => setLocalRevealPrivacy((prev) => !prev)}
                                            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold border transition cursor-pointer ${
                                                localRevealPrivacy
                                                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                            }`}
                                            title={localRevealPrivacy ? 'Privacy mode unmasked' : 'Click to unmask details in this modal'}
                                        >
                                            {localRevealPrivacy ? 'Mask OFF' : 'Mask ON'}
                                        </button>
                                    )}
                                </div>

                                <div className="mt-3 space-y-2.5 text-xs">
                                    {/* Email Contact */}
                                    <div>
                                        <div className="flex items-center justify-between mb-0.5">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                                Contact Email
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(feedback.email, 'email')}
                                                className="text-[10px] text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer"
                                                title="Copy email address"
                                            >
                                                {copiedField === 'email' ? '✓ Copied' : 'Copy'}
                                            </button>
                                        </div>
                                        <a
                                            href={`mailto:${feedback.email}?subject=${encodeURIComponent(`Re: [Support #${feedback.id}] ${feedback.subject}`)}`}
                                            className="font-mono font-semibold text-[var(--nepal-blue)] hover:underline break-all truncate block text-xs"
                                        >
                                            {feedback.email}
                                        </a>
                                    </div>

                                    {/* License Number & Live DB Bridge */}
                                    <div className="pt-2 border-t border-[var(--border-default)]/60">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                                Driving License Number
                                            </span>
                                            {feedback.license_number && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(feedback.license_number || '', 'license')}
                                                    className="text-[10px] text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer"
                                                >
                                                    {copiedField === 'license' ? '✓ Copied' : 'Copy'}
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono font-bold text-xs text-[var(--text-primary)]">
                                                {feedback.license_number
                                                    ? maskLicenseNumber(feedback.license_number, effectivePrivacy)
                                                    : 'None Provided'}
                                            </span>

                                            {feedback.license_number && (
                                                <button
                                                    type="button"
                                                    onClick={handleCheckLiveDb}
                                                    disabled={dbCheckLoading}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--nepal-blue)]/30 bg-[var(--nepal-blue)]/10 px-2 py-0.5 text-[10.5px] font-bold text-[var(--nepal-blue)] hover:bg-[var(--nepal-blue)] hover:text-white transition active:scale-95 disabled:opacity-50 cursor-pointer shadow-2xs shrink-0"
                                                    title="Query official database index for this license number"
                                                >
                                                    {dbCheckLoading ? (
                                                        <>
                                                            <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                            <span>Checking...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span>🔍 Verify in DB</span>
                                                        </>
                                                    )}
                                                </button>
                                            )}
                                        </div>

                                        {/* Inline Live Verification Output */}
                                        {dbCheckResult && (
                                            <div
                                                className={`mt-2 rounded-xl p-2.5 text-xs border animate-fade-in ${
                                                    dbCheckResult.found
                                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                                                        : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-1.5">
                                                    <div>
                                                        <div className="font-bold flex items-center gap-1 text-[11px]">
                                                            <span>{dbCheckResult.found ? '✅ RECORD PRINTED' : '⚠️ NOT IN PRINTED LIST'}</span>
                                                        </div>
                                                        {dbCheckResult.found && dbCheckResult.data ? (
                                                            <div className="text-[10.5px] mt-1 space-y-0.5 leading-snug font-sans">
                                                                <div><strong>Holder:</strong> {dbCheckResult.data.holder_name}</div>
                                                                <div><strong>Office:</strong> {dbCheckResult.data.office}</div>
                                                                <div><strong>Category:</strong> {dbCheckResult.data.category}</div>
                                                            </div>
                                                        ) : (
                                                            <p className="text-[10.5px] mt-0.5 leading-snug">
                                                                {dbCheckResult.error || 'License not found in printed records.'}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={applyDbResultToReply}
                                                        className="shrink-0 px-2 py-1 rounded bg-[var(--surface-primary)] border border-current text-[10px] font-bold hover:opacity-80 transition cursor-pointer shadow-2xs"
                                                        title="Paste verification result into admin reply box"
                                                    >
                                                        Auto-fill Reply ➔
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Submitter Category & IP */}
                                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-default)]/60 text-[11px] text-[var(--text-muted)] font-mono">
                                        <div>
                                            <span className="text-[9.5px] uppercase font-bold text-[var(--text-muted)] block">Category</span>
                                            <span className="font-sans text-[11px] text-[var(--text-secondary)] font-semibold truncate block">
                                                {categoryLabel}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[9.5px] uppercase font-bold text-[var(--text-muted)] block">Client IP</span>
                                            <span className="text-[11px] text-[var(--text-secondary)] truncate block">
                                                {feedback.ip ? maskIpAddress(feedback.ip, effectivePrivacy) : '—'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card 2: Original User Message (Current) */}
                            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4 shadow-xs">
                                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-default)]">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                        </svg>
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                            Citizen Message
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            Current
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(feedback.message, 'message')}
                                        className="text-[10px] font-semibold text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer"
                                        title="Copy full message text"
                                    >
                                        {copiedField === 'message' ? '✓ Copied' : 'Copy'}
                                    </button>
                                </div>
                                <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3 font-sans text-xs leading-relaxed text-[var(--text-primary)] select-text">
                                    {feedback.message}
                                </div>
                            </div>

                            {/* Card 2.2: Conversation Thread (User Follow-ups & Admin Replies) */}
                            {(threadReplies.length > 0 || isFetchingReplies) && (
                                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] overflow-hidden shadow-xs">
                                    <div className="flex items-center justify-between p-3.5 bg-[var(--bg-secondary)]/50 border-b border-[var(--border-default)]">
                                        <button
                                            type="button"
                                            onClick={() => setShowThreadReplies((prev) => !prev)}
                                            className="flex items-center gap-2 text-left transition cursor-pointer"
                                        >
                                            <span className="text-xs font-bold text-[var(--text-primary)]">
                                                Conversation Thread ({threadReplies.length})
                                            </span>
                                            {threadReplies.length > 0 && threadReplies[threadReplies.length - 1].sender === 'user' && (
                                                <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[9.5px] font-bold text-sky-700 dark:text-sky-300">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse" />
                                                    User Replied
                                                </span>
                                            )}
                                            <svg
                                                width="12"
                                                height="12"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className={`text-[var(--text-muted)] transition-transform duration-200 ${showThreadReplies ? 'rotate-180' : ''}`}
                                                aria-hidden="true"
                                            >
                                                <polyline points="6 9 12 15 18 9" />
                                            </svg>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={loadThreadReplies}
                                            disabled={isFetchingReplies}
                                            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer disabled:opacity-50"
                                            title="Refresh conversation thread"
                                        >
                                            <svg
                                                width="12"
                                                height="12"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className={isFetchingReplies ? 'animate-spin' : ''}
                                            >
                                                <polyline points="23 4 23 10 17 10" />
                                                <polyline points="1 20 1 14 7 14" />
                                                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                                            </svg>
                                        </button>
                                    </div>

                                    {showThreadReplies && (
                                        <div className="p-3 space-y-2.5 max-h-72 overflow-y-auto text-xs">
                                            {isFetchingReplies && threadReplies.length === 0 ? (
                                                <div className="py-3 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                                                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                                                    <span>Loading conversation...</span>
                                                </div>
                                            ) : (
                                                threadReplies.map((r, idx) => {
                                                    const isAdmin = r.sender === 'admin'
                                                    const isLatestUser = !isAdmin && idx === threadReplies.length - 1
                                                    return (
                                                        <div
                                                            key={r.id}
                                                            className={`rounded-xl border p-2.5 space-y-1 ${
                                                                isAdmin
                                                                    ? 'border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue)]/5 mr-4'
                                                                    : isLatestUser
                                                                    ? 'border-sky-500/40 bg-sky-500/10 ml-2'
                                                                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/50 ml-2'
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span
                                                                    className={`text-[10.5px] font-bold ${
                                                                        isAdmin
                                                                            ? 'text-[var(--nepal-blue)]'
                                                                            : isLatestUser
                                                                            ? 'text-sky-700 dark:text-sky-300'
                                                                            : 'text-[var(--text-primary)]'
                                                                    }`}
                                                                >
                                                                    {isAdmin ? 'Admin' : 'User Follow-up'}
                                                                </span>
                                                                <span
                                                                    className="text-[10px] font-mono text-[var(--text-muted)]"
                                                                    title={`${formatNepalDateTime(r.created_at, 'en', true)} (NPT)`}
                                                                >
                                                                    {formatTimeAgo(r.created_at)}
                                                                </span>
                                                            </div>
                                                            <div className="whitespace-pre-wrap font-sans text-[11.5px] leading-relaxed text-[var(--text-primary)] select-text">
                                                                {r.message}
                                                            </div>
                                                        </div>
                                                    )
                                                })
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Card 2.5: User's Previous Messages / Queries (if any) */}
                            {(previousQueries.length > 0 || isFetchingPrevious) && (
                                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] overflow-hidden shadow-xs">
                                    <div className="flex items-center justify-between p-3.5 bg-[var(--bg-secondary)]/50 border-b border-[var(--border-default)]">
                                        <button
                                            type="button"
                                            onClick={() => setShowPreviousQueries((prev) => !prev)}
                                            className="flex items-center gap-2 text-left transition cursor-pointer"
                                        >
                                            <span className="text-xs font-bold text-[var(--text-primary)]">
                                                Previous Messages ({previousQueries.length})
                                            </span>
                                            <svg
                                                width="12"
                                                height="12"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className={`text-[var(--text-muted)] transition-transform duration-200 ${showPreviousQueries ? 'rotate-180' : ''}`}
                                                aria-hidden="true"
                                            >
                                                <polyline points="6 9 12 15 18 9" />
                                            </svg>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={loadPreviousQueries}
                                            disabled={isFetchingPrevious}
                                            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer disabled:opacity-50"
                                            title="Refresh previous queries"
                                        >
                                            <svg
                                                width="12"
                                                height="12"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className={isFetchingPrevious ? 'animate-spin' : ''}
                                            >
                                                <polyline points="23 4 23 10 17 10" />
                                                <polyline points="1 20 1 14 7 14" />
                                                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                                            </svg>
                                        </button>
                                    </div>

                                    {showPreviousQueries && (
                                        <div className="p-3 space-y-3 max-h-72 overflow-y-auto divide-y divide-[var(--border-default)]/60 text-xs">
                                            {isFetchingPrevious && previousQueries.length === 0 ? (
                                                <div className="py-3 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                                                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-[var(--nepal-blue)]/30 border-t-[var(--nepal-blue)]" />
                                                    <span>Checking previous queries...</span>
                                                </div>
                                            ) : (
                                                previousQueries.map((prev, idx) => {
                                                    const isNewer = prev.created_at > feedback.created_at
                                                    return (
                                                        <div key={prev.id} className={`${idx > 0 ? 'pt-3' : ''} space-y-1.5`}>
                                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                                                    <span
                                                                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${
                                                                            prev.status === 'new'
                                                                                ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                                                                : prev.status === 'in_progress'
                                                                                ? 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                                                                                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                                        }`}
                                                                    >
                                                                        <span
                                                                            className={`h-1.5 w-1.5 rounded-full ${
                                                                                prev.status === 'new'
                                                                                    ? 'bg-amber-500'
                                                                                    : prev.status === 'in_progress'
                                                                                    ? 'bg-blue-500'
                                                                                    : 'bg-emerald-500'
                                                                            }`}
                                                                        />
                                                                        <span>
                                                                            {prev.status === 'new'
                                                                                ? 'Pending'
                                                                                : prev.status === 'in_progress'
                                                                                ? 'In Progress'
                                                                                : 'Resolved'}
                                                                        </span>
                                                                    </span>

                                                                    {isNewer && (
                                                                        <span className="inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sky-600 dark:text-sky-300">
                                                                            Newer
                                                                        </span>
                                                                    )}

                                                                    <span className="font-mono text-[10px] text-[var(--text-muted)] truncate max-w-[140px]" title={`#${prev.id}`}>
                                                                        #{prev.id}
                                                                    </span>
                                                                </div>

                                                                <div className="flex items-center gap-2 shrink-0">
                                                                    <span
                                                                        className="text-[10px] font-mono text-[var(--text-muted)]"
                                                                        title={`${formatNepalDateTime(prev.created_at, 'en', true)} (NPT)`}
                                                                    >
                                                                        {formatTimeAgo(prev.created_at)}
                                                                    </span>
                                                                    {onSelectFeedback && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => onSelectFeedback(prev)}
                                                                            className="text-[10px] font-bold text-[var(--nepal-blue)] hover:underline cursor-pointer"
                                                                            title="Open this ticket in modal"
                                                                        >
                                                                            Open →
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center justify-between gap-2">
                                                                <p className="font-semibold text-[11px] text-[var(--text-primary)] truncate" title={prev.subject}>
                                                                    {prev.subject}
                                                                </p>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleCopy(prev.message, `prev-msg-${prev.id}`)}
                                                                    className="text-[10px] font-semibold text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer shrink-0"
                                                                    title="Copy previous message"
                                                                >
                                                                    {copiedField === `prev-msg-${prev.id}` ? '✓ Copied' : 'Copy'}
                                                                </button>
                                                            </div>

                                                            <div className="whitespace-pre-wrap rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-2.5 font-sans text-[11.5px] leading-relaxed text-[var(--text-primary)] select-text">
                                                                {prev.message}
                                                            </div>

                                                            {prev.admin_notes && (
                                                                <div className="rounded-lg border border-[var(--nepal-blue)]/20 bg-[var(--nepal-blue)]/5 px-2.5 py-1.5 text-[10.5px] leading-snug text-[var(--text-secondary)]">
                                                                    <span className="font-bold text-[var(--nepal-blue)] mr-1">Admin Response:</span>
                                                                    <span className="italic">{prev.admin_notes}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )
                                                })
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Card 3: Email Dispatch History Timeline */}
                            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] overflow-hidden shadow-xs">
                                <div className="flex items-center justify-between p-3.5 bg-[var(--bg-secondary)]/50 border-b border-[var(--border-default)]">
                                    <button
                                        type="button"
                                        onClick={() => setShowEmailHistory((prev) => !prev)}
                                        className="flex items-center gap-2 text-left transition cursor-pointer"
                                    >
                                        <span className="text-xs font-bold text-[var(--text-primary)]">
                                            Email Timeline ({emailHistory.length})
                                        </span>
                                        <svg
                                            width="12"
                                            height="12"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className={`text-[var(--text-muted)] transition-transform duration-200 ${showEmailHistory ? 'rotate-180' : ''}`}
                                            aria-hidden="true"
                                        >
                                            <polyline points="6 9 12 15 18 9" />
                                        </svg>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={loadEmailHistory}
                                        disabled={isFetchingEmails}
                                        className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--nepal-blue)] transition cursor-pointer disabled:opacity-50"
                                        title="Refresh email history"
                                    >
                                        <svg
                                            width="12"
                                            height="12"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className={isFetchingEmails ? 'animate-spin' : ''}
                                        >
                                            <polyline points="23 4 23 10 17 10" />
                                            <polyline points="1 20 1 14 7 14" />
                                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                                        </svg>
                                    </button>
                                </div>

                                {showEmailHistory && (
                                    <div className="p-3 space-y-2.5 max-h-52 overflow-y-auto divide-y divide-[var(--border-default)]/60 text-xs">
                                        {emailHistory.length === 0 ? (
                                            <p className="py-3 text-center text-xs text-[var(--text-muted)] italic">
                                                No previous emails dispatched to this address.
                                            </p>
                                        ) : (
                                            emailHistory.map((item, idx) => (
                                                <div key={item.id || idx} className={`${idx > 0 ? 'pt-2' : ''} space-y-0.5`}>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-semibold text-[11px] text-[var(--text-primary)] truncate max-w-[200px]">
                                                            {item.subject}
                                                        </span>
                                                        <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                                                            {formatTimeAgo(item.created_at)}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between text-[9.5px] text-[var(--text-muted)] font-mono">
                                                        <span>To: {item.recipient}</span>
                                                        <span className="uppercase">{item.provider}</span>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ─────────────────────────────────────────────────────
                            RIGHT COLUMN: Admin Resolution Composer (lg:col-span-7)
                        ───────────────────────────────────────────────────── */}
                        <div className="lg:col-span-7 space-y-4">

                            {/* Card: Status Controller */}
                            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4 shadow-xs">
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                        Ticket Resolution Status
                                    </h3>
                                    {selectedStatus !== feedback.status && (
                                        <button
                                            type="button"
                                            onClick={() => handleStatusOnly(selectedStatus)}
                                            disabled={isSaving}
                                            className="text-[10.5px] font-bold text-[var(--nepal-blue)] hover:underline cursor-pointer"
                                            title="Update status in database without sending email"
                                        >
                                            ⚡ Save Status in DB Only
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {/* Option 1: New / Pending */}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedStatus('new')}
                                        className={`rounded-xl border p-3 text-left transition flex flex-col justify-between cursor-pointer ${
                                            selectedStatus === 'new'
                                                ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/20 shadow-xs'
                                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/40 text-[var(--text-secondary)] hover:border-amber-400'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                                            {selectedStatus === 'new' && <span className="text-[10px] font-bold">ACTIVE</span>}
                                        </div>
                                        <span className="text-xs font-bold block">Pending</span>
                                        <span className="text-[10px] text-[var(--text-muted)] mt-0.5 leading-tight">
                                            Queued for review
                                        </span>
                                    </button>

                                    {/* Option 2: In Progress */}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedStatus('in_progress')}
                                        className={`rounded-xl border p-3 text-left transition flex flex-col justify-between cursor-pointer ${
                                            selectedStatus === 'in_progress'
                                                ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20 shadow-xs'
                                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/40 text-[var(--text-secondary)] hover:border-blue-400'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                                            {selectedStatus === 'in_progress' && <span className="text-[10px] font-bold">ACTIVE</span>}
                                        </div>
                                        <span className="text-xs font-bold block">In Progress</span>
                                        <span className="text-[10px] text-[var(--text-muted)] mt-0.5 leading-tight">
                                            DOTM verification active
                                        </span>
                                    </button>

                                    {/* Option 3: Resolved */}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedStatus('resolved')}
                                        className={`rounded-xl border p-3 text-left transition flex flex-col justify-between cursor-pointer ${
                                            selectedStatus === 'resolved'
                                                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20 shadow-xs'
                                                : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/40 text-[var(--text-secondary)] hover:border-emerald-400'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                            {selectedStatus === 'resolved' && <span className="text-[10px] font-bold">ACTIVE</span>}
                                        </div>
                                        <span className="text-xs font-bold block">Resolved</span>
                                        <span className="text-[10px] text-[var(--text-muted)] mt-0.5 leading-tight">
                                            Inquiry solved / closed
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Card: Quick Response Presets */}
                            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4 shadow-xs">
                                <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                        Quick Templates
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-0.5 text-[10px] font-bold"
                                            role="group"
                                            aria-label="Quick template language"
                                        >
                                            {([
                                                { id: 'both', label: 'EN + नेपाली' },
                                                { id: 'en', label: 'EN' },
                                                { id: 'ne', label: 'नेपाली' },
                                            ] as const).map((opt) => (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => setTemplateLang(opt.id)}
                                                    className={`rounded-md px-2 py-0.5 transition cursor-pointer ${
                                                        templateLang === opt.id
                                                            ? 'bg-[var(--nepal-blue)] text-white shadow-2xs'
                                                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                        {replyText && (
                                            <button
                                                type="button"
                                                onClick={() => setReplyText('')}
                                                className="text-[10px] font-semibold text-red-500 hover:underline cursor-pointer"
                                            >
                                                Clear Note
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                    {QUICK_TEMPLATES.map((tpl) => (
                                        <button
                                            key={tpl.label}
                                            type="button"
                                            onClick={() => handleApplyTemplate(tpl)}
                                            title={
                                                templateLang === 'en'
                                                    ? tpl.text
                                                    : templateLang === 'ne'
                                                    ? tpl.textNe
                                                    : `${tpl.text}\n\n${tpl.textNe}`
                                            }
                                            className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] hover:bg-[var(--surface-primary)] transition cursor-pointer shadow-2xs"
                                        >
                                            <span>+ {tpl.label}</span>
                                            <span
                                                className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                                                    tpl.status === 'resolved'
                                                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                                        : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                                                }`}
                                            >
                                                {tpl.badge}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Card: Admin Resolution Notes Composer */}
                            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4 shadow-xs">
                                <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                                    <label htmlFor="adminReply" className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M12 20h9" />
                                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                        </svg>
                                        <span>Official Resolution Note</span>
                                    </label>

                                    <div className="flex items-center gap-2 flex-wrap">
                                        <button
                                            type="button"
                                            onClick={() => setShowAiHint((prev) => !prev)}
                                            disabled={isGeneratingAi || isSaving}
                                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors duration-200 cursor-pointer disabled:opacity-50 ${
                                                showAiHint || aiHint.trim()
                                                    ? 'border-[var(--nepal-blue)]/40 bg-[var(--nepal-blue)]/10 text-[var(--nepal-blue)]'
                                                    : 'border-[var(--border-default)] bg-[var(--bg-secondary)]/50 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                            }`}
                                            title="Add optional instruction for the AI draft"
                                        >
                                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                <line x1="4" y1="21" x2="4" y2="14" />
                                                <line x1="4" y1="10" x2="4" y2="3" />
                                                <line x1="12" y1="21" x2="12" y2="12" />
                                                <line x1="12" y1="8" x2="12" y2="3" />
                                                <line x1="20" y1="21" x2="20" y2="16" />
                                                <line x1="20" y1="12" x2="20" y2="3" />
                                                <line x1="1" y1="14" x2="7" y2="14" />
                                                <line x1="9" y1="8" x2="15" y2="8" />
                                                <line x1="17" y1="16" x2="23" y2="16" />
                                            </svg>
                                            <span>AI Prompt</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleGenerateAiReply}
                                            disabled={isGeneratingAi || isSaving}
                                            aria-busy={isGeneratingAi}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nepal-blue)]/35 bg-[var(--nepal-blue)]/10 px-2.5 py-1 text-[11px] font-bold text-[var(--nepal-blue)] hover:bg-[var(--nepal-blue)] hover:text-white transition-colors duration-200 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                                            title={`Draft reply with AI using ${templateLang === 'en' ? 'English' : templateLang === 'ne' ? 'Nepali' : 'English + Nepali'} language${dbCheckResult?.searched ? ' and DB lookup result' : ''}`}
                                        >
                                            {isGeneratingAi ? (
                                                <>
                                                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                    <span>Generating...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                        <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
                                                    </svg>
                                                    <span>{aiMeta ? 'Regenerate AI Reply' : 'Generate AI Reply'}</span>
                                                    <span className="text-[9.5px] font-mono opacity-80">
                                                        {templateLang === 'en' ? 'EN' : templateLang === 'ne' ? 'NE' : 'EN+NE'}
                                                    </span>
                                                </>
                                            )}
                                        </button>

                                        <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                                            {replyText.length} / 2000
                                        </span>
                                    </div>
                                </div>

                                {showAiHint && (
                                    <div className="mb-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/40 p-2">
                                        <input
                                            type="text"
                                            value={aiHint}
                                            onChange={(e) => setAiHint(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault()
                                                    handleGenerateAiReply()
                                                }
                                            }}
                                            maxLength={300}
                                            disabled={isGeneratingAi || isSaving}
                                            placeholder="Optional guidance for AI (e.g. ask for trial date, keep it short)..."
                                            className="flex-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] px-2.5 py-1.5 text-[11.5px] text-[var(--text-primary)] focus:border-[var(--nepal-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                                        />
                                        <div
                                            className="inline-flex shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5 text-[10px] font-bold"
                                            role="group"
                                            aria-label="AI reply language"
                                        >
                                            {([
                                                { id: 'both', label: 'EN+NE' },
                                                { id: 'en', label: 'EN' },
                                                { id: 'ne', label: 'नेपाली' },
                                            ] as const).map((opt) => (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => setTemplateLang(opt.id)}
                                                    className={`rounded-md px-2 py-1 transition-colors duration-200 cursor-pointer ${
                                                        templateLang === opt.id
                                                            ? 'bg-[var(--nepal-blue)] text-white'
                                                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <textarea
                                    id="adminReply"
                                    rows={6}
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    maxLength={2000}
                                    placeholder="Type official reply or click Generate AI Reply to insert an editable draft. This note appears on the citizen's tracking page and is emailed directly to them..."
                                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/30 p-3.5 text-xs text-[var(--text-primary)] transition focus:border-[var(--nepal-blue)] focus:bg-[var(--surface-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--nepal-blue)]/20 resize-y min-h-[132px] leading-relaxed"
                                />

                                {aiError && (
                                    <div
                                        className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] font-medium text-red-700 dark:text-red-300"
                                        role="alert"
                                    >
                                        <span>{aiError}</span>
                                        <button
                                            type="button"
                                            onClick={() => setAiError(null)}
                                            className="shrink-0 text-[10px] font-bold opacity-75 hover:opacity-100 cursor-pointer"
                                            aria-label="Dismiss AI error"
                                        >
                                            Dismiss
                                        </button>
                                    </div>
                                )}

                                {aiMeta && (
                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-3 py-1.5 text-[10.5px] text-[var(--text-secondary)]">
                                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                                            <span className="font-semibold text-[var(--text-primary)]">
                                                AI draft ready — review and edit before sending
                                            </span>
                                            {aiMeta.modelUsed && (
                                                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                                    {aiMeta.modelUsed}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            {aiMeta.suggestedStatus && aiMeta.suggestedStatus !== selectedStatus && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedStatus(aiMeta.suggestedStatus!)}
                                                    className="rounded-md border border-[var(--nepal-blue)]/30 bg-[var(--nepal-blue)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--nepal-blue)] hover:bg-[var(--nepal-blue)] hover:text-white transition-colors duration-200 cursor-pointer"
                                                    title="Apply AI suggested status"
                                                >
                                                    Set status:{' '}
                                                    {aiMeta.suggestedStatus === 'in_progress'
                                                        ? 'In Progress'
                                                        : aiMeta.suggestedStatus === 'resolved'
                                                        ? 'Resolved'
                                                        : 'Pending'}
                                                </button>
                                            )}

                                            {previousReplyBeforeAi !== null && (
                                                <button
                                                    type="button"
                                                    onClick={handleUndoAiReply}
                                                    className="text-[10.5px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                                                    title="Restore your previous text before AI generation"
                                                >
                                                    Undo
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <p className="mt-1.5 text-[10.5px] text-[var(--text-muted)]">
                                    Displays publicly to the submitter on the status tracking portal under reference #{feedback.id}.
                                </p>
                            </div>

                            {/* Card: Email Dispatch Switch */}
                            <div className="rounded-2xl border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue)]/5 p-3.5 sm:p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={sendEmail}
                                            onChange={(e) => setSendEmail(e.target.checked)}
                                            className="h-4 w-4 rounded border-[var(--border-default)] accent-[var(--nepal-blue)] cursor-pointer"
                                        />
                                        <div>
                                            <span className="text-xs font-bold text-[var(--text-primary)] block">
                                                Send email notification to submitter
                                            </span>
                                            <span className="text-[11px] text-[var(--text-secondary)] font-mono">
                                                Recipient: {feedback.email}
                                            </span>
                                        </div>
                                    </label>

                                    <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border ${
                                            sendEmail
                                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                                : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border-[var(--border-default)]'
                                        }`}
                                    >
                                        {sendEmail ? 'Email Active' : 'No Email'}
                                    </span>
                                </div>
                            </div>

                            {/* Status Message Notification */}
                            {statusMessage && (
                                <div
                                    className={`rounded-xl border p-3 text-xs font-semibold flex items-center justify-between gap-2 animate-fade-in ${
                                        statusMessage.isError
                                            ? 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
                                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <span>{statusMessage.isError ? '⚠️' : '✅'}</span>
                                        <span>{statusMessage.text}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setStatusMessage(null)}
                                        className="text-[10px] opacity-70 hover:opacity-100 cursor-pointer font-bold"
                                    >
                                        ✕
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>
                </div>

                {/* ─────────────────────────────────────────────────────────────
                    FOOTER ACTION BAR (Fixed at bottom)
                ───────────────────────────────────────────────────────────── */}
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-5 sm:px-6 py-3.5 shrink-0">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="min-h-[42px] inline-flex items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                        >
                            Close
                        </button>

                        <button
                            type="button"
                            onClick={handleSendTracking}
                            disabled={isSendingTracking || isSaving}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3.5 py-2 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--nepal-blue)] hover:border-[var(--nepal-blue)] transition active:scale-95 disabled:opacity-50 cursor-pointer shadow-xs"
                            title="Manually email tracking number and portal status link to user"
                        >
                            {isSendingTracking ? (
                                <>
                                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-[var(--nepal-blue)] border-t-transparent" />
                                    <span>Sending Link...</span>
                                </>
                            ) : (
                                <>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                                        <polyline points="22,6 12,13 2,6" />
                                    </svg>
                                    <span>Resend Tracking Link</span>
                                </>
                            )}
                        </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleStatusOnly(selectedStatus)}
                            disabled={isSaving}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] transition active:scale-95 disabled:opacity-50 cursor-pointer shadow-xs"
                            title="Update status directly in database without sending email"
                        >
                            <span>⚡ Update DB Status Only</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving || isGeneratingAi}
                            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-[var(--nepal-blue-dark)] transition active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                            {isSaving ? (
                                <>
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                    <span>Saving &amp; Sending...</span>
                                </>
                            ) : (
                                <>
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                                        <polyline points="17 21 17 13 7 13 7 21" />
                                        <polyline points="7 3 7 8 15 8" />
                                    </svg>
                                    <span>{sendEmail ? 'Save & Send Email Reply' : 'Save Resolution'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
