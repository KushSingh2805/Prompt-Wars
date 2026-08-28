'use client'

import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'

export function LandingHero() {
  const words = ['Hire', 'with', 'conviction.']

  return (
    <section
      id="hero"
      className="relative min-h-[90vh] flex items-center overflow-hidden"
    >
      {/* Floating ambient glow (GPU accelerated) */}
      <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-gradient-to-br from-accent-warm/15 via-amber-500/10 to-transparent blur-3xl pointer-events-none transform-gpu" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 w-full pt-32 pb-16">
        <div className="max-w-4xl">
          {/* Title - Clean word-level smooth slide in from bottom, never breaks mid-word */}
          <h1 className="font-display text-5xl sm:text-7xl md:text-8xl lg:text-9xl text-white leading-[1.02] tracking-tight mb-8">
            {words.map((word, i) => (
              <motion.span
                key={word}
                initial={{ opacity: 0, y: 35 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.8,
                  delay: 0.15 + i * 0.12,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`inline-block mr-4 md:mr-6 last:mr-0 ${
                  word === 'conviction.' ? 'text-accent-warm' : ''
                }`}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          {/* Subtitle - Smooth slide up */}
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="text-lg md:text-xl text-white/50 max-w-2xl leading-relaxed mb-12"
          >
            Four AI specialist agents evaluate every candidate independently, debate contentious claims with rebuttals, and synthesize an evidence-weighed hiring verdict.
          </motion.p>

          {/* CTA - Smooth slide up */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-6"
          >
            <a
              href="#upload"
              className="group inline-flex items-center gap-3 px-8 py-4 bg-white text-surface-0 rounded-full font-medium text-sm hover:bg-white/90 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              Review a candidate
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
            <a
              href="#features"
              className="text-sm text-white/40 hover:text-white transition-colors duration-300"
            >
              Explore the workflow
            </a>
          </motion.div>
        </div>

        {/* Bottom logos */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mt-20 pt-8 border-t border-white/5"
        >
          <p className="text-xs text-white/20 font-mono uppercase tracking-widest mb-6">
            Evidence-led review workflow
          </p>
          <div className="flex items-center gap-10 opacity-35 text-xs font-mono text-white/60">
            <span>• Independent reviewers</span>
            <span>• Disagreement analysis</span>
            <span>• Evidence-weighted verdict</span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
