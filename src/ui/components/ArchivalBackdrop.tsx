'use client'

import React from 'react'

export const ArchivalBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0"
    >
      <img
        src="/assets/branding/compass-watermark.svg"
        alt=""
        className="sq-watermark absolute -top-16 -right-16 w-64 sm:w-80 opacity-[0.04]"
      />
      <img
        src="/assets/branding/archipelago-watermark.svg"
        alt=""
        className="sq-watermark hidden md:block absolute -bottom-14 left-4 w-56 opacity-[0.035]"
      />
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[var(--sq-ink-primary)] via-[var(--sq-accent-gold)] to-[var(--sq-accent-crimson)]" />
    </div>
  )
}
