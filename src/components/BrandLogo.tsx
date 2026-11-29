'use client'

import React from 'react'

interface BrandLogoProps {
  onClick?: () => void
  className?: string
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  onClick,
  className = '',
}) => {
  const inner = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/assets/branding/archival-seal.svg"
        alt=""
        className="h-8 w-8 shrink-0"
        draggable={false}
      />
      <span className="flex flex-col text-left leading-none">
        <span className="font-archival-serif text-lg sm:text-xl font-bold tracking-tight text-[#1E293B]">
          Socio<span className="text-[#B91C1C]">Quest</span>
        </span>
        <span className="hidden sm:block text-[10px] font-medium tracking-[0.14em] uppercase text-[#64748B] mt-0.5">
          1869–1899 Timeline
        </span>
      </span>
    </span>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`cursor-pointer rounded-lg px-1 py-0.5 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27] ${className}`}
      >
        {inner}
      </button>
    )
  }

  return <div className={className}>{inner}</div>
}
