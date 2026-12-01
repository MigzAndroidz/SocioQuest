import type {
  CardDifficulty,
  ChapterId,
  HistoricalCard,
} from '../data/cards.schema'

export type {
  CardCategory,
  CardDifficulty,
  ChapterId,
  HistoricalCard,
} from '../data/cards.schema'

export type EngineMode =
  | 'solo-daily'
  | 'solo-chapter'
  | 'versus-ai'
  | 'multiplayer'

export type AiSkill = 'easy' | 'medium' | 'hard'

export type GameStatus = 'playing' | 'won' | 'lost' | 'finished'

export interface TimelineEntry {
  card: HistoricalCard
  isSeed: boolean
  placedByPlayerId: string
  wasCorrect: boolean
  placedOrder: number
}

export interface PlayerState {
  id: string
  name: string
  sectionCode?: string
  kind: 'human' | 'ai'
  aiSkill?: AiSkill
  isHost: boolean
  hand: HistoricalCard[]
  score: number
  points?: number
  streak: number
  bestStreak: number
  mistakes: number
  totalTimeMs: number
  connected: boolean
  disconnectedAt: number | null
  forfeited: boolean
}

export type MultiplayerRoundPhase = 'picking' | 'unsealing' | 'reveal'

export interface DuelSubmission {
  slotIndex: number | null
  hasLockedIn: boolean
  responseTimeMs: number
  isCorrect: boolean
  pointsEarned: number
  gotSpeedBonus: boolean
  timedOut?: boolean
  /** SHA-256 of round:player:slot:nonce. Safe to broadcast; the slot is not. */
  commitHash?: string
}

export interface DuelRoundSummary {
  roundNumber: number
  card: HistoricalCard
  trueSlotIndex: number
  fastestCorrectPlayerId: string | null
  submissions: Record<string, DuelSubmission>
  /** Archival parchment banner: both correct, one player only, or both missed. */
  verdictBanner: string
  revealedAt: number
}

export interface TimeoutNotice {
  playerId: string
  playerName: string
  drewPenalty: boolean
  turnNumber: number
}

export interface MoveOutcome {
  moveNumber: number
  playerId: string
  playerName: string
  card: HistoricalCard
  chosenSlotIndex: number
  insertedSlotIndex: number
  isCorrect: boolean
  penaltyCardDrawn: HistoricalCard | null
  livesAfterMove: number | null
  responseTimeMs: number
  timedOut?: boolean
}

export interface GameState {
  id: string
  mode: EngineMode
  seed: string
  dateKey: string | null
  chapter: ChapterId | null
  status: GameStatus
  timeline: TimelineEntry[]
  drawPile: HistoricalCard[]
  activeCard: HistoricalCard | null
  players: PlayerState[]
  currentTurnIndex: number
  lives: number | null
  maxLives: number | null
  totalMysteryCards: number
  guessHistory: boolean[]
  moveLog: MoveOutcome[]
  lastOutcome: MoveOutcome | null
  winnerId: string | null
  turnNumber: number
  turnDurationMs: number | null
  turnExpiresAt: number | null
  roundPhase?: MultiplayerRoundPhase
  roundNumber?: number
  totalRounds?: number
  roundStartedAt?: number
  /** Host waits until this instant after the last lock before asking for opens. */
  unsealNotBefore?: number | null
  revealExpiresAt?: number | null
  submissions?: Record<string, DuelSubmission>
  lastRoundSummary?: DuelRoundSummary | null
  lastTimeout?: TimeoutNotice | null
  /** Same-card duel hides picks. Paunahan is the turn-based 4-card hand race. */
  multiplayerVariant?: 'same-card' | 'paunahan'
  createdAt: number
  updatedAt: number
}

export interface MultiplayerPlayerSeed {
  id?: string
  name: string
  sectionCode?: string
  isHost?: boolean
}

export interface CreateGameOptions {
  mode: EngineMode
  dateKey?: string
  chapter?: ChapterId | null
  difficultyFilter?: CardDifficulty | null
  playerName?: string
  aiSkill?: AiSkill
  players?: MultiplayerPlayerSeed[]
  multiplayerVariant?: 'same-card' | 'paunahan'
  seed?: string
  nowMs?: number
  cards?: readonly HistoricalCard[]
}

export interface MoveAction {
  type: 'PLACE_CARD'
  playerId: string
  cardId: string
  slotIndex: number
  nowMs?: number
  responseTimeMs?: number
}

export interface PlacementResolution {
  card: HistoricalCard
  chosenSlotIndex: number
  insertedSlotIndex: number
  isCorrect: boolean
  nextTimeline: TimelineEntry[]
  nowMs: number
  responseTimeMs: number
}
