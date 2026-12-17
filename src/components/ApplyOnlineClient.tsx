'use client'

import { useState, useMemo, useEffect, useCallback, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { NepaliThemeToggle } from 'nepali-theme-toggle/react'
import { VEHICLE_CATEGORIES } from '@/lib/categories'
import { getAllTransportOffices } from '@/lib/offices'
import VehicleCategoryIcon from '@/components/VehicleCategoryIcon'
import NepalProvinceMap, {
  NepalFullMapWithLabels,
  type NepalProvinceKey,
} from '@/components/NepalProvinceMap'
import ScrollProgressButton from '@/components/ScrollProgressButton'
import type { Language } from '@/lib/i18n'

interface ProvincePortal {
  id: number
  key: NepalProvinceKey
  provinceEn: string
  provinceNe: string
  matchProvinceEn: string
  url: string
  host: string
  accent: string
  centersEn: string
  centersNe: string
}

const PROVINCE_PORTALS: ProvincePortal[] = [
  {
    id: 1,
    key: 'koshi',
    provinceEn: 'Koshi Province',
    provinceNe: 'कोशी प्रदेश',
    matchProvinceEn: 'Koshi Province',
    url: 'https://edlvrs.koshi.gov.np/edl',
    host: 'edlvrs.koshi.gov.np',
    accent: '#0EA5E9',
    centersEn: 'Itahari, Biratnagar, Birtamod (Jhapa), Okhaldhunga, Ilam, Dhankuta, Udayapur',
    centersNe: 'इटहरी, विराटनगर, बिर्तामोड (झापा), ओखलढुङ्गा, इलाम, धनकुटा, उदयपुर',
  },
  {
    id: 2,
    key: 'madhesh',
    provinceEn: 'Madhesh Province',
    provinceNe: 'मधेश प्रदेश',
    matchProvinceEn: 'Madhesh Province',
    url: 'https://edlvrs.madhesh.gov.np/edl',
    host: 'edlvrs.madhesh.gov.np',
    accent: '#F59E0B',
    centersEn: 'Janakpur, Birgunj, Lahan, Bardibas, Gaur, Rajbiraj, Kalaiya',
    centersNe: 'जनकपुर, वीरगञ्ज, लहान, बर्दिबास, गौर, राजविराज, कलैया',
  },
  {
    id: 3,
    key: 'bagmati',
    provinceEn: 'Bagmati Province',
    provinceNe: 'बागमती प्रदेश',
    matchProvinceEn: 'Bagmati Province',
    url: 'https://edlvrs.bagamati.gov.np/edl',
    host: 'edlvrs.bagamati.gov.np',
    accent: '#3B82F6',
    centersEn: 'Ekantakuna, Thulobharyang, Chabahil, Radhe Radhe, Chitwan, Hetauda, Sindhuli',
    centersNe: 'एकान्तकुना, ठूलोभर्‍याङ, चाबहिल, राधे राधे, चितवन, हेटौंडा, सिन्धुली',
  },
  {
    id: 4,
    key: 'gandaki',
    provinceEn: 'Gandaki Province',
    provinceNe: 'गण्डकी प्रदेश',
    matchProvinceEn: 'Gandaki Province',
    url: 'https://edlvrs.gandaki.gov.np/edl',
    host: 'edlvrs.gandaki.gov.np',
    accent: '#10B981',
    centersEn: 'Pokhara (Kaski), Damauli (Tanahun), Baglung, Kawasoti (Nawalpur)',
    centersNe: 'पोखरा (कास्की), दमौली (तनहुँ), बागलुङ, कावासोती (नवलपुर)',
  },
  {
    id: 5,
    key: 'lumbini',
    provinceEn: 'Lumbini Province',
    provinceNe: 'लुम्बिनी प्रदेश',
    matchProvinceEn: 'Lumbini Province',
    url: 'https://edlvrs.lumbini.gov.np/edl',
    host: 'edlvrs.lumbini.gov.np',
    accent: '#8B5CF6',
    centersEn: 'Butwal, Nepalgunj, Tulsipur/Ghorahi (Dang), Palpa, Kapilvastu, Parasi',
    centersNe: 'बुटवल, नेपालगञ्ज, तुलसीपुर/घोराही (दाङ), पाल्पा, कपिलवस्तु, परासी',
  },
  {
    id: 6,
    key: 'karnali',
    provinceEn: 'Karnali Province',
    provinceNe: 'कर्णाली प्रदेश',
    matchProvinceEn: 'Karnali Province',
    url: 'https://edlvrs.karnali.gov.np/edl',
    host: 'edlvrs.karnali.gov.np',
    accent: '#EC4899',
    centersEn: 'Birendranagar (Surkhet), Jumla, Dailekh, Salyan, Rukum West',
    centersNe: 'वीरेन्द्रनगर (सुर्खेत), जुम्ला, दैलेख, सल्यान, पश्चिम रुकुम',
  },
  {
    id: 7,
    key: 'sudurpashchim',
    provinceEn: 'Sudurpashchim Province',
    provinceNe: 'सुदूरपश्चिम प्रदेश',
    matchProvinceEn: 'Sudurpashchim Province',
    url: 'https://edlvrs.sudurpashchim.gov.np/edl',
    host: 'edlvrs.sudurpashchim.gov.np',
    accent: '#EF4444',
    centersEn: 'Dhangadhi (Kailali), Mahendranagar (Kanchanpur), Dadeldhura, Doti',
    centersNe: 'धनगढी (कैलाली), महेन्द्रनगर (कञ्चनपुर), डडेलधुरा, डोटी',
  },
]

function getStoredLanguageSnapshot(): Language {
  try {
    const params = new URLSearchParams(window.location.search)
    const urlLang = params.get('lang')
    if (urlLang === 'ne' || urlLang === 'en') return urlLang
    const saved = window.localStorage.getItem('ui-language')
    if (saved === 'ne' || saved === 'en') return saved
    if (navigator.language.startsWith('ne')) return 'ne'
  } catch {
    // Ignore
  }
  return 'en'
}

function subscribeToLanguage(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener('ui-language-change', onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener('ui-language-change', onChange)
  }
}

export default function ApplyOnlineClient() {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguageSnapshot,
    () => 'en' as const
  )

  const setLanguage = useCallback((lang: Language) => {
    try {
      window.localStorage.setItem('ui-language', lang)
      document.documentElement.setAttribute('lang', lang === 'ne' ? 'ne-NP' : 'en-NP')
      window.dispatchEvent(new Event('ui-language-change'))
    } catch {
      // Ignore
    }
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('lang', language === 'ne' ? 'ne-NP' : 'en-NP')
  }, [language])

  const isNe = language === 'ne'

  const [officeQuery, setOfficeQuery] = useState('')
  const [selectedMapProvince, setSelectedMapProvince] = useState<NepalProvinceKey>('bagmati')
  const [ageFilter, setAgeFilter] = useState<'all' | 16 | 18 | 21>('all')
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

  const activeMapPortal = useMemo(
    () => PROVINCE_PORTALS.find((p) => p.key === selectedMapProvince) ?? PROVINCE_PORTALS[2],
    [selectedMapProvince]
  )

  const offices = useMemo(() => getAllTransportOffices(), [])
  const allCategories = useMemo(() => Object.values(VEHICLE_CATEGORIES), [])

  const matchedOfficeProvince = useMemo(() => {
    const q = officeQuery.trim().toLowerCase()
    if (!q) return null

    const officeMatch = offices.find(
      (o) =>
        o.code.toLowerCase() === q ||
        o.nameEn.toLowerCase().includes(q) ||
        o.nameNe.includes(q) ||
        o.locationEn.toLowerCase().includes(q) ||
        o.locationNe.includes(q) ||
        o.addressEn.toLowerCase().includes(q) ||
        o.addressNe.includes(q) ||
        o.provinceEn.toLowerCase().includes(q) ||
        o.provinceNe.includes(q)
    )

    if (officeMatch) {
      return {
        provinceEn: officeMatch.provinceEn,
        officeName: isNe ? officeMatch.nameNe : officeMatch.nameEn,
        location: isNe ? officeMatch.locationNe : officeMatch.locationEn,
      }
    }

    const portalMatch = PROVINCE_PORTALS.find(
      (p) =>
        p.provinceEn.toLowerCase().includes(q) ||
        p.provinceNe.includes(q) ||
        p.centersEn.toLowerCase().includes(q) ||
        p.centersNe.includes(q)
    )

    if (portalMatch) {
      return {
        provinceEn: portalMatch.matchProvinceEn,
        officeName: isNe ? portalMatch.provinceNe : portalMatch.provinceEn,
        location: isNe ? portalMatch.centersNe : portalMatch.centersEn,
      }
    }

    return null
  }, [officeQuery, offices, isNe])

  const filteredCategories = useMemo(() => {
    if (ageFilter === 'all') return allCategories
    return allCategories.filter((cat) => cat.minAge <= ageFilter)
  }, [allCategories, ageFilter])

  const documentsList = isNe
    ? [
        {
          title: 'राष्ट्रिय परिचयपत्र (NID) वा नागरिकता प्रमाणपत्र',
          desc: 'जन्म मिति स्पष्ट देखिने अगाडि र पछाडिको सक्कल स्क्यान वा फोटो।',
          badgeClass: 'border-sky-500/30 bg-sky-500/12 text-sky-600 dark:text-sky-400',
        },
        {
          title: 'हालसालै खिचेको पासपोर्ट साइज फोटो',
          desc: 'अनलाइन आवेदन अपलोडका लागि स्पष्ट पृष्ठभूमि भएको फोटो।',
          badgeClass: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
        },
        {
          title: 'स्वास्थ्य निरोगिता प्रमाणपत्र (Medical Fitness)',
          desc: 'NMC दर्ता भएका चिकित्सक वा यातायात कार्यालयबाट अनलाइन/प्रत्यक्ष प्रमाणीकरण।',
          badgeClass: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-400',
        },
        {
          title: 'पुरानो सवारी चालक अनुमतिपत्र (नवीकरण / वर्ग थपका लागि)',
          desc: 'यदि नवीकरण, प्रतिलिपि वा नयाँ वर्ग थप गर्ने हो भने पुरानो लाइसेन्स नम्बर।',
          badgeClass: 'border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-400',
        },
        {
          title: 'सक्रिय मोबाइल नम्बर र इमेल (OTP का लागि)',
          desc: 'आवेदन दर्ता, मिति बुक र रसिद प्राप्त गर्न OTP प्रमाणीकरण आवश्यक पर्छ।',
          badgeClass: 'border-indigo-500/30 bg-indigo-500/12 text-indigo-600 dark:text-indigo-400',
        },
      ]
    : [
        {
          title: 'National ID (NID) or Citizenship Certificate',
          desc: 'Clear front and back copy showing your full name and date of birth.',
          badgeClass: 'border-sky-500/30 bg-sky-500/12 text-sky-600 dark:text-sky-400',
        },
        {
          title: 'Recent Passport-Size Photograph',
          desc: 'Digital photo with a clean, plain background for online form upload.',
          badgeClass: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
        },
        {
          title: 'Medical Fitness Certificate',
          desc: 'Verified online by an NMC-registered doctor or at the designated transport office.',
          badgeClass: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-400',
        },
        {
          title: 'Existing Driving License (for Renewal / Add Category)',
          desc: 'Required if applying for renewal, duplicate copy, or adding a new vehicle class.',
          badgeClass: 'border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-400',
        },
        {
          title: 'Active Mobile Number & Email for OTP',
          desc: 'Used to register on your province eDLVRS portal, book office slots, and receive updates.',
          badgeClass: 'border-indigo-500/30 bg-indigo-500/12 text-indigo-600 dark:text-indigo-400',
        },
      ]

  const steps = isNe
    ? [
        {
          num: '01',
          title: 'आफ्नो प्रदेश छान्नुहोस्',
          desc: 'तपाईंले आवेदन दिन चाहेको यातायात कार्यालय जुन प्रदेशमा पर्छ, त्यही प्रदेशको आधिकारिक eDLVRS पोर्टल खोल्नुहोस्।',
        },
        {
          num: '02',
          title: 'मोबाइल र NID बाट दर्ता गर्नुहोस्',
          desc: 'OTP प्रमाणित गरी व्यक्तिगत विवरण भर्नुहोस् (NID QR स्क्यानबाट विवरण स्वतः भर्न सकिन्छ) र सवारी वर्ग छान्नुहोस्।',
        },
        {
          num: '03',
          title: 'कागजात अपलोड र दस्तुर भुक्तानी',
          desc: 'नागरिकता/परिचयपत्र र फोटो अपलोड गर्नुहोस्, कार्यालय भ्रमण मिति रोज्नुहोस् र अनलाइन राजस्व तिर्नुहोस्।',
        },
        {
          num: '04',
          title: 'बायोमेट्रिक, लिखित र ट्रायल परीक्षा',
          desc: 'तोकिएको मितिमा यातायात कार्यालयमा गई फोटो/औंठाछाप (Biometrics), स्वास्थ्य जाँच, लिखित र प्रयोगात्मक (Trial) दिनुहोस्।',
        },
      ]
    : [
        {
          num: '01',
          title: 'Pick Your Province Portal',
          desc: 'Select the official provincial eDLVRS portal where your Transport Management Office is located.',
        },
        {
          num: '02',
          title: 'Register & Fill the eDLVRS Form',
          desc: 'Verify your mobile OTP, enter details (or auto-fill using National ID / Nagarik App), and pick your vehicle category.',
        },
        {
          num: '03',
          title: 'Upload Documents & Pay Revenue',
          desc: 'Upload your ID and photo, pick an appointment slot, and pay the government application/revenue fee online.',
        },
        {
          num: '04',
          title: 'Attend Biometrics, Written & Trial',
          desc: 'Visit your selected TMO on the scheduled date for medical verification, photo/fingerprints, Likhit, and trial exam.',
        },
      ]

  const faqs = isNe
    ? [
        {
          q: 'पुरानो applydlnew.dotm.gov.np वेबसाइट किन खुल्दैन?',
          a: 'यातायात व्यवस्था विभाग (DOTM) ले पुरानो केन्द्रीय प्रणाली बन्द गरी सबै अनलाइन सवारी चालक अनुमतिपत्र सेवाहरू प्रदेशगत eDLVRS (edlvrs.dotm.gov.np) प्रणालीमा सारेको छ। अब नयाँ आवेदन, नवीकरण र वर्ग थप आ-आफ्नै प्रदेशको eDLVRS पोर्टलबाट गर्नुपर्छ।',
        },
        {
          q: 'म कुन प्रदेशको पोर्टलबाट आवेदन दिने भनेर कसरी थाहा पाउने?',
          a: 'तपाईंले बायोमेट्रिक र ट्रायल परीक्षा दिन चाहेको यातायात कार्यालय (जस्तै एकान्तकुना/चितवन → बागमती, पोखरा → गण्डकी, बुटवल/नेपालगञ्ज → लुम्बिनी) जुन प्रदेशमा पर्छ, त्यही प्रदेशको पोर्टल छान्नुहोस्। माथिको खोज बक्समा जिल्ला वा कार्यालयको नाम लेखेर पनि पत्ता लगाउन सक्नुहुन्छ।',
        },
        {
          q: 'के अनलाइन फारम भरेपछि कार्यालय जानुपर्दैन?',
          a: 'जानुपर्छ। अनलाइन फारम, कागजात अपलोड र शुल्क भुक्तानी अनलाइनबाटै भए पनि बायोमेट्रिक (फोटो र औंठाछाप), स्वास्थ्य परीक्षण (आवश्यक परेमा), लिखित परीक्षा र ट्रायल दिन यातायात कार्यालयमा स्वयं उपस्थित हुनुपर्छ।',
        },
        {
          q: 'ट्रायल पास गरिसकेपछि स्मार्ट कार्ड छापिएको कि छैन कसरी हेर्ने?',
          a: 'ट्रायल पास गरी राजस्व तिरेपछि तपाईंको कार्ड DOTM बाट छापिएर आयो कि आएन भनेर हाम्रो मुख्य पृष्ठ (Home) मा गई लाइसेन्स नम्बर (XX-XX-XXXXXXXX) राखेर तुरुन्त जाँच गर्न सक्नुहुन्छ।',
        },
      ]
    : [
        {
          q: 'Why is applydlnew.dotm.gov.np not loading?',
          a: 'DOTM retired the legacy central applydlnew.dotm.gov.np portal and transitioned online driving license services to province-wise eDLVRS portals (coordinated via edlvrs.dotm.gov.np). New applications, renewals, and add-category requests now run directly on each province’s portal.',
        },
        {
          q: 'Which provincial eDLVRS portal should I choose?',
          a: 'Choose the province of the Transport Management Office where you plan to complete your biometrics and trial test (for example, Ekantakuna/Chitwan → Bagmati, Pokhara → Gandaki, Butwal/Nepalgunj → Lumbini). You can use the quick office finder box above to match your city automatically.',
        },
        {
          q: 'Do I still need to visit the transport office after applying online?',
          a: 'Yes. While form submission, document upload, and fee payment happen online via eDLVRS, you must visit your chosen office in person for biometric enrollment (photo & fingerprints), medical verification (if required), the written exam (Likhit), and the driving trial.',
        },
        {
          q: 'How do I check if my smart card is printed after passing the trial?',
          a: 'Once you pass the trial and receive your license number (XX-XX-XXXXXXXX), return to our homepage and enter your number to check whether DOTM has published your card in the official printed list.',
        },
      ]

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Sticky Bar */}
      <nav className="public-acrylic-bar sticky top-0 z-40 shadow-2xs print:hidden">
        <div className="mx-auto flex w-full max-w-7xl lg:max-w-[1440px] items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8 sm:py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              prefetch={false}
              className="flex items-center gap-2 sm:gap-2.5 group min-w-0"
            >
              <Image
                src="/License-Checker-Nepal-logo.webp"
                alt="Nepal License Checker Logo"
                width={40}
                height={40}
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-contain shadow-xs transition-transform group-hover:scale-105 shrink-0"
                priority
              />
              <span className="text-xs sm:text-sm font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                {isNe ? 'नेपाल लाइसेन्स जाँच' : 'Nepal License Checker'}
              </span>
            </Link>
            <span className="hidden sm:inline text-[var(--border-default)]">/</span>
            <span className="hidden sm:inline-flex items-center rounded-full border border-[var(--nepal-blue)]/25 bg-[var(--nepal-blue-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--nepal-blue)]">
              {isNe ? 'अनलाइन आवेदन (eDLVRS)' : 'Apply Online (eDLVRS)'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              prefetch={false}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--nepal-blue)] bg-[var(--nepal-blue)] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--nepal-blue-mid)] active:scale-95"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>{isNe ? 'प्रिन्ट जाँच गर्नुहोस्' : 'Check Print Status'}</span>
            </Link>

            <div
              className="inline-flex items-center rounded-full border border-[var(--border-default)] bg-[var(--surface-primary)] p-0.5 text-xs"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`h-7 rounded-full px-2.5 text-[11px] font-semibold transition cursor-pointer ${
                  language === 'en'
                    ? 'bg-[var(--nepal-blue)] text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ne')}
                aria-pressed={language === 'ne'}
                lang="ne"
                className={`h-7 rounded-full px-2.5 text-[11px] font-semibold transition cursor-pointer ${
                  language === 'ne'
                    ? 'bg-[var(--nepal-red)] text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                }`}
              >
                नेपाली
              </button>
            </div>

            <div className="inline-flex items-center justify-center shrink-0 text-[var(--text-secondary)]">
              <NepaliThemeToggle
                variant="switch"
                size="sm"
                transition="circle"
                duration={420}
                attribute="data-theme"
                storageKey="ui-theme"
                labels={{ light: 'Light', dark: 'Dark' }}
                onThemeChange={(state) => {
                  document.documentElement.classList.toggle('dark', state.resolved === 'dark')
                }}
              />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Hero */}
        <section className="public-paper-card overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <span>{isNe ? 'आधिकारिक eDLVRS पोर्टल निर्देशिका' : 'Official eDLVRS Portal Directory'}</span>
            </span>
            <span className="inline-flex items-center rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
              edlvrs.dotm.gov.np
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[var(--text-primary)] leading-tight">
            {isNe
              ? 'DOTM अनलाइन सवारी चालक अनुमतिपत्र फारम — eDLVRS मार्फत आवेदन'
              : 'DOTM Online Driving License Form — Apply via eDLVRS'}
          </h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {isNe
              ? 'पुरानो applydlnew.dotm.gov.np प्रणाली अब प्रदेशगत eDLVRS पोर्टल (edlvrs.dotm.gov.np) द्वारा प्रतिस्थापन गरिएको छ। आफ्नो योग्यता जाँच गर्नुहोस्, चाहिने कागजात बुझ्नुहोस् र सिधै आफ्नो प्रदेशको आधिकारिक पोर्टलबाट आवेदन दिनुहोस्।'
              : 'The legacy applydlnew.dotm.gov.np portal has been replaced by DOTM’s province-wise Electronic Driving License & Vehicle Registration System (eDLVRS). Check your category eligibility, prepare required documents, and launch your province’s official portal below.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#apply-now"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[var(--nepal-blue-mid)] active:scale-95"
            >
              <span>{isNe ? 'प्रदेश पोर्टल छान्नुहोस् (Apply Now)' : 'Choose Province & Apply Now'}</span>
              <span aria-hidden="true">↓</span>
            </a>
            <a
              href="https://edlvrs.dotm.gov.np/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-2.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] shadow-2xs transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)] active:scale-95"
            >
              <span>{isNe ? 'edlvrs.dotm.gov.np खोल्नुहोस्' : 'Open edlvrs.dotm.gov.np'}</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a
              href="#eligibility"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-transparent px-4 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--nepal-blue)] hover:text-[var(--nepal-blue)]"
            >
              <span>{isNe ? 'वर्ग तथा उमेर योग्यता हेर्नुहोस्' : 'Check Category Eligibility'}</span>
            </a>
          </div>

          {/* Legacy applydlnew notice */}
          <div className="mt-6 rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4 flex items-start gap-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <div className="text-xs sm:text-sm leading-relaxed text-[var(--warning-text)]">
              <strong className="font-bold">
                {isNe ? 'applydlnew.dotm.gov.np खुलेन?' : 'Is applydlnew.dotm.gov.np down for you?'}
              </strong>{' '}
              {isNe
                ? 'DOTM ले पुरानो केन्द्रीय प्रणाली बन्द गरी सबै नयाँ आवेदन, नवीकरण, प्रतिलिपि र वर्ग थप सेवाहरू प्रदेशगत eDLVRS पोर्टलहरूमा सारिसकेको छ। तलबाट सिधै आफ्नो प्रदेशको आधिकारिक पोर्टल खोल्नुहोस्।'
                : 'DOTM retired the old central applydlnew.dotm.gov.np subdomain. All new license forms, renewals, duplicates, and category upgrades now operate on the 7 official provincial eDLVRS portals listed below.'}
            </div>
          </div>
        </section>

        {/* #apply-now: Official 7 Provincial eDLVRS Portals */}
        <section id="apply-now" className="scroll-mt-20 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nepal-blue)]">
                {isNe ? 'आधिकारिक सरकारी पोर्टलहरू' : 'Official Government Portals'}
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] mt-0.5">
                {isNe ? 'आफ्नो प्रदेशको eDLVRS पोर्टल छान्नुहोस्' : 'Select Your Province’s Official eDLVRS Portal'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                {isNe
                  ? 'प्रत्येक लिङ्कले सम्बन्धित प्रदेशको आधिकारिक सवारी चालक अनुमतिपत्र (.gov.np/edl) पोर्टल खोल्छ।'
                  : 'Every link opens that province’s official .gov.np/edl Driving License portal.'}
              </p>
            </div>

            {/* Quick District/Office Finder */}
            <div className="w-full sm:w-80">
              <label htmlFor="province-office-search" className="sr-only">
                {isNe ? 'कार्यालय वा जिल्ला खोज्नुहोस्' : 'Find province by office or city'}
              </label>
              <div className="relative">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  id="province-office-search"
                  type="text"
                  value={officeQuery}
                  onChange={(e) => setOfficeQuery(e.target.value)}
                  placeholder={isNe ? 'कार्यालय/शहर लेख्नुहोस् (जस्तै चितवन, पोखरा)...' : 'Type city or office (e.g. Chitwan, Pokhara)...'}
                  className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] pl-9 pr-8 text-xs outline-none transition focus:border-[var(--nepal-blue)] focus:ring-2 focus:ring-[var(--nepal-blue)]/20"
                />
                {officeQuery && (
                  <button
                    type="button"
                    onClick={() => setOfficeQuery('')}
                    aria-label={isNe ? 'खोज मेटाउनुहोस्' : 'Clear search'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>
              {matchedOfficeProvince && (
                <p className="mt-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {isNe
                    ? `सुझाव: ${matchedOfficeProvince.officeName} → ${matchedOfficeProvince.provinceEn}`
                    : `Matched: ${matchedOfficeProvince.officeName} → ${matchedOfficeProvince.provinceEn}`}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {PROVINCE_PORTALS.map((portal) => {
              const isHighlighted = matchedOfficeProvince?.provinceEn === portal.matchProvinceEn
              return (
                <a
                  key={portal.key}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`public-paper-card group flex flex-col justify-between rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-[var(--nepal-blue)]/50 ${
                    isHighlighted
                      ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-500/5'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className="inline-flex items-center justify-center rounded-xl border px-2 py-1 text-[var(--text-secondary)]"
                        style={{
                          borderColor: `${portal.accent}40`,
                          backgroundColor: `${portal.accent}12`,
                        }}
                      >
                        <NepalProvinceMap
                          activeProvince={portal.key}
                          accent={portal.accent}
                          className="h-9 w-[72px]"
                        />
                      </span>
                      <span className="rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                        .gov.np
                      </span>
                    </div>

                    <h3 className="text-sm font-extrabold text-[var(--text-primary)] group-hover:text-[var(--nepal-blue)] transition-colors">
                      {isNe ? portal.provinceNe : portal.provinceEn}
                    </h3>
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      {isNe ? portal.provinceEn : portal.provinceNe}
                    </p>
                    <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {isNe ? portal.centersNe : portal.centersEn}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--border-default)]/70 flex items-center justify-between">
                    <span className="font-mono text-[10.5px] font-semibold text-[var(--text-muted)] truncate">
                      {portal.host}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--nepal-blue-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--nepal-blue)] group-hover:bg-[var(--nepal-blue)] group-hover:text-white transition shrink-0">
                      <span>{isNe ? 'आवेदन' : 'Apply'}</span>
                      <span aria-hidden="true">↗</span>
                    </span>
                  </div>
                </a>
              )
            })}

            {/* Central All-Provinces Gateway Card */}
            <a
              href="https://edlvrs.dotm.gov.np/"
              target="_blank"
              rel="noopener noreferrer"
              className="public-paper-card group flex flex-col justify-between rounded-2xl border-dashed border-[var(--nepal-blue)]/40 bg-[var(--nepal-blue-soft)]/35 p-4 transition hover:-translate-y-0.5 hover:border-[var(--nepal-blue)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center justify-center rounded-xl border border-[var(--nepal-blue)]/30 bg-[var(--surface-primary)] px-2 py-1">
                    <NepalProvinceMap activeProvince="all" className="h-9 w-[72px]" />
                  </span>
                  <span className="rounded-full border border-[var(--nepal-blue)]/30 bg-[var(--surface-primary)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--nepal-blue)]">
                    DOTM Central
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                  {isNe ? 'निश्चित हुनुहुन्न? सबै प्रदेश पोर्टल' : 'Not Sure? All-Provinces Hub'}
                </h3>
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {isNe
                    ? 'यातायात व्यवस्था विभाग (मीनभवन) को मुख्य EDL · VRS पोर्टलबाट सबै ७ प्रदेश र आधिकारिक सूचना हेर्नुहोस्।'
                    : 'Visit DOTM’s official central EDL · VRS gateway to pick any province or review official notices.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--nepal-blue)]/20 flex items-center justify-between">
                <span className="font-mono text-[10.5px] font-semibold text-[var(--nepal-blue)] truncate">
                  edlvrs.dotm.gov.np
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--nepal-blue)] px-2.5 py-1 text-[11px] font-bold text-white transition group-hover:bg-[var(--nepal-blue-mid)] shrink-0">
                  <span>{isNe ? 'खोल्नुहोस्' : 'Open'}</span>
                  <span aria-hidden="true">↗</span>
                </span>
              </div>
            </a>
          </div>

          {/* Full Interactive Nepal 7-Province Map with Every Province Marked */}
          <div className="public-paper-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                  {isNe ? 'नेपालको पूर्ण ७-प्रदेश नक्सा (प्रदेश छान्नुहोस्)' : 'Interactive Map of Nepal — All 7 Provinces Marked'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {isNe
                    ? 'नक्सामा कुनै पनि प्रदेशमा क्लिक गरी त्यहाँका यातायात कार्यालय र eDLVRS पोर्टल खोल्नुहोस्।'
                    : 'Click any province on the map to preview its DOTM offices and launch its official eDLVRS portal.'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
                {isNe ? '७ प्रदेश · eDLVRS' : '7 Provinces · eDLVRS'}
              </span>
            </div>

            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/45 p-3 sm:p-5">
              <NepalFullMapWithLabels
                language={language}
                selectedProvince={selectedMapProvince}
                onSelectProvince={setSelectedMapProvince}
                className="mx-auto w-full max-w-3xl h-auto select-none"
              />
            </div>

            {/* Selected Province Detail Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold text-white shadow-2xs"
                  style={{ backgroundColor: activeMapPortal.accent }}
                >
                  P{activeMapPortal.id}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-[var(--text-primary)]">
                      {isNe ? activeMapPortal.provinceNe : activeMapPortal.provinceEn}
                    </span>
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      ({isNe ? activeMapPortal.provinceEn : activeMapPortal.provinceNe})
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">
                      {isNe ? 'मुख्य कार्यालयहरू: ' : 'Key TMO Centers: '}
                    </strong>
                    {isNe ? activeMapPortal.centersNe : activeMapPortal.centersEn}
                  </p>
                </div>
              </div>

              <a
                href={activeMapPortal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--nepal-blue)] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[var(--nepal-blue-mid)] active:scale-95 shrink-0"
              >
                <span>
                  {isNe ? `${activeMapPortal.host} खोल्नुहोस्` : `Open ${activeMapPortal.host}`}
                </span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </section>

        {/* What is eDLVRS & What's New */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="public-paper-card rounded-2xl p-5 lg:col-span-2 space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              {isNe ? 'eDLVRS प्रणाली के हो र यसबाट के-के गर्न सकिन्छ?' : 'What is eDLVRS & What Can You Do Online?'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {isNe
                ? 'eDLVRS (Electronic Driving License & Vehicle Registration System) नेपालको हालको आधिकारिक अनलाइन प्रणाली हो। यो राष्ट्रिय परिचयपत्र (NID) र नागरिक एपसँग जोडिएकाले QR कोड स्क्यान गरी व्यक्तिगत विवरण स्वतः भर्न सकिन्छ।'
                : 'eDLVRS (Electronic Driving License and Vehicle Registration System) is DOTM’s official provincial platform. It integrates with Nepal’s National ID (NID) and Nagarik App so your personal information can be pre-filled accurately.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {(isNe
                ? [
                    'नयाँ सवारी चालक अनुमतिपत्र आवेदन',
                    'लाइसेन्स नवीकरण तथा प्रतिलिपि अनुरोध',
                    'मौजुदा लाइसेन्समा नयाँ सवारी वर्ग थप',
                    'अनलाइन राजस्व तथा दस्तुर भुक्तानी',
                  ]
                : [
                    'New driving license online application',
                    'License renewal & duplicate copy requests',
                    'Add a new vehicle category to existing license',
                    'Online government revenue & fee payment',
                  ]
              ).map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500 shrink-0" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="public-paper-card rounded-2xl p-5 space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              {isNe ? 'आवेदन अघि जान्नुपर्ने मुख्य कुराहरू' : 'Good to Know Before Applying'}
            </h2>
            <ul className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-2 w-2 rounded-full bg-sky-500 shrink-0" />
                <span>
                  <strong className="text-[var(--text-primary)]">
                    {isNe ? 'अनलाइन मेडिकल प्रमाणीकरण:' : 'Online Medical Verification:'}
                  </strong>{' '}
                  {isNe
                    ? 'NMC दर्ता भएका चिकित्सकले स्वास्थ्य निरोगिता अनलाइनबाटै प्रमाणित गर्न सक्छन्।'
                    : 'NMC-registered doctors can verify medical fitness online without waiting in clinic queues.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                <span>
                  <strong className="text-[var(--text-primary)]">
                    {isNe ? 'प्रत्यक्ष उपस्थिति अनिवार्य:' : 'In-Person Steps Required:'}
                  </strong>{' '}
                  {isNe
                    ? 'बायोमेट्रिक (फोटो/औंठाछाप), लिखित परीक्षा र ट्रायल यातायात कार्यालयमै दिनुपर्छ।'
                    : 'Biometrics (photo & fingerprints), Likhit written exam, and driving trial must be completed in person.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                <span>
                  <strong className="text-[var(--text-primary)]">
                    {isNe ? 'PDF / नागरिक एप प्रतिलिपि:' : 'PDF & Nagarik App Copy:'}
                  </strong>{' '}
                  {isNe
                    ? 'अनुमतिपत्र जारी भएपछि PDF प्रतिलिपि र नागरिक एपमा डिजिटल कार्ड हेर्न सकिन्छ।'
                    : 'Once issued, eDLVRS lets you download a convenience PDF and view your card in the Nagarik App.'}
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* #eligibility: Interactive Category Eligibility & All 22 Vehicle Icons */}
        <section id="eligibility" className="scroll-mt-20 public-paper-card rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nepal-blue)]">
                {isNe ? 'सवारी वर्ग र न्यूनतम उमेर योग्यता' : 'Category Eligibility & Minimum Age'}
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] mt-0.5">
                {isNe ? 'नेपालका सम्पूर्ण २२ सवारी चालक अनुमतिपत्र वर्गहरू' : 'All 22 Nepal Driving License Categories'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                {isNe
                  ? 'आफ्नो उमेर अनुसार कुन-कुन सवारी वर्गमा आवेदन दिन मिल्छ तुरुन्त फिल्टर गरी हेर्नुहोस्।'
                  : 'Filter by minimum age to see which vehicle categories you are eligible to apply for.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { val: 'all' as const, labelEn: `All (${allCategories.length})`, labelNe: `सबै (${allCategories.length})` },
                { val: 16 as const, labelEn: 'Age 16+', labelNe: 'उमेर १६+' },
                { val: 18 as const, labelEn: 'Age 18+', labelNe: 'उमेर १८+' },
                { val: 21 as const, labelEn: 'Age 21+', labelNe: 'उमेर २१+' },
              ].map((btn) => {
                const active = ageFilter === btn.val
                return (
                  <button
                    key={String(btn.val)}
                    type="button"
                    onClick={() => setAgeFilter(btn.val)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'border-[var(--nepal-blue)] bg-[var(--nepal-blue)] text-white shadow-2xs'
                        : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--nepal-blue)]/50'
                    }`}
                  >
                    {isNe ? btn.labelNe : btn.labelEn}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
            {filteredCategories.map((cat) => {
              const ageBadgeClass =
                cat.minAge <= 16
                  ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : cat.minAge <= 18
                    ? 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                    : 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300'

              return (
                <div
                  key={cat.code}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3 hover:border-[var(--nepal-blue)]/40 transition flex flex-col justify-between"
                >
                  <div className="flex items-center gap-2.5 mb-2">
                    <span className="flex h-7 min-w-7 px-1 shrink-0 items-center justify-center rounded-lg bg-[var(--nepal-blue)] text-white font-mono font-extrabold text-xs">
                      {cat.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-xs text-[var(--text-primary)] block leading-tight">
                        {isNe ? cat.nameNe : cat.nameEn}
                      </span>
                      <span className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none ${ageBadgeClass}`}>
                        {isNe ? `न्यूनतम उमेर ${cat.minAge}+ वर्ष` : `Min. Age ${cat.minAge}+ yrs`}
                      </span>
                    </div>
                    <span
                      className="flex h-8 w-10 shrink-0 items-center justify-center rounded-md border"
                      style={{
                        borderColor: `${cat.color}45`,
                        backgroundColor: `${cat.color}16`,
                      }}
                      aria-hidden="true"
                    >
                      <VehicleCategoryIcon icon={cat.icon} className="h-5 w-7" />
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    {isNe ? cat.vehiclesNe : cat.vehiclesEn}
                  </p>
                </div>
              )
            })}
          </div>

          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            {isNe
              ? 'नोट: व्यावसायिक तथा भारी सवारी वर्ग (F देखि J5) का लागि सामान्यतया तल्लो वर्गको लाइसेन्स अनुभव र प्रचलित प्रादेशिक नियम अनुसार अतिरिक्त योग्यता आवश्यक पर्न सक्छ। आवेदन दस्तुर प्रदेश अनुसार फरक पर्न सक्ने भएकाले भुक्तानी अघि आफ्नो प्रदेश पोर्टलमा शुल्क यकिन गर्नुहोस्।'
              : 'Note: Heavy and commercial categories (F to J5) generally require holding a lower category first and meeting provincial DOTM rules. Revenue fees vary by province — confirm the exact payable fee inside your provincial eDLVRS portal before checkout.'}
          </p>
        </section>

        {/* Documents & Step-by-Step Guide */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Documents You'll Need */}
          <div className="public-paper-card rounded-2xl p-5 sm:p-6 space-y-3.5">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              {isNe ? 'आवेदनका लागि आवश्यक कागजातहरू' : 'Documents You’ll Need'}
            </h2>
            <ul className="space-y-2.5">
              {documentsList.map((doc, idx) => (
                <li
                  key={doc.title}
                  className="flex items-start gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3"
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-extrabold ${doc.badgeClass}`}>
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">{doc.title}</div>
                    <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-secondary)] leading-relaxed">{doc.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Step-by-Step Application Flow */}
          <div className="public-paper-card rounded-2xl p-5 sm:p-6 space-y-3.5">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              {isNe ? 'अनलाइन आवेदन प्रक्रिया (चरणबद्ध तरिका)' : 'How to Apply Online — Step by Step'}
            </h2>
            <div className="space-y-2.5">
              {steps.map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--nepal-blue)] font-mono text-xs font-extrabold text-white">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">{step.title}</div>
                    <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-secondary)] leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="public-paper-card rounded-2xl p-5 sm:p-7 space-y-3">
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-primary)]">
            {isNe ? 'प्रायः सोधिने प्रश्नहरू (eDLVRS आवेदन)' : 'Frequently Asked Questions (eDLVRS Application)'}
          </h2>
          <div className="space-y-2">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/50 transition cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="font-mono text-base text-[var(--nepal-blue)] shrink-0">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--border-default)]/70 px-4 py-3 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Bottom Funnel Back to Print Status Checker */}
        <section className="rounded-3xl border border-[var(--nepal-blue)]/30 bg-[var(--nepal-blue-soft)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-black text-[var(--text-primary)]">
              {isNe ? 'पहिले नै आवेदन दिइसक्नुभयो र ट्रायल पास गर्नुभयो?' : 'Already Applied & Passed Your Trial?'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {isNe
                ? 'तपाईंको स्मार्ट कार्ड ड्राइभिङ लाइसेन्स DOTM बाट छापिएर तयार भयो कि भएन तुरुन्तै अनलाइन जाँच गर्नुहोस्।'
                : 'Check whether DOTM has printed your smart card driving license and get your collection slip.'}
            </p>
          </div>
          <Link
            href="/"
            prefetch={false}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--nepal-blue)] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[var(--nepal-blue-mid)] active:scale-95 shrink-0"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span>{isNe ? 'लाइसेन्स प्रिन्ट स्थिति जाँच्नुहोस्' : 'Check License Print Status'}</span>
          </Link>
        </section>
      </main>

      {/* Simple Footer Disclaimer */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--surface-primary)] py-6 text-center text-xs text-[var(--text-muted)] px-4">
        <p>
          {isNe
            ? 'अस्वीकरण: यो अनलाइन आवेदन सहयोगी निर्देशिका हो। वास्तविक आवेदन आधिकारिक प्रदेशीय eDLVRS (.gov.np) पोर्टलमा मात्र भरिन्छ।'
            : 'Disclaimer: This is an independent guide linking directly to Nepal’s official provincial eDLVRS (.gov.np) portals.'}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4 font-semibold">
          <Link href="/" prefetch={false} className="hover:text-[var(--nepal-blue)]">
            {isNe ? 'गृहपृष्ठ (प्रिन्ट जाँच)' : 'Home (Print Check)'}
          </Link>
          <Link href="/updates" prefetch={false} className="hover:text-[var(--nepal-blue)]">
            {isNe ? 'अपडेट लग' : 'Sync Updates'}
          </Link>
          <Link href="/tutorial" prefetch={false} className="hover:text-[var(--nepal-blue)]">
            {isNe ? 'भिडियो ट्यूटोरियल' : 'Video Tutorial'}
          </Link>
          <Link href="/privacy" prefetch={false} className="hover:text-[var(--nepal-blue)]">
            {isNe ? 'गोपनीयता' : 'Privacy'}
          </Link>
        </div>
      </footer>

      <ScrollProgressButton />
    </div>
  )
}
