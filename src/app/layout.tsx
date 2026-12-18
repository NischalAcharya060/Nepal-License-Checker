import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, Mukta } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { getSiteUrl } from '@/lib/siteUrl'
import { PwaProvider } from '@/components/PwaProvider'
import GoogleTag from '@/components/GoogleTag'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const mukta = Mukta({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-devanagari',
  display: 'swap',
})

const siteUrl = getSiteUrl()

const appTitleEn = 'License Print Check Nepal | Driving License Smart Card Status'
const appTitleNe = 'सवारी चालक अनुमति पत्र चेक | नेपाल स्मार्ट लाइसेन्स प्रिन्ट अवस्था'
const appTitle = `${appTitleEn} · ${appTitleNe}`

const appDescriptionEn =
  'Instant Nepal driving license print check. Search official DOTM smart card records across Kathmandu, Pokhara, Butwal, Janakpur & all Yatayat offices.'
const appDescriptionNe =
  'नेपाल सवारी चालक अनुमतिपत्र प्रिन्ट चेक। काठमाडौं, पोखरा, बुटवल, जनकपुर लगायत सबै यातायात कार्यालयहरूको आधिकारिक DOTM स्मार्ट कार्ड स्थिति तुरुन्तै जाँच गर्नुहोस्।'
const appDescription = `${appDescriptionEn} | ${appDescriptionNe}`

