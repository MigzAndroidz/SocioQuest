'use client'

import React from 'react'
import { CHAPTERS, type ChapterId } from '../../data/cards.schema'
import { getDateSortKey, NATIVE_CARDS, type TimelineEntry } from '../../engine'
import { formatShortDate } from '../../state/soloPersistence'

interface EraRulerProps {
  timeline: readonly TimelineEntry[]
  chapter: ChapterId | null
  uiMode: 'daily' | 'chapter'
}

export const EraRuler: React.FC<EraRulerProps> = ({
  timeline,
  chapter,
  uiMode,
}) => {
  const pool =
    uiMode === 'chapter' && chapter !== null
      ? NATIVE_CARDS.filter((c) => c.chapter === chapter)
      : NATIVE_CARDS

  const sortedPool = [...pool].sort(
    (a, b) => getDateSortKey(a) - getDateSortKey(b)
  )
  const minKey = sortedPool[0] ? getDateSortKey(sortedPool[0]) : 18690623
  const maxKey = sortedPool[sortedPool.length - 1]
    ? getDateSortKey(sortedPool[sortedPool.length - 1])
    : 19010323

  const chapterMeta =
    uiMode === 'chapter' && chapter !== null
      ? CHAPTERS.find((c) => c.chapter === chapter)
      : null

  const startLabel = chapterMeta
    ? chapterMeta.eraSpan.split('–')[0]
    : String(Math.floor(minKey / 10000))
  const endLabel = chapterMeta
    ? chapterMeta.eraSpan.split('–')[1] ?? '1901'
    : String(Math.floor(maxKey / 10000))

  const span = Math.max(1, maxKey - minKey)

  return (
    <div
      className="mx-auto mt-1 flex w-full min-w-0 max-w-xl items-center gap-2.5 sq-page-x text-[10.5px] font-semibold tabular-nums text-[var(--sq-ink-muted)]"
      aria-label="Era timeline scale"
    >
      <span className="shrink-0">{startLabel}</span>
      <div className="relative h-2 flex-1 rounded-full bg-[var(--sq-border-subtle)]/70">
        {timeline.map((entry) => {
          const key = getDateSortKey(entry.card)
          const ratio = Math.min(1, Math.max(0, (key - minKey) / span))
          const pct = Number((4 + ratio * 92).toFixed(2))
          const dotColor = entry.isSeed
            ? 'bg-[var(--sq-accent-gold)] ring-[var(--sq-bg-canvas)]'
            : entry.wasCorrect
              ? 'bg-[var(--sq-accent-emerald)] ring-[var(--sq-bg-canvas)]'
              : 'bg-[var(--sq-accent-crimson)] ring-[var(--sq-bg-canvas)]'

          return (
            <span
              key={entry.card.id}
              title={`${formatShortDate(entry.card.displayDate)} — ${entry.card.title}`}
              style={{ left: `${pct}%` }}
              className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 transition-all ${dotColor}`}
            />
          )
        })}
      </div>
      <span className="shrink-0">{endLabel}</span>
    </div>
  )
}
