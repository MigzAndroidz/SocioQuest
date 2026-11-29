'use client'

import { create } from 'zustand'
import {
  applyTurnTimeout,
  computePlayerAccuracy,
  createGame,
  markPlayerDisconnected,
  processHostMoveIntent,
  pruneExpiredDisconnects,
  rankRacePlayers,
  reconnectPlayerByNickname,
  TURN_DURATION_MS,
  type ChapterId,
  type GameState,
  type HistoricalCard,
} from '../engine'
import {
  createTransport,
  type MoveIntent,
  type RoomParticipant,
  type Transport,
  type TransportStatus,
  type Unsubscribe,
} from '../transport'
import { useLeaderboardStore } from './leaderboardStore'
import { useResearchStore } from './researchStore'

interface MultiplayerStore {
  phase: 'lobby' | 'playing' | 'finished'
  transportKind: 'local' | 'supabase'
  connectionStatus: TransportStatus
  roomCode: string | null
  localPlayerId: string | null
  localNickname: string
  localSectionCode: string
  isHost: boolean
  chapterFilter: ChapterId | null
  participants: RoomParticipant[]
  game: GameState | null
  selectedCardId: string | null
  newlyPlacedCardId: string | null
  inspectedCard: HistoricalCard | null
  lastMoveRejection: string | null
  errorMessage: string | null
  turnSecondsLeft: number
  showResults: boolean
  showHowToPlay: boolean
  announcement: string

  setChapterFilter: (chapter: ChapterId | null) => void
  createRoom: (opts: {
    nickname: string
    sectionCode?: string
    chapterFilter?: ChapterId | null
    transportOverride?: Transport<GameState>
  }) => Promise<void>
  joinRoom: (opts: {
    roomCode: string
    nickname: string
    sectionCode?: string
    transportOverride?: Transport<GameState>
  }) => Promise<void>
  leaveRoom: () => Promise<void>
  startMatch: () => Promise<void>
  selectCard: (cardId: string) => void
  placeCardAtSlot: (slotIndex: number) => Promise<void>
  handleIncomingMoveIntent: (intent: MoveIntent, nowMs?: number) => Promise<boolean>
  handleIncomingState: (nextState: GameState) => void
  tickClock: (nowMs?: number) => Promise<void>
  inspectCard: (card: HistoricalCard | null) => void
  setShowResults: (open: boolean) => void
  setShowHowToPlay: (open: boolean) => void
  setAnnouncement: (message: string) => void
  clearError: () => void
}

let activeTransport: Transport<GameState> | null = null
let unsubFns: Unsubscribe[] = []
const recordedMatchIds = new Set<string>()
let lastLoggedMoveKey: string | null = null
let lastSessionGameId: string | null = null

function cleanupTransportSubscriptions(): void {
  for (const unsub of unsubFns) {
    unsub()
  }
  unsubFns = []
}

function logLocalMultiplayerOutcome(
  game: GameState,
  localPlayerId: string | null
): void {
  if (!localPlayerId || !game.lastOutcome) return
  if (game.lastOutcome.playerId !== localPlayerId) return

  const moveKey = `${game.id}:${game.lastOutcome.moveNumber}`
  if (moveKey === lastLoggedMoveKey) return
  lastLoggedMoveKey = moveKey

  useResearchStore.getState().recordMoveTelemetry({
    mode: 'multiplayer',
    chapter: game.chapter,
    cardId: game.lastOutcome.card.id,
    chosenSlot: game.lastOutcome.chosenSlotIndex,
    trueSlot: game.lastOutcome.insertedSlotIndex,
    isCorrect: game.lastOutcome.isCorrect,
    responseTimeMs: game.lastOutcome.responseTimeMs,
  })
}

