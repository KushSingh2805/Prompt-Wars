'use client'

import { NavBar } from '@/components/NavBar'
import { LandingHero } from '@/components/LandingHero'
import { Methodology } from '@/components/Methodology'
import { CandidateIntake } from '@/components/CandidateIntake'
import { DecisionSection } from '@/components/DecisionSection'
import { SiteFooter } from '@/components/SiteFooter'

export default function Home() {
  return (
    <>
      <NavBar />
      <main id="main-content" tabIndex={-1} className="min-h-screen focus:outline-none">
        <LandingHero />
        <Methodology />
        <CandidateIntake />
        <DecisionSection />
      </main>
      <SiteFooter />
    </>
  )
}
