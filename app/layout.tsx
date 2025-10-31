import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Toaster as SonnerToaster } from 'sonner'
import { Toaster } from '@/components/ui/toaster'
import { Header } from '@/components/site/Header'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Community Hub - Connect, Collaborate, Grow',
  description: 'A private community platform for invited members to connect, collaborate, and share knowledge in a trusted digital space.',
  keywords: 'private community, networking, collaboration, members, knowledge sharing',
  authors: [{ name: 'Boluwatito Hector Adesanya' }],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <div className="min-h-screen bg-background">
          <Header />
          {children}
        </div>
        <SonnerToaster position="top-right" />
        <Toaster />
      </body>
    </html>
  )
}
