'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { ArchivalBackdrop } from '../components/ArchivalBackdrop'
import { HowToPlayModal } from '../components/HowToPlayModal'
import { ResultModal } from '../components/ResultModal'
import { TimdleBoard, type FeedbackState } from '../components/TimdleBoard'
import { HISTORICAL_EVENTS, type TimelineEvent } from '../data/events'
import {
  dealChapterPuzzle,
  dealDailyPuzzle,
  getLocalDateKey,
  insertEventChronologically,
  isPlacementCorrect,
  loadDailyProgress,
  loadDailyStats,
  MAX_LIVES,
  recordDailyOutcome,
  saveDailyProgress,
  type ChapterNumber,
  type DailyStats,
  type GameMode,
  type PlacedCard,
} from '../utils/gameEngine'

const EVENT_BY_ID = new Map<string, TimelineEvent>(
  HISTORICAL_EVENTS.map((ev) => [ev.id, ev])
)

interface InitialRoundSnapshot {
  dateKey: string
  timeline: PlacedCard[]
  deck: TimelineEvent[]
  activeCard: TimelineEvent | null
  guessHistory: boolean[]
  lives: number
  orderCounter: number
  elapsedSeconds: number
  totalMysteryCards: number
  roundFinished: boolean
  showResults: boolean
}

function buildDailySnapshot(todayKey: string): InitialRoundSnapshot {
  const saved = loadDailyProgress(todayKey)
  if (saved && saved.timeline.length > 0) {
    const restoredTimeline: PlacedCard[] = []
    for (const item of saved.timeline) {
      const ev = EVENT_BY_ID.get(item.id)
      if (ev) {
        restoredTimeline.push({
          event: ev,
          isAnchor: item.isAnchor,
          wasCorrect: item.wasCorrect,
          placedOrder: item.placedOrder,
        })
      }
    }

    const restoredDeck = saved.deckIds
      .map((id) => EVENT_BY_ID.get(id))
      .filter((ev): ev is TimelineEvent => Boolean(ev))
    const restoredActive = saved.activeId
      ? (EVENT_BY_ID.get(saved.activeId) ?? null)
      : null
    const isFinished = saved.status === 'won' || saved.status === 'lost'

    return {
      dateKey: todayKey,
      timeline: restoredTimeline,
      deck: restoredDeck,
      activeCard: isFinished ? null : restoredActive,
      guessHistory: saved.guessHistory,
      lives: saved.lives,
      orderCounter: restoredTimeline.length,
      elapsedSeconds: saved.elapsedSeconds,
      totalMysteryCards: 8,
      roundFinished: isFinished,
      showResults: isFinished,
    }
  }

  const fresh = dealDailyPuzzle(todayKey)
  const [first, ...rest] = fresh.deck
  return {
    dateKey: todayKey,
    timeline: [
      {
        event: fresh.anchor,
        isAnchor: true,
        wasCorrect: true,
        placedOrder: 0,
      },
    ],
    deck: rest,
    activeCard: first ?? null,
    guessHistory: [],
    lives: MAX_LIVES,
    orderCounter: 1,
    elapsedSeconds: 0,
    totalMysteryCards: fresh.deck.length,
    roundFinished: false,
    showResults: false,
  }
}

const emptySubscribe = () => () => {}

