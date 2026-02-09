import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/hooks/useAuth'
import { ServiceWorkerRegistration } from '@/components/ServiceWorkerRegistration'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'SubTracker - AI Subscription Tracker & Life Planner',
  description: 'Track subscriptions automatically and plan dinners, trips, hotels & occasions with AI. 100% free, no limits.',
  keywords: 'subscription tracker, AI planner, dinner planner, trip planner, hotel finder, occasion planner, bill tracker, free',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SubTracker',
  },
  openGraph: {
    title: 'SubTracker - AI Subscription Tracker & Life Planner',
    description: 'Track subscriptions and plan your life with AI. Dinner, trips, hotels & more. 100% free.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#6366f1',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body className={inter.className}>
        <AuthProvider>
          {children}
        </AuthProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  )
}
