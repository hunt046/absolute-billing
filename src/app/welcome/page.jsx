import { SaasLandingPage } from '@/components/features/SaasLandingPage';
import { PLATFORM_BRAND, PLATFORM_FAQS, SITE_URL } from '@/lib/club-constants';

export const revalidate = 3600;

export const metadata = {
  title: {
    absolute: 'FitLedger — Gym Billing & PT Software India | ₹399/Month'
  },
  description:
    'Best gym billing & PT tracking software India at ₹399/mo. Automate 50/50 trainer splits, 1-day passes, inquiry leads, WhatsApp receipts & Excel reports.',
  alternates: {
    canonical: `${SITE_URL}/`
  }
};

function buildStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['SoftwareApplication', 'WebApplication'],
        '@id': `${SITE_URL}/#software`,
        name: PLATFORM_BRAND.name,
        url: `${SITE_URL}/`,
        image: `${SITE_URL}/images/hero-gym.jpg`,
        screenshot: `${SITE_URL}/images/hero-gym.jpg`,
        description:
          'White-label gym billing, personal training 50/50 split tracking, 1-day walk-in pass, inquiry lead conversion, WhatsApp bill sharing, and Excel revenue reporting software at ₹399/month for Indian fitness studios.',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web, Android, iOS',
        inLanguage: 'en-IN',
        audience: {
          '@type': 'Audience',
          audienceType: 'Gym Owners, Fitness Studios, Personal Training Clubs in India'
        },
        offers: {
          '@type': 'Offer',
          name: 'All-Inclusive Monthly Gym License',
          price: String(PLATFORM_BRAND.monthlyPrice),
          priceCurrency: 'INR',
          priceValidUntil: '2027-12-31',
          availability: 'https://schema.org/InStock',
          url: `${SITE_URL}/#pricing`,
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: PLATFORM_BRAND.monthlyPrice,
            priceCurrency: 'INR',
            unitText: 'MONTH',
            billingIncrement: 1,
            billingDuration: 'P1M'
          }
        },
        featureList: [
          'Automatic Personal Training (PT) 50/50 Gym & Trainer Split',
          '1-Day Walk-In Pass & 1M/3M/6M/1Y Membership Plans',
          'Walk-In Inquiry Lead Capture & 1-Click Member Conversion',
          'White-Label Gym Name, Circular Logo & Custom Receipt Prefix',
          'WhatsApp Branded Bill PNG Share & 1-Click A4 PDF Download',
          '5-Sheet Daily, Monthly & Custom Date Excel (.xlsx) Revenue Exports'
        ]
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: PLATFORM_BRAND.name,
        url: `${SITE_URL}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/images/fitledger-logo.jpg`,
          width: 1024,
          height: 1024
        },
        founder: {
          '@type': 'Person',
          name: 'Om Shinde'
        }
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: PLATFORM_BRAND.name,
        url: `${SITE_URL}/`,
        inLanguage: 'en-IN',
        publisher: {
          '@id': `${SITE_URL}/#organization`
        }
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${SITE_URL}/#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_URL}/`
          }
        ]
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: PLATFORM_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a
          }
        }))
      }
    ]
  };
}

export default function WelcomePage() {
  const jsonLd = buildStructuredData();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SaasLandingPage />
    </>
  );
}
