import { CircuitBackdrop } from '@/components/layout/CircuitBackdrop'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { Features } from '@/components/sections/Features'
import { Hero } from '@/components/sections/Hero'
import { Manifesto } from '@/components/sections/Manifesto'
import { Roles } from '@/components/sections/Roles'
import { Steps } from '@/components/sections/Steps'

export default function Home() {
  return (
    <div className="page flex min-h-screen flex-col overflow-x-hidden bg-white text-neutral-950">
      <div className="relative flex-1">
        <CircuitBackdrop />
        <div className="relative">
          <Navbar />
          <Hero />
        </div>
        <main className="relative">
          <Features />
          <Roles />
          <Steps />
          <Manifesto />
        </main>
      </div>
      <Footer />
    </div>
  )
}
