import { Barlow_Condensed, JetBrains_Mono, Mukta } from 'next/font/google';
import './globals.css';

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display'
});

const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans'
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-mono'
});

export const metadata = {
  title: 'Absolute Fitness Club · Billing',
  description: 'Mobile-first Next.js & MongoDB gym billing app for Absolute Fitness Club.',
  icons: {
    icon: '/logo.jpg',
    apple: '/logo.jpg'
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

export default function RootLayout({ children }) {
  return (
    <html
      lang="mr"
      className={`${barlow.variable} ${mukta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-background font-sans text-foreground antialiased selection:bg-blue-500/25 selection:text-blue-700 dark:selection:text-blue-200">
        {children}
      </body>
    </html>
  );
}