function recordMultiplayerLeaderboard(
  game: GameState,
  localPlayerId: string | null
): void {
  if (game.status !== 'finished' || recordedMatchIds.has(game.id)) return
  recordedMatchIds.add(game.id)

  const ranked = rankRacePlayers(game.players)
  const top = ranked[0]
  if (!top) return

  const research = useResearchStore.getState()
  if (research.sessionMode === 'research') {
    research.incrementRoundsPlayed()
  }

  const leaderboard = useLeaderboardStore.getState()
  for (const player of ranked) {
    if (player.forfeited) continue
    const isLocal = player.id === localPlayerId
    const pCode =
      isLocal && research.sessionMode === 'research'
        ? (research.participantCode ?? undefined)
        : undefined
    const sCode =
      isLocal && research.sessionMode === 'research'
        ? (research.sectionCode ?? undefined)
        : player.sectionCode
    void leaderboard.recordEntry({
      id: `mp-${game.id}-${player.id}`,
      participantCode: pCode,
      sectionCode: sCode,
      nickname: player.name,
      mode: 'multiplayer',
      chapter: game.chapter,
      score: player.score,
      maxScore: Math.max(1, player.score + player.mistakes),
      accuracyPct: computePlayerAccuracy(player),
      totalTimeMs: player.totalTimeMs,
    })
  }
}

