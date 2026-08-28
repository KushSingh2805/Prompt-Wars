'use client'

import { motion } from 'motion/react'

export function TalentForgeLogo({ size = 26, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <div className="flex items-center gap-3.5 group select-none">
      {/* Minimalist TalentForge Icon */}
      <motion.div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
        whileHover={{ y: -1 }}
        transition={{ duration: 0.2 }}
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Flat Minimalist Top Rim */}
          <rect
            x="4"
            y="6"
            width="32"
            height="1.8"
            rx="0.9"
            fill="#334155"
          />

          {/* Flat Crisp TalentForge Body */}
          <path
            d="M 8 8 L 32 8 L 29 32 C 29 35, 11 35, 11 32 Z"
            fill="#e58917"
          />
        </svg>
      </motion.div>

      {/* Clean Minimalist Typography */}
      {showText && (
        <span className="font-mono text-sm tracking-[0.3em] text-[#e58917] font-semibold uppercase">
          CRUCIBLE
        </span>
      )}
    </div>
  )
}
