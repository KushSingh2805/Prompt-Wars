'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Upload, FileText, X, Loader2, AlertCircle,
  Sparkles, Volume2, VolumeX, Play, Square, MessageSquare,
  HelpCircle, Copy, Check, Sliders,
  UserCheck, GraduationCap, Award, Briefcase, ChevronDown, ChevronUp,
  Brain, Shield, TrendingUp, Plus, Lock, Cpu
} from 'lucide-react'

type UploadState = 'idle' | 'uploading' | 'evaluating' | 'success' | 'error'

interface AgentEvaluation {
  score: number
  confidence: number
  reasoning: string
  strengths: string[]
  concerns: string[]
  evidence_quotes: string[]
}

interface DebateRound {
  round_number: number
  reviewer_type: string
  response_text: string
  responds_to_agent: string | null
  changed_opinion: boolean
}

interface FinalDecision {
  recommendation: string
  confidence: number
  reasoning: string
  strengths: string[]
  concerns: string[]
  unresolved_disagreements: string[]
  interview_probes?: string[]
  applicant_feedback?: string
}

interface EvaluationResult {
  candidate_id: string
  evaluations: Record<string, AgentEvaluation>
  debate_rounds: DebateRound[]
  final_decision: FinalDecision
  job_description?: string
}

interface PersonaVoiceSettings {
  pitch: number
  rate: number
  voiceURI: string
}

interface PanelAgentConfig {
  id: string
  name: string
  role: string
  icon: any
  color: string
  selected: boolean
  description: string
}

const AVAILABLE_PANEL_AGENTS: PanelAgentConfig[] = [
  {
    id: 'technical',
    name: 'Technical Agent',
    role: 'Code & Architecture Depth',
    icon: Brain,
    color: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
    selected: true,
    description: 'Scrutinizes engineering fundamentals, API designs, algorithmic depth, and production reliability.',
  },
  {
    id: 'hr_culture',
    name: 'HR & Culture Agent',
    role: 'Communication & Ownership',
    icon: UserCheck,
    color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    selected: true,
    description: 'Evaluates team collaboration, incident response transparency, communication clarity, and values fit.',
  },
  {
    id: 'hiring_manager',
    name: 'Hiring Manager',
    role: 'Execution Velocity & ROI',
    icon: TrendingUp,
    color: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    selected: true,
    description: 'Assesses commercial delivery, onboarding velocity, retention risk, and direct business impact.',
  },
  {
    id: 'skeptic',
    name: 'Skeptic Agent',
    role: 'Scrutiny & Contradiction Probe',
    icon: Shield,
    color: 'text-red-400 border-red-500/30 bg-red-500/10',
    selected: true,
    description: 'Identifies resume inflation, unverified buzzwords, timeline gaps, and logical discrepancies.',
  },
  {
    id: 'security_specialist',
    name: 'Security & Risk Analyst',
    role: 'Compliance & Safety',
    icon: Lock,
    color: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
    selected: false,
    description: 'Audits secure coding practices, data privacy (GDPR/HIPAA), threat modeling, and system safeguards.',
  },
  {
    id: 'system_architect',
    name: 'System Architect',
    role: 'Distributed Scalability',
    icon: Cpu,
    color: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
    selected: false,
    description: 'Evaluates high-throughput architectures, microservices topology, database partitioning, and latency SLAs.',
  },
]

const DEFAULT_JD = `Role: AI Engineer — Agentic Systems (Freight Operations)
Company: Example Systems
Requirements:
• Hands-on multi-agent AI systems (planner, executor, reviewer, specialized agents) in real production.
• Directing AI coding tools (e.g. Claude Code) and taking deep ownership of production failures.
• Python backend (APIs, small services) + MongoDB + basic React frontend.
• Prompt engineering, RAG / vector search, OCR document scanning, carrier/shipping APIs.
• Production resilience, monitoring, and test harnesses over one-off demo projects.`

