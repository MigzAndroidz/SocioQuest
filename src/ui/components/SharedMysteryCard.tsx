'use client'

import React from 'react'
import type { HistoricalCard } from '../../engine'
import { DraggableMysteryCard } from './Card'

interface SharedMysteryCardProps {
  card: HistoricalCard
  disabled?: boolean
  keyboardActive?: boolean
  onToggleKeyboardPicker?: () => void
}

/**
 * The one mystery card every duelist sees. Same compact card as solo play:
 * drag the grip onto a slot, or place it from the keyboard.
 */
export const SharedMysteryCard: React.FC<SharedMysteryCardProps> = (props) => (
  <DraggableMysteryCard {...props} />
)
