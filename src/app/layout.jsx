import { PLATFORM_BRAND } from '@/lib/club-constants';
import './globals.css';

export const metadata = {
  title: `${PLATFORM_BRAND.name} · ${PLATFORM_BRAND.tagline}`,
  description:
    'White-label mobile-first gym billing, PT 50/50 split, 1-day pass, inquiry tracking & Excel reporting platform.',
  icons: {
    icon: PLATFORM_BRAND.logoUrl,
    shortcut: PLATFORM_BRAND.logoUrl,
    apple: PLATFORM_BRAND.logoUrl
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
