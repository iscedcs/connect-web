import type { Metadata } from 'next'
import { CreditCard } from 'lucide-react'

const CARD_TITLE = 'LYNCON card'
const CARD_MESSAGE =
  "We can't check this card here yet. Don't use this page as proof of identity or that a card is real."

export const metadata: Metadata = {
  title: CARD_TITLE,
  description: CARD_MESSAGE,
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: CARD_TITLE,
    description: CARD_MESSAGE,
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: CARD_TITLE,
    description: CARD_MESSAGE,
  },
}

export default function PublicCardPage() {
  return (
    <main className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center px-4 py-8 sm:p-6">
      <section
        aria-labelledby="lyncon-card-heading"
        className="w-full max-w-sm bg-[#141414] border border-[#262626] rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-xl"
      >
        <div
          aria-hidden="true"
          className="w-14 h-14 rounded-full bg-white/5 border border-white/10 text-[#A3A3A3] flex items-center justify-center mx-auto"
        >
          <CreditCard size={26} />
        </div>

        <div className="space-y-2">
          <h1
            id="lyncon-card-heading"
            className="text-xl font-semibold tracking-tight text-white"
          >
            {CARD_TITLE}
          </h1>
          <p className="text-sm leading-relaxed text-[#B3B3B3]">
            {CARD_MESSAGE}
          </p>
        </div>
      </section>
    </main>
  )
}
