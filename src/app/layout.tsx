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

const title = 'SocioQuest — Philippine Revolution Timeline Game'
const description =
  'A minimalist educational timeline puzzle game for learning the Philippine Revolution (1869–1901).'

export const metadata: Metadata = {
  metadataBase: new URL('https://socioquest-ph.vercel.app'),
  title,
  description,
  applicationName: 'SocioQuest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SocioQuest',
  },
  icons: {
    icon: [
      { url: '/icons/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title,
    description,
    siteName: 'SocioQuest',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'SocioQuest welcome cover: a Katipunero, the Philippine flag, a golden sun, and a stone church',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.png'],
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
