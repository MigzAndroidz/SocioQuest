'use client'

import React from 'react'
import { motion, type PanInfo } from 'framer-motion'
import { Anchor, Check, HelpCircle, X } from 'lucide-react'
import type { EventCategory, TimelineEvent } from '../data/events'
import { formatShortDate, type PlacedCard } from '../utils/gameEngine'

const CATEGORY_DOT_CLASS: Record<EventCategory, string> = {
  'Colonial Policy': 'bg-[#1E293B]',
  'Uprising & Conflict': 'bg-[#B91C1C]',
  'Propaganda & Literature': 'bg-[#C59B27]',
  'Katipunan & Republic': 'bg-[#16A34A]',
}

interface PlacedTimelineCardProps {
  entry: PlacedCard
  isNewlyPlaced?: boolean
  isSelected?: boolean
  onSelect?: (event: TimelineEvent) => void
  cardRef?: (el: HTMLDivElement | null) => void
}

export const PlacedTimelineCard: React.FC<PlacedTimelineCardProps> = ({
  entry,
  isNewlyPlaced = false,
  isSelected = false,
  onSelect,
  cardRef,
}) => {
  const { event, isAnchor, wasCorrect } = entry
  const shortDate = formatShortDate(event.displayDate)

  const pillClasses = isAnchor
    ? 'bg-[#C59B27] text-[#1E293B] border-[#B2891C]'
    : wasCorrect
      ? 'bg-[#16A34A] text-white border-[#15803D]'
      : 'bg-[#B91C1C] text-white border-[#991B1B]'

  const cardSurfaceClasses = isAnchor
    ? 'border-[#C59B27]/70 bg-[#FFFDF8] shadow-[0_6px_22px_rgba(197,155,39,0.14)]'
    : wasCorrect
      ? isNewlyPlaced
        ? 'border-[#16A34A]/65 bg-[#FFFDF8] ring-2 ring-[#16A34A]/25 shadow-[0_10px_28px_rgba(22,163,74,0.18)]'
        : 'border-[#16A34A]/40 bg-[#FFFDF8] shadow-[0_4px_16px_rgba(30,41,59,0.06)]'
      : isNewlyPlaced
        ? 'border-[#B91C1C]/65 bg-[#FFFDF8] ring-2 ring-[#B91C1C]/20 shadow-[0_10px_28px_rgba(185,28,28,0.16)]'
        : 'border-[#B91C1C]/40 bg-[#FFFDF8] shadow-[0_4px_16px_rgba(30,41,59,0.06)]'

  return (
    <motion.div
      ref={cardRef}
      layout="position"
      initial={
        isNewlyPlaced
          ? { opacity: 0, y: 26, scale: 0.9 }
          : { opacity: 0, scale: 0.94 }
      }
      animate={
        isNewlyPlaced && !wasCorrect
          ? {
              opacity: 1,
              y: 0,
              scale: 1,
              x: [0, -9, 9, -6, 6, -3, 0],
            }
          : { opacity: 1, y: 0, scale: 1, x: 0 }
      }
      transition={{
        layout: { type: 'spring', stiffness: 360, damping: 30 },
        opacity: { duration: 0.22 },
        scale: { type: 'spring', stiffness: 380, damping: 26 },
        x: { duration: 0.45, ease: 'easeInOut' },
      }}
      className="relative shrink-0 pt-3.5"
    >
      {/* Floating +1 / -1 feedback pop */}
      {isNewlyPlaced && !isAnchor && (
        <motion.span
          initial={{ opacity: 0, y: 4, scale: 0.85 }}
          animate={{ opacity: [0, 1, 1, 0], y: [4, -10, -14, -20], scale: 1 }}
          transition={{ duration: 1.5, times: [0, 0.18, 0.72, 1] }}
          className={`pointer-events-none absolute -top-4 right-2 z-30 rounded-full px-2 py-0.5 text-[11px] font-bold shadow-sm ${
            wasCorrect
              ? 'bg-[#16A34A] text-white'
              : 'bg-[#B91C1C] text-white'
          }`}
        >
          {wasCorrect ? '+1' : '-1 ♥'}
        </motion.span>
      )}

      {/* Top-center Date Pill Badge */}
      <motion.div
        initial={isNewlyPlaced ? { rotateX: 85, opacity: 0 } : false}
        animate={{ rotateX: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={`absolute left-1/2 top-0.5 z-20 -translate-x-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-tight shadow-sm ${pillClasses}`}
      >
        {isAnchor ? (
          <Anchor className="h-3 w-3 shrink-0" aria-hidden="true" />
        ) : wasCorrect ? (
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
        ) : (
          <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        )}
        <span>{shortDate}</span>
      </motion.div>

      <button
        type="button"
        onClick={() => onSelect?.(event)}
        title="Click to read historical note"
        className={`group relative flex h-[134px] w-[172px] sm:w-[192px] cursor-pointer flex-col justify-between rounded-xl border p-3.5 pt-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27] ${cardSurfaceClasses} ${
          isSelected ? 'ring-2 ring-[#C59B27] border-[#C59B27]' : ''
        }`}
      >
        <h3 className="text-[13px] font-semibold leading-snug text-[#1E293B] line-clamp-3">
          {event.title}
        </h3>

        <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-[#E6DFCE] pt-2">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#64748B] truncate">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${CATEGORY_DOT_CLASS[event.category]}`}
            />
            <span className="truncate">{event.category}</span>
          </span>
          {isAnchor && (
            <span className="shrink-0 text-[9.5px] font-bold uppercase tracking-wider text-[#9A7412]">
              Anchor
            </span>
          )}
        </div>
      </button>
    </motion.div>
  )
}

interface MysteryCardProps {
  event: TimelineEvent
  disabled?: boolean
  onDragMove?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void
  onDragFinish?: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void
}

export const MysteryCard: React.FC<MysteryCardProps> = ({
  event,
  disabled = false,
  onDragMove,
  onDragFinish,
}) => {
  return (
    <motion.div
      key={event.id}
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      drag={!disabled}
      dragSnapToOrigin
      dragElastic={0.14}
      dragMomentum={false}
      whileDrag={{
        scale: 1.03,
        rotate: 0.8,
        zIndex: 50,
        boxShadow: '0 22px 44px rgba(30, 41, 59, 0.2)',
      }}
      onDrag={onDragMove}
      onDragEnd={onDragFinish}
      className={`relative mx-auto w-full max-w-[440px] pt-3.5 select-none ${
        disabled ? 'pointer-events-none opacity-60' : 'cursor-grab active:cursor-grabbing'
      }`}
      style={{ touchAction: 'none' }}
    >
      {/* Top-center ? Mystery Pill Badge */}
      <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-[#C59B27]/80 bg-[#1E293B] px-3.5 py-0.5 text-xs font-bold tracking-wider text-[#FAF6EE] shadow-sm">
        <HelpCircle className="h-3.5 w-3.5 text-[#C59B27]" aria-hidden="true" />
        <span>?</span>
      </div>

      <div className="rounded-2xl border border-[#DFD6C2] bg-[#FFFDF8] px-5 pb-4 pt-5 shadow-[0_12px_32px_rgba(30,41,59,0.08)]">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <span
              className={`h-2 w-2 rounded-full ${CATEGORY_DOT_CLASS[event.category]}`}
            />
            {event.category}
          </span>
          <span className="text-[11px] font-medium text-[#94A3B8]">
            Drag or click a timeline slot
          </span>
        </div>

        <h2 className="text-base sm:text-[17px] font-bold leading-snug text-[#1E293B]">
          {event.title}
        </h2>

        <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569]">
          {event.clue}
        </p>
      </div>
    </motion.div>
  )
}
