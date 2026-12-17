import type { Metadata } from 'next'
import ApplyOnlineClient from '@/components/ApplyOnlineClient'
import { getSiteUrl } from '@/lib/siteUrl'

const siteUrl = getSiteUrl().replace(/\/+$/, '')
const pageUrl = `${siteUrl}/apply`

export const metadata: Metadata = {
  title:
    'DOTM Online Driving License Form (eDLVRS) 2026 | Apply, Renew & Check Eligibility — Nepal License Checker',
  description:
    'Apply for a Nepal driving license online via all 7 official provincial eDLVRS portals (edlvrs.dotm.gov.np). Fix applydlnew.dotm.gov.np issues, check age eligibility across all 22 categories (A–J5), see required documents, and follow the step-by-step eDLVRS application guide.',
  keywords: [
    // Primary English & Brand Keywords
    'dotm online driving license form',
    'dotm online driving license form 2026',
    'edlvrs dotm gov np',
    'edlvrs nepal',
    'edlvrs online form',
    'edl vrs nepal',
    'apply driving license nepal online',
    'online driving license form nepal',
    'nepal driving license online application',
    'driving license renewal online nepal',
    'driving license add category nepal',
    'duplicate driving license form nepal',
    'nepal driving license category eligibility',
    'nepal driving license minimum age',
    'nepal driving license all 22 categories',
    // Legacy Portal Migration Keywords
    'applydlnew dotm gov np',
    'applydlnew dotm gov np not working',
    'applydlnew replacement edlvrs',
    'dotm apply online nepal',
    // Provincial eDLVRS Portals
    'edlvrs bagmati gov np',
    'edlvrs koshi gov np',
    'edlvrs madhesh gov np',
    'edlvrs gandaki gov np',
    'edlvrs lumbini gov np',
    'edlvrs karnali gov np',
    'edlvrs sudurpashchim gov np',
    'bagmati online driving license form',
    'koshi online driving license form',
    'gandaki online driving license form',
    'lumbini online driving license form',
    'madhesh online driving license form',
    'karnali online driving license form',
    'sudurpashchim online driving license form',
    // Nepali (Devanagari)
    'अनलाइन सवारी चालक अनुमतिपत्र फारम',
    'नेपाल लाइसेन्स अनलाइन आवेदन',
    'यातायात व्यवस्था विभाग अनलाइन फारम',
    'eDLVRS नेपाल',
    'नयाँ ड्राइभिङ लाइसेन्स फारम नेपाल',
    'लाइसेन्स नवीकरण अनलाइन नेपाल',
    'सवारी चालक अनुमतिपत्र वर्ग र उमेर सीमा',
    // Romanized Nepali
    'online license form kasari bharne',
    'naya driving license kasari bharne nepal',
    'yatayat online form nepal',
    'driving license form bharne tarika',
  ],
  alternates: {
    canonical: '/apply',
  },
  openGraph: {
    title: 'DOTM Online Driving License Form (eDLVRS) — All 7 Provinces',
    description:
      'Direct links to all 7 official provincial eDLVRS driving license portals (edlvrs.dotm.gov.np), age eligibility for all 22 categories (A–J5), required documents, and step-by-step guide.',
    url: '/apply',
    siteName: 'Nepal License Checker',
    type: 'website',
    locale: 'en_NP',
    alternateLocale: ['ne_NP'],
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'DOTM Online Driving License Form eDLVRS Directory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DOTM Online Driving License Form (eDLVRS) — All 7 Provinces',
    description:
      'Find your province’s official eDLVRS portal, verify category eligibility (A–J5), and apply for a Nepal driving license online.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
}

const applyStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: 'DOTM Online Driving License Form — Apply via eDLVRS',
      description:
        'Directory of all 7 official provincial eDLVRS driving license portals in Nepal along with category age eligibility (A–J5) and document requirements.',
      inLanguage: ['en-NP', 'ne-NP'],
      isAccessibleForFree: true,
      isPartOf: {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: 'Nepal License Checker',
        url: siteUrl,
      },
      breadcrumb: {
        '@id': `${pageUrl}#breadcrumb`,
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home (Print Status Check)',
          item: siteUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Apply Online (eDLVRS)',
          item: pageUrl,
        },
      ],
    },
    {
      '@type': 'HowTo',
      '@id': `${pageUrl}#howto`,
      name: 'How to Apply for a Nepal Driving License Online via eDLVRS',
      description:
        'Step-by-step instructions to apply for a new Nepal driving license, renewal, or category add-on through your provincial eDLVRS portal.',
      inLanguage: ['en-NP', 'ne-NP'],
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: 'Pick Your Province Portal',
          text: 'Select the official provincial eDLVRS portal (.gov.np/edl) where your Transport Management Office is located, or start at edlvrs.dotm.gov.np.',
          url: `${pageUrl}#apply-now`,
        },
        {
          '@type': 'HowToStep',
          position: 2,
          name: 'Register & Fill the eDLVRS Form',
          text: 'Verify your mobile OTP, enter details (or auto-fill using National ID / Nagarik App), and pick your vehicle category.',
        },
        {
          '@type': 'HowToStep',
          position: 3,
          name: 'Upload Documents & Pay Revenue',
          text: 'Upload your NID or citizenship card and passport-size photo, select an office appointment date, and pay the government fee online.',
        },
        {
          '@type': 'HowToStep',
          position: 4,
          name: 'Attend Biometrics, Written & Trial Exams',
          text: 'Visit your selected Transport Management Office in person for medical verification, photo/fingerprints, Likhit exam, and driving trial.',
        },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      inLanguage: ['en-NP', 'ne-NP'],
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Why is applydlnew.dotm.gov.np not loading?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'DOTM retired the legacy central applydlnew.dotm.gov.np portal and transitioned online driving license services to province-wise eDLVRS portals (coordinated via edlvrs.dotm.gov.np). New applications, renewals, and add-category requests now run directly on each province’s official portal.',
          },
        },
        {
          '@type': 'Question',
          name: 'Which provincial eDLVRS portal should I choose?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Choose the province of the Transport Management Office where you plan to complete your biometrics and trial test (for example, Ekantakuna/Chitwan → Bagmati, Pokhara → Gandaki, Butwal/Nepalgunj → Lumbini).',
          },
        },
        {
          '@type': 'Question',
          name: 'Do I still need to visit the transport office after applying online?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. While form submission, document upload, and fee payment happen online via eDLVRS, you must visit your chosen office in person for biometric enrollment (photo & fingerprints), medical verification (if required), the written exam (Likhit), and the driving trial.',
          },
        },
        {
          '@type': 'Question',
          name: 'How do I check if my smart card is printed after passing the trial?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Once you pass the trial and receive your license number (XX-XX-XXXXXXXX), visit the Nepal License Checker homepage and enter your number to check whether DOTM has published your card in the official printed list.',
          },
        },
      ],
    },
  ],
}

export default function ApplyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(applyStructuredData) }}
      />
      <ApplyOnlineClient />
    </>
  )
}
