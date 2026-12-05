import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import Script from 'next/script'
import './globals.css'
import LiveChatWidget from '../components/LiveChatWidget'
import Footer from '../components/Footer'
import AccessibilityFeatures from '../components/AccessibilityFeatures'
import GoogleTranslateWidget from '../components/GoogleTranslateWidget'
import { AuthProvider } from '../contexts/AuthContext'
import { AccessibilityProvider } from '../contexts/AccessibilityContext'
import AccessibilityLauncher from '../components/AccessibilityLauncher'
import ImpersonationBanner from '../components/ImpersonationBanner'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://rootedvoicestherapy.com'),
  title: 'Rooted Voices - Telehealth & Practice Management',
  description: 'Make speech & language therapy accessible, private, and effective for everyone.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icon.png', sizes: '32x32', type: 'image/png' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-icon.png' }
    ]
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-881WW0WRCG"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-881WW0WRCG');
          `}
        </Script>
        <AuthProvider>
          <AccessibilityProvider>
            <ImpersonationBanner />
            {children}
            <Footer />
            <LiveChatWidget />
            <AccessibilityFeatures />
            <AccessibilityLauncher />
            <GoogleTranslateWidget />
          </AccessibilityProvider>
        </AuthProvider>
      </body>
    </html>
  )
}