function SocioQuestClient() {
  const [initial] = useState<InitialRoundSnapshot>(() =>
    buildDailySnapshot(getLocalDateKey())
  )
  const [dateKey, setDateKey] = useState<string>(initial.dateKey)
  const [mode, setMode] = useState<GameMode>('daily')
  const [chapter, setChapter] = useState<ChapterNumber>(1)

  const [timeline, setTimeline] = useState<PlacedCard[]>(initial.timeline)
  const [deck, setDeck] = useState<TimelineEvent[]>(initial.deck)
  const [activeCard, setActiveCard] = useState<TimelineEvent | null>(
    initial.activeCard
  )
  const [guessHistory, setGuessHistory] = useState<boolean[]>(
    initial.guessHistory
  )
  const [lives, setLives] = useState<number>(initial.lives)
  const [orderCounter, setOrderCounter] = useState<number>(initial.orderCounter)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    initial.elapsedSeconds
  )
  const [totalMysteryCards, setTotalMysteryCards] = useState<number>(
    initial.totalMysteryCards
  )

  const [newlyPlacedId, setNewlyPlacedId] = useState<string | null>(null)
  const [correctToast, setCorrectToast] = useState<TimelineEvent | null>(null)
  const [pendingNote, setPendingNote] = useState<FeedbackState | null>(null)
  const [roundFinished, setRoundFinished] = useState<boolean>(
    initial.roundFinished
  )

  const [dailyStats, setDailyStats] = useState<DailyStats>(() =>
    loadDailyStats()
  )
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false)
  const [showResults, setShowResults] = useState<boolean>(initial.showResults)

  const toastTimerRef = useRef<number | null>(null)
  const resultTimerRef = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    if (resultTimerRef.current !== null) {
      window.clearTimeout(resultTimerRef.current)
      resultTimerRef.current = null
    }
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  // Active gameplay timer (pauses during Historical Note or when modal is open)
  useEffect(() => {
    if (
      roundFinished ||
      pendingNote !== null ||
      showHowToPlay ||
      showResults ||
      !activeCard
    ) {
      return
    }
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [roundFinished, pendingNote, showHowToPlay, showResults, activeCard])

  const persistDailyState = useCallback(
    (params: {
      targetDateKey: string
      nextTimeline: PlacedCard[]
      nextGuessHistory: boolean[]
      nextDeck: TimelineEvent[]
      nextActive: TimelineEvent | null
      nextLives: number
      status: 'playing' | 'won' | 'lost'
      seconds: number
    }) => {
      saveDailyProgress({
        dateKey: params.targetDateKey,
        timeline: params.nextTimeline.map((entry) => ({
          id: entry.event.id,
          isAnchor: entry.isAnchor,
          wasCorrect: entry.wasCorrect,
          placedOrder: entry.placedOrder,
        })),
        guessHistory: params.nextGuessHistory,
        deckIds: params.nextDeck.map((ev) => ev.id),
        activeId: params.nextActive?.id ?? null,
        lives: params.nextLives,
        elapsedSeconds: params.seconds,
        status: params.status,
      })
    },
    []
  )

  const applyDailySnapshot = useCallback(
    (todayKey: string) => {
      clearTimers()
      const snap = buildDailySnapshot(todayKey)
      setDateKey(todayKey)
      setMode('daily')
      setTimeline(snap.timeline)
      setDeck(snap.deck)
      setActiveCard(snap.activeCard)
      setGuessHistory(snap.guessHistory)
      setLives(snap.lives)
      setOrderCounter(snap.orderCounter)
      setElapsedSeconds(snap.elapsedSeconds)
      setTotalMysteryCards(snap.totalMysteryCards)
      setNewlyPlacedId(null)
      setCorrectToast(null)
      setPendingNote(null)
      setRoundFinished(snap.roundFinished)
      setShowResults(snap.showResults)
    },
    [clearTimers]
  )

  const initChapterMode = useCallback(
    (targetChapter: ChapterNumber) => {
      clearTimers()
      setMode('chapter')
      setChapter(targetChapter)
      setNewlyPlacedId(null)
      setCorrectToast(null)
      setPendingNote(null)
      setShowResults(false)

      const prepared = dealChapterPuzzle(targetChapter)
      const [first, ...rest] = prepared.deck
      setTimeline([
        {
          event: prepared.anchor,
          isAnchor: true,
          wasCorrect: true,
          placedOrder: 0,
        },
      ])
      setDeck(rest)
      setActiveCard(first ?? null)
      setGuessHistory([])
      setLives(MAX_LIVES)
      setOrderCounter(1)
      setElapsedSeconds(0)
      setTotalMysteryCards(prepared.deck.length)
      setRoundFinished(false)
    },
    [clearTimers]
  )

  const handleSelectMode = useCallback(
    (nextMode: GameMode, nextChapter?: ChapterNumber) => {
      if (nextMode === 'daily') {
        applyDailySnapshot(getLocalDateKey())
        return
      }

      // Preserve elapsedSeconds if leaving an active Daily Quest
      if (mode === 'daily' && !roundFinished && dateKey) {
        persistDailyState({
          targetDateKey: dateKey,
          nextTimeline: timeline,
          nextGuessHistory: guessHistory,
          nextDeck: pendingNote ? deck.slice(1) : deck,
          nextActive: pendingNote ? (deck[0] ?? null) : activeCard,
          nextLives: lives,
          status: 'playing',
          seconds: elapsedSeconds,
        })
      }

      initChapterMode(nextChapter ?? chapter)
    },
    [
      activeCard,
      applyDailySnapshot,
      chapter,
      dateKey,
      deck,
      elapsedSeconds,
      guessHistory,
      initChapterMode,
      lives,
      mode,
      pendingNote,
      persistDailyState,
      roundFinished,
      timeline,
    ]
  )

  const handlePlaceCard = useCallback(
    (chosenSlotIndex: number) => {
      if (!activeCard || pendingNote || roundFinished) return

      const isCorrect = isPlacementCorrect(timeline, activeCard, chosenSlotIndex)
      const { nextTimeline } = insertEventChronologically(timeline, {
        event: activeCard,
        isAnchor: false,
        wasCorrect: isCorrect,
        placedOrder: orderCounter,
      })

      const nextGuessHistory = [...guessHistory, isCorrect]
      const nextLives = isCorrect ? lives : Math.max(0, lives - 1)
      const isRoundEnding = nextLives <= 0 || deck.length === 0

      setTimeline(nextTimeline)
      setOrderCounter((prev) => prev + 1)
      setGuessHistory(nextGuessHistory)
      setLives(nextLives)
      setNewlyPlacedId(activeCard.id)

      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
        toastTimerRef.current = null
      }

      if (isCorrect) {
        setCorrectToast(activeCard)
        toastTimerRef.current = window.setTimeout(() => {
          setCorrectToast(null)
          toastTimerRef.current = null
        }, 6000)

        if (isRoundEnding) {
          setActiveCard(null)
          setRoundFinished(true)

          if (mode === 'daily') {
            const won = nextLives > 0
            setDailyStats((prev) => recordDailyOutcome(prev, dateKey, won))
            persistDailyState({
              targetDateKey: dateKey,
              nextTimeline,
              nextGuessHistory,
              nextDeck: [],
              nextActive: null,
              nextLives,
              status: won ? 'won' : 'lost',
              seconds: elapsedSeconds,
            })
          }

          resultTimerRef.current = window.setTimeout(() => {
            setShowResults(true)
            resultTimerRef.current = null
          }, 950)
          return
        }

        const [nextCard, ...restDeck] = deck
        setActiveCard(nextCard ?? null)
        setDeck(restDeck)

        if (mode === 'daily') {
          persistDailyState({
            targetDateKey: dateKey,
            nextTimeline,
            nextGuessHistory,
            nextDeck: restDeck,
            nextActive: nextCard ?? null,
            nextLives,
            status: 'playing',
            seconds: elapsedSeconds,
          })
        }
        return
      }

      setCorrectToast(null)
      setActiveCard(null)
      setPendingNote({
        event: activeCard,
        isCorrect: false,
        isRoundEnding,
      })

      if (mode === 'daily') {
        if (isRoundEnding) {
          const won = nextLives > 0
          setDailyStats((prev) => recordDailyOutcome(prev, dateKey, won))
          persistDailyState({
            targetDateKey: dateKey,
            nextTimeline,
            nextGuessHistory,
            nextDeck: [],
            nextActive: null,
            nextLives,
            status: won ? 'won' : 'lost',
            seconds: elapsedSeconds,
          })
        } else {
          const [queuedNext, ...queuedRest] = deck
          persistDailyState({
            targetDateKey: dateKey,
            nextTimeline,
            nextGuessHistory,
            nextDeck: queuedRest,
            nextActive: queuedNext ?? null,
            nextLives,
            status: 'playing',
            seconds: elapsedSeconds,
          })
        }
      }
    },
    [
      activeCard,
      dateKey,
      deck,
      elapsedSeconds,
      guessHistory,
      lives,
      mode,
      orderCounter,
      pendingNote,
      persistDailyState,
      roundFinished,
      timeline,
    ]
  )

  const handleDismissPendingNote = useCallback(() => {
    if (!pendingNote) return
    const ending = pendingNote.isRoundEnding
    setPendingNote(null)

    if (ending) {
      setRoundFinished(true)
      setActiveCard(null)
      setShowResults(true)
      return
    }

    const [nextCard, ...restDeck] = deck
    setActiveCard(nextCard ?? null)
    setDeck(restDeck)
  }, [deck, pendingNote])

  return (
    <>
      <TimdleBoard
        mode={mode}
        chapter={chapter}
        dateKey={dateKey}
        timeline={timeline}
        activeCard={activeCard}
        placedMysteryCount={guessHistory.length}
        totalMysteryCards={totalMysteryCards}
        lives={lives}
        elapsedSeconds={elapsedSeconds}
        dailyStats={dailyStats}
        newlyPlacedId={newlyPlacedId}
        correctToast={correctToast}
        pendingNote={pendingNote}
        roundFinished={roundFinished}
        onSelectMode={handleSelectMode}
        onReplayChapter={() => initChapterMode(chapter)}
        onPlaceCard={handlePlaceCard}
        onDismissCorrectToast={() => setCorrectToast(null)}
        onDismissPendingNote={handleDismissPendingNote}
        onOpenHowToPlay={() => setShowHowToPlay(true)}
        onOpenResults={() => setShowResults(true)}
      />

      <HowToPlayModal
        open={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />

      <ResultModal
        open={showResults}
        mode={mode}
        chapter={chapter}
        dateKey={dateKey}
        timeline={timeline}
        guessHistory={guessHistory}
        livesRemaining={lives}
        elapsedSeconds={elapsedSeconds}
        totalMysteryCards={totalMysteryCards}
        dailyStats={dailyStats}
        onClose={() => setShowResults(false)}
        onReplayChapter={() => initChapterMode(chapter)}
      />
    </>
  )
}

export default function HomePage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden">
      <ArchivalBackdrop />
      {isClient ? <SocioQuestClient /> : null}
    </div>
  )
}
