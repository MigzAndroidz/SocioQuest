'use client'

import React from 'react'

interface BrandLogoProps {
  onClick?: () => void
  subtitle?: string
  className?: string
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  onClick,
  subtitle = '1869–1901 Timeline',
  className = '',
}) => {
  const inner = (
    <span className="inline-flex items-center gap-2 select-none">
      <img
        src="/assets/branding/archival-seal.svg"
        alt=""
        className="h-8 w-8 shrink-0"
        draggable={false}
      />
      <span className="flex flex-col text-left leading-none">
        <span className="font-archival-serif text-base sm:text-xl font-bold tracking-tight text-[var(--sq-ink-primary)]">
          Socio<span className="text-[var(--sq-accent-crimson)]">Quest</span>
        </span>
        <span className="hidden sm:block text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--sq-ink-muted)] mt-0.5">
          {subtitle}
        </span>
      </span>
    </span>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`min-h-[44px] inline-flex items-center cursor-pointer rounded-lg px-1 py-0.5 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${className}`}
      >
        {inner}
      </button>
    )
  }

  return <div className={`inline-flex items-center ${className}`}>{inner}</div>
}
