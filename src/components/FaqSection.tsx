'use client'

import { useState } from 'react'
import { useInViewOnce } from '@/hooks/useInViewOnce'
import type { Language } from '@/lib/i18n'

const INITIAL_FAQ_COUNT = 10

interface FaqSectionProps {
  language: Language
  lastUpdatedAt: string | null
}

export default function FaqSection({ language, lastUpdatedAt }: FaqSectionProps) {
  const [showAll, setShowAll] = useState(false)
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({})
  const { ref: sectionRef, inView } = useInViewOnce<HTMLElement>()

  const toggleItem = (idx: number) => {
    setOpenMap((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  const faqs =
    language === 'ne'
      ? [
          {
            q: 'DOTM को स्मार्ट लाइसेन्स छापिएको सूची (Smart Licence Printed List) अनलाइन कसरी चेक गर्ने?',
            a: 'आफ्नो सवारी चालक अनुमतिपत्र नम्बर XX-XX-XXXXXXXX ढाँचामा माथिको खोज बाकसमा राखेर "स्थिति जाँच्नुहोस्" मा क्लिक गर्नुहोस्। हाम्रो प्रणालीले आधिकारिक सरकारी रेकर्डहरूबाट तपाईंको कार्ड छापिएको छ वा छैन तुरुन्तै देखाउँछ।',
          },
          {
            q: 'www.dotm.gov.np को सट्टा यो पोर्टलमा लाइसेन्स प्रिन्ट चेक किन गर्ने?',
            a: 'यातायात व्यवस्था विभागको आधिकारिक पोर्टल (dotm.gov.np) मा धेरै प्रयोगकर्ता हुँदा सर्भर स्लो हुने वा डाउन हुने समस्या आउँछ। यहाँ आधिकारिक छपाइ सूची सिङ्क गरिएको हुनाले बिना कुनै सर्भर अवरोध तुरुन्तै परिणाम प्राप्त हुन्छ।',
          },
          {
            q: 'के काठमाडौं, जनकपुर, बुटवल, पोखरा लगायत सबै यातायात कार्यालयहरूको लाइसेन्स चेक गर्न सकिन्छ?',
            a: 'हो, नेपालभरका सबै ७ प्रदेश र २५ भन्दा बढी यातायात कार्यालयहरू (एकान्तकुना, ठूलोभर्‍याङ, चाबहिल, राधेराधे, जनकपुर, बुटवल, पोखरा, वीरगञ्ज, विराटनगर, इटहरी, चितवन, नेपालगञ्ज, धनगढी आदि) को छपाइ स्थिति यहाँ जाँच गर्न सकिन्छ।',
          },
          {
            q: 'के नागरिकता नम्बर वा नामबाट लाइसेन्स छापिएको कि छैन चेक गर्न सकिन्छ?',
            a: 'हाल यातायात व्यवस्था विभाग (DOTM) ले सार्वजनिक गर्ने स्मार्ट लाइसेन्स छापिएको सूचीमा केवल अनुमतिपत्र नम्बर (XX-XX-XXXXXXXX) बाट मात्र खोजी गर्न सकिन्छ। व्यक्तिगत गोपनीयताका कारण नागरिकता नम्बर वा नामबाट मात्र अनलाइन छपाइ सूची हेर्ने व्यवस्था छैन। तपाईंको परीक्षा उत्तीर्ण रसिद वा राजस्व रसिदमा लाइसेन्स नम्बर उल्लेख हुन्छ।',
          },
          {
            q: 'मेरो लाइसेन्स छापिएको कि छैन कसरी थाहा पाउने?',
            a: 'माथिको खोज बक्समा आफ्नो अनुमतिपत्र नम्बर हाल्नुहोस् र "स्थिति जाँच्नुहोस्" थिच्नुहोस्। DOTM को आधिकारिक सूचीमा भएमा "कार्ड छापिइसकेको छ" देखाइनेछ।',
          },
          {
            q: 'अनुमतिपत्र नम्बरको ढाँचा के हो?',
            a: 'XX-XX-XXXXXXXX — पहिलो २ अंक कार्यालय कोड, दोस्रो २ अंक जिल्ला कोड, र अन्तिम ८ अंक व्यक्तिगत नम्बर। उदाहरण: ०१-०१-१२३४५६७८।',
          },
          {
            q: 'मेरो नम्बर कहाँ पाउन सकिन्छ?',
            a: 'पुरानो स्मार्ट कार्ड लाइसेन्स, परीक्षा रसिद, वा यातायात कार्यालयले दिएको अस्थायी रसिदमा तपाईंको नम्बर लेखिएको हुन्छ।',
          },
          {
            q: 'लाइसेन्स लिन के के लैजानु पर्छ?',
            a: 'नागरिकता प्रमाणपत्र, पुरानो सवारी चालक अनुमतिपत्र (यदि भए), र भुक्तानी रसिद। यी कागजात लिएर सम्बन्धित यातायात कार्यालयमा जानुहोस्।',
          },
          {
            q: '"छपाइ हुन बाँकी" देखाइयो भने के गर्ने?',
            a: 'अझ छपाइ हुन बाँकी हुन सक्छ। DOTM ले नियमित रूपमा सूची अद्यावधिक गर्छ — केही दिनपछि पुनः जाँच गर्नुहोस्। वा dotm.gov.np मा गएर पूर्ण सूची हेर्न सकिन्छ।',
          },
          {
            q: 'मेरो लाइसेन्स छापिएपछि स्वतः सूचना (Notification) पाउन सकिन्छ?',
            a: 'हो। यदि नतिजा “छपाइ हुन बाँकी” देखियो भने नतिजा तल निःशुल्क इमेल (Email) वा ब्राउजर पुस (Web Push) सूचना सेवा सक्रिय गर्न सकिन्छ। DOTM को नयाँ सूचीमा तपाईंको लाइसेन्स नम्बर थपिनेबित्तिकै तपाईंलाई स्वतः जानकारी पठाइन्छ र चाहेको बेला बन्द गर्न पनि सकिन्छ।',
          },
          {
            q: 'नम्बर टाइप नगरी परीक्षा रसिद वा पुरानो लाइसेन्स स्क्यान गरेर जाँच गर्न मिल्छ?',
            a: 'मिल्छ। यदि उक्त कागज वा रसिदमा तपाईंको अनुमतिपत्र नम्बर (XX-XX-XXXXXXXX) लेखिएको छ भने टाइप नगरी स्क्यान गरेर प्रयोग गर्न सक्नुहुन्छ। खोज बक्सभित्र रहेको स्क्यान बटनमा थिचेर AI OCR स्क्यानर खोल्नुहोस् र परीक्षा रसिद, राजस्व रसिद वा पुरानो कार्डको फोटो खिचेर वा अपलोड गरेर स्वतः नम्बर भर्न सक्नुहुन्छ।',
          },
          {
            q: 'के यहाँ नवीकरण (Renewal), प्रतिलिपि वा वर्ग थप (Add Category) गरेको लाइसेन्स पनि चेक हुन्छ?',
            a: 'हो। नयाँ लाइसेन्स, नवीकरण, हराएको प्रतिलिपि वा सवारी वर्ग थप (जस्तै A, B, K आदि) मध्ये जुनसुकै स्मार्ट कार्ड DOTM बाट छापिएर आधिकारिक PDF सूचीमा प्रकाशित भएपछि तपाईंको अनुमतिपत्र नम्बर (XX-XX-XXXXXXXX) बाट यहाँ जाँच गर्न सकिन्छ।',
          },
          {
            q: 'के यो वेबसाइटलाई एपको रूपमा इन्स्टल गर्न र अफलाइनमा हेर्न मिल्छ?',
            a: 'मिल्छ। नेपाल लाइसेन्स चेकरलाई मोबाइल वा कम्प्युटर ब्राउजरबाट सिधै PWA एपको रूपमा इन्स्टल गर्न सकिन्छ र Android प्रयोगकर्ताका लागि Install App बटनबाट एप विकल्प पनि उपलब्ध छ। पहिले जाँच गरिएका नतिजा र हालैका खोजहरू तपाईंको उपकरणमा सेभ हुने भएकाले अफलाइन हुँदा पनि हेर्न सकिन्छ।',
          },
          {
            q: 'यो प्रणालीले तथ्याङ्क (Data) कसरी प्राप्त गर्छ र मेरो लाइसेन्स छापिएको हो कि होइन कसरी थाहा पाउँछ?',
            a: 'तपाईंले ट्रायल परीक्षा पास गरिसकेपछि यातायात व्यवस्था विभाग (DOTM) ले स्मार्ट कार्ड छपाइ गर्छ र छापिएका लाइसेन्स नम्बरहरूको आधिकारिक सूची PDF फाइलका रूपमा dotm.gov.np मा सार्वजनिक गर्छ। हाम्रो प्रणालीले ती आधिकारिक DOTM PDF हरूबाट लाइसेन्स नम्बरहरू स्वतः संकलन गरी अनुक्रमणिका तयार गर्छ। तपाईंले यहाँ नम्बर खोज्दा यदि सूचीमा भेटियो भने तपाईंको स्मार्ट कार्ड लाइसेन्स छापिइसकेको र सम्बन्धित यातायात कार्यालयबाट लिन तयार रहेको भन्ने बुझिन्छ।',
          },
          {
            q: 'सूची कति पटक अद्यावधिक हुन्छ?',
            a: 'विभागले साप्ताहिक रूपमा छपाइ भएका लाइसेन्सहरूको सूची सार्वजनिक गर्छ। हाम्रो प्रणालीले पनि नियमित रूपमा त्यो सूची अद्यावधिक गर्छ।',
          },
          {
            q: 'के एसएमएस (SMS) बाट पनि बुझ्न सकिन्छ?',
            a: 'हो, आफ्नो मोबाइलबाट LC <space> <Application ID वा License No> टाइप गरी ३३००१, ३४९४९ वा ३१००३ मा पठाउनुहोस् — यो NTC, Ncell र Smart Cell सबैमा चल्छ।',
          },
          {
            q: 'के यो आधिकारिक सरकारी वेबसाइट हो?',
            a: 'होइन। यो स्वतन्त्र रूपमा बनाइएको नागरिक सहायता खोज उपकरण हो। तथ्याङ्क dotm.gov.np बाट लिइएको हो र त्यहीँ आधिकारिक सूची उपलब्ध छ।',
          },
          {
            q: 'के यो सेवा निःशुल्क हो?',
            a: 'हो। यो सेवा पूर्ण रूपमा निःशुल्क हो र कुनै दर्ता आवश्यक छैन।',
          },
          {
            q: 'मेरो व्यक्तिगत जानकारी सुरक्षित छ?',
            a: 'तपाईंले राख्ने नम्बर खोजका लागि मात्र प्रयोग गरिन्छ। हामी कुनै पनि व्यक्तिगत डेटा सुरक्षित गर्दैनौं।',
          },
        ]
      : [
          {
            q: 'How to check driving license print check online on dotm.gov.np?',
            a: 'Enter your driving license number in the XX-XX-XXXXXXXX format in our search tool above and click “Check Status”. Our system instantly searches across official DOTM printed records and shows whether your card is printed and ready for pickup at your local transport office.',
          },
          {
            q: 'Why check license print check here instead of www.dotm.gov.np?',
            a: 'The official DOTM portal (dotm.gov.np / applydlnew) often experiences high server traffic, slow response times, or connection timeouts. Our database mirrors the latest published print lists directly so you can verify your driving license print status instantly without server lag.',
          },
          {
            q: 'Can I check driving license print check for Kathmandu, Janakpur, Butwal, Pokhara, and other transport offices?',
            a: 'Yes! The tool indexes printed smart card records across all 7 provinces and 25+ Transport Management Offices (TMOs), including Kathmandu (Ekantakuna, Thulo Bharyang, Chabahil, Radhe Radhe), Janakpur, Butwal, Pokhara, Birgunj, Biratnagar, Itahari, Chitwan, Nepalgunj, Dhangadhi, and more.',
          },
          {
            q: 'Can I check my driving license print status by citizenship number or name?',
            a: 'Currently, the Department of Transport Management (DOTM Nepal) publishes the printed license list strictly by Driving License Number (XX-XX-XXXXXXXX). Direct search by citizenship number or applicant name is not supported on the public print list due to privacy protection. You can find your license number on your exam pass slip, payment receipt, or old license card.',
          },
          {
            q: 'How do I know if my license has been printed?',
            a: 'Enter your license number in the search box above and press “Check Status”. If your record appears in the official DOTM list, the page will show “Card is Printed & Ready” with complete details.',
          },
          {
            q: 'What is the license number format?',
            a: 'XX-XX-XXXXXXXX — the first two digits are your office code, the next two are the district code, and the last eight are your personal number. Example: 01-01-12345678.',
          },
          {
            q: 'Where can I find my license number?',
            a: 'It’s printed on your old smart card license, on your exam receipt, or on the temporary slip your transport office gave you when you applied.',
          },
          {
            q: 'What do I need to bring to collect the license?',
            a: 'Your original Citizenship card, your old driving license (if you have one), and your payment receipt. Bring them to the transport office where you applied.',
          },
          {
            q: 'My result says “Not Printed Yet” — what should I do?',
            a: 'Your card is likely still in the print backlog. DOTM updates the list regularly, so check back in a few days. You can also view the full list at dotm.gov.np.',
          },
          {
            q: 'Can I get notified automatically when my license is printed?',
            a: 'Yes. If your result shows “Not Printed Yet”, you can subscribe for free Email alerts and/or Web Push notifications right below the result. As soon as our system syncs a new DOTM list containing your license number, you will receive an alert automatically. You can also unsubscribe anytime.',
          },
          {
            q: 'Can I scan my exam receipt or old license instead of typing the number?',
            a: 'Yes. If your license number (XX-XX-XXXXXXXX) is printed on that paper, you can scan it instead of typing. Tap the scan button inside the search box to open the AI OCR scanner, take a photo or upload an image of your exam receipt, payment slip, or old smart card, and it will read and fill in your license number automatically.',
          },
          {
            q: 'Does this check renewal, duplicate, and add-category licenses too?',
            a: 'Yes. Any smart card printed by DOTM and published in the official printed-license PDF lists—whether it is a new license, renewal, replacement, or an added vehicle category (such as A, B, or K)—is searchable here using your license number (XX-XX-XXXXXXXX).',
          },
          {
            q: 'Can I install this as an app or view my recent checks offline?',
            a: 'Yes. Nepal License Checker works as an installable web app (PWA) on mobile and desktop browsers, and an Android app option is also available from the Install App button. Previously checked results and recent searches are cached on your device so you can revisit them even when offline.',
          },
          {
            q: 'Can I also check via SMS?',
            a: 'Yes! Send your license number (LC <space> <Application ID or License No>) to 33001, 34949 or 31003 — works on NTC, Ncell, and Smart Cell.',
          },
          {
            q: 'How does this system get its data and know if my license is printed?',
            a: 'After you pass your driving trial examination and your smart card is printed, the Department of Transport Management (DOTM) publishes official printed-license lists as PDF files on dotm.gov.np. Our system automatically collects and indexes the license numbers from those official DOTM PDFs. When you search your number here, if it is found in the indexed list, that means your smart card license has been printed and is ready for collection at your transport office.',
          },
          {
            q: 'How often is the data updated?',
            a: 'DOTM publishes the printed-license list approximately weekly. Our system syncs that list regularly so results stay current.',
          },
          {
            q: 'Is this the official government website?',
            a: 'No. This is an independent public utility. The underlying data comes from dotm.gov.np, which is the official source.',
          },
          {
            q: 'Is this service free to use?',
            a: 'Yes — it is 100% free and requires no sign-up or registration.',
          },
          {
            q: 'Is my personal information safe?',
            a: 'The license number you enter is used only to query the database. We do not store or track personal searches.',
          },
        ]

  const hasMore = faqs.length > INITIAL_FAQ_COUNT
  const visibleFaqs = showAll ? faqs : faqs.slice(0, INITIAL_FAQ_COUNT)
  const remainingCount = faqs.length - INITIAL_FAQ_COUNT

  return (
    <section
      ref={sectionRef}
      id="faq"
      className={`public-paper-card mt-8 overflow-hidden rounded-2xl ${inView ? 'reveal-visible' : 'reveal-hidden'}`}
      aria-labelledby="faq-heading"
    >
      <div className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/55 px-5 py-4 sm:px-6">
        <div className="mb-1 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--nepal-red)]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--nepal-red)]">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            {language === 'ne' ? 'सोधाइ' : 'FAQ'}
          </span>
          {lastUpdatedAt && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-secondary)] px-2 py-0.5 text-[9px] font-medium text-[var(--text-muted)]">
              <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              {language === 'ne'
                ? `अद्यावधिक: ${new Date(lastUpdatedAt).toLocaleDateString('ne-NP', { year: 'numeric', month: 'short', day: 'numeric' })}`
                : `Updated: ${new Date(lastUpdatedAt).toLocaleDateString('en-NP', { year: 'numeric', month: 'short', day: 'numeric' })}`}
            </span>
          )}
        </div>
        <h2 id="faq-heading" className="text-lg font-extrabold text-[var(--text-primary)] sm:text-xl">
          {language === 'ne' ? 'बारम्बार सोधिने प्रश्नहरू' : 'Frequently asked questions'}
        </h2>
        <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)] sm:text-sm">
          {language === 'ne'
            ? 'नेपाली स्मार्ट कार्ड सवारी चालक अनुमतिपत्र सम्बन्धी प्रायः सोधिने प्रश्नहरूको आधिकारिक उत्तर।'
            : 'Quick answers to the most common questions about Nepal smart card driving licenses.'}
        </p>
      </div>

      <div className="p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4 items-start">
          {visibleFaqs.map((f, idx) => {
            const isOpen = !!openMap[idx]
            const isOrphanLast =
              visibleFaqs.length % 2 === 1 && idx === visibleFaqs.length - 1
            const isNewlyRevealed = showAll && idx >= INITIAL_FAQ_COUNT
            const answerId = `faq-answer-${idx}`

            return (
              <div
                key={idx}
                className={`public-paper-card public-paper-card-hover rounded-xl p-4 sm:p-5 hover-lift transition-colors duration-200 ${
                  isOpen ? 'border-[var(--nepal-blue)]/45' : ''
                } ${isOrphanLast ? 'lg:col-span-2' : ''} ${
                  isNewlyRevealed
                    ? 'animate-rise-in'
                    : inView
                      ? 'reveal-visible'
                      : 'reveal-hidden'
                }`}
                style={
                  isNewlyRevealed
                    ? { animationDelay: `${(idx - INITIAL_FAQ_COUNT) * 35}ms` }
                    : { transitionDelay: inView ? `${Math.min(idx, 9) * 35}ms` : '0ms' }
                }
              >
                <button
                  type="button"
                  onClick={() => toggleItem(idx)}
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 text-left text-sm font-bold text-[var(--text-primary)] focus-visible:outline-none"
                >
                  <span className="min-w-0 flex-1">{f.q}</span>
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                      isOpen
                        ? 'rotate-180 border-[var(--nepal-blue)] bg-[var(--nepal-blue)] text-white'
                        : 'border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                    }`}
                    aria-hidden="true"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </button>
                <div
                  id={answerId}
                  className="accordion-content"
                  data-open={isOpen ? 'true' : 'false'}
                >
                  <div className="accordion-content-inner">
                    <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] pt-2 border-t border-[var(--border-default)]/40">
                      {f.a}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {hasMore && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              aria-expanded={showAll}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-2.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] shadow-2xs transition hover:border-[var(--nepal-blue)] hover:bg-[var(--nepal-blue-soft)] hover:text-[var(--nepal-blue)] cursor-pointer"
            >
              <span>
                {showAll
                  ? language === 'ne'
                    ? 'कम प्रश्नहरू देखाउनुहोस्'
                    : 'Show fewer questions'
                  : language === 'ne'
                    ? `थप ${String(remainingCount).replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)])} प्रश्नहरू हेर्नुहोस्`
                    : `Show ${remainingCount} more questions`}
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`transition-transform duration-200 ${showAll ? 'rotate-180' : ''}`}
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
