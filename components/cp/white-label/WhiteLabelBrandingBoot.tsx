'use client'

import { useEffect } from 'react'
import { URLS } from '@/lib/const'
import type { CpPublicBranding } from '@/lib/types/cp'

export function WhiteLabelBrandingBoot() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    const host = window.location.hostname.toLowerCase()
    if (
      !host ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.isce.app') ||
      host === 'isce.app'
    ) {
      return
    }

    const endpoint = `${URLS.white_label.public_branding}?host=${encodeURIComponent(
      host,
    )}`

    fetch(endpoint, { method: 'GET', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CpPublicBranding | null) => {
        if (!data || data.isEnabled === false) return
        if (data.primaryColor) {
          document.documentElement.style.setProperty(
            '--cp-primary',
            data.primaryColor,
          )
        }
        if (data.brandName) {
          document.title = data.brandName
        }
      })
      .catch(() => {
        // Silently fall back to default Connect Plus branding
      })
  }, [])

  return null
}