export const useMultiplayerStore = create<MultiplayerStore>((set, get) => ({
  phase: 'lobby',
  transportKind: 'local',
  connectionStatus: 'idle',
  roomCode: null,
  localPlayerId: null,
  localNickname: '',
  localSectionCode: '',
  isHost: false,
  chapterFilter: null,
  participants: [],
  game: null,
  selectedCardId: null,
  newlyPlacedCardId: null,
  inspectedCard: null,
  lastMoveRejection: null,
  errorMessage: null,
  turnSecondsLeft: Math.round(TURN_DURATION_MS / 1000),
  showResults: false,
  showHowToPlay: false,
  announcement: '',

  setChapterFilter: (chapterFilter) => set({ chapterFilter }),

  createRoom: async ({ nickname, sectionCode, chapterFilter, transportOverride }) => {
    await get().leaveRoom()
    const cleanName = nickname.trim()
    if (!cleanName) {
      set({ errorMessage: 'Please enter a nickname before creating a room.' })
      return
    }

    const transport = transportOverride ?? createTransport<GameState>()
    activeTransport = transport

    const unsubStatus = transport.onStatusChange((status) => {
      set({ connectionStatus: status })
    })
    const unsubPresence = transport.onPresenceChange((participants) => {
      set({ participants })
      const current = get()
      if (current.isHost && current.game && current.game.status === 'playing') {
        const now = Date.now()
        let nextGame = current.game
        const connectedIds = new Set(
          participants.filter((p) => p.connected).map((p) => p.playerId)
        )
        const connectedNicks = new Map(
          participants
            .filter((p) => p.connected)
            .map((p) => [p.nickname.trim().toLowerCase(), p])
        )

        for (const player of nextGame.players) {
          if (player.forfeited) continue
          const isOnline =
            connectedIds.has(player.id) ||
            connectedNicks.has(player.name.trim().toLowerCase())

          if (player.connected && !isOnline) {
            nextGame = markPlayerDisconnected(nextGame, player.id, now)
          } else if (!player.connected && isOnline) {
            try {
              nextGame = reconnectPlayerByNickname(nextGame, player.name, now).state
            } catch {
              // Grace period already expired
            }
          }
        }

        if (nextGame !== current.game) {
          set({ game: nextGame })
          void transport.broadcastState(nextGame)
        }
      }
    })
    const unsubIntent = transport.onMoveIntent((intent) => {
      void get().handleIncomingMoveIntent(intent, Date.now())
    })

    unsubFns = [unsubStatus, unsubPresence, unsubIntent]

    try {
      const result = await transport.createRoom({
        nickname: cleanName,
        sectionCode: sectionCode?.trim() || undefined,
        chapter: chapterFilter ?? undefined,
      })
      set({
        phase: 'lobby',
        transportKind: transport.kind,
        roomCode: result.roomCode,
        localPlayerId: result.playerId,
        localNickname: cleanName,
        localSectionCode: sectionCode?.trim() || '',
        isHost: true,
        chapterFilter: chapterFilter ?? get().chapterFilter,
        errorMessage: null,
        announcement: `Room ${result.roomCode} created. Waiting for players.`,
      })
    } catch (err) {
      set({
        errorMessage:
          err instanceof Error ? err.message : 'Unable to create multiplayer room.',
      })
    }
  },

  joinRoom: async ({ roomCode, nickname, sectionCode, transportOverride }) => {
    await get().leaveRoom()
    const cleanCode = roomCode.trim().toUpperCase()
    const cleanName = nickname.trim()
    if (cleanCode.length < 4) {
      set({ errorMessage: 'Enter a valid 5-character room code.' })
      return
    }
    if (!cleanName) {
      set({ errorMessage: 'Please enter a nickname before joining.' })
      return
    }

    const transport = transportOverride ?? createTransport<GameState>()
    activeTransport = transport

    const unsubStatus = transport.onStatusChange((status) => {
      set({ connectionStatus: status })
    })
    const unsubPresence = transport.onPresenceChange((participants) => {
      set({ participants })
    })
    const unsubState = transport.onStateUpdate((incomingState) => {
      get().handleIncomingState(incomingState)
    })

    unsubFns = [unsubStatus, unsubPresence, unsubState]

    try {
      const joined = await transport.joinRoom({
        roomCode: cleanCode,
        nickname: cleanName,
        sectionCode: sectionCode?.trim() || undefined,
      })
      set({
        phase: 'lobby',
        transportKind: transport.kind,
        roomCode: joined.roomCode,
        localPlayerId: joined.playerId,
        localNickname: cleanName,
        localSectionCode: sectionCode?.trim() || '',
        isHost: false,
        errorMessage: null,
        announcement: `Joined room ${joined.roomCode} as ${cleanName}.`,
      })
    } catch (err) {
      set({
        errorMessage:
          err instanceof Error ? err.message : 'Unable to join room.',
      })
    }
  },

  leaveRoom: async () => {
    cleanupTransportSubscriptions()
    if (activeTransport) {
      await activeTransport.leaveRoom()
      activeTransport = null
    }
    set({
      phase: 'lobby',
      connectionStatus: 'idle',
      roomCode: null,
      localPlayerId: null,
      isHost: false,
      participants: [],
      game: null,
      selectedCardId: null,
      newlyPlacedCardId: null,
      inspectedCard: null,
      lastMoveRejection: null,
      errorMessage: null,
      showResults: false,
    })
  },

  startMatch: async () => {
    const state = get()
    if (!state.isHost || !activeTransport) return

    const connected = state.participants.filter((p) => p.connected)
    if (connected.length < 2 || connected.length > 4) {
      set({
        errorMessage: 'Need 2 to 4 connected players in the lobby to start.',
      })
      return
    }

    const nowMs = Date.now()
    const fresh = createGame({
      mode: 'multiplayer',
      chapter: state.chapterFilter,
      players: connected.map((p) => ({
        id: p.playerId,
        name: p.nickname,
        sectionCode: p.sectionCode,
        isHost: p.isHost,
      })),
      seed: `mp-${state.roomCode ?? 'room'}-${nowMs}`,
      nowMs,
    })

    const localPlayer = fresh.players.find(
      (p) =>
        p.id === state.localPlayerId ||
        p.name.toLowerCase() === state.localNickname.toLowerCase()
    )

    lastSessionGameId = fresh.id
    lastLoggedMoveKey = null
    useResearchStore.getState().rotateGameSession()

    set({
      phase: 'playing',
      game: fresh,
      selectedCardId: localPlayer?.hand[0]?.id ?? null,
      newlyPlacedCardId: null,
      lastMoveRejection: null,
      errorMessage: null,
      showResults: false,
      turnSecondsLeft: Math.round(TURN_DURATION_MS / 1000),
      announcement: `Multiplayer race started! ${fresh.players[0].name} goes first.`,
    })

    await activeTransport.broadcastState(fresh)
  },

  selectCard: (cardId) => set({ selectedCardId: cardId }),

  placeCardAtSlot: async (slotIndex) => {
    const state = get()
    if (!state.game || state.game.status !== 'playing' || !activeTransport) {
      return
    }

    const me = state.game.players.find(
      (p) =>
        p.id === state.localPlayerId ||
        p.name.trim().toLowerCase() === state.localNickname.trim().toLowerCase()
    )
    if (!me) return

    const card =
      me.hand.find((c) => c.id === state.selectedCardId) ?? me.hand[0]
    if (!card) return

    const intent: MoveIntent = {
      playerId: me.id,
      cardId: card.id,
      slotIndex,
      clientTimestamp: Date.now(),
    }

    if (state.isHost) {
      await get().handleIncomingMoveIntent(intent, Date.now())
    } else {
      await activeTransport.sendMoveIntent(intent)
    }
  },

  handleIncomingMoveIntent: async (intent, nowMs = Date.now()) => {
    const state = get()
    if (!state.isHost || !state.game || !state.localPlayerId) {
      return false
    }

    const adjudication = processHostMoveIntent(
      state.game,
      state.localPlayerId,
      intent,
      nowMs
    )

    if (!adjudication.accepted) {
      set({ lastMoveRejection: adjudication.reason })
      return false
    }

    const nextGame = adjudication.state
    const me = nextGame.players.find((p) => p.id === state.localPlayerId)
    const finished = nextGame.status === 'finished'

    logLocalMultiplayerOutcome(nextGame, state.localPlayerId)

    set({
      game: nextGame,
      phase: finished ? 'finished' : 'playing',
      selectedCardId: me?.hand[0]?.id ?? null,
      newlyPlacedCardId: nextGame.lastOutcome?.card.id ?? null,
      lastMoveRejection: null,
      showResults: finished,
      turnSecondsLeft: nextGame.turnExpiresAt
        ? Math.max(0, Math.ceil((nextGame.turnExpiresAt - nowMs) / 1000))
        : 0,
      announcement: nextGame.lastOutcome
        ? `${nextGame.lastOutcome.playerName} placed ${nextGame.lastOutcome.card.title} (${
            nextGame.lastOutcome.isCorrect ? 'Correct' : 'Wrong, +1 penalty'
          }).`
        : '',
    })

    if (finished) {
      recordMultiplayerLeaderboard(nextGame, state.localPlayerId)
    }

    if (activeTransport) {
      await activeTransport.broadcastState(nextGame)
    }
    return true
  },

  handleIncomingState: (nextState) => {
    const state = get()
    const me = nextState.players.find(
      (p) =>
        p.id === state.localPlayerId ||
        p.name.trim().toLowerCase() === state.localNickname.trim().toLowerCase()
    )
    const resolvedPlayerId = me?.id ?? state.localPlayerId
    if (nextState.id !== lastSessionGameId) {
      lastSessionGameId = nextState.id
      lastLoggedMoveKey = null
      useResearchStore.getState().rotateGameSession()
    }
    logLocalMultiplayerOutcome(nextState, resolvedPlayerId)

    const finished = nextState.status === 'finished'
    const now = Date.now()

    set({
      game: nextState,
      localPlayerId: resolvedPlayerId,
      isHost: me?.isHost ?? state.isHost,
      phase: finished ? 'finished' : 'playing',
      selectedCardId: me?.hand[0]?.id ?? null,
      newlyPlacedCardId: nextState.lastOutcome?.card.id ?? null,
      showResults: finished,
      turnSecondsLeft: nextState.turnExpiresAt
        ? Math.max(0, Math.ceil((nextState.turnExpiresAt - now) / 1000))
        : 0,
    })

    if (finished) {
      recordMultiplayerLeaderboard(nextState, resolvedPlayerId)
    }
  },

  tickClock: async (nowMs = Date.now()) => {
    const state = get()
    if (!state.game || state.game.status !== 'playing') return

    let nextGame = state.game
    if (state.isHost) {
      nextGame = pruneExpiredDisconnects(nextGame, nowMs)
      nextGame = applyTurnTimeout(nextGame, nowMs)
    }

    const secondsLeft = nextGame.turnExpiresAt
      ? Math.max(0, Math.ceil((nextGame.turnExpiresAt - nowMs) / 1000))
      : 0

    if (nextGame !== state.game) {
      const finished = nextGame.status === 'finished'
      set({
        game: nextGame,
        phase: finished ? 'finished' : 'playing',
        turnSecondsLeft: secondsLeft,
        showResults: finished,
        announcement: nextGame.lastTimeout
          ? `${nextGame.lastTimeout.playerName} ran out of time and drew a penalty card.`
          : '',
      })
      if (finished) {
        recordMultiplayerLeaderboard(nextGame, state.localPlayerId)
      }
      if (state.isHost && activeTransport) {
        await activeTransport.broadcastState(nextGame)
      }
    } else if (secondsLeft !== state.turnSecondsLeft) {
      set({ turnSecondsLeft: secondsLeft })
    }
  },

  inspectCard: (card) =>
    set((prev) => ({
      inspectedCard: prev.inspectedCard?.id === card?.id ? null : card,
    })),

  setShowResults: (open) => set({ showResults: open }),
  setShowHowToPlay: (open) => set({ showHowToPlay: open }),
  setAnnouncement: (announcement) => set({ announcement }),
  clearError: () => set({ errorMessage: null }),
}))
