import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyMove,
  chooseAiMove,
  computePlayerAccuracy,
  createGame,
  createRng,
  getCanonicalSlotIndex,
  rankRacePlayers,
  sortLeaderboardEntries,
  type AiSkill,
} from '../engine'
import { useVersusAiStore } from '../state/versusAiStore'

interface SimulationSummary {
  games: number
  aiWins: number
  aiWinRate: number
  avgAiMistakes: number
  avgAiAccuracy: number
  avgMoves: number
}

function run200GameSimulation(aiSkill: AiSkill): SimulationSummary {
  const GAMES = 200
  const BASELINE_HUMAN_ACCURACY = 0.60

  let aiWins = 0
  let totalAiMistakes = 0
  let totalAiAttempts = 0
  let totalAiCorrect = 0
  let totalMoves = 0

  for (let g = 0; g < GAMES; g += 1) {
    let state = createGame({
      mode: 'versus-ai',
      aiSkill,
      seed: `sim200-${aiSkill}-${g}`,
      nowMs: 1000,
    })
    const humanRng = createRng(`sim200-human-${aiSkill}-${g}`)
    const aiRng = createRng(`sim200-ai-${aiSkill}-${g}`)

    let safety = 0
    while (state.status === 'playing' && safety < 80) {
      safety += 1
      const active = state.players[state.currentTurnIndex]
      const nowMs = 1000 + safety * 800

      if (active.kind === 'human') {
        const card = active.hand[0]
        const correctSlot = getCanonicalSlotIndex(state.timeline, card)
        const guessCorrect =
          state.timeline.length === 0 || humanRng() < BASELINE_HUMAN_ACCURACY
        const chosenSlot = guessCorrect
          ? correctSlot
          : correctSlot === 0
            ? state.timeline.length
            : 0

        state = applyMove(state, {
          type: 'PLACE_CARD',
          playerId: active.id,
          cardId: card.id,
          slotIndex: chosenSlot,
          nowMs,
          responseTimeMs: 750,
        })
      } else {
        state = applyMove(
          state,
          chooseAiMove(state, aiRng, nowMs)
        )
      }
    }

    expect(state.status).toBe('finished')
    expect(state.winnerId).toBeTruthy()
    const winner = state.players.find((p) => p.id === state.winnerId)!
    expect(winner.hand).toHaveLength(0)

    const aiPlayer = state.players[1]
    expect(aiPlayer.totalTimeMs).toBeGreaterThan(0)

    if (state.winnerId === aiPlayer.id) {
      aiWins += 1
    }
    totalAiMistakes += aiPlayer.mistakes
    totalAiCorrect += aiPlayer.score
    totalAiAttempts += aiPlayer.score + aiPlayer.mistakes
    totalMoves += state.moveLog.length
  }

  return {
    games: GAMES,
    aiWins,
    aiWinRate: aiWins / GAMES,
    avgAiMistakes: totalAiMistakes / GAMES,
    avgAiAccuracy: totalAiCorrect / Math.max(1, totalAiAttempts),
    avgMoves: totalMoves / GAMES,
  }
}

describe('Phase 3 — 200-game Vs AI difficulty simulation', () => {
  it('separates easy, medium, and hard AI across 200 full 4-card race games each', () => {
    const easy = run200GameSimulation('easy')
    const medium = run200GameSimulation('medium')
    const hard = run200GameSimulation('hard')

    expect(easy.games).toBe(200)
    expect(medium.games).toBe(200)
    expect(hard.games).toBe(200)

    // Strict win-rate progression vs 68%-accuracy baseline student
    expect(hard.aiWinRate).toBeGreaterThan(medium.aiWinRate)
    expect(medium.aiWinRate).toBeGreaterThan(easy.aiWinRate)
    expect(hard.aiWinRate).toBeGreaterThan(0.7)
    expect(easy.aiWinRate).toBeLessThan(0.3)

    // Strict mistake & accuracy separation
    expect(easy.avgAiMistakes).toBeGreaterThan(medium.avgAiMistakes)
    expect(medium.avgAiMistakes).toBeGreaterThan(hard.avgAiMistakes)
    expect(hard.avgAiAccuracy).toBeGreaterThan(medium.avgAiAccuracy)
    expect(medium.avgAiAccuracy).toBeGreaterThan(easy.avgAiAccuracy)
  })
})

describe('Phase 3 — totalTimeMs tie-breaker, leaderboard sort & versusAiStore', () => {
  beforeEach(() => {
    useVersusAiStore.getState().initMatch({ aiSkill: 'medium', chapterFilter: null })
  })

  it('tracks responseTimeMs into player totalTimeMs and sorts race/leaderboard ties properly', () => {
    const sorted = sortLeaderboardEntries([
      { id: 'slow', score: 4, accuracyPct: 100, totalTimeMs: 9500 },
      { id: 'fast', score: 4, accuracyPct: 100, totalTimeMs: 4200 },
      { id: 'lowAcc', score: 4, accuracyPct: 80, totalTimeMs: 2000 },
      { id: 'topScore', score: 5, accuracyPct: 83, totalTimeMs: 12000 },
    ])

    expect(sorted.map((r) => r.id)).toEqual(['topScore', 'fast', 'slow', 'lowAcc'])

    const g = createGame({ mode: 'versus-ai', seed: 'tie-test', nowMs: 1000 })
    const p1Fast = { ...g.players[0], hand: [], score: 4, mistakes: 0, totalTimeMs: 3200 }
    const p2Slow = { ...g.players[1], hand: [], score: 4, mistakes: 0, totalTimeMs: 6800 }
    const ranked = rankRacePlayers([p2Slow, p1Fast])
    expect(ranked[0].id).toBe(p1Fast.id)
    expect(computePlayerAccuracy(p1Fast)).toBe(100)
  })

  it('executes human and AI turns through versusAiStore with penalty draws and totalTimeMs', () => {
    const store = useVersusAiStore.getState()
    const initial = useVersusAiStore.getState().game
    expect(initial.players[0].hand).toHaveLength(4)
    expect(initial.players[1].hand).toHaveLength(4)

    // Deliberately make a wrong placement for human
    const activeCard = initial.players[0].hand[0]
    const seedCard = initial.timeline[0].card
    const wrongSlot = activeCard.sortKey < seedCard.sortKey ? 1 : 0

    store.selectCard(activeCard.id)
    store.placeSelectedCardAtSlot(wrongSlot)

    const afterHuman = useVersusAiStore.getState()
    expect(afterHuman.lastFeedback?.isCorrect).toBe(false)
    expect(afterHuman.lastFeedback?.drewPenalty).toBe(true)
    expect(afterHuman.game.players[0].hand).toHaveLength(4)
    expect(afterHuman.game.players[0].mistakes).toBe(1)

    // Execute AI turn directly and verify state advances back to human
    store.executeAiTurn()
    const afterAi = useVersusAiStore.getState()
    expect(afterAi.aiThinking).toBe(false)
    expect(afterAi.game.players[1].totalTimeMs).toBeGreaterThan(0)
    if (afterAi.game.status === 'playing') {
      expect(afterAi.game.currentTurnIndex).toBe(0)
    }
  })
})
