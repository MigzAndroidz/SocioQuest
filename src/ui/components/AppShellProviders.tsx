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

    let reloading = false
    const onControllerChange = () => {
      if (reloading) return
      reloading = true
      window.location.reload()
    }
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)

    const registerSw = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline SW registration failed silently
      })
    }

    if (document.readyState === 'complete') {
      registerSw()
    } else {
      window.addEventListener('load', registerSw, { once: true })
    }

    return () => {
      window.removeEventListener('load', registerSw)
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <WelcomeGate>{children}</WelcomeGate>
    </MotionConfig>
  )
}
