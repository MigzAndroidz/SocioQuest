import { createRng, generateRoomCode } from '../engine'
import type {
  MoveIntent,
  RoomCreateOptions,
  RoomJoinOptions,
  RoomParticipant,
  Transport,
  TransportStatus,
  Unsubscribe,
} from './Transport'

export type LocalChannelMessage<TState = unknown> =
  | { type: 'join'; participant: RoomParticipant }
  | { type: 'leave'; playerId: string }
  | { type: 'presence_sync'; participants: RoomParticipant[] }
  | { type: 'state_update'; state: TState }
  | { type: 'move_intent'; intent: MoveIntent }

export class LocalRoomHub<TState = unknown> {
  private channels = new Map<
    string,
    Set<(msg: LocalChannelMessage<TState>) => void>
  >()

  subscribe(
    roomCode: string,
    handler: (msg: LocalChannelMessage<TState>) => void
  ): Unsubscribe {
    const key = roomCode.toUpperCase()
    const listeners = this.channels.get(key) ?? new Set()
    listeners.add(handler)
    this.channels.set(key, listeners)
    return () => {
      listeners.delete(handler)
      if (listeners.size === 0) {
        this.channels.delete(key)
      }
    }
  }

  publish(
    roomCode: string,
    msg: LocalChannelMessage<TState>,
    exclude?: (msg: LocalChannelMessage<TState>) => void
  ): void {
    const listeners = this.channels.get(roomCode.toUpperCase())
    if (!listeners) return
    for (const listener of listeners) {
      if (listener !== exclude) {
        listener(msg)
      }
    }
  }
}

export interface LocalTransportOptions<TState = unknown> {
  hub?: LocalRoomHub<TState>
  enableBroadcastChannel?: boolean
}

/**
 * Offline / zero-Supabase Transport implementation.
 * Supports single-tab offline play, cross-tab browser races via BroadcastChannel,
 * and deterministic multi-client Vitest testing via an injected LocalRoomHub.
 */
export class LocalTransport<TState = unknown> implements Transport<TState> {
  readonly kind = 'local' as const

  private status: TransportStatus = 'idle'
  private roomCode: string | null = null
  private selfId: string | null = null
  private isHost = false
  private participants: RoomParticipant[] = []
  private lastBroadcastState: TState | null = null

  private hub?: LocalRoomHub<TState>
  private hubUnsub: Unsubscribe | null = null
  private hubHandler: ((msg: LocalChannelMessage<TState>) => void) | null = null
  private bc: BroadcastChannel | null = null
  private enableBroadcastChannel: boolean

  private stateListeners = new Set<(state: TState) => void>()
  private intentListeners = new Set<(intent: MoveIntent) => void>()
  private presenceListeners = new Set<(participants: RoomParticipant[]) => void>()
  private statusListeners = new Set<(status: TransportStatus) => void>()

  constructor(options: LocalTransportOptions<TState> = {}) {
    this.hub = options.hub
    this.enableBroadcastChannel = options.enableBroadcastChannel ?? true
  }

  getStatus(): TransportStatus {
    return this.status
  }

