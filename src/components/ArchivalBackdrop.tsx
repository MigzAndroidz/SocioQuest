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
        className="absolute -top-16 -right-16 w-64 sm:w-80 opacity-[0.04]"
      />
      <img
        src="/assets/branding/archipelago-watermark.svg"
        alt=""
        className="hidden md:block absolute -bottom-14 left-4 w-56 opacity-[0.035]"
      />
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#1E293B] via-[#C59B27] to-[#B91C1C]" />
    </div>
  )
}
