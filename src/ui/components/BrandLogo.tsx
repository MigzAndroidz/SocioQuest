'use client'

import React from 'react'

export const SOCIOQUEST_LOGO_SRC = '/assets/branding/socioquest-logo-master.jpg'
export const SOCIOQUEST_MARK_SRC = '/icons/icon-192.png'

interface WideLogoProps {
  alt?: string
  className?: string
}

export const WideLogo: React.FC<WideLogoProps> = ({
  alt = '',
  className = '',
}) => (
  <img
    src={SOCIOQUEST_LOGO_SRC}
    alt={alt}
    width={1536}
    height={1024}
    draggable={false}
    className={`h-auto w-auto max-w-full object-contain ${className}`}
  />
)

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
    <span className="inline-flex min-w-0 items-center gap-1.5 select-none sm:gap-2">
      <img
        src={SOCIOQUEST_MARK_SRC}
        alt=""
        width={192}
        height={192}
        draggable={false}
        className="h-8 w-8 shrink-0 rounded-md"
      />
      <span className="flex min-w-0 flex-col text-left leading-none">
        <span className="font-archival-serif text-xs font-extrabold tracking-[0.02em] whitespace-nowrap text-[var(--sq-ink-primary)] sm:text-lg sm:tracking-[0.06em]">
          SOCIO<span className="text-[var(--sq-accent-crimson)]">QUEST</span>
        </span>
        <span className="mt-0.5 hidden text-[9.5px] font-semibold tracking-[0.14em] uppercase text-[var(--sq-ink-muted)] sm:block">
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
        className={`inline-flex h-11 min-h-[44px] cursor-pointer items-center rounded-lg px-1 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${className}`}
      >
        {inner}
      </button>
    )
  }

  return <div className={`inline-flex items-center ${className}`}>{inner}</div>
}

interface HeroBrandLogoProps {
  className?: string
}

export const HeroBrandLogo: React.FC<HeroBrandLogoProps> = ({
  className = '',
}) => (
  <div
    className={`sq-hero-lockup flex w-full flex-col items-center justify-center text-center select-none ${className}`}
  >
    <h1 className="w-full max-w-[300px]">
      <WideLogo
        alt="SocioQuest"
        className="mx-auto max-h-[112px] max-w-[200px] sm:max-h-[156px] sm:max-w-[280px]"
      />
    </h1>
    <div className="mt-2 flex items-center gap-2.5">
      <span className="h-px w-6 bg-[#D4A84F]/70" aria-hidden="true" />
      <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[var(--sq-ink-muted)] sm:text-xs">
        PHILIPPINE HISTORY TIMELINE DUEL
      </p>
      <span className="h-px w-6 bg-[#D4A84F]/70" aria-hidden="true" />
    </div>
  </div>
)