const headInitScript = `
  try {
    const savedFont = localStorage.getItem('ui-font-size');
    if (savedFont === 'lg' || savedFont === 'xl') {
      document.documentElement.setAttribute('data-font-size', savedFont);
    }
  } catch {}
  try {
    const savedLang = localStorage.getItem('ui-language') || localStorage.getItem('nlc_language');
    const resolvedLang = savedLang === 'ne' ? 'ne' : savedLang === 'en' ? 'en' : null;
    if (resolvedLang) {
      document.documentElement.setAttribute('lang', resolvedLang === 'ne' ? 'ne-NP' : 'en-NP');
      document.documentElement.setAttribute('data-lang', resolvedLang);
    }
  } catch {}
(() => {
  try {
    let savedTheme = null;
    try {
      savedTheme = localStorage.getItem('ui-theme');
    } catch {}
    const resolvedTheme = savedTheme === 'light' ? 'light' : 'dark';
    const isDark = resolvedTheme === 'dark';
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.classList.toggle('dark', isDark);
    const updateManifest = (dark) => {
      const link = document.querySelector('link[rel="manifest"]');
      const targetHref = dark ? '/site-dark.webmanifest' : '/site.webmanifest';
      if (link && link.getAttribute('href') !== targetHref) {
        link.setAttribute('href', targetHref);
      }
    };
    updateManifest(isDark);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => updateManifest(isDark), { once: true });
    }
  } catch {}
  try {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      window.__deferredPrompt = e;
      window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
    });
  } catch {}
})();
`

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: 'Smart Licence Printed List · सवारी चालक अनुमति पत्र चेक',
      alternateName: [
        'smart licence printed list nepal',
        'smart license printed list nepal',
        'smart licence printed list',
        'smart license printed list',
        'dotm license print check nepal',
        'dotm licence print check nepal',
        'dotm license print check',
        'dotm licence print check',
        'सवारी चालक अनुमति पत्र चेक नेपाल',
        'सवारी चालक अनुमति पत्र चेक',
        'www dotm gov np licence check online',
        'www dotm gov np license check online',
        'nepal license print check',
        'nepal licence print check',
        'nepal driving license check',
        'nepal driving licence check',
        'smart license check nepal',
        'smart licence check nepal',
        'dotm nepal license check',
        'dotm nepal licence check',
        'driving licence smart card check nepal',
        'driving license smart card check nepal',
        'dotm smart card license search nepal',
        'dotm smart card licence search nepal',
        'Nepal License Checker',
        'Nepal Licence Checker',
        'sawari chalak anumati patra nepal',
        'लाइसेन्स छापिएको सूची नेपाल',
        'लाइसेन्स छापिएको सूची',
      ],
      url: siteUrl,
      inLanguage: ['en-NP', 'ne-NP'],
      description: appDescription,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/?number={license_number}`,
        'query-input': 'required name=license_number',
      },
    },
    {
      '@type': 'WebApplication',
      '@id': `${siteUrl}/#webapp`,
      name: 'Nepal License Checker',
      applicationCategory: 'GovernmentApplication',
      operatingSystem: 'Web',
      url: siteUrl,
      inLanguage: ['en-NP', 'ne-NP'],
      description: appDescription,
      browserRequirements: 'Requires JavaScript. Modern browsers.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'NPR',
      },
      creator: {
        '@type': 'Organization',
        name: 'Nepal License Checker',
        url: siteUrl,
      },
      developer: {
        '@type': 'Person',
        name: 'Nischal Acharya',
        url: 'https://acharyanischal.com.np/',
      },
      isAccessibleForFree: true,
    },
    {
      '@type': 'Organization',
      '@id': `${siteUrl}/#org`,
      name: 'Nepal License Checker',
      url: siteUrl,
      logo: `${siteUrl}/License-Checker-Nepal-logo.webp`,
      description: appDescription,
      founder: {
        '@type': 'Person',
        name: 'Nischal Acharya',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'Support',
        url: siteUrl,
        availableLanguage: ['en', 'ne'],
      },
    },
    {
      '@type': 'GovernmentService',
      '@id': `${siteUrl}/#service`,
      name: 'Nepal Smart Card Driving License Print Status Check',
      description: appDescriptionEn,
      url: siteUrl,
      provider: {
        '@type': 'GovernmentOrganization',
        name: 'Department of Transport Management (DOTM), Nepal',
        url: 'https://dotm.gov.np',
        alternateName: 'यातायात व्यवस्था विभाग',
      },
      serviceType: 'License Status Verification',
      audience: {
        '@type': 'Audience',
        audienceType: 'Nepal driving license holders',
      },
      isRelatedTo: {
        '@type': 'Thing',
        name: 'Smart Card Driving License',
        identifier: 'XX-XX-XXXXXXXX',
      },
      areaServed: {
        '@type': 'Country',
        name: 'Nepal',
      },
      inLanguage: ['en-NP', 'ne-NP'],
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'NPR',
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home · गृहपृष्ठ',
          item: siteUrl,
        },
      ],
    },
    {
      '@type': 'WebPage',
      '@id': siteUrl,
      url: siteUrl,
      name: appTitle,
      description: appDescription,
      inLanguage: ['en-NP', 'ne-NP'],
      isAccessibleForFree: true,
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '#how-to-heading', '#faq-heading'],
      },
      about: {
        '@type': 'Thing',
        name: 'Nepal Smart Card Driving License Print Status',
      },
      image: `${siteUrl}/og-image.png`,
      mainEntity: {
        '@id': `${siteUrl}/#service`,
      },
    },
    {
      '@type': 'FAQPage',
      '@id': `${siteUrl}/#faq`,
      inLanguage: ['en-NP', 'ne-NP'],
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How to check driving license print check online in Nepal?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'To check your driving license print check status online, enter your license number (XX-XX-XXXXXXXX) into the search box above. Our tool verifies your status instantly across official DOTM smart card print records and indicates whether your card is printed and ready for collection at your local Transport Management Office (TMO).',
          },
        },
        {
          '@type': 'Question',
          name: 'नेपालमा सवारी चालक अनुमतिपत्र प्रिन्ट चेक (License Print Check) अनलाइन कसरी गर्ने?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'आफ्नो सवारी चालक अनुमतिपत्र नम्बर XX-XX-XXXXXXXX ढाँचामा माथिको खोज बाकसमा हालेर "स्थिति जाँच्नुहोस्" मा थिच्नुहोस्। यदि तपाईंको कार्ड यातायात व्यवस्था विभाग (DOTM) द्वारा छापिएको छ भने कार्यालयको नाम र संकलन निर्देशन तुरुन्तै देखाउँछ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Why check license print check here instead of www.dotm.gov.np?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The official DOTM portal (dotm.gov.np / applydlnew) often experiences high server traffic, slow loading times, or connection timeouts. Our database mirrors the latest published DOTM smart licence printed lists so you can check your driving license print status instantly without server errors.',
          },
        },
        {
          '@type': 'Question',
          name: 'www.dotm.gov.np को सट्टा यहाँ लाइसेन्स प्रिन्ट चेक किन गर्ने?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'यातायात व्यवस्था विभागको आधिकारिक पोर्टल (dotm.gov.np) मा धेरै ट्राफिक हुँदा ढिला खुल्ने वा सर्भर समस्या (Server Down) हुने गर्दछ। यहाँ आधिकारिक छपाइ सूची द्रुत गतिमा बिना कुनै सर्भर अवरोध तुरुन्तै जाँच गर्न सकिन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I check driving license print check for Kathmandu, Janakpur, Butwal, Pokhara, and other transport offices?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. The system indexes printed license records across all 7 provinces and 25+ Transport Management Offices, including Kathmandu (Ekantakuna, Thulo Bharyang, Chabahil, Radhe Radhe), Janakpur, Butwal, Pokhara, Birgunj, Biratnagar, Itahari, Chitwan, Nepalgunj, Dhangadhi, and more.',
          },
        },
        {
          '@type': 'Question',
          name: 'के काठमाडौं, जनकपुर, बुटवल, पोखरा लगायत सबै यातायात कार्यालयहरूको लाइसेन्स चेक गर्न सकिन्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'हो, यहाँ नेपालका सबै ७ प्रदेश र २५ भन्दा बढी यातायात कार्यालयहरू (एकान्तकुना, ठूलोभर्‍याङ, चाबहिल, राधेराधे, जनकपुर, बुटवल, पोखरा, वीरगञ्ज, विराटनगर, इटहरी, चितवन, नेपालगञ्ज, धनगढी आदि) बाट प्रकाशित छपाइ सूची जाँच गर्न सकिन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I check my driving license print status by citizenship number or name?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Currently, the Department of Transport Management (DOTM Nepal) publishes the smart licence printed list strictly by Driving License Number (XX-XX-XXXXXXXX). Official public print lists do not support search solely by citizenship number or applicant name due to privacy protection. You can find your license number on your exam pass slip, payment receipt, or old license card.',
          },
        },
        {
          '@type': 'Question',
          name: 'के नागरिकता नम्बर वा नामबाट लाइसेन्स छापिएको कि छैन चेक गर्न सकिन्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'हाल यातायात व्यवस्था विभाग (DOTM) ले सार्वजनिक गर्ने स्मार्ट लाइसेन्स छापिएको सूचीमा केवल अनुमतिपत्र नम्बर (XX-XX-XXXXXXXX) बाट मात्र खोजी गर्न सकिन्छ। व्यक्तिगत गोपनीयताका कारण नागरिकता नम्बर वा नामबाट मात्र अनलाइन छपाइ सूची हेर्ने व्यवस्था छैन। तपाईंको परीक्षा उत्तीर्ण रसिद वा राजस्व रसिदमा लाइसेन्स नम्बर उल्लेख हुन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'How do I check if my Nepal smart card driving license is printed?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Enter your license number in the search box on this page in the format XX-XX-XXXXXXXX (Office-District-Number) and press “Check Status”. We compare it against the latest list published by the Department of Transport Management (DOTM) at dotm.gov.np and show whether your smart card has been printed and is ready to collect.',
          },
        },
        {
          '@type': 'Question',
          name: 'मेरो स्मार्ट कार्ड सवारी चालक अनुमतिपत्र छापिएको छ कि छैन कसरी जाँच गर्ने?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'माथिको खोज बक्समा आफ्नो अनुमतिपत्र नम्बर XX-XX-XXXXXXXX (कार्यालय-जिल्ला-नम्बर) ढाँचामा हाल्नुहोस् र "स्थिति जाँच्नुहोस्" थिच्नुहोस्। हामी यातायात व्यवस्था विभाग (dotm.gov.np) को आधिकारिक पछिल्लो सूचीसँग तुलना गरेर "तयार छ" वा "तयार छैन" भन्ने नतिजा देखाउँछौं।',
          },
        },
        {
          '@type': 'Question',
          name: 'What is the license number format?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'It is XX-XX-XXXXXXXX. The first two digits are the office code, the next two are the district code, and the last eight digits are your personal number. Example: 01-01-12345678.',
          },
        },
        {
          '@type': 'Question',
          name: 'अनुमतिपत्र नम्बरको ढाँचा के हो?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'XX-XX-XXXXXXXX — पहिलो २ अंक कार्यालय कोड, दोस्रो २ अंक जिल्ला कोड, र अन्तिम ८ अंक व्यक्तिगत नम्बर हो। उदाहरण: ०१-०१-१२३४५६७८।',
          },
        },
        {
          '@type': 'Question',
          name: 'Where can I find my license number?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'You can find your license number on your old smart card driving license, on your exam receipt, or on the temporary slip given to you by the transport office when you applied.',
          },
        },
        {
          '@type': 'Question',
          name: 'मेरो लाइसेन्स नम्बर कहाँ पाउन सकिन्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'पुरानो स्मार्ट कार्ड लाइसेन्स, परीक्षा रसिद, वा यातायात कार्यालयले दिएको अस्थायी रसिदमा तपाईंको नम्बर लेखिएको हुन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'What should I bring to collect my license?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Bring your Citizenship card, your old driving license (if any), and your payment receipt to your transport office to collect the printed smart card.',
          },
        },
        {
          '@type': 'Question',
          name: 'लाइसेन्स लिन के के लैजानु पर्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'नागरिकता प्रमाणपत्र, पुरानो सवारी चालक अनुमतिपत्र (यदि भए), र भुक्तानी रसिद लिएर सम्बन्धित यातायात कार्यालयमा जानुहोस् र छापिएको स्मार्ट कार्ड बुझिलिनुहोस्।',
          },
        },
        {
          '@type': 'Question',
          name: 'My result says “Not Ready” — what should I do?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Your card may still be in the print queue. DOTM updates the list roughly weekly, so check back in a few days. You can also visit dotm.gov.np to view the full official list.',
          },
        },
        {
          '@type': 'Question',
          name: '"तयार छैन" देखाइयो भने के गर्ने?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'अझ छपाइ हुन बाँकी हुन सक्छ। DOTM ले साप्ताहिक रूपमा सूची अद्यावधिक गर्छ — केही दिनपछि पुनः जाँच गर्नुहोस्। वा dotm.gov.np मा गएर पूर्ण सूची हेर्न सकिन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I get notified automatically when my license is printed?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. When your result shows “Not Printed Yet”, you can subscribe for free Email alerts and/or Web Push notifications right below the result so you are notified automatically as soon as your license appears in a new DOTM list.',
          },
        },
        {
          '@type': 'Question',
          name: 'मेरो लाइसेन्स छापिएपछि स्वतः सूचना (Notification) पाउन सकिन्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'हो। नतिजा “छपाइ हुन बाँकी” देखियो भने नतिजा तल निःशुल्क इमेल वा ब्राउजर पुस सूचना सेवा सक्रिय गर्न सकिन्छ, जसले DOTM को नयाँ सूचीमा लाइसेन्स थपिनासाथ स्वतः जानकारी पठाउँछ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I scan my exam receipt or old license instead of typing the number?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. If your license number (XX-XX-XXXXXXXX) is printed on that paper, you can scan it instead of typing. Tap the scan button inside the search box to open the AI OCR scanner, take a photo or upload an image of your exam receipt, payment slip, or old smart card to extract your license number automatically.',
          },
        },
        {
          '@type': 'Question',
          name: 'नम्बर टाइप नगरी परीक्षा रसिद वा पुरानो लाइसेन्स स्क्यान गरेर जाँच गर्न मिल्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'मिल्छ। यदि उक्त कागज वा रसिदमा तपाईंको अनुमतिपत्र नम्बर (XX-XX-XXXXXXXX) लेखिएको छ भने टाइप नगरी स्क्यान गरेर प्रयोग गर्न सक्नुहुन्छ। खोज बक्सभित्र रहेको स्क्यान बटनमा थिचेर AI OCR स्क्यानरमार्फत रसिद वा पुरानो कार्डको फोटो स्क्यान गरी स्वतः लाइसेन्स नम्बर भर्न सकिन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Does this check renewal, duplicate, and add-category licenses too?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Any smart card printed by DOTM and published in the official printed-license PDF lists—whether new, renewal, replacement, or an added vehicle category—can be checked using your license number (XX-XX-XXXXXXXX).',
          },
        },
        {
          '@type': 'Question',
          name: 'के यहाँ नवीकरण (Renewal), प्रतिलिपि वा वर्ग थप (Add Category) गरेको लाइसेन्स पनि चेक हुन्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'हो। नयाँ, नवीकरण, प्रतिलिपि वा सवारी वर्ग थप जुनसुकै स्मार्ट कार्ड DOTM बाट छापिएर आधिकारिक PDF सूचीमा प्रकाशित भएपछि लाइसेन्स नम्बर (XX-XX-XXXXXXXX) बाट यहाँ जाँच गर्न सकिन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I install this as an app or view my recent checks offline?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Nepal License Checker works as an installable PWA on mobile and desktop browsers (with an Android app option via the Install App button) and caches previously checked results locally for offline viewing.',
          },
        },
        {
          '@type': 'Question',
          name: 'के यो वेबसाइटलाई एपको रूपमा इन्स्टल गर्न र अफलाइनमा हेर्न मिल्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'मिल्छ। यो वेबसाइटलाई मोबाइल वा कम्प्युटरमा PWA एपको रूपमा इन्स्टल गर्न सकिन्छ, Android एप विकल्प पनि उपलब्ध छ, र पहिले जाँच गरिएका नतिजाहरू अफलाइनमा पनि हेर्न सकिन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'How does this system get its data and know if my license is printed?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'After you pass your driving trial examination and your smart card is printed, the Department of Transport Management (DOTM) publishes official printed-license lists as PDF files on dotm.gov.np. Our system automatically collects and indexes the license numbers from those official DOTM PDFs. If your license number is found in the indexed list, it means your smart card license has been printed and is ready for collection at your transport office.',
          },
        },
        {
          '@type': 'Question',
          name: 'यो प्रणालीले तथ्याङ्क (Data) कसरी प्राप्त गर्छ र मेरो लाइसेन्स छापिएको हो कि होइन कसरी थाहा पाउँछ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'तपाईंले ट्रायल परीक्षा पास गरिसकेपछि यातायात व्यवस्था विभाग (DOTM) ले स्मार्ट कार्ड छपाइ गर्छ र छापिएका लाइसेन्स नम्बरहरूको आधिकारिक सूची PDF फाइलका रूपमा dotm.gov.np मा सार्वजनिक गर्छ। हाम्रो प्रणालीले ती आधिकारिक DOTM PDF हरूबाट लाइसेन्स नम्बरहरू स्वतः संकलन गरी अनुक्रमणिका तयार गर्छ। यदि तपाईंको नम्बर सूचीमा भेटियो भने स्मार्ट कार्ड लाइसेन्स छापिइसकेको भन्ने बुझिन्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'How often is the list updated?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'DOTM publishes the printed-license list approximately weekly. Our system syncs that list regularly so results stay current.',
          },
        },
        {
          '@type': 'Question',
          name: 'सूची कति पटक अद्यावधिक हुन्छ?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'विभागले साप्ताहिक रूपमा छपाइ भएका लाइसेन्सहरूको सूची सार्वजनिक गर्छ। हाम्रो प्रणालीले पनि नियमित रूपमा त्यो सूची अद्यावधिक गर्छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Is this the official government website?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. This is an independent search tool. The underlying data is mirrored from dotm.gov.np, which is the official source for the full list.',
          },
        },
        {
          '@type': 'Question',
          name: 'के यो आधिकारिक सरकारी वेबसाइट हो?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'होइन। यो स्वतन्त्र रूपमा बनाइएको खोज उपकरण हो। तथ्याङ्क dotm.gov.np बाट लिइएको हो र त्यहीँ आधिकारिक सूची उपलब्ध छ।',
          },
        },
        {
          '@type': 'Question',
          name: 'Is this service free to use?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes — it is completely free and requires no sign-up.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is my personal information safe?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The license number you enter is used only to perform the lookup. We don’t store or sell your searches.',
          },
        },
      ],
    },
    {
      '@type': 'HowTo',
      '@id': `${siteUrl}/#howto`,
      name: 'How to check if your Nepal driving license is printed',
      description:
        'A 5-step guide to verify whether your Nepal smart card driving license has been printed by DOTM and is ready to collect.',
      inLanguage: 'en-NP',
      totalTime: 'PT1M',
      supply: [
        { '@type': 'HowToSupply', name: 'Your driving license number (format XX-XX-XXXXXXXX)' },
      ],
      tool: [
        { '@type': 'HowToTool', name: 'Web browser' },
      ],
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: 'Have your license number ready',
          text: 'Locate your license number on your old smart card, exam receipt, or temporary slip. It looks like XX-XX-XXXXXXXX — office code, district code, then your personal number.',
        },
        {
          '@type': 'HowToStep',
          position: 2,
          name: 'Enter the number in the search box',
          text: 'Type only the digits — hyphens are inserted automatically. Use the clear button to fix any typos.',
        },
        {
          '@type': 'HowToStep',
          position: 3,
          name: 'Press “Check Status”',
          text: 'We match your number against the latest list published by DOTM and return the result within seconds.',
        },
        {
          '@type': 'HowToStep',
          position: 4,
          name: 'Read the result',
          text: '“It’s Ready” means your smart card has been printed. “Not Ready” usually means it hasn’t been added to the list yet — check back in a few days.',
        },
        {
          '@type': 'HowToStep',
          position: 5,
          name: 'Collect it from your transport office',
          text: 'Bring your Citizenship card, old driving license, and payment receipt to the transport office where you originally applied.',
        },
      ],
    },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: appTitle,
  description: appDescription,
  applicationName: 'Nepal License Checker',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/maskable-icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      {
        rel: 'icon',
        url: '/maskable-icon-192x192.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        rel: 'icon',
        url: '/maskable-icon-dark-192x192.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        rel: 'android-chrome-192x192',
        url: '/android-chrome-192x192.png',
      },
      {
        rel: 'android-chrome-512x512',
        url: '/android-chrome-512x512.png',
      },
      {
        rel: 'maskable-icon',
        url: '/maskable-icon-512x512.png',
      },
      {
        rel: 'maskable-icon-dark',
        url: '/maskable-icon-dark-512x512.png',
      },
    ],
  },
  manifest: '/site.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'License Checker',
    statusBarStyle: 'black-translucent',
  },
  openGraph: {
    title: appTitleEn,
    description: appDescriptionEn,
    url: '/',
    siteName: 'Nepal License Checker',
    type: 'website',
    locale: 'en_NP',
    alternateLocale: ['ne_NP'],
    images: [
      {
        url: '/og-image.png',
        width: 1892,
        height: 981,
        alt: 'License Print Check Nepal - Driving License Smart Card Status',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: appTitleEn,
    description: appDescriptionEn,
    creator: '@nischal_dev',
    images: ['/og-image.png'],
  },
  keywords: [
    // Top Google Search Console Queries (High Impressions & Clicks)
    'smart licence printed list nepal',
    'smart license printed list nepal',
    'smart licence printed list in nepal',
    'smart license printed list in nepal',
    'smart licence printed list',
    'smart license printed list',
    'dotm license print check nepal',
    'dotm licence print check nepal',
    'dotm license print check',
    'dotm licence print check',
    'www dotm gov np licence check online',
    'www dotm gov np license check online',
    'www dotm gov np licence check nepal',
    'www dotm gov np license check nepal',
    'license print check nepal',
    'licence print check nepal',
    'license print check',
    'licence print check',
    'www dotm gov np licence check',
    'www dotm gov np license check',
    'smart license check nepal',
    'smart licence check nepal',
    'smart license check',
    'smart licence check',
    'license check nepal',
    'licence check nepal',
    'license check',
    'licence check',
    'dotm nepal license check',
    'dotm nepal licence check',
    'dotm license check nepal',
    'dotm licence check nepal',
    'dotm license check',
    'dotm licence check',
    'dotm license print check online nepal',
    'dotm licence print check online nepal',
    'dotm license print check online',
    'dotm licence print check online',
    'driving license card check nepal',
    'driving licence card check nepal',
    'driving license card check',
    'driving licence card check',
    'smart card print check nepal',
    'smart card print check',
    'driving licence smart card check nepal',
    'driving license smart card check nepal',
    'driving licence smart card check',
    'driving license smart card check',
    'dotm nepal license print check',
    'dotm nepal licence print check',
    'driving licence smart card print nepal',
    'driving license smart card print nepal',
    'dotm smart card license search nepal',
    'dotm smart card licence search nepal',
    'dotm smart card license search',
    'dotm smart card licence search',
    'license status nepal',
    'licence status nepal',
    'license status',
    'licence status',
    'smart license print check online nepal',
    'smart licence print check online nepal',
    'smart license print check online',
    'smart licence print check online',
    'license status check nepal',
    'licence status check nepal',
    'license status check',
    'licence status check',
    'dotm license search nepal',
    'dotm licence search nepal',
    'dotm license search',
    'dotm licence search',
    'smart license check online nepal',
    'smart licence check online nepal',
    'smart license check online',
    'smart licence check online',
    'dotm license check by name nepal',
    'dotm licence check by name nepal',
    'dotm license check by name',
    'dotm licence check by name',
    'license check by citizenship number nepal',
    'licence check by citizenship number nepal',
    'license check by citizenship number',
    'licence check by citizenship number',
    'w.dotm.gov.np license check nepal',
    'w.dotm.gov.np licence check nepal',
    'w.dotm.gov.np license check',
    'w.dotm.gov.np licence check',
    'smart card check nepal',
    'smart card check',
    'smart card license search nepal',
    'smart card licence search nepal',
    'smart card license search',
    'smart card licence search',
    'driving license print check nepal',
    'driving licence print check nepal',
    'driving license print check',
    'driving licence print check',
    'nepal license check',
    'nepal licence check',
    'smart card status nepal',
    'smart card status',
    'license checker nepal',
    'licence checker nepal',
    'license checker',
    'licence checker',
    'license number check nepal',
    'licence number check nepal',
    'license number check',
    'licence number check',
    'find my license nepal',
    'find my licence nepal',
    'find my license',
    'find my licence',
    'driving license check nepal',
    'driving licence check nepal',
    'driving license check',
    'driving licence check',
    'www.dotm.gov.np license check',
    'www.dotm.gov.np licence check',
    'sawari chalak anumati patra nepal',
    'sawari chalak anumati patra',
    'smart card online check nepal',
    'smart card online check',
    'government of nepal license check',
    'government of nepal licence check',
    'government of nepal driving license check',
    'government of nepal driving licence check',
    'smart license search nepal',
    'smart licence search nepal',
    'smart license search',
    'smart licence search',
    'smartcard check nepal',
    'smartcard check',
    'license search dotm nepal',
    'licence search dotm nepal',
    'license search dotm',
    'licence search dotm',
    'printed license list nepal',
    'printed licence list nepal',
    'sawari chalak nepal',
    'sawari chalak',
    'search license nepal',
    'search licence nepal',
    'check smart card status nepal',
    'check smart card status',
    'check license print nepal',
    'check licence print nepal',
    'check license print',
    'check licence print',
    'smart-card license search nepal',
    'smart-card licence search nepal',
    'smart-card license search',
    'smart-card licence search',
    'smart licence printed list pdf nepal',
    'smart license printed list pdf nepal',
    'smart licence printed list pdf',
    'smart license printed list pdf',
    'driving license number check nepal',
    'driving licence number check nepal',
    'driving license number check',
    'driving licence number check',
    'license details check nepal',
    'licence details check nepal',
    'license details check',
    'licence details check',
    'nepali driving licence print check online',
    'nepali driving license print check online',
    'old license check nepal',
    'old licence check nepal',
    'driving license smart card status nepal',
    'driving licence smart card status nepal',
    'driving license smart card status',
    'driving licence smart card status',
    'online driving license check nepal',
    'online driving licence check nepal',
    'how to check if my license is printed or not nepal',
    'how to check if my licence is printed or not nepal',
    'how to check if my license is printed or not',
    'how to check if my licence is printed or not',
    'online smart card status check nepal',
    'online smart card status check',
    'applydlnew dotm gov np license check nepal',
    'applydlnew dotm gov np licence check nepal',
    'applydlnew dotm gov np license check',
    'smart card license check nepal',
    'smart card licence check nepal',
    'smart card license check',
    'smart card licence check',
    'dotm smart license check nepal',
    'dotm smart licence check nepal',
    'dotm smart license check',
    'dotm smart licence check',
    'smart license check online नेपाल',
    'smart licence check online नेपाल',
    'chalak anumati patra nepal',
    'chalak anumati patra',
    'savari chalak anumati patra nepal',
    'savari chalak anumati patra',
    'driving license print check janakpur',
    'driving licence print check janakpur',
    'narayani license check nepal',
    'narayani licence check nepal',
    'narayani license check',
    'birgunj license check nepal',
    'birgunj licence check nepal',
    'birgunj license check',
    'nepal driving license official',
    'nepal driving licence official',
    'DOTM smart card nepal',
    'DOTM smart card',
    // Nepali (Devanagari) - Focused on Nepal
    'सवारी चालक अनुमति पत्र चेक नेपाल',
    'सवारी चालक अनुमति पत्र चेक',
    'सवारी चालक अनुमतिपत्र चेक नेपाल',
    'सवारी चालक अनुमतिपत्र नेपाल',
    'सवारी चालक अनुमतिपत्र',
    'स्मार्ट कार्ड लाइसेन्स नेपाल',
    'स्मार्ट कार्ड लाइसेन्स',
    'लाइसेन्स छापिएको नेपाल',
    'लाइसेन्स छापिएको',
    'लाइसेन्स छापिएको कि छैन नेपाल',
    'लाइसेन्स छापिएको कि छैन',
    'सवारी चालक अनुमतिपत्र छापिएको कि छैन नेपाल',
    'सवारी चालक अनुमतिपत्र छापिएको कि छैन',
    'यातायात व्यवस्था विभाग नेपाल लाइसेन्स',
    'यातायात व्यवस्था विभाग नेपाल',
    'यातायात व्यवस्था विभाग',
    'यातायात लाइसेन्स नेपाल',
    'यातायात लाइसेन्स',
    'नेपाल लाइसेन्स जाँच',
    'नेपाल लाइसेन्स चेक',
    'स्मार्ट कार्ड स्थिति नेपाल',
    'स्मार्ट कार्ड स्थिति',
    'लाइसेन्स प्रिन्ट भएको कि छैन नेपाल',
    'लाइसेन्स प्रिन्ट भएको कि छैन',
    'लाइसेन्स नम्बर जाँच नेपाल',
    'लाइसेन्स नम्बर जाँच',
    'सवारी अनुमतिपत्र नेपाल',
    'DOTM नेपाल लाइसेन्स चेक',
    'DOTM नेपाल',
    'यातायात कार्यालय लाइसेन्स नेपाल',
    'यातायात कार्यालय लाइसेन्स',
    'लाइसेन्स प्रिंट अवस्था नेपाल',
    'लाइसेन्स प्रिंट अवस्था',
    'स्मार्ट लाइसेन्स छापिएको सूची नेपाल',
    'स्मार्ट लाइसेन्स छापिएको सूची',
    'नेपाल सवारी चालक अनुमतिपत्र चेक',
    'लाइसेन्स छापिएको छ कि छैन कसरी हेर्ने नेपाल',
    'नागरिकता नम्बरबाट लाइसेन्स चेक नेपाल',
    // Romanized Nepali
    'license chhapieko ki chaina nepal',
    'licence chhapieko ki chaina nepal',
    'license chhapieko ki chaina',
    'smart card license nepal status',
    'smart card licence nepal status',
    'yatayat license check nepal',
    'yatayat licence check nepal',
    'kasari check garne nepal license',
    'kasari check garne',
    // Regional & City Specific Queries from Google Search Console
    'driving license print check kathmandu',
    'driving license print check janakpur',
    'driving license print check butwal',
    'driving license print check biratnagar',
    'driving license print check birgunj',
    'driving license print check nepalgunj',
    'driving license print check chitwan',
    'driving license print check bharatpur',
    'driving license print check pokhara',
    'driving license print check hetauda',
    'driving license print check bardibas',
    'driving license print check jhapa',
    'driving license print check palpa',
    'driving license print check dhangadhi',
    'driving license print check sunsari',
    'driving license print check itahari',
    'driving license print check bhaktapur',
    'driving license print check chabahil',
    'driving license print check thulo bharyang',
    'driving license print check radhe radhe',
    'driving license print check ekantakuna',
    'driving license print check bagmati pradesh',
    'driving license print check madhesh pradesh',
    'driving license print check koshi pradesh',
    'driving license print check gandaki',
    'driving license print check lumbini',
    'smart license print check online rupandehi',
    'smart license print check online butwal',
    'smart license print check online kathmandu',
    'smart license print check online janakpur',
    'smart license print check online birgunj',
    'smart license print check online nepalgunj',
    'smart license print check online itahari',
    'smart license print check online pokhara',
    'smart license print check online chitwan',
    'smart license print check online bagmati',
    'smart license print check online koshi pradesh',
    'nepali driving licence print check online butwal',
    'nepali driving licence print check online kathmandu',
    'nepali driving licence print check online janakpur',
    'nepali driving licence print check online birgunj',
    'nepali driving licence print check online itahari',
    'nepali driving licence print check online bhaktapur',
    'nepali driving licence print check online pokhara',
    'thulo bharyang license check',
    'chabahil license print check',
    'radhe radhe license print check',
    'dotm license check by name',
    'dotm license check by name nepal',
    'license check by citizenship number',
    'how to check if license is printed or not',
    'is my license printed',
    'how to check smart license printed or not',
    'nagarik app license check',
    'license print check sms',
    '33001 license check',
    'apply new.dotm.gov.np license check',
    'applydlnew.dotm.gov.np/licensecheck',
    'driving license online print check',
    'how to find license number in nepal',
    'bike license print check',
    'car license check nepal',
    'license renewal print check',
    'laisan print check',
    'liscence print check',
    'लाइसेन्स प्रिंट चेक',
    'नेपाली लाइसेन्स चेक',
    'सवारी चालक अनुमति पत्र खोजी',
    // Online Application (eDLVRS) & Category Eligibility
    'dotm online driving license form',
    'edlvrs dotm gov np',
    'edlvrs nepal',
    'apply driving license nepal online',
    'online driving license form nepal',
    'अनलाइन सवारी चालक अनुमतिपत्र फारम',
    'नेपाल लाइसेन्स अनलाइन आवेदन',
  ],
  authors: [
    { name: 'Nischal Acharya', url: 'https://acharyanischal.com.np/' },
    { name: 'Nepal License Checker' },
  ],
  creator: 'Nischal Acharya',
  publisher: 'Nepal License Checker',
  other: {
    developer: 'Nischal Acharya',
  },
  formatDetection: {
    telephone: false,
    date: false,
    address: false,
    email: false,
    url: false,
  },
  alternates: {
    canonical: '/',
  },

  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  category: 'Government',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#003893' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1220' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${plusJakartaSans.variable} ${mukta.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        {/* prevent hydration mismatch */}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: headInitScript }}
        />
        <GoogleTag />
        <meta name="google-adsense-account" content="ca-pub-6001804407427513" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6001804407427513"
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>

      <body suppressHydrationWarning>
        <PwaProvider>
          {children}

          <Toaster
            position="top-center"
            containerClassName="print:hidden"
            containerStyle={{ top: 72 }}
            toastOptions={{
              duration: 4000,
              style: {
                fontFamily: "'Plus Jakarta Sans', 'Mukta', sans-serif",
                fontSize: '14px',
                fontWeight: '500',
                borderRadius: '10px',
                padding: '12px 16px',
              },
              success: {
                style: {
                  background: 'var(--success-bg)',
                  color: 'var(--success)',
                  border: '1px solid var(--success-border)',
                },
                iconTheme: {
                  primary: 'var(--success)',
                  secondary: 'var(--success-bg)',
                },
              },
              error: {
                style: {
                  background: 'var(--error-bg)',
                  color: 'var(--error)',
                  border: '1px solid var(--error-border)',
                },
                iconTheme: {
                  primary: 'var(--error)',
                  secondary: 'var(--error-bg)',
                },
              },
            }}
          />
        </PwaProvider>
      </body>
    </html>
  )
}
