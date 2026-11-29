'use client'

import dynamic from 'next/dynamic'

const MultiplayerBoard = dynamic(
  () =>
    import('../../ui/screens/MultiplayerBoard').then(
      (mod) => mod.MultiplayerBoard
    ),
  {
    loading: () => (
      <div className="sq-parchment-canvas flex min-h-dvh items-center justify-center text-xs font-semibold text-[var(--sq-ink-muted)]">
        Loading Multiplayer Race Lobby…
      </div>
    ),
  }
)

export default function MultiplayerPage() {
  return <MultiplayerBoard />
}
