'use client'

import React, { useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { WelcomeGate } from './WelcomeGate'

export const AppShellProviders: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      process.env.NODE_ENV !== 'production'
    ) {
      return
    }

    const registerSw = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline SW registration failed silently
      })
    }

    if (document.readyState === 'complete') {
      registerSw()
    } else {
      window.addEventListener('load', registerSw, { once: true })
      return () => window.removeEventListener('load', registerSw)
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <WelcomeGate>{children}</WelcomeGate>
    </MotionConfig>
  )
}
