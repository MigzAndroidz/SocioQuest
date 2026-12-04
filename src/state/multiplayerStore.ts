'use client'

import { create } from 'zustand'
import {
  adjudicateCommitIntent,
  applyDuelRoundTimeout,
  computePlayerAccuracy,
  createGame,
  DUEL_ROUND_DURATION_MS,
  DUEL_UNDO_WINDOW_MS,
  makePickNonce,
  markPlayerDisconnected,
  maybeBeginDuelUnsealing,
  processHostMoveIntent,
  pruneExpiredDisconnects,
  rankDuelPlayers,
  reconnectPlayerByNickname,
  sanitizeDuelStateForBroadcast,
  sealPick,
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
import { useAuthStore } from './authStore'
import { useLeaderboardStore } from './leaderboardStore'
import { recordRoundProgress } from './soloPersistence'
import {
  playPaperSlide,
  playSuccessChime,
  playWoodTap,
  playWrongThud,
} from '../utils/soundEffects'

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
  matchVariant: 'same-card' | 'paunahan'
  participants: RoomParticipant[]
  game: GameState | null
  localLockedSlotIndex: number | null
  localLockedRound: number | null
  localPickNonce: string | null
  undoUntilMs: number | null
  openedRound: number | null
  newlyPlacedCardId: string | null
  inspectedCard: HistoricalCard | null
  lastMoveRejection: string | null
  errorMessage: string | null
  turnSecondsLeft: number
  revealSecondsLeft: number
  showResults: boolean
  showHowToPlay: boolean
  announcement: string

  setChapterFilter: (chapter: ChapterId | null) => void
  setMatchVariant: (variant: 'same-card' | 'paunahan') => void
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
  placeCardAtSlot: (slotIndex: number) => Promise<void>
  lockPick: () => Promise<void>
  undoPick: () => Promise<void>
  advanceToNextRound: () => Promise<void>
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

function cleanupTransportSubscriptions(): void {
  for (const unsub of unsubFns) {
    unsub()
  }
  unsubFns = []
}

function playRevealCueForPlayer(
  game: GameState,
  localPlayerId: string | null
): void {
  const summary = game.lastRoundSummary
  if (!summary) return
  const mine = localPlayerId ? summary.submissions[localPlayerId] : undefined
  if (!mine) return

  if (mine.isCorrect) {
    const me = game.players.find((p) => p.id === localPlayerId)
    playSuccessChime(me?.streak ?? 1)
  } else {
    playWrongThud()
  }
}

function buildRevealAnnouncement(game: GameState): string {
  const summary = game.lastRoundSummary
  if (!summary) return ''
  return `Round ${summary.roundNumber}: ${summary.verdictBanner}. ${summary.card.title}, ${summary.card.displayDate}.`
}

function recordMultiplayerLeaderboard(
  game: GameState,
  localPlayerId?: string | null
): void {
  if (game.status !== 'finished' || recordedMatchIds.has(game.id)) return
  recordedMatchIds.add(game.id)

  const ranked = rankDuelPlayers(game.players)
  const top = ranked[0]
  if (!top) return

  const authState = useAuthStore.getState()
  const authUser = authState.user

  const localPlayer = ranked.find((p) => p.id === localPlayerId) ?? ranked[0]
  const totalRounds = game.totalRounds ?? Math.max(1, game.totalMysteryCards)
  if (localPlayer && !localPlayer.forfeited) {
    const nextProgress = recordRoundProgress({
      chapter: game.chapter,
      correctCount: localPlayer.score,
      attemptedCount: totalRounds,
      maxScore: totalRounds,
      completed: game.winnerId === localPlayer.id,
      isGuest: !authUser,
    })
    void authState.syncProgressToAccount(nextProgress)
  }

  const leaderboard = useLeaderboardStore.getState()
  for (const player of ranked) {
    if (player.forfeited) continue
    const isLocal = Boolean(localPlayerId && player.id === localPlayerId)
    void leaderboard.recordEntry({
      id: `mp-${game.id}-${player.id}`,
      sectionCode:
        (isLocal ? authUser?.sectionCode : undefined) ?? player.sectionCode,
      nickname:
        (isLocal ? authUser?.displayName : undefined) ?? player.name,
      userId: isLocal ? authUser?.id : undefined,
      userEmail: isLocal ? authUser?.email : undefined,
      isVerified: Boolean(isLocal && authUser?.isVerified),
      mode: 'multiplayer',
      chapter: game.chapter,
      score: player.score,
      maxScore: totalRounds,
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
  chapterFilter: 1,
  matchVariant: 'same-card',
  participants: [],
  game: null,
  localLockedSlotIndex: null,
  localLockedRound: null,
  localPickNonce: null,
  undoUntilMs: null,
  openedRound: null,
  newlyPlacedCardId: null,
  inspectedCard: null,
  lastMoveRejection: null,
  errorMessage: null,
  turnSecondsLeft: Math.round(DUEL_ROUND_DURATION_MS / 1000),
  revealSecondsLeft: 0,
  showResults: false,
  showHowToPlay: false,
  announcement: '',

  setChapterFilter: (chapterFilter) => set({ chapterFilter }),
  setMatchVariant: (matchVariant) => set({ matchVariant }),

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
          void transport.broadcastState(sanitizeDuelStateForBroadcast(nextGame))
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
      localLockedSlotIndex: null,
      localLockedRound: null,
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
      multiplayerVariant: state.matchVariant,
    })

    playPaperSlide()

    set({
      phase: 'playing',
      game: fresh,
      localLockedSlotIndex: null,
      localLockedRound: null,
      newlyPlacedCardId: null,
      lastMoveRejection: null,
      errorMessage: null,
      showResults: false,
      turnSecondsLeft: Math.round(DUEL_ROUND_DURATION_MS / 1000),
      revealSecondsLeft: 0,
      announcement:
        fresh.multiplayerVariant === 'paunahan'
          ? 'Paunahan Race started. Empty your hand first.'
          : `Same-card duel started. Round 1 of ${fresh.totalRounds ?? 8}.`,
    })

    await activeTransport.broadcastState(sanitizeDuelStateForBroadcast(fresh))
  },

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
    if (!me || me.forfeited) return

    if (state.game.multiplayerVariant === 'paunahan') {
      const meTurn = state.game.players[state.game.currentTurnIndex]
      if (!meTurn || (meTurn.id !== me.id && meTurn.name !== me.name)) return
      const card = me.hand[0]
      if (!card) return
      const intent: MoveIntent = {
        type: 'SUBMIT_PICK',
        playerId: me.id,
        cardId: card.id,
        slotIndex,
        clientTimestamp: Date.now(),
      }
      if (state.isHost) {
        await get().handleIncomingMoveIntent(intent, Date.now())
      } else if (activeTransport) {
        await activeTransport.sendMoveIntent(intent)
      }
      return
    }

    if (state.game.roundPhase !== 'picking' || !state.game.activeCard) return
    if (state.game.submissions?.[me.id]?.hasLockedIn) return

    playWoodTap()
    set({
      localLockedSlotIndex: slotIndex,
      localLockedRound: state.game.roundNumber ?? 1,
      announcement: 'Pick saved on this device. Lock in when you are ready.',
    })
  },

  lockPick: async () => {
    const state = get()
    if (
      !state.game?.activeCard ||
      state.game.multiplayerVariant === 'paunahan' ||
      state.game.roundPhase !== 'picking' ||
      state.localLockedSlotIndex === null ||
      !activeTransport
    ) {
      return
    }
    const me = state.game.players.find(
      (player) =>
        player.id === state.localPlayerId ||
        player.name.trim().toLowerCase() === state.localNickname.trim().toLowerCase()
    )
    if (!me || state.game.submissions?.[me.id]?.hasLockedIn) return
    const nonce = makePickNonce()
    const roundNumber = state.game.roundNumber ?? 1
    const commitHash = await sealPick(
      roundNumber,
      me.id,
      state.localLockedSlotIndex,
      nonce
    )
    const now = Date.now()
    const intent: MoveIntent = {
      type: 'LOCK',
      playerId: me.id,
      cardId: state.game.activeCard.id,
      roundNumber,
      commitHash,
      clientTimestamp: now,
    }
    set({
      localPickNonce: nonce,
      undoUntilMs: now + DUEL_UNDO_WINDOW_MS,
      announcement: 'Locked In ✓. You can undo for a few seconds.',
    })
    if (state.isHost) {
      await get().handleIncomingMoveIntent(intent, now)
    } else {
      await activeTransport.sendMoveIntent(intent)
    }
  },

  undoPick: async () => {
    const state = get()
    if (
      !state.game?.activeCard ||
      state.game.roundPhase !== 'picking' ||
      !state.undoUntilMs ||
      Date.now() > state.undoUntilMs ||
      !activeTransport
    ) {
      return
    }
    const me = state.game.players.find(
      (player) =>
        player.id === state.localPlayerId ||
        player.name.trim().toLowerCase() === state.localNickname.trim().toLowerCase()
    )
    if (!me) return
    const intent: MoveIntent = {
      type: 'UNLOCK',
      playerId: me.id,
      cardId: state.game.activeCard.id,
      roundNumber: state.game.roundNumber ?? 1,
      clientTimestamp: Date.now(),
    }
    set({
      localPickNonce: null,
      undoUntilMs: null,
      localLockedSlotIndex: null,
      announcement: 'Pick undone. Choose a slot again.',
    })
    if (state.isHost) {
      await get().handleIncomingMoveIntent(intent, Date.now())
    } else {
      await activeTransport.sendMoveIntent(intent)
    }
  },

  advanceToNextRound: async () => {
    const state = get()
    if (
      !state.isHost ||
      !state.game ||
      !state.localPlayerId ||
      state.game.roundPhase !== 'reveal' ||
      !activeTransport
    ) {
      return
    }

    await get().handleIncomingMoveIntent(
      {
        type: 'NEXT_ROUND',
        playerId: state.localPlayerId,
        cardId: '',
        slotIndex: 0,
        clientTimestamp: Date.now(),
      },
      Date.now()
    )
  },

  handleIncomingMoveIntent: async (intent, nowMs = Date.now()) => {
    const state = get()
    if (!state.isHost || !state.game || !state.localPlayerId) {
      return false
    }

    const adjudication =
      intent.type === 'LOCK' || intent.type === 'UNLOCK' || intent.type === 'OPEN'
        ? await adjudicateCommitIntent(state.game, state.localPlayerId, {
            type: intent.type,
            playerId: intent.playerId,
            cardId: intent.cardId,
            roundNumber: intent.roundNumber,
            commitHash: intent.commitHash,
            slotIndex: intent.slotIndex,
            nonce: intent.nonce,
          }, nowMs)
        : processHostMoveIntent(
            state.game,
            state.localPlayerId,
            {
              type: intent.type === 'NEXT_ROUND' ? 'NEXT_ROUND' : 'SUBMIT_PICK',
              playerId: intent.playerId,
              cardId: intent.cardId,
              slotIndex: intent.slotIndex ?? 0,
            },
            nowMs
          )

    if (!adjudication.accepted) {
      set({ lastMoveRejection: adjudication.reason })
      return false
    }

    const nextGame = adjudication.state
    const prevPhase = state.game.roundPhase
    const nextPhase = nextGame.roundPhase
    const finished = nextGame.status === 'finished'

    if (prevPhase === 'picking' && nextPhase === 'reveal') {
      playRevealCueForPlayer(nextGame, state.localPlayerId)
    } else if (prevPhase === 'reveal' && nextPhase === 'picking') {
      playPaperSlide()
    }

    const nextRoundNum = nextGame.roundNumber ?? 1
    const keepLock =
      state.localLockedRound === nextRoundNum && nextPhase === 'picking'

    set({
      game: nextGame,
      phase: finished ? 'finished' : 'playing',
      localLockedSlotIndex: keepLock ? state.localLockedSlotIndex : null,
      localLockedRound: keepLock ? state.localLockedRound : null,
      newlyPlacedCardId:
        nextPhase === 'reveal' ? nextGame.lastOutcome?.card.id ?? null : null,
      lastMoveRejection: null,
      showResults: finished,
      turnSecondsLeft: nextGame.turnExpiresAt
        ? Math.max(0, Math.ceil((nextGame.turnExpiresAt - nowMs) / 1000))
        : 0,
      revealSecondsLeft: nextGame.revealExpiresAt
        ? Math.max(0, Math.ceil((nextGame.revealExpiresAt - nowMs) / 1000))
        : 0,
      announcement:
        nextPhase === 'reveal'
          ? buildRevealAnnouncement(nextGame)
          : `Round ${nextRoundNum} of ${nextGame.totalRounds ?? 8}: ${nextGame.activeCard?.title ?? ''}`,
    })

    if (finished) {
      recordMultiplayerLeaderboard(nextGame, state.localPlayerId)
    }

    if (activeTransport) {
      await activeTransport.broadcastState(sanitizeDuelStateForBroadcast(nextGame))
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
    const finished = nextState.status === 'finished'
    const now = Date.now()

    const prevPhase = state.game?.roundPhase
    const prevRound = state.game?.roundNumber
    const nextPhase = nextState.roundPhase
    const nextRound = nextState.roundNumber ?? 1

    if (prevPhase === 'picking' && nextPhase === 'reveal') {
      playRevealCueForPlayer(nextState, resolvedPlayerId)
    } else if (
      (prevPhase === 'reveal' && nextPhase === 'picking') ||
      (!prevRound && nextPhase === 'picking')
    ) {
      playPaperSlide()
    }

    const keepLock =
      state.localLockedRound === nextRound && nextPhase === 'picking'

    set({
      game: nextState,
      localPlayerId: resolvedPlayerId,
      isHost: me?.isHost ?? state.isHost,
      phase: finished ? 'finished' : 'playing',
      localLockedSlotIndex: keepLock ? state.localLockedSlotIndex : null,
      localLockedRound: keepLock ? state.localLockedRound : null,
      newlyPlacedCardId:
        nextPhase === 'reveal' ? nextState.lastOutcome?.card.id ?? null : null,
      showResults: finished,
      turnSecondsLeft: nextState.turnExpiresAt
        ? Math.max(0, Math.ceil((nextState.turnExpiresAt - now) / 1000))
        : 0,
      revealSecondsLeft: nextState.revealExpiresAt
        ? Math.max(0, Math.ceil((nextState.revealExpiresAt - now) / 1000))
        : 0,
      announcement:
        nextPhase === 'reveal'
          ? buildRevealAnnouncement(nextState)
          : nextRound !== prevRound
            ? `Round ${nextRound} of ${nextState.totalRounds ?? 8}: ${nextState.activeCard?.title ?? ''}`
            : state.announcement,
    })

    if (finished) {
      recordMultiplayerLeaderboard(nextState, resolvedPlayerId)
    }

    if (
      !state.isHost &&
      nextPhase === 'unsealing' &&
      prevPhase !== 'unsealing' &&
      state.localPickNonce &&
      state.localLockedSlotIndex !== null &&
      state.openedRound !== nextRound &&
      resolvedPlayerId &&
      activeTransport &&
      nextState.activeCard
    ) {
      set({ openedRound: nextRound })
      void activeTransport.sendMoveIntent({
        type: 'OPEN',
        playerId: resolvedPlayerId,
        cardId: nextState.activeCard.id,
        roundNumber: nextRound,
        slotIndex: state.localLockedSlotIndex,
        nonce: state.localPickNonce,
        clientTimestamp: Date.now(),
      })
    }
  },

  tickClock: async (nowMs = Date.now()) => {
    const state = get()
    if (!state.game || state.game.status !== 'playing') return

    let nextGame = state.game
    if (state.isHost) {
      nextGame = pruneExpiredDisconnects(nextGame, nowMs)
      nextGame = maybeBeginDuelUnsealing(nextGame, nowMs)
      nextGame = applyDuelRoundTimeout(nextGame, nowMs)
      if (
        nextGame.roundPhase === 'unsealing' &&
        state.game.roundPhase === 'picking' &&
        state.localLockedSlotIndex !== null &&
        state.localPickNonce &&
        state.localPlayerId
      ) {
        const opened = await adjudicateCommitIntent(
          nextGame,
          state.localPlayerId,
          {
            type: 'OPEN',
            playerId: state.localPlayerId,
            cardId: nextGame.activeCard?.id ?? '',
            roundNumber: nextGame.roundNumber,
            slotIndex: state.localLockedSlotIndex,
            nonce: state.localPickNonce,
          },
          nowMs
        )
        if (opened.accepted) nextGame = opened.state
      }
    }

    const turnSecondsLeft = nextGame.turnExpiresAt
      ? Math.max(0, Math.ceil((nextGame.turnExpiresAt - nowMs) / 1000))
      : 0
    const revealSecondsLeft = nextGame.revealExpiresAt
      ? Math.max(0, Math.ceil((nextGame.revealExpiresAt - nowMs) / 1000))
      : 0

    if (nextGame !== state.game) {
      const finished = nextGame.status === 'finished'
      const prevPhase = state.game.roundPhase
      const nextPhase = nextGame.roundPhase

      if (prevPhase === 'picking' && nextPhase === 'reveal') {
        playRevealCueForPlayer(nextGame, state.localPlayerId)
      } else if (prevPhase === 'reveal' && nextPhase === 'picking') {
        playPaperSlide()
      }

      const nextRoundNum = nextGame.roundNumber ?? 1
      const keepLock =
        state.localLockedRound === nextRoundNum && nextPhase === 'picking'

      set({
        game: nextGame,
        phase: finished ? 'finished' : 'playing',
        localLockedSlotIndex: keepLock ? state.localLockedSlotIndex : null,
        localLockedRound: keepLock ? state.localLockedRound : null,
        newlyPlacedCardId:
          nextPhase === 'reveal' ? nextGame.lastOutcome?.card.id ?? null : null,
        turnSecondsLeft,
        revealSecondsLeft,
        showResults: finished,
        announcement:
          nextPhase === 'reveal'
            ? buildRevealAnnouncement(nextGame)
            : `Round ${nextRoundNum} of ${nextGame.totalRounds ?? 8}`,
      })

      if (finished) {
        recordMultiplayerLeaderboard(nextGame, state.localPlayerId)
      }
      if (state.isHost && activeTransport) {
        await activeTransport.broadcastState(sanitizeDuelStateForBroadcast(nextGame))
      }
    } else if (
      turnSecondsLeft !== state.turnSecondsLeft ||
      revealSecondsLeft !== state.revealSecondsLeft
    ) {
      set({ turnSecondsLeft, revealSecondsLeft })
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
