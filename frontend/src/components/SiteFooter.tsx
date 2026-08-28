'use client'

import { TalentForgeLogo } from './TalentForgeLogo'

export function SiteFooter() {
  return (
    <footer className="relative py-12 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col sm:flex-row items-center justify-between gap-6">
        {/* Brand */}
        <TalentForgeLogo size={32} />

        {/* Copyright */}
        <p className="text-xs text-white/30 font-mono">
          © 2026 TalentForge. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
