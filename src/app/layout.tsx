import type { Metadata, Viewport } from 'next'
import { Cinzel, Inter } from 'next/font/google'
import { AppShellProviders } from '../ui/components/AppShellProviders'
import './globals.css'

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-cinzel',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FAF6EE',
}

export const metadata: Metadata = {
  title: 'SocioQuest — Philippine Revolution Timeline Game',
  description:
    'A minimalist educational timeline puzzle game for learning the Philippine Revolution (1869–1901).',
  applicationName: 'SocioQuest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SocioQuest',
  },
  icons: {
    icon: '/assets/branding/archival-seal.svg',
    apple: '/assets/branding/socioquest-logo.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${cinzel.variable} ${inter.variable}`}>
      <body className="sq-parchment-canvas font-ui-sans antialiased selection:bg-[#C59B27]/25">
        <AppShellProviders>{children}</AppShellProviders>
      </body>
    </html>
  )
}
