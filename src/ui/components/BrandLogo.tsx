'use client'

import React from 'react'

interface HeritageSunEmblemProps {
  className?: string
}

/**
 * Bespoke Philippine historical emblem: an 8-rayed heritage sun framing
 * a vintage card-crest medallion in antique gold (#D4A84F).
 */
export const HeritageSunEmblem: React.FC<HeritageSunEmblemProps> = ({
  className = 'h-8 w-8 shrink-0',
}) => (
  <svg
    viewBox="0 0 96 96"
    fill="none"
    aria-hidden="true"
    data-emblem="philippine-heritage-sun"
    className={className}
  >
    <circle
      cx="48"
      cy="48"
      r="44"
      stroke="#D4A84F"
      strokeWidth="1.5"
      strokeDasharray="2.5 3.5"
      strokeOpacity="0.75"
    />
    {/* 8 primary heritage sun rays */}
    <g fill="#D4A84F">
      <polygon points="48,4 52,22 48,26 44,22" />
      <polygon points="48,92 52,74 48,70 44,74" />
      <polygon points="4,48 22,44 26,48 22,52" />
      <polygon points="92,48 74,44 70,48 74,52" />
      <polygon points="16.9,16.9 32.4,26.8 33.8,33.8 26.8,32.4" />
      <polygon points="79.1,79.1 63.6,69.2 62.2,62.2 69.2,63.6" />
      <polygon points="79.1,16.9 69.2,32.4 62.2,33.8 63.6,26.8" />
      <polygon points="16.9,79.1 26.8,63.6 33.8,62.2 32.4,69.2" />
    </g>
    {/* Flanking minor rays */}
    <g fill="#D4A84F" fillOpacity="0.55">
      <polygon points="41.5,11 44.5,24 41.5,26 39,23" />
      <polygon points="54.5,11 57,23 54.5,26 51.5,24" />
      <polygon points="41.5,85 39,73 41.5,70 44.5,72" />
      <polygon points="54.5,85 51.5,72 54.5,70 57,73" />
      <polygon points="11,41.5 23,39 26,41.5 24,44.5" />
      <polygon points="11,54.5 24,51.5 26,54.5 23,57" />
      <polygon points="85,41.5 72,44.5 70,41.5 73,39" />
      <polygon points="85,54.5 73,57 70,54.5 72,51.5" />
    </g>
    {/* Vintage card-crest medallion */}
    <circle
      cx="48"
      cy="48"
      r="24"
      fill="#1E293B"
      stroke="#D4A84F"
      strokeWidth="2.2"
    />
    <circle
      cx="48"
      cy="48"
      r="20.5"
      stroke="#D4A84F"
      strokeWidth="1"
      strokeOpacity="0.5"
    />
    <rect
      x="35.5"
      y="34.5"
      width="18"
      height="25"
      rx="2.5"
      transform="rotate(-10 44.5 47)"
      fill="#0F172A"
      stroke="#D4A84F"
      strokeWidth="1.3"
      strokeOpacity="0.7"
    />
    <rect
      x="40"
      y="33.5"
      width="19"
      height="27"
      rx="3"
      transform="rotate(6 49.5 47)"
      fill="#FAF6EE"
      stroke="#D4A84F"
      strokeWidth="1.8"
    />
    <line
      x1="44"
      y1="41"
      x2="55"
      y2="42.2"
      stroke="#1E293B"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <line
      x1="43.5"
      y1="45"
      x2="54.5"
      y2="46.2"
      stroke="#1E293B"
      strokeWidth="1.2"
      strokeOpacity="0.65"
      strokeLinecap="round"
    />
    <circle
      cx="49"
      cy="52.5"
      r="3.4"
      fill="#B91C1C"
      stroke="#D4A84F"
      strokeWidth="1.1"
    />
  </svg>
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
    <span className="inline-flex items-center gap-1.5 sm:gap-2 select-none">
      <HeritageSunEmblem className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
      <span className="flex flex-col text-left leading-none">
        <span className="font-archival-serif text-xs sm:text-lg font-extrabold tracking-[0.02em] sm:tracking-[0.06em] text-[var(--sq-ink-primary)]">
          SOCIO<span className="text-[var(--sq-accent-crimson)]">QUEST</span>
        </span>
        <span className="hidden sm:block text-[9.5px] font-semibold tracking-[0.14em] uppercase text-[var(--sq-ink-muted)] mt-0.5">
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

interface HeroBrandLogoProps {
  className?: string
}

export const HeroBrandLogo: React.FC<HeroBrandLogoProps> = ({
  className = '',
}) => (
  <div
    className={`flex flex-col items-center justify-center text-center select-none ${className}`}
  >
    <HeritageSunEmblem className="h-20 w-20 sm:h-24 sm:w-24 drop-shadow-[0_8px_20px_rgba(212,168,79,0.28)]" />
    <h1 className="font-archival-serif mt-3 text-3xl sm:text-4xl font-extrabold tracking-[0.12em] text-[var(--sq-ink-primary)]">
      SOCIO<span className="text-[var(--sq-accent-crimson)]">QUEST</span>
    </h1>
    <div className="mt-1.5 flex items-center gap-2.5">
      <span className="h-px w-6 bg-[#D4A84F]/70" aria-hidden="true" />
      <p className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[var(--sq-ink-muted)]">
        PHILIPPINE HISTORY TIMELINE DUEL
      </p>
      <span className="h-px w-6 bg-[#D4A84F]/70" aria-hidden="true" />
    </div>
  </div>
)
