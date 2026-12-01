'use client'

import React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Heart } from 'lucide-react'

interface HeartsProps {
  lives: number
  maxLives?: number
}

export const Hearts: React.FC<HeartsProps> = ({ lives, maxLives = 3 }) => {
  const reducedMotion = useReducedMotion()

  return (
    <div
      className="inline-flex min-h-[44px] items-center gap-0.5 sm:gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2 sm:px-2.5 py-1 shadow-2xs"
      aria-label={`${lives} of ${maxLives} hearts remaining`}
      role="status"
    >
      {Array.from({ length: maxLives }).map((_, idx) => {
        const active = idx < lives
        return (
          <motion.span
            key={idx}
            animate={
              reducedMotion
                ? undefined
                : active
                  ? { scale: 1, opacity: 1 }
                  : { scale: 0.85, opacity: 0.38 }
            }
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
          >
            <Heart
              aria-hidden="true"
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                active
                  ? 'fill-[var(--sq-accent-crimson)] text-[var(--sq-accent-crimson)]'
                  : 'fill-transparent text-[var(--sq-ink-muted)] opacity-50'
              }`}
            />
          </motion.span>
        )
      })}
    </div>
  )
}