export function CandidateIntake() {
  // Multiple Candidate PDFs / Files input
  const [files, setFiles] = useState<File[]>([])
  const [rawText, setRawText] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [useTextMode, setUseTextMode] = useState(false)

  // Target Job Description inputs
  const [jdFile, setJdFile] = useState<File | null>(null)
  const [jobDescription, setJobDescription] = useState(DEFAULT_JD)
  const [useJdTextMode, setUseJdTextMode] = useState(true)
  const [showJdSection, setShowJdSection] = useState(false)

  // AI Panel Agents configuration
  const [panelAgents, setPanelAgents] = useState<PanelAgentConfig[]>(AVAILABLE_PANEL_AGENTS)
  const [showAgentConfig, setShowAgentConfig] = useState(false)

  // Evaluation & Output states
  const [viewPerspective, setViewPerspective] = useState<'recruiter' | 'applicant'>('recruiter')
  const [state, setState] = useState<UploadState>('idle')
  const [statusMessage, setStatusMessage] = useState('')
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [copiedProbeIndex, setCopiedProbeIndex] = useState<number | null>(null)
  const [showVoiceSettings, setShowVoiceSettings] = useState(false)
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])

  const [voiceSettings, setVoiceSettings] = useState<Record<string, PersonaVoiceSettings>>({
    technical: { pitch: 1.0, rate: 1.05, voiceURI: '' },
    hr_culture: { pitch: 1.2, rate: 0.98, voiceURI: '' },
    hiring_manager: { pitch: 0.95, rate: 1.0, voiceURI: '' },
    skeptic: { pitch: 0.8, rate: 1.1, voiceURI: '' },
  })

  const inputRef = useRef<HTMLInputElement>(null)
  const jdInputRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<HTMLDivElement>(null)
  const jdDragRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices()
      if (voices.length > 0) setAvailableVoices(voices)
    }

    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices
  }, [])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const dropped = Array.from(e.dataTransfer.files)
    if (dropped.length > 0) {
      setFiles(prev => [...prev, ...dropped])
      if (!name) {
        setName(dropped[0].name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "))
      }
    }
  }, [name])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : []
    if (selected.length > 0) {
      setFiles(prev => [...prev, ...selected])
      if (!name) {
        setName(selected[0].name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "))
      }
    }
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleJdDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const dropped = e.dataTransfer.files[0]
    if (dropped) {
      setJdFile(dropped)
      if (dropped.type === 'text/plain') {
        const reader = new FileReader()
        reader.onload = (event) => {
          if (typeof event.target?.result === 'string') {
            setJobDescription(event.target.result)
          }
        }
        reader.readAsText(dropped)
      }
    }
  }, [])

  const toggleAgentSelection = (id: string) => {
    setPanelAgents(prev => prev.map(agent => {
      if (agent.id === id) {
        return { ...agent, selected: !agent.selected }
      }
      return agent
    }))
  }

  const handleSubmit = async () => {
    if ((files.length === 0 && !rawText.trim()) || !name.trim()) return
    setState('uploading')
    setStatusMessage(`Extracting candidate claims from ${files.length > 0 ? `${files.length} document(s)` : 'transcript'}...`)

    const rawBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    const API_BASE = rawBase.replace(/\/+$/, '')

    try {
      let candidateId = ''

      if (files.length > 0) {
        const formData = new FormData()
        files.forEach((f) => {
          formData.append('files', f)
        })
        formData.append('file', files[0])
        formData.append('name', name)
        if (email) formData.append('email', email)

        const res = await fetch(`${API_BASE}/api/candidates/upload`, {
          method: 'POST',
          headers: { 'X-API-Key': 'change-me-to-a-secret' },
          body: formData,
        })
        if (!res.ok) throw new Error('Upload failed')
        const data = await res.json()
        candidateId = data.id
      } else {
        const res = await fetch(`${API_BASE}/api/candidates`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': 'change-me-to-a-secret'
          },
          body: JSON.stringify({
            name,
            email: email || undefined,
            raw_resume_text: rawText
          }),
        })
        if (!res.ok) throw new Error('Failed to create candidate')
        const data = await res.json()
        candidateId = data.id
      }

      setState('evaluating')
      const activeCount = panelAgents.filter(a => a.selected).length
      setStatusMessage(`Panel in session: ${activeCount} AI specialist agents evaluating independently, debating divergence, and synthesizing dual perspectives...`)

      const evalRes = await fetch(`${API_BASE}/api/evaluations/${candidateId}`, {
        method: 'POST',
        headers: { 'X-API-Key': 'change-me-to-a-secret' }
      })

      if (!evalRes.ok) throw new Error('Evaluation failed')
      const evalData: EvaluationResult = await evalRes.json()

      setEvaluationResult(evalData)
      setState('success')
    } catch (err) {
      console.error(err)
      setState('error')
    }
  }

  const playVoiceDebate = () => {
    if (!evaluationResult || typeof window === 'undefined' || !window.speechSynthesis) return

    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }

    window.speechSynthesis.cancel()
    setIsSpeaking(true)

    const rounds = evaluationResult.debate_rounds
    const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices()

    rounds.forEach((round, index) => {
      const utterance = new SpeechSynthesisUtterance()
      const agentKey = round.reviewer_type.toLowerCase()
      const cleanAgentName = round.reviewer_type.replace('_', ' ')
      utterance.text = `Round ${round.round_number}. ${cleanAgentName} speaking. ${round.response_text}`

      const cfg = voiceSettings[agentKey] || { pitch: 1.0, rate: 1.0, voiceURI: '' }
      utterance.pitch = cfg.pitch
      utterance.rate = cfg.rate

      if (cfg.voiceURI) {
        const selectedVoice = voices.find(v => v.voiceURI === cfg.voiceURI)
        if (selectedVoice) utterance.voice = selectedVoice
      } else if (voices.length > 0) {
        if (agentKey.includes('technical')) {
          utterance.voice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('David') || v.name.includes('Male') || v.name.includes('Guy'))) || voices[0]
        } else if (agentKey.includes('hr')) {
          utterance.voice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Zira') || v.name.includes('Female') || v.name.includes('Jenny') || v.name.includes('Samantha'))) || voices[1 % voices.length]
        } else if (agentKey.includes('skeptic')) {
          utterance.voice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Mark') || v.name.includes('George') || v.name.includes('Natural'))) || voices[2 % voices.length]
        } else {
          utterance.voice = voices[3 % voices.length] || voices[0]
        }
      }

      if (index === rounds.length - 1) {
        utterance.onend = () => setIsSpeaking(false)
        utterance.onerror = () => setIsSpeaking(false)
      }

      window.speechSynthesis.speak(utterance)
    })
  }

  const testSingleVoice = (agentKey: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const cfg = voiceSettings[agentKey] || { pitch: 1.0, rate: 1.0, voiceURI: '' }
    const utterance = new SpeechSynthesisUtterance(`This is the ${agentKey.replace('_', ' ')} testing speech synthesis.`)
    utterance.pitch = cfg.pitch
    utterance.rate = cfg.rate
    if (cfg.voiceURI) {
      const v = availableVoices.find(item => item.voiceURI === cfg.voiceURI)
      if (v) utterance.voice = v
    }
    window.speechSynthesis.speak(utterance)
  }

  const updatePersonaSetting = (agentKey: string, field: 'pitch' | 'rate' | 'voiceURI', val: any) => {
    setVoiceSettings(prev => ({
      ...prev,
      [agentKey]: {
        ...prev[agentKey],
        [field]: val
      }
    }))
  }

  const copyProbe = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopiedProbeIndex(index)
    setTimeout(() => setCopiedProbeIndex(null), 2000)
  }

  const reset = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
    setFiles([])
    setRawText('')
    setName('')
    setEmail('')
    setState('idle')
    setStatusMessage('')
    setEvaluationResult(null)
  }

  const selectedAgentCount = panelAgents.filter(a => a.selected).length

  return (
    <section id="upload" className="relative py-28" role="region" aria-label="Candidate Assessment Workspace">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Top Header */}
        <div className="max-w-3xl mb-10">
          <span className="text-xs font-mono text-accent-warm uppercase tracking-widest mb-3 block">
            Autonomous Multi-Agent Panel
          </span>
          <h2 className="font-display text-4xl md:text-5xl text-white leading-tight mb-4">
            Evaluate candidates against target roles.
          </h2>
          <p className="text-white/50 text-base leading-relaxed">
            Upload multiple candidate credentials (resumes, interview transcripts, work samples) and role criteria. Configure multiple AI specialist agents to evaluate independently, debate divergence, and synthesize an evidence-weighed verdict with live audio playback.
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Summary / Pillars */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-6 rounded-2xl glass noise-texture space-y-4">
              <h3 className="font-display text-lg text-white">Evaluation Engine Pillars</h3>
              <div className="space-y-3">
                {[
                  { title: 'Independent Persona Rule', desc: 'Separate isolated LLM calls. No agent sees peer scores before debate.' },
                  { title: 'Dynamic Divergence Debate', desc: 'Rebuttals target maximum score differences for sharp scrutiny.' },
                  { title: 'Evidence-weighted verdict', desc: 'Evidence quality and resolved contradictions outweigh raw averages.' },
                  { title: 'Dual Perspective Outputs', desc: 'Interview probes for Recruiters + Actionable advice for Applicants.' },
                ].map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1 text-xs">
                    <div className="font-semibold text-white/90">{item.title}</div>
                    <div className="text-white/40 leading-relaxed">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Voice Preview Quick Info */}
            <div className="p-5 rounded-2xl glass noise-texture space-y-3 border border-white/5">
              <div className="flex items-center gap-2 text-accent-warm text-xs font-mono uppercase font-semibold">
                <Volume2 className="w-4 h-4" /> Multi-Agent Voice Synthesis
              </div>
              <p className="text-xs text-white/50 leading-relaxed">
                Uses the Web Speech API to voice each AI agent in distinct pitch and speed profiles with zero latency and zero external keys.
              </p>
            </div>
          </div>

          {/* Right Main Evaluation Console */}
          <div className="lg:col-span-8">
            <div className="glass rounded-2xl p-8 noise-texture relative overflow-hidden">
              <AnimatePresence mode="wait">
                {state === 'uploading' || state === 'evaluating' ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col items-center py-20 text-center"
                    role="status"
                    aria-live="polite"
                  >
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.4 }}
                    >
                      <Loader2 className="w-12 h-12 text-accent-warm animate-spin mb-5" aria-hidden="true" />
                    </motion.div>
                    <motion.h3
                      key={state}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                      className="font-display text-2xl text-white mb-3"
                    >
                      {state === 'uploading' ? 'Extracting Multi-Document Claims...' : 'Running Multi-Agent Debate & Dual Synthesis...'}
                    </motion.h3>
                    <motion.p
                      key={statusMessage}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="text-sm text-white/60 max-w-md leading-relaxed"
                    >
                      {statusMessage}
                    </motion.p>
                  </motion.div>
                ) : state === 'error' ? (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col items-center py-16 text-center"
                    role="alert"
                  >
                    <AlertCircle className="w-12 h-12 text-red-400 mb-4" aria-hidden="true" />
                    <h3 className="font-display text-2xl text-white mb-2">
                      Evaluation failed
                    </h3>
                    <p className="text-sm text-white/40 mb-6">
                      Check your backend connection and OpenRouter API key.
                    </p>
                    <button
                      type="button"
                      onClick={reset}
                      className="px-6 py-2.5 text-sm glass rounded-full text-white/60 hover:text-white transition-colors focus:ring-2 focus:ring-accent-warm"
                    >
                      Try again
                    </button>
                  </motion.div>
                ) : state === 'success' && evaluationResult ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-6"
                  >
                    {/* Header & Verdict */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                      <div>
                        <span className="text-xs font-mono text-accent-warm uppercase">Evaluation Completed</span>
                        <h3 className="font-display text-3xl text-white">{name}</h3>
                      </div>
                      <div className={`px-4 py-2 rounded-full text-xs font-mono uppercase font-semibold ${
                        evaluationResult.final_decision.recommendation.toLowerCase() === 'hire'
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : evaluationResult.final_decision.recommendation.toLowerCase() === 'no_hire'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}>
                        Verdict: {evaluationResult.final_decision.recommendation.toUpperCase()} ({(evaluationResult.final_decision.confidence * 100).toFixed(0)}% Confidence)
                      </div>
                    </div>

                    {/* PROMINENT VOICE DEBATE PLAYER BAR */}
                    <div className="p-4 rounded-xl bg-gradient-to-r from-accent-warm/15 via-amber-500/10 to-transparent border border-accent-warm/30 space-y-3 shadow-lg shadow-amber-500/5">
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-accent-warm/20 flex items-center justify-center border border-accent-warm/30">
                            {isSpeaking ? (
                              <Volume2 className="w-5 h-5 text-accent-warm animate-pulse" aria-hidden="true" />
                            ) : (
                              <VolumeX className="w-5 h-5 text-white/50" aria-hidden="true" />
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white flex items-center gap-2">
                              Voice Debate Session
                              <span className="text-[10px] px-2 py-0.5 rounded bg-accent-warm/20 text-accent-warm font-mono uppercase">Live Audio</span>
                            </div>
                            <div className="text-xs text-white/50">Listen to the AI panel debate candidate claims aloud</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setShowVoiceSettings(!showVoiceSettings)}
                            className="p-2.5 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white rounded-lg border border-white/10 text-xs transition-colors focus:ring-2 focus:ring-accent-warm"
                            title="Customize persona voices, pitch, and speed"
                            aria-label="Toggle voice configuration settings"
                            aria-expanded={showVoiceSettings}
                          >
                            <Sliders className="w-4 h-4" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={playVoiceDebate}
                            aria-label={isSpeaking ? "Stop Voice Debate Session" : "Play Voice Debate Session"}
                            className="px-5 py-2.5 bg-gradient-to-r from-accent-warm to-amber-500 text-black font-semibold rounded-lg text-xs flex items-center gap-2 shadow-md hover:opacity-95 transition-all active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-accent-warm"
                          >
                            {isSpeaking ? (
                              <>
                                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> Stop Audio
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> Play Voice Debate
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Expandable Voice Persona Customizer */}
                      {showVoiceSettings && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="border-t border-white/10 pt-3 space-y-3"
                        >
                          <div className="flex items-center justify-between text-xs font-mono text-accent-warm uppercase">
                            <span>Persona Voice Characteristics</span>
                            <span className="text-[10px] text-white/30">Browser Web Speech API</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            {Object.entries(voiceSettings).map(([agentKey, cfg]) => (
                              <div key={agentKey} className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-white/80 capitalize">{agentKey.replace('_', ' ')}</span>
                                  <button
                                    type="button"
                                    onClick={() => testSingleVoice(agentKey)}
                                    className="text-[10px] text-accent-warm hover:underline"
                                  >
                                    Test Voice
                                  </button>
                                </div>

                                {availableVoices.length > 0 && (
                                  <select
                                    value={cfg.voiceURI}
                                    onChange={(e) => updatePersonaSetting(agentKey, 'voiceURI', e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white focus:outline-none"
                                  >
                                    <option value="" className="bg-neutral-900">Default Auto Voice</option>
                                    {availableVoices.filter(v => v.lang.startsWith('en')).map(v => (
                                      <option key={v.voiceURI} value={v.voiceURI} className="bg-neutral-900">
                                        {v.name} ({v.lang})
                                      </option>
                                    ))}
                                  </select>
                                )}

                                <div className="grid grid-cols-2 gap-2 text-[10px] text-white/50">
                                  <div>
                                    <label className="flex justify-between">Pitch: <span>{cfg.pitch}</span></label>
                                    <input
                                      type="range"
                                      min="0.5"
                                      max="1.8"
                                      step="0.1"
                                      value={cfg.pitch}
                                      onChange={(e) => updatePersonaSetting(agentKey, 'pitch', parseFloat(e.target.value))}
                                      className="w-full h-1 bg-white/10 rounded accent-accent-warm"
                                    />
                                  </div>
                                  <div>
                                    <label className="flex justify-between">Speed: <span>{cfg.rate}x</span></label>
                                    <input
                                      type="range"
                                      min="0.7"
                                      max="1.5"
                                      step="0.05"
                                      value={cfg.rate}
                                      onChange={(e) => updatePersonaSetting(agentKey, 'rate', parseFloat(e.target.value))}
                                      className="w-full h-1 bg-white/10 rounded accent-accent-warm"
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </div>

                    {/* Perspective Switcher Tabs */}
                    <div className="flex items-center gap-2 p-1.5 rounded-xl bg-black/40 border border-white/5">
                      <button
                        type="button"
                        onClick={() => setViewPerspective('recruiter')}
                        className={`flex-1 py-2.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 ${
                          viewPerspective === 'recruiter'
                            ? 'bg-white/10 text-white shadow-sm border border-white/10'
                            : 'text-white/40 hover:text-white/70'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5 text-accent-warm" aria-hidden="true" /> Recruiter Assessment Mode
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewPerspective('applicant')}
                        className={`flex-1 py-2.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 ${
                          viewPerspective === 'applicant'
                            ? 'bg-white/10 text-white shadow-sm border border-white/10'
                            : 'text-white/40 hover:text-white/70'
                        }`}
                      >
                        <GraduationCap className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Job Applicant Feedback Mode
                      </button>
                    </div>

                    {/* Recruiter vs Applicant Perspective Rendering */}
                    {viewPerspective === 'recruiter' ? (
                      /* RECRUITER VIEW */
                      <div className="space-y-6">
                        {/* Agent Scores */}
                        <div>
                          <h4 className="text-xs font-mono text-white/40 uppercase mb-3">Independent Persona Scores (Isolated LLM Calls)</h4>
                          <div className="grid grid-cols-2 gap-3">
                            {Object.entries(evaluationResult.evaluations).map(([agent, ev]) => (
                              <div key={agent} className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1.5">
                                <div className="flex justify-between text-xs">
                                  <span className="font-mono text-white/80 capitalize font-medium">{agent.replace('_', ' ')}</span>
                                  <span className="font-mono text-accent-warm font-semibold">{(ev.score * 100).toFixed(0)}%</span>
                                </div>
                                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                  <div className="h-full bg-accent-warm" style={{ width: `${ev.score * 100}%` }} />
                                </div>
                                <div className="text-[10px] text-white/40">Confidence: {(ev.confidence * 100).toFixed(0)}%</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Synthesis Reasoning */}
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                          <h4 className="text-xs font-mono text-accent-warm uppercase">Synthesizer Evidence Weighing (Non-Averaged)</h4>
                          <p className="text-xs text-white/80 leading-relaxed max-h-40 overflow-y-auto pr-2">
                            {evaluationResult.final_decision.reasoning}
                          </p>
                        </div>

                        {/* Tailored On-Site Interview Probes */}
                        {evaluationResult.final_decision.interview_probes && evaluationResult.final_decision.interview_probes.length > 0 && (
                          <div className="p-4 rounded-xl bg-accent-warm/5 border border-accent-warm/20 space-y-2.5">
                            <div className="flex items-center gap-2 text-accent-warm text-xs font-mono uppercase font-semibold">
                              <HelpCircle className="w-4 h-4" aria-hidden="true" /> Tailored On-Site Interview Probes for Hiring Team
                            </div>
                            <div className="space-y-2">
                              {evaluationResult.final_decision.interview_probes.map((probe, idx) => (
                                <div key={idx} className="p-3 rounded-lg bg-white/5 border border-white/5 flex items-start justify-between gap-3 text-xs">
                                  <p className="text-white/85 leading-relaxed"><span className="font-mono text-accent-warm mr-1.5 font-semibold">Q{idx + 1}.</span>{probe}</p>
                                  <button
                                    type="button"
                                    onClick={() => copyProbe(probe, idx)}
                                    className="text-white/40 hover:text-white transition-colors p-1 shrink-0"
                                    title="Copy question"
                                    aria-label="Copy question text"
                                  >
                                    {copiedProbeIndex === idx ? <Check className="w-3.5 h-3.5 text-green-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Debate Rounds Transcript */}
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                          <h4 className="text-xs font-mono text-accent-warm uppercase flex items-center gap-2">
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" /> Interactive Multi-Agent Debate ({evaluationResult.debate_rounds.length} Rounds)
                          </h4>
                          <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                            {evaluationResult.debate_rounds.map((round) => (
                              <div key={round.round_number} className="p-3 rounded-lg bg-white/5 border border-white/5 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-accent-warm capitalize">{round.reviewer_type.replace('_', ' ')}</span>
                                  {round.changed_opinion && (
                                    <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">Updated Position</span>
                                  )}
                                </div>
                                <p className="text-white/70 leading-relaxed">{round.response_text}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* APPLICANT VIEW */
                      <div className="space-y-6">
                        <div className="p-5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
                          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono uppercase font-semibold">
                            <Award className="w-4 h-4" aria-hidden="true" /> Target Role Growth Feedback
                          </div>
                          <p className="text-xs text-white/80 leading-relaxed">
                            {evaluationResult.final_decision.applicant_feedback || "Candidate demonstrates strong potential. Deepen production incident runbooks and formal offline test sets for agentic workflows."}
                          </p>
                        </div>

                        {/* Candidate Strengths */}
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                          <h4 className="text-xs font-mono text-green-400 uppercase font-semibold">Validated Strengths for Role</h4>
                          <ul className="space-y-1.5 text-xs text-white/70">
                            {evaluationResult.final_decision.strengths.map((s, i) => (
                              <li key={i}>✓ {s}</li>
                            ))}
                          </ul>
                        </div>

                        {/* Areas to Elevate */}
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                          <h4 className="text-xs font-mono text-amber-400 uppercase font-semibold">Gaps & Focus Areas for Preparation</h4>
                          <ul className="space-y-1.5 text-xs text-white/70">
                            {evaluationResult.final_decision.concerns.map((c, i) => (
                              <li key={i}>• {c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={reset}
                      className="w-full py-3 text-xs glass rounded-lg text-white/70 hover:text-white hover:border-white/20 transition-all font-medium focus:ring-2 focus:ring-accent-warm"
                    >
                      Evaluate Another Candidate
                    </button>
                  </motion.div>
                ) : (
                  /* INPUT FORM */
                  <motion.div
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-6"
                  >
                    {/* 1. Multiple Candidate Credentials & PDFs */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-mono text-white/70 uppercase font-semibold flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-accent-warm" aria-hidden="true" />
                          1. Candidate Credentials (Multiple PDFs / Documents) *
                        </span>
                        <button
                          type="button"
                          onClick={() => setUseTextMode(!useTextMode)}
                          className="text-xs text-accent-warm hover:underline"
                        >
                          {useTextMode ? 'Switch to Multiple PDF Upload' : 'Switch to Direct Transcript Text'}
                        </button>
                      </div>

                      {!useTextMode ? (
                        <div className="space-y-3">
                          <div
                            ref={dragRef}
                            onDragOver={handleDrag}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDrop={handleDrop}
                            onClick={() => inputRef.current?.click()}
                            className="border border-dashed border-white/15 rounded-xl p-6 text-center cursor-pointer hover:border-accent-warm/40 transition-all duration-300 group bg-black/20"
                          >
                            <input
                              ref={inputRef}
                              type="file"
                              multiple
                              accept=".pdf,.docx,.doc,.txt"
                              onChange={handleFileSelect}
                              className="hidden"
                              aria-label="Upload multiple candidate resume or transcript files"
                            />
                            <Upload className="w-7 h-7 text-white/20 mx-auto mb-2 group-hover:text-accent-warm/60 transition-colors" aria-hidden="true" />
                            <p className="text-sm text-white/70 font-medium">
                              Drop multiple Candidate PDFs / DOCX here or{' '}
                              <span className="text-accent-warm font-semibold">browse files</span>
                            </p>
                            <p className="text-[11px] text-white/30 mt-1">
                              Resume PDF + Interview Transcripts + Work Samples + Portfolio Docs
                            </p>
                          </div>

                          {/* Uploaded Files Chips List */}
                          {files.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {files.map((f, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white/80"
                                >
                                  <FileText className="w-3.5 h-3.5 text-accent-warm" aria-hidden="true" />
                                  <span className="max-w-[180px] truncate">{f.name}</span>
                                  <span className="text-[10px] text-white/40">({(f.size / 1024).toFixed(0)} KB)</span>
                                  <button
                                    type="button"
                                    onClick={() => removeFile(idx)}
                                    className="text-white/30 hover:text-white/80 transition-colors p-0.5"
                                    aria-label={`Remove file ${f.name}`}
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => inputRef.current?.click()}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-white/20 text-xs text-accent-warm hover:border-accent-warm transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add more PDFs
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <textarea
                            id="raw-transcript-input"
                            rows={4}
                            value={rawText}
                            onChange={(e) => setRawText(e.target.value)}
                            placeholder="Paste candidate resume text, interview questions & answers, or claims here..."
                            aria-required="true"
                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder:text-white/20 focus:outline-none focus:border-accent-warm/40 focus:ring-1 focus:ring-accent-warm/40 transition-colors"
                          />
                        </div>
                      )}
                    </div>

                    {/* 2. Configure Multiple AI Panel Agents */}
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Brain className="w-4 h-4 text-accent-warm" aria-hidden="true" />
                          <span className="text-xs font-mono text-white/90 uppercase font-semibold">
                            2. Talent Review Engine Configuration ({selectedAgentCount} Active)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAgentConfig(!showAgentConfig)}
                          className="text-xs text-accent-warm hover:underline flex items-center gap-1"
                        >
                          {showAgentConfig ? 'Hide Agents' : 'Customize Panel AIs'}
                          {showAgentConfig ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {/* Agent Selection Chips / Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {panelAgents.map((agent) => {
                          const Icon = agent.icon
                          return (
                            <button
                              key={agent.id}
                              type="button"
                              onClick={() => toggleAgentSelection(agent.id)}
                              className={`p-3 rounded-xl border text-left transition-all flex items-start justify-between gap-3 ${
                                agent.selected
                                  ? `${agent.color} shadow-sm`
                                  : 'bg-black/20 border-white/5 text-white/40 hover:border-white/15'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2 font-medium text-xs">
                                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span className={agent.selected ? 'text-white' : 'text-white/50'}>{agent.name}</span>
                                </div>
                                <div className="text-[10px] text-white/50">{agent.role}</div>
                              </div>
                              <div className={`w-4 h-4 rounded flex items-center justify-center text-[10px] border shrink-0 ${
                                agent.selected ? 'bg-accent-warm text-black border-accent-warm font-bold' : 'border-white/20'
                              }`}>
                                {agent.selected && '✓'}
                              </div>
                            </button>
                          )
                        })}
                      </div>

                      {showAgentConfig && (
                        <div className="text-[11px] text-white/40 pt-2 border-t border-white/5">
                          Select the AI agents to include in the multi-agent debate and consensus synthesis. Each agent operates with independent prompts and isolated evaluation passes.
                        </div>
                      )}
                    </div>

                    {/* 3. Target Job Description Section (PDF upload or Manual Text) */}
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-white/80 uppercase font-semibold flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-accent-warm" aria-hidden="true" />
                          3. Target Job Description & Requirements
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setUseJdTextMode(!useJdTextMode)}
                            className="text-xs text-accent-warm hover:underline"
                          >
                            {useJdTextMode ? 'Upload JD PDF/File' : 'Edit Text Manually'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowJdSection(!showJdSection)}
                            className="text-white/40 hover:text-white"
                            aria-label="Toggle JD section"
                          >
                            {showJdSection ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {showJdSection && (
                        <div>
                          {!useJdTextMode ? (
                            <div
                              ref={jdDragRef}
                              onDragOver={handleDrag}
                              onDragEnter={handleDrag}
                              onDragLeave={handleDrag}
                              onDrop={handleJdDrop}
                              onClick={() => jdInputRef.current?.click()}
                              className="border border-dashed border-white/15 rounded-xl p-5 text-center cursor-pointer hover:border-accent-warm/40 transition-all group bg-black/20"
                            >
                              <input
                                ref={jdInputRef}
                                type="file"
                                accept=".pdf,.docx,.doc,.txt"
                                onChange={(e) => {
                                  const f = e.target.files?.[0]
                                  if (f) setJdFile(f)
                                }}
                                className="hidden"
                                aria-label="Upload job description file"
                              />
                              {jdFile ? (
                                <div className="flex items-center justify-center gap-3">
                                  <Briefcase className="w-4 h-4 text-accent-warm" aria-hidden="true" />
                                  <span className="text-xs text-white/80 font-medium">{jdFile.name}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setJdFile(null)
                                    }}
                                    className="text-white/30 hover:text-white/60 p-1"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div>
                                  <Upload className="w-5 h-5 text-white/20 mx-auto mb-1 group-hover:text-accent-warm/60 transition-colors" aria-hidden="true" />
                                  <p className="text-xs text-white/60">
                                    Drop Job Description PDF/DOCX or <span className="text-accent-warm font-medium">browse</span>
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <textarea
                                id="jd-text-input"
                                rows={4}
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                                placeholder="Enter or paste job requirements, required tech stack, responsibilities..."
                                className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white/90 placeholder:text-white/20 focus:outline-none focus:border-accent-warm/40 font-mono leading-relaxed"
                              />
                              <div className="flex items-center justify-between text-[11px] text-white/40">
                                <span>Editable role context grounded for all panel agents</span>
                                <button
                                  type="button"
                                  onClick={() => setJobDescription(DEFAULT_JD)}
                                  className="text-accent-warm hover:underline"
                                >
                                  Reset to Example Systems JD
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 4. Candidate Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="candidate-name-input" className="text-xs text-white/40 font-mono uppercase tracking-wider mb-2 block">
                          Candidate Name *
                        </label>
                        <input
                          id="candidate-name-input"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Rohan Malhotra"
                          aria-required="true"
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-accent-warm/40 focus:ring-1 focus:ring-accent-warm/40 transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="candidate-email-input" className="text-xs text-white/40 font-mono uppercase tracking-wider mb-2 block">
                          Email (optional)
                        </label>
                        <input
                          id="candidate-email-input"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="candidate@example.com"
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-accent-warm/40 focus:ring-1 focus:ring-accent-warm/40 transition-colors"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={(files.length === 0 && !rawText.trim()) || !name.trim()}
                      aria-label="Launch Live AI Panel Evaluation"
                      className="w-full py-4 bg-gradient-to-r from-accent-warm to-amber-500 text-black font-semibold rounded-xl text-sm hover:opacity-95 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 focus:outline-none focus:ring-2 focus:ring-accent-warm"
                    >
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      Launch Multi-Agent AI Debate ({selectedAgentCount} Agents)
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
