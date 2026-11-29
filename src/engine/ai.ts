import { randomInt } from './rng'
import { getValidSlotIndices } from './rules'
import type {
  AiSkill,
  GameState,
  HistoricalCard,
  MoveAction,
  TimelineEntry,
} from './types'

export interface AiSkillProfile {
  skill: AiSkill
  accuracy: number
  maxSlotJitter: number
}

export const AI_SKILL_PROFILES: Record<AiSkill, AiSkillProfile> = {
  easy: { skill: 'easy', accuracy: 0.42, maxSlotJitter: 4 },
  medium: { skill: 'medium', accuracy: 0.72, maxSlotJitter: 2 },
  hard: { skill: 'hard', accuracy: 0.93, maxSlotJitter: 1 },
}

/**
 * Chooses a timeline slot for an AI player according to skill level.
 * Uses only pure timeline & card state and an injected PRNG.
 */
export function chooseSlot(
  timeline: readonly TimelineEntry[],
  card: HistoricalCard,
  skill: AiSkill,
  rng: () => number
): number {
  if (timeline.length === 0) return 0

  const profile = AI_SKILL_PROFILES[skill]
  const validSlots = getValidSlotIndices(timeline, card)
  const validSet = new Set(validSlots)

  const wrongSlots: number[] = []
  for (let i = 0; i <= timeline.length; i += 1) {
    if (!validSet.has(i)) {
      wrongSlots.push(i)
    }
  }

  if (wrongSlots.length === 0 || rng() < profile.accuracy) {
    return validSlots[randomInt(rng, 0, validSlots.length)]
  }

  const anchorValid = validSlots[0]
  const nearbyWrong = wrongSlots.filter(
    (slot) => Math.abs(slot - anchorValid) <= profile.maxSlotJitter
  )
  const candidatePool = nearbyWrong.length > 0 ? nearbyWrong : wrongSlots
  return candidatePool[randomInt(rng, 0, candidatePool.length)]
}

export function chooseAiCard(
  hand: readonly HistoricalCard[],
  rng: () => number
): HistoricalCard {
  if (hand.length === 0) {
    throw new Error('AI cannot choose a card from an empty hand.')
  }
  return hand[randomInt(rng, 0, hand.length)]
}

export function chooseAiMove(
  state: GameState,
  rng: () => number,
  nowMs?: number
): MoveAction {
  const player = state.players[state.currentTurnIndex]
  if (!player || player.kind !== 'ai') {
    throw new Error('Current turn does not belong to an AI player.')
  }

  const card = chooseAiCard(player.hand, rng)
  const skill: AiSkill = player.aiSkill ?? 'medium'
  const slotIndex = chooseSlot(state.timeline, card, skill, rng)

  return {
    type: 'PLACE_CARD',
    playerId: player.id,
    cardId: card.id,
    slotIndex,
    nowMs,
  }
}
