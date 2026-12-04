'use client'

import { useEffect, type RefObject } from 'react'

/**
 * On a phone, pin the hand tray only when the board is taller than the
 * screen. The timeline is scrolled into the play field so it stays next
 * to the tray. Boards that already fit are left packed, with no gap.
 */
export function usePinOverflowPlayfield(
  shellRef: RefObject<HTMLElement | null>,
  enabled = true
): void {
  useEffect(() => {
    const shell = shellRef.current
    if (!enabled || !shell) return

    let frame = 0
    let locked = false

    const contentHeight = () => {
      const header = shell.querySelector('header')
      const field = shell.querySelector('.sq-play-field')
      const tray = shell.querySelector('.sq-play-tray')
      return (
        (header?.getBoundingClientRect().height ?? 0) +
        (field?.scrollHeight ?? 0) +
        (tray?.getBoundingClientRect().height ?? 0)
      )
    }

    const revealTimeline = () => {
      const field = shell.querySelector('.sq-play-field')
      const card = field?.querySelector('[data-result]')
      if (!(field instanceof HTMLElement) || !(card instanceof HTMLElement)) return
      const delta =
        card.getBoundingClientRect().top - field.getBoundingClientRect().top - 12
      if (Math.abs(delta) > 4) field.scrollTop += delta
    }

    const apply = () => {
      if (locked) return
      locked = true
      const phone = window.matchMedia('(max-width: 639px)').matches
      shell.classList.remove('sq-play-pin')
      if (phone && contentHeight() > shell.clientHeight + 4) {
        shell.classList.add('sq-play-pin')
        requestAnimationFrame(revealTimeline)
      }
      locked = false
    }

    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(apply)
    }

    schedule()
    const observer = new ResizeObserver(schedule)
    observer.observe(shell)
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [enabled, shellRef])
}
