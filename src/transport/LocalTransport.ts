import type {
  MoveIntent,
  RoomCreateOptions,
  RoomJoinOptions,
  RoomParticipant,
  Transport,
  TransportStatus,
  Unsubscribe,
} from './Transport'

/**
 * Offline / zero-network Transport implementation for Solo and Vs AI matches.
 */
export class LocalTransport<TState = unknown> implements Transport<TState> {
  readonly kind = 'local' as const

  private status: TransportStatus = 'connected'
  private participants: RoomParticipant[] = []
  private stateListeners = new Set<(state: TState) => void>()
  private intentListeners = new Set<(intent: MoveIntent) => void>()
  private presenceListeners = new Set<(participants: RoomParticipant[]) => void>()
  private statusListeners = new Set<(status: TransportStatus) => void>()

  getStatus(): TransportStatus {
    return this.status
  }

  async createRoom(
    options: RoomCreateOptions
  ): Promise<{ roomCode: string; playerId: string }> {
    const playerId = 'local-player-1'
    this.participants = [
      {
        playerId,
        nickname: options.nickname.trim() || 'Student',
        isHost: true,
        connected: true,
        lastSeenAt: Date.now(),
      },
    ]
    this.emitPresence()
    return { roomCode: 'LOCAL', playerId }
  }

  async joinRoom(
    options: RoomJoinOptions
  ): Promise<{ roomCode: string; playerId: string }> {
    const playerId = `local-player-${this.participants.length + 1}`
    this.participants = [
      ...this.participants,
      {
        playerId,
        nickname: options.nickname.trim() || 'Guest',
        isHost: false,
        connected: true,
        lastSeenAt: Date.now(),
      },
    ]
    this.emitPresence()
    return { roomCode: options.roomCode || 'LOCAL', playerId }
  }

  async leaveRoom(): Promise<void> {
    this.participants = []
    this.emitPresence()
  }

  async broadcastState(state: TState): Promise<void> {
    for (const listener of this.stateListeners) {
      listener(state)
    }
  }

  async sendMoveIntent(intent: MoveIntent): Promise<void> {
    for (const listener of this.intentListeners) {
      listener(intent)
    }
  }

  onStateUpdate(handler: (state: TState) => void): Unsubscribe {
    this.stateListeners.add(handler)
    return () => {
      this.stateListeners.delete(handler)
    }
  }

  onMoveIntent(handler: (intent: MoveIntent) => void): Unsubscribe {
    this.intentListeners.add(handler)
    return () => {
      this.intentListeners.delete(handler)
    }
  }

  onPresenceChange(
    handler: (participants: RoomParticipant[]) => void
  ): Unsubscribe {
    this.presenceListeners.add(handler)
    handler(this.participants)
    return () => {
      this.presenceListeners.delete(handler)
    }
  }

  onStatusChange(handler: (status: TransportStatus) => void): Unsubscribe {
    this.statusListeners.add(handler)
    handler(this.status)
    return () => {
      this.statusListeners.delete(handler)
    }
  }

  private emitPresence(): void {
    for (const listener of this.presenceListeners) {
      listener(this.participants)
    }
  }
}
