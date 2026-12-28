import { PLATFORM_BRAND, SITE_URL } from '@/lib/club-constants';
import './globals.css';

const SEO_TITLE = 'FitLedger — Gym Billing & PT Software India | ₹399/Month';
const SEO_DESCRIPTION =
  'Best gym billing & PT tracking software India at ₹399/mo. Automate 50/50 trainer splits, 1-day passes, inquiry leads, WhatsApp receipts & Excel reports.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SEO_TITLE,
    template: '%s | FitLedger'
  },
  description: SEO_DESCRIPTION,
  applicationName: PLATFORM_BRAND.name,
  category: 'Business Software',
  keywords: [
    'Gym Billing Software India',
    'Gym Management Software 399 per month',
    'Gym Management & PT Tracking Software',
    'Fitness Studio Revenue & Pass Billing',
    'Personal Training 50/50 Split Software',
    'WhatsApp Gym Receipt App India',
    'Gym Membership Renewal Reminder App',
    '1 Day Gym Pass Billing',
    'White Label Gym Software India'
  ],
  authors: [{ name: 'Om Shinde' }],
  creator: 'FitLedger · GaavConnect',
  publisher: 'FitLedger',
  alternates: {
    canonical: '/'
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: `${SITE_URL}/`,
    siteName: PLATFORM_BRAND.name,
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    images: [
      {
        url: '/images/hero-gym.jpg',
        width: 1344,
        height: 756,
        alt: 'FitLedger — Gym Billing, PT 50/50 Split & Membership Software India'
      },
      {
        url: '/images/fitledger-logo.jpg',
        width: 1024,
        height: 1024,
        alt: 'FitLedger Symbolic Crest Logo'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    images: ['/images/hero-gym.jpg']
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1
    }
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: PLATFORM_BRAND.logoUrl, type: 'image/jpeg' }
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }]
  }
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F9FF' },
    { media: '(prefers-color-scheme: dark)', color: '#05070B' }
  ]
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('afc_theme');var d=t==='dark'||(t!=='light'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=JetBrains+Mono:wght@500;600&family=Mukta:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background font-sans text-foreground antialiased selection:bg-blue-500/25 selection:text-blue-700 dark:selection:text-blue-200">
        {children}
      </body>
    </html>
  );
}
