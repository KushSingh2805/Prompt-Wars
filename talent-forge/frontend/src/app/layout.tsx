import type { Metadata, Viewport } from 'next'
import './globals.css'

export const viewport: Viewport = {
  themeColor: '#0a0a0f',
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  title: 'TalentForge — AI Hiring Assessment Panel',
  description: 'Multi-agent AI hiring assessment panel with autonomous debate and evidence-weighed candidate evaluation',
  keywords: ['AI hiring panel', 'candidate assessment', 'multi-agent debate', 'recruitment intelligence'],
  authors: [{ name: 'TalentForge Team' }],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" dir="ltr" className="scroll-smooth">
      <body className="antialiased bg-[#0a0a0f] text-white selection:bg-accent-warm/30 selection:text-white min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-accent-warm focus:text-black focus:font-semibold focus:rounded-lg focus:shadow-lg"
        >
          Skip to main content
        </a>
        <div className="gradient-mesh" aria-hidden="true" />
        <div className="grain-overlay" aria-hidden="true" />
        <div className="relative z-10">
          {children}
        </div>
      </body>
    </html>
  )
}
