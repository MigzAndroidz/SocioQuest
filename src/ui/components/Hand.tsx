'use client'

import React from 'react'
import { Layers } from 'lucide-react'
import type { HistoricalCard } from '../../engine'
import { CategoryIcon } from './CategoryIcon'

interface HandProps {
  cards: readonly HistoricalCard[]
  selectedCardId: string | null
  disabled?: boolean
  onSelectCard: (cardId: string) => void
}

/**
 * Reusable Player Hand selector for Vs AI and Multiplayer 4-card Hand Races.
 */
export const Hand: React.FC<HandProps> = ({
  cards,
  selectedCardId,
  disabled = false,
  onSelectCard,
}) => {
  if (cards.length === 0) return null

  return (
    <div className="mx-auto mb-2.5 w-full max-w-2xl select-none sq-no-callout">
      <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-semibold text-[var(--sq-ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" aria-hidden="true" />
          <span>Your Hand ({cards.length} {cards.length === 1 ? 'card' : 'cards'} left)</span>
        </span>
        <span>Tap a card below to stage it</span>
      </div>

      <div
        className="flex min-w-0 flex-wrap gap-2"
        role="listbox"
        aria-label="Cards in your hand"
      >
        {cards.map((card, idx) => {
          const isSelected = card.id === selectedCardId
          return (
            <button
              key={card.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              disabled={disabled}
              onClick={() => onSelectCard(card.id)}
              className={`min-h-[44px] min-w-0 flex-[1_1_9.5rem] cursor-pointer rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] select-none sq-no-callout ${
                disabled ? 'opacity-55 cursor-default' : ''
              } ${
                isSelected
                  ? 'border-[var(--sq-accent-gold)] bg-[var(--sq-bg-surface)] ring-2 ring-[var(--sq-accent-gold)]/45 shadow-sm'
                  : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)]/70 hover:border-[var(--sq-accent-gold)]/70 hover:bg-[var(--sq-bg-surface)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                  <CategoryIcon category={card.category} className="h-3 w-3 shrink-0" />
                  Card {idx + 1}
                </span>
                {isSelected && (
                  <span className="rounded-full bg-[var(--sq-accent-gold)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--sq-accent-gold-ink)]">
                    Active
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-semibold leading-snug text-[var(--sq-ink-primary)] line-clamp-2">
                {card.title}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
