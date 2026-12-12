import type { CpFunnelBlock, CpFunnelBlockType } from '@/lib/types/cp'

export const FUNNEL_BLOCK_TYPES: Array<{
  type: CpFunnelBlockType
  label: string
  description: string
}> = [
  { type: 'HERO', label: 'Hero Banner', description: 'Main headline, subheadline & primary button' },
  { type: 'FEATURES', label: 'Features Grid', description: '3-column highlights list' },
  { type: 'TEXT', label: 'Rich Text Section', description: 'Section heading + narrative body copy' },
  { type: 'CTA', label: 'Call To Action', description: 'Focused banner with action button' },
  { type: 'TESTIMONIAL', label: 'Testimonial Quote', description: 'Customer quote with attribution' },
  { type: 'IMAGE', label: 'Image Block', description: 'Responsive image with optional caption' },
  { type: 'BOOKING_CTA', label: 'Booking CTA', description: 'Direct appointment scheduling prompt' },
]

export function createDefaultBlock(type: CpFunnelBlockType): CpFunnelBlock {
  const id = `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  switch (type) {
    case 'HERO':
      return {
        id,
        type,
        props: {
          eyebrow: 'WELCOME',
          headline: 'Grow Your Business Faster',
          subheadline:
            'Book a personalized consultation or claim our starter offer in under two minutes.',
          buttonText: 'Get Started',
          buttonUrl: '#book',
        },
      }
    case 'FEATURES':
      return {
        id,
        type,
        props: {
          heading: 'Why Clients Choose Us',
          items: [
            'Fast turnaround & dedicated concierge',
            'Transparent pricing with zero hidden fees',
            'Verified quality backed by 5-star reviews',
          ],
        },
      }
    case 'TEXT':
      return {
        id,
        type,
        props: {
          heading: 'About This Offer',
          body: 'Share detailed information about your services, turnaround timeline, and what is included.',
        },
      }
    case 'CTA':
      return {
        id,
        type,
        props: {
          headline: 'Ready to Take the Next Step?',
          subheadline: 'Reserve your slot before this month closes.',
          buttonText: 'Book Now',
          buttonUrl: '#book',
        },
      }
    case 'TESTIMONIAL':
      return {
        id,
        type,
        props: {
          quote:
            'Working with this team completely transformed our booking pipeline and client onboarding.',
          author: 'Adunni Adebayo',
          role: 'Founder, Studio Aura',
        },
      }
    case 'IMAGE':
      return {
        id,
        type,
        props: {
          imageUrl: '',
          caption: 'Our workspace showcase',
        },
      }
    case 'BOOKING_CTA':
    default:
      return {
        id,
        type: 'BOOKING_CTA',
        props: {
          headline: 'Schedule Your Consultation',
          subheadline: 'Pick a convenient date and time directly on our calendar.',
          buttonText: 'View Available Times',
          buttonUrl: '/public/book',
        },
      }
  }
}

export function extractArray<T>(payload: unknown, keys: string[] = ['data']): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    for (const k of keys) {
      if (Array.isArray(record[k])) return record[k] as T[]
    }
  }
  return []
}
