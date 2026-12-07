'use client'

import React, { useEffect } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

interface ModalProps {
  open: boolean
  labelledBy: string
  maxWidthClass?: string
  panelClassName?: string
  onClose: () => void
  children: React.ReactNode
}

export const Modal: React.FC<ModalProps> = ({
  open,
  labelledBy,
  maxWidthClass = 'max-w-lg',
  panelClassName = '',
  onClose,
  children,
}) => {
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.16 }}
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#0F172A]/55 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <div className="flex min-h-full items-end justify-center px-[var(--sq-safe-x)] pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:items-center sm:px-4">
          <motion.div
            initial={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: 8 }
            }
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className={`my-auto w-full ${maxWidthClass} max-h-[min(92dvh,880px)] overflow-y-auto rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-primary)] shadow-2xl ${panelClassName}`}
          >
            {children}
          </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
