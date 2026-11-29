import type { Metadata } from 'next'
import { Cinzel, Inter } from 'next/font/google'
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

export const metadata: Metadata = {
  title: 'SocioQuest — Philippine Revolution Timeline Game',
  description:
    'A minimalist educational timeline puzzle game for learning the Philippine Revolution (1869–1899). Capstone Research URDO-RF-2026-001.',
  icons: {
    icon: '/assets/branding/archival-seal.svg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${cinzel.variable} ${inter.variable}`}>
      <body className="parchment-canvas font-ui-sans text-[#1E293B] antialiased selection:bg-[#C59B27]/25">
        {children}
      </body>
    </html>
  )
}
