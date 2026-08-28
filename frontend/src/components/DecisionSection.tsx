'use client'

import { useState } from 'react'
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Brain,
  Shield,
  MessageSquare,
} from 'lucide-react'

const mockEvaluation = {
  candidate: { name: 'Alex Rivera', role: 'Senior Backend Engineer' },
  recommendation: 'hire',
  confidence: 0.87,
  scores: {
    technical: { score: 0.91, confidence: 0.88, label: 'Technical' },
    hr_culture: { score: 0.82, confidence: 0.79, label: 'Culture Fit' },
    hiring_manager: { score: 0.88, confidence: 0.85, label: 'Hiring Signal' },
    skeptic: { score: 0.74, confidence: 0.82, label: 'Skeptic' },
  },
  strengths: [
    'Deep distributed systems experience across 3 companies',
    'Clear evidence of scaling systems from 1K to 1M+ users',
    'Strong open-source contributions with real adoption',
  ],
  concerns: [
    'Gap between 2021-2022 unexplained in resume',
    'Leadership claims lack specific team size or outcomes',
  ],
  debate: [
    {
      agent: 'technical',
      text: 'The candidate demonstrates genuine depth in distributed systems. The Kafka migration story checks out — specific numbers, real tradeoffs discussed.',
    },
    {
      agent: 'skeptic',
      text: 'I agree on technical depth, but the leadership section feels inflated. "Led a team of 20" without specifying outcomes is a yellow flag.',
    },
  ],
}

function ScoreBar({
  label,
  score,
  confidence,
  icon: Icon,
}: {
  label: string
  score: number
  confidence: number
  icon: React.ElementType
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Icon className="w-3.5 h-3.5 text-white/40" />
          <span className="text-white/60 font-mono uppercase tracking-wider">
            {label}
          </span>
        </div>
        <span className="font-mono text-accent-warm">
          {(score * 100).toFixed(0)}%
        </span>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          style={{ width: `${score * 100}%` }}
          className="h-full rounded-full bg-accent-warm transition-all duration-300"
        />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-white/30">
          confidence: {(confidence * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  )
}

export function DecisionSection() {
  const [showResults, setShowResults] = useState(false)

  return (
    <section id="process" className="relative py-28 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-mono text-accent-warm uppercase tracking-widest mb-3 block">
            Example output
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-white leading-tight">
            See what the panel delivers
          </h2>
        </div>

        {/* Toggle for demo */}
        <button
          onClick={() => setShowResults(!showResults)}
          className="px-6 py-3 glass rounded-full text-sm text-white/70 hover:text-white hover:border-white/20 transition-all mb-8"
        >
          {showResults ? 'Hide sample output' : 'Show sample evaluation output'}
        </button>

        {showResults && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Scores panel */}
            <div className="lg:col-span-2 glass rounded-2xl p-8 noise-texture relative overflow-hidden">
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/10">
                <div>
                  <h3 className="font-display text-2xl text-white mb-1">
                    {mockEvaluation.candidate.name}
                  </h3>
                  <p className="text-sm text-white/40">
                    {mockEvaluation.candidate.role}
                  </p>
                </div>
                <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-mono uppercase font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  <span>Verdict: HIRE</span>
                </div>
              </div>

              {/* Score bars */}
              <div className="space-y-4">
                <ScoreBar
                  label="Technical Depth"
                  score={mockEvaluation.scores.technical.score}
                  confidence={mockEvaluation.scores.technical.confidence}
                  icon={Brain}
                />
                <ScoreBar
                  label="Culture & Ownership"
                  score={mockEvaluation.scores.hr_culture.score}
                  confidence={mockEvaluation.scores.hr_culture.confidence}
                  icon={MessageSquare}
                />
                <ScoreBar
                  label="Hiring & ROI Signal"
                  score={mockEvaluation.scores.hiring_manager.score}
                  confidence={mockEvaluation.scores.hiring_manager.confidence}
                  icon={TrendingUp}
                />
                <ScoreBar
                  label="Skeptic Scrutiny"
                  score={mockEvaluation.scores.skeptic.score}
                  confidence={mockEvaluation.scores.skeptic.confidence}
                  icon={Shield}
                />
              </div>

              {/* Confidence bar */}
              <div className="mt-8 pt-6 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/40 font-mono uppercase tracking-wider">
                    Synthesized Confidence (Non-Averaged)
                  </span>
                  <span className="text-base font-mono text-accent-warm font-semibold">
                    {(mockEvaluation.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${mockEvaluation.confidence * 100}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-accent-warm to-amber-400"
                  />
                </div>
              </div>
            </div>

            {/* Right column: Strengths, Concerns, Debate */}
            <div className="space-y-5">
              {/* Strengths */}
              <div className="glass rounded-2xl p-6 noise-texture">
                <h4 className="text-xs font-mono text-green-400 uppercase tracking-widest mb-3 flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Strengths
                </h4>
                <ul className="space-y-2.5">
                  {mockEvaluation.strengths.map((s, i) => (
                    <li key={i} className="text-xs text-white/70 leading-relaxed">
                      • {s}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Concerns */}
              <div className="glass rounded-2xl p-6 noise-texture">
                <h4 className="text-xs font-mono text-amber-400 uppercase tracking-widest mb-3 flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Concerns
                </h4>
                <ul className="space-y-2.5">
                  {mockEvaluation.concerns.map((c, i) => (
                    <li key={i} className="text-xs text-white/70 leading-relaxed">
                      • {c}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Debate excerpt */}
              <div className="glass rounded-2xl p-6 noise-texture">
                <h4 className="text-xs font-mono text-accent-warm uppercase tracking-widest mb-3 flex items-center gap-2 font-semibold">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Agent debate excerpt
                </h4>
                <div className="space-y-3">
                  {mockEvaluation.debate.map((d, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-white/5 border border-white/5">
                      <span className="text-[10px] font-mono text-accent-warm uppercase block mb-1 font-semibold">
                        {d.agent}
                      </span>
                      <p className="text-xs text-white/60 leading-relaxed">
                        {d.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
