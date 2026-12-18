import type { Metadata } from 'next'
import { getSiteUrl } from '@/lib/siteUrl'
import TutorialTracker from '@/components/TutorialTracker'
import TutorialClient from '@/components/TutorialClient'

const siteUrl = getSiteUrl()
const videoUrl = `${siteUrl}/tutorial/tutorial.mp4`
const pageUrl = `${siteUrl}/tutorial`
const thumbnailUrl = `${siteUrl}/tutorial/tutorial-poster.webp`

export const metadata: Metadata = {
  title:
    'Video Tutorial: How to Check Nepal Licence Print Status | सवारी चालक अनुमतिपत्र छापिएको कि छैन हेर्ने भिडियो',
  description:
    'Watch a 25-second tutorial on how to check your Nepal smart card driving licence print status online (सवारी चालक अनुमति पत्र चेक) using the DOTM printed list on Nepal License Checker.',
  alternates: {
    canonical: '/tutorial',
  },
  openGraph: {
    title: 'Video Tutorial: How to Check Nepal Licence Print Status',
    description:
      'Watch a 25-second tutorial on how to check your smart card driving licence print status online with Nepal License Checker.',
    url: '/tutorial',
    siteName: 'Nepal License Checker',
    type: 'video.other',
    videos: [
      {
        url: videoUrl,
        width: 1920,
        height: 1080,
        type: 'video/mp4',
      },
    ],
    images: [
      {
        url: '/tutorial/tutorial-poster.webp',
        width: 1920,
        height: 1080,
        alt: 'Nepal License Checker video tutorial',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Video Tutorial: How to Check Nepal Licence Print Status',
    description:
      'Watch a 25-second tutorial on how to check your smart card driving licence print status online.',
    images: ['/tutorial/tutorial-poster.webp'],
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

export const dynamic = 'force-static'

const videoObject = {
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  '@id': `${pageUrl}#video`,
  name: 'How to Check if Your Nepal Driving Licence is Printed (Video Tutorial)',
  description:
    'A 25-second step-by-step tutorial showing how to check the smart card driving licence print status online using the official DOTM printed list on Nepal License Checker: enter your licence number, press Check Status, and read the result.',
  thumbnailUrl: [thumbnailUrl],
  contentUrl: videoUrl,
  embedUrl: pageUrl,
  uploadDate: '2026-10-01T00:00:00+05:45',
  duration: 'PT25S',
  inLanguage: ['en-NP', 'ne-NP'],
  width: 1920,
  height: 1080,
  embeddable: true,
  expirationDate: '2036-10-01T00:00:00+05:45',
  isAccessibleForFree: true,
  publisher: {
    '@type': 'Organization',
    name: 'Nepal License Checker',
    url: siteUrl,
  },
}

const steps = [
  {
    title: 'Have your licence number ready',
    titleNe: 'अनुमतिपत्र नम्बर तयार राख्नुहोस्',
    body: 'Your old licence or exam receipt shows a number in the format XX-XX-XXXXXXXX — office code, district code, then your personal number.',
    bodyNe: 'पुरानो लाइसेन्स वा परीक्षा रसिदमा XX-XX-XXXXXXXX ढाँचाको नम्बर हुन्छ।',
  },
  {
    title: 'Enter the number in the search box',
    titleNe: 'खोज बक्समा नम्बर हाल्नुहोस्',
    body: 'Hyphens are inserted automatically — just type the digits. Nepali and English numerals both work.',
    bodyNe: 'हाइफन स्वतः थपिन्छ। नेपाली वा अंग्रेजी दुवै अंक समर्थित छन्।',
  },
  {
    title: 'Press “Check Status”',
    titleNe: '“स्थिति जाँच्नुहोस्” थिच्नुहोस्',
    body: 'We match your number against the latest list published by DOTM and return the result in a few seconds.',
    bodyNe: 'DOTM को पछिल्लो सार्वजनिक सूचीसँग तुलना गरी केही सेकेन्डमै नतिजा देखाइन्छ।',
  },
  {
    title: 'Read the result',
    titleNe: 'नतिजा बुझ्नुहोस्',
    body: '“Card is Printed & Ready” means your smart card has been printed. “Not Printed Yet” means check back in a few days.',
    bodyNe: '“तयार छ” भने कार्ड छापिइसकेको छ। “तयार छैन” भए केही दिनपछि पुनः जाँच गर्नुहोस्।',
  },
]

export default function TutorialPage() {
  return (
    <>
      <TutorialTracker />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoObject) }}
      />
      <TutorialClient steps={steps} />
    </>
  )
}
