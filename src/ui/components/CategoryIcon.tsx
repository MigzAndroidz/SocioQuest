'use client'

import React from 'react'
import type { CardCategory } from '../../engine'

interface CategoryIconProps {
  category: CardCategory
  className?: string
}

/**
 * Distinct miniature inline SVG emblems paired with the 4 historical categories.
 */
export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  className = 'h-3 w-3 shrink-0',
}) => {
  switch (category) {
    case 'Colonial Policy':
      // Archival Decree Scroll / Wax Seal emblem
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`${className} text-[var(--sq-ink-primary)]`}
        >
          <path
            d="M4 2.5h7.5a2 2 0 0 1 2 2v7.5a1.5 1.5 0 0 1-1.5 1.5H4.5a2 2 0 0 1-2-2V4a1.5 1.5 0 0 1 1.5-1.5Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M5.5 6h5M5.5 8.5h3.5"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="10.8" cy="11" r="1.4" fill="currentColor" />
        </svg>
      )

    case 'Uprising & Conflict':
      // Crossed Bolos / Revolt spark emblem
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`${className} text-[var(--sq-accent-crimson)]`}
        >
          <path
            d="M3 13L12.5 3.5M10.5 3l2.5.5-.5 2.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13 13L3.5 3.5M5.5 3L3 3.5 3.5 6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'Propaganda & Literature':
      // Ink Quill / Nib emblem
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`${className} text-[var(--sq-accent-gold)]`}
        >
          <path
            d="M13.2 2.8C9.8 2.8 6.4 5.2 4.8 9.2L3.2 13l3.8-1.6c4-1.6 6.2-5 6.2-8.6Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M3.2 13l4.2-4.2"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      )

    case 'Katipunan & Republic':
      // Katipunan Triangle & 8-ray Sun emblem
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`${className} text-[var(--sq-accent-emerald)]`}
        >
          <path
            d="M8 2.4L13.6 12.6H2.4L8 2.4Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="9.2" r="1.7" fill="currentColor" />
        </svg>
      )
  }
}
