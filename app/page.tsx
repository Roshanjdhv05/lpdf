'use client'

import { MotionConfig } from 'framer-motion'
import Navbar from '@/components/landing/Navbar'
import Hero from '@/components/landing/Hero'
import ProductIntroduction from '@/components/landing/ProductIntroduction'
import Features from '@/components/landing/Features'
import EditorShowcase from '@/components/landing/EditorShowcase'
import HowItWorks from '@/components/landing/HowItWorks'
import LPDFFormat from '@/components/landing/LPDFFormat'
import Pricing from '@/components/landing/Pricing'
import FAQ from '@/components/landing/FAQ'
import CtaBanner from '@/components/landing/CtaBanner'
import Footer from '@/components/landing/Footer'

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-hidden bg-[#FAF9FF] text-[#171329] selection:bg-[#EDE9FE] selection:text-[#4C1D95]">
        <Navbar />
        <main>
          <Hero />
          <ProductIntroduction />
          <Features />
          <EditorShowcase />
          <HowItWorks />
          <LPDFFormat />
          <Pricing />
          <FAQ />
          <CtaBanner />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  )
}