  async createRoom(
    options: RoomCreateOptions
  ): Promise<{ roomCode: string; playerId: string }> {
    await this.leaveRoom()

    const code = (
      options.roomCode?.trim().toUpperCase() ||
      generateRoomCode(createRng(`local-room-${Date.now()}-${Math.random()}`))
    ).slice(0, 5)

    const playerId = `host-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    const hostParticipant: RoomParticipant = {
      playerId,
      nickname: options.nickname.trim() || 'Host',
      sectionCode: options.sectionCode?.trim() || undefined,
      isHost: true,
      connected: true,
      lastSeenAt: Date.now(),
    }

    this.roomCode = code
    this.selfId = playerId
    this.isHost = true
    this.participants = [hostParticipant]
    this.openChannel(code)
    this.setStatus('connected')
    this.emitPresence()

    return { roomCode: code, playerId }
  }

  async joinRoom(
    options: RoomJoinOptions
  ): Promise<{ roomCode: string; playerId: string }> {
    await this.leaveRoom()

    const code = options.roomCode.trim().toUpperCase()
    if (!code) {
      throw new Error('Room code is required to join.')
    }

    const playerId =
      options.playerId?.trim() ||
      `peer-${Date.now()}-${Math.floor(Math.random() * 10000)}`

    const peer: RoomParticipant = {
      playerId,
      nickname: options.nickname.trim() || 'Player',
      sectionCode: options.sectionCode?.trim() || undefined,
      isHost: false,
      connected: true,
      lastSeenAt: Date.now(),
    }

    this.roomCode = code
    this.selfId = playerId
    this.isHost = false
    this.participants = [peer]
    this.openChannel(code)
    this.setStatus('connected')
    this.emitPresence()

    this.postMessage({ type: 'join', participant: peer })

    return { roomCode: code, playerId }
  }

  async leaveRoom(): Promise<void> {
    if (this.roomCode && this.selfId) {
      this.postMessage({ type: 'leave', playerId: this.selfId })
    }
    this.hubUnsub?.()
    this.hubUnsub = null
    this.hubHandler = null
    if (this.bc) {
      this.bc.close()
      this.bc = null
    }
    this.roomCode = null
    this.selfId = null
    this.isHost = false
    this.participants = []
    this.lastBroadcastState = null
    this.setStatus('disconnected')
    this.emitPresence()
  }

  async broadcastState(state: TState): Promise<void> {
    this.lastBroadcastState = state
    this.postMessage({ type: 'state_update', state })
    if (!this.hub) {
      for (const listener of this.stateListeners) {
        listener(state)
      }
    }
  }

  async sendMoveIntent(intent: MoveIntent): Promise<void> {
    this.postMessage({ type: 'move_intent', intent })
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

  private openChannel(code: string): void {
    if (this.hub) {
      this.hubHandler = (msg) => this.handleIncoming(msg)
      this.hubUnsub = this.hub.subscribe(code, this.hubHandler)
    }

    if (
      this.enableBroadcastChannel &&
      typeof BroadcastChannel !== 'undefined'
    ) {
      this.bc = new BroadcastChannel(`socioquest-mp-${code}`)
      this.bc.onmessage = (event: MessageEvent<LocalChannelMessage<TState>>) => {
        if (event.data) {
          this.handleIncoming(event.data)
        }
      }
    }
  }

  private postMessage(msg: LocalChannelMessage<TState>): void {
    if (!this.roomCode) return
    if (this.hub) {
      this.hub.publish(this.roomCode, msg, this.hubHandler ?? undefined)
    }
    if (this.bc) {
      this.bc.postMessage(msg)
    }
  }

  private handleIncoming(msg: LocalChannelMessage<TState>): void {
    switch (msg.type) {
      case 'join': {
        if (!this.isHost) return
        const normNick = msg.participant.nickname.trim().toLowerCase()
        const existingIdx = this.participants.findIndex(
          (p) =>
            p.playerId === msg.participant.playerId ||
            p.nickname.trim().toLowerCase() === normNick
        )
        const updatedParticipant: RoomParticipant =
          existingIdx >= 0
            ? {
                ...this.participants[existingIdx],
                connected: true,
                lastSeenAt: Date.now(),
              }
            : msg.participant

        if (existingIdx >= 0) {
          this.participants = this.participants.map((p, i) =>
            i === existingIdx ? updatedParticipant : p
          )
        } else if (this.participants.length < 4) {
          this.participants = [...this.participants, updatedParticipant]
        }

        this.emitPresence()
        this.postMessage({
          type: 'presence_sync',
          participants: this.participants,
        })
        if (this.lastBroadcastState !== null) {
          this.postMessage({
            type: 'state_update',
            state: this.lastBroadcastState,
          })
        }
        break
      }

      case 'leave': {
        if (!this.isHost) return
        this.participants = this.participants.map((p) =>
          p.playerId === msg.playerId ? { ...p, connected: false } : p
        )
        this.emitPresence()
        this.postMessage({
          type: 'presence_sync',
          participants: this.participants,
        })
        break
      }

      case 'presence_sync': {
        if (this.isHost) return
        this.participants = msg.participants
        this.emitPresence()
        break
      }

      case 'state_update': {
        for (const listener of this.stateListeners) {
          listener(msg.state)
        }
        break
      }

      case 'move_intent': {
        for (const listener of this.intentListeners) {
          listener(msg.intent)
        }
        break
      }
    }
  }

  private setStatus(next: TransportStatus): void {
    this.status = next
    for (const listener of this.statusListeners) {
      listener(next)
    }
  }

  private emitPresence(): void {
    for (const listener of this.presenceListeners) {
      listener(this.participants)
    }
  }
}
