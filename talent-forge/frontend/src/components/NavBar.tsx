'use client'

import { useEffect, useState } from 'react'
import { TalentForgeLogo } from './TalentForgeLogo'

export function NavBar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 40)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-200 ${
        scrolled
          ? 'bg-[#0e0e14]/90 border-b border-white/10'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 h-20 flex items-center justify-between">
        <a href="/" className="flex items-center gap-3">
          <TalentForgeLogo size={34} />
        </a>

        <div className="hidden md:flex items-center gap-10">
          {[
            { label: 'Methodology', href: '#features' },
            { label: 'Upload & Evaluate', href: '#upload' },
            { label: 'Sample Output', href: '#process' },
          ].map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-sm text-white/60 hover:text-white transition-colors duration-200 line-reveal"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <a
            href="#upload"
            className="px-5 py-2 text-sm font-medium bg-white text-black rounded-full hover:bg-white/90 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            Review a candidate
          </a>
        </div>
      </div>
    </nav>
  )
}
