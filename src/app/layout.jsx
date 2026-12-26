import './globals.css';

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
    <html lang="mr" suppressHydrationWarning>
      <head>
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
