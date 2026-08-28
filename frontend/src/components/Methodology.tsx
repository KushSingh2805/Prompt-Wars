'use client'

import { useRef } from 'react'
import { motion, useInView } from 'motion/react'
import { Brain, Shield, MessageSquare, Zap, Search, BarChart3 } from 'lucide-react'

const features = [
  {
    icon: Brain,
    title: 'Multi-Agent Evaluation',
    description:
      'Four specialized AI agents independently assess every candidate — technical skills, cultural fit, hiring signals, and red flags.',
    gradient: 'from-blue-500/20 to-purple-500/20',
  },
  {
    icon: MessageSquare,
    title: 'Agent Debate',
    description:
      'Agents challenge each other\'s assessments. Disagreements surface blind spots that single-evaluator systems miss.',
    gradient: 'from-orange-500/20 to-red-500/20',
  },
  {
    icon: Shield,
    title: 'Skeptic Agent',
    description:
      'A dedicated agent hunts for contradictions, exaggerations, and resume fabrications. No claim goes unchallenged.',
    gradient: 'from-red-500/20 to-pink-500/20',
  },
  {
    icon: Zap,
    title: 'Batch Processing',
    description:
      'Evaluate up to 20 candidates concurrently. Semaphore-controlled parallelism keeps LLM costs predictable.',
    gradient: 'from-yellow-500/20 to-orange-500/20',
  },
  {
    icon: Search,
    title: 'Evidence-Backed',
    description:
      'Every score must cite evidence quotes from the resume. No vibes-based hiring — only claims backed by source material.',
    gradient: 'from-green-500/20 to-teal-500/20',
  },
  {
    icon: BarChart3,
    title: 'Confidence Scoring',
    description:
      'Each agent reports confidence alongside score. High confidence with concrete evidence carries more weight in synthesis.',
    gradient: 'from-purple-500/20 to-blue-500/20',
  },
]

function FeatureCard({
  feature,
  index,
}: {
  feature: (typeof features)[0]
  index: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-50px' })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{
        duration: 0.6,
        delay: index * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group relative p-8 rounded-2xl glass noise-texture overflow-hidden hover:border-white/15 transition-all duration-300"
    >
      {/* Hover glow */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none`}
      />

      <div className="relative z-10">
        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-300">
          <feature.icon className="w-5 h-5 text-white/60 group-hover:text-white transition-colors duration-300" />
        </div>

        <h3 className="font-display text-xl text-white mb-3">{feature.title}</h3>

        <p className="text-sm text-white/40 leading-relaxed">{feature.description}</p>
      </div>
    </motion.div>
  )
}

export function Methodology() {
  return (
    <section id="features" className="relative py-32">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="max-w-2xl mb-16">
          <span className="text-xs font-mono text-accent-warm uppercase tracking-widest mb-4 block">
            How it works
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-white leading-tight">
            Four agents. One decision.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feature, i) => (
            <FeatureCard key={feature.title} feature={feature} index={i} />
          ))}
        </div>
      </div>
    </section>
  )
}
