import {
  createClient,
  type RealtimeChannel,
  type SupabaseClient,
} from '@supabase/supabase-js'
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

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? ''
  if (!url || !key) return false
  if (url.includes('your-project-id') || key.includes('your-supabase-anon-key')) {
    return false
  }
  return url.startsWith('http://') || url.startsWith('https://')
}

let cachedClient: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        realtime: {
          params: {
            eventsPerSecond: 15,
          },
        },
      }
    )
  }
  return cachedClient
}

interface PresencePayload {
  playerId: string
  nickname: string
  sectionCode?: string
  isHost: boolean
  joinedAt: number
}

/**
 * Supabase Realtime Broadcast + Presence Transport for 2–4 player rooms.
 */
export class SupabaseTransport<TState = unknown> implements Transport<TState> {
  readonly kind = 'supabase' as const

  private client: SupabaseClient
  private channel: RealtimeChannel | null = null
  private status: TransportStatus = 'idle'
  private participants: RoomParticipant[] = []

  private stateListeners = new Set<(state: TState) => void>()
  private intentListeners = new Set<(intent: MoveIntent) => void>()
  private presenceListeners = new Set<(participants: RoomParticipant[]) => void>()
  private statusListeners = new Set<(status: TransportStatus) => void>()

  constructor(client?: SupabaseClient) {
    const resolved = client ?? getSupabaseClient()
    if (!resolved) {
      throw new Error(
        'Supabase is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.'
      )
    }
    this.client = resolved
  }

  getStatus(): TransportStatus {
    return this.status
  }

  async createRoom(
    options: RoomCreateOptions
  ): Promise<{ roomCode: string; playerId: string }> {
    const roomCode = (
      options.roomCode?.trim().toUpperCase() ||
      generateRoomCode(createRng(`sb-room-${Date.now()}-${Math.random()}`))
    ).slice(0, 5)
    const playerId = `host-${Date.now()}-${Math.floor(Math.random() * 1000)}`

    await this.connectToChannel(roomCode, {
      playerId,
      nickname: options.nickname.trim() || 'Host',
      sectionCode: options.sectionCode?.trim() || undefined,
      isHost: true,
      joinedAt: Date.now(),
    })

    return { roomCode, playerId }
  }

  async joinRoom(
    options: RoomJoinOptions
  ): Promise<{ roomCode: string; playerId: string }> {
    const roomCode = options.roomCode.trim().toUpperCase()
    if (!roomCode) {
      throw new Error('Room code is required to join.')
    }
    const playerId =
      options.playerId?.trim() ||
      `peer-${Date.now()}-${Math.floor(Math.random() * 10000)}`

    await this.connectToChannel(roomCode, {
      playerId,
      nickname: options.nickname.trim() || 'Player',
      sectionCode: options.sectionCode?.trim() || undefined,
      isHost: false,
      joinedAt: Date.now(),
    })

    return { roomCode, playerId }
  }

  async leaveRoom(): Promise<void> {
    if (this.channel) {
      try {
        await this.channel.untrack()
        await this.client.removeChannel(this.channel)
      } catch {
        // Ignore cleanup errors
      }
      this.channel = null
    }
    this.participants = []
    this.setStatus('disconnected')
    this.emitPresence()
  }

  async broadcastState(state: TState): Promise<void> {
    if (!this.channel) return
    await this.channel.send({
      type: 'broadcast',
      event: 'game_state',
      payload: { state },
    })
  }

  async sendMoveIntent(intent: MoveIntent): Promise<void> {
    if (!this.channel) return
    await this.channel.send({
      type: 'broadcast',
      event: 'move_intent',
      payload: { intent },
    })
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

  private async connectToChannel(
    roomCode: string,
    presenceSelf: PresencePayload
  ): Promise<void> {
    await this.leaveRoom()
    this.setStatus('connecting')

    const channel = this.client.channel(`socioquest-room-${roomCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: presenceSelf.playerId },
      },
    })

    channel
      .on('broadcast', { event: 'game_state' }, ({ payload }) => {
        const state = (payload as { state?: TState } | null)?.state
        if (state !== undefined) {
          for (const listener of this.stateListeners) {
            listener(state)
          }
        }
      })
      .on('broadcast', { event: 'move_intent' }, ({ payload }) => {
        const intent = (payload as { intent?: MoveIntent } | null)?.intent
        if (intent) {
          for (const listener of this.intentListeners) {
            listener(intent)
          }
        }
      })
      .on('presence', { event: 'sync' }, () => {
        this.syncPresence(channel)
      })
      .on('presence', { event: 'join' }, () => {
        this.syncPresence(channel)
      })
      .on('presence', { event: 'leave' }, () => {
        this.syncPresence(channel)
      })

    this.channel = channel

    await new Promise<void>((resolve, reject) => {
      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          this.setStatus('connected')
          await channel.track(presenceSelf)
          this.syncPresence(channel)
          resolve()
        } else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
          this.setStatus('reconnecting')
        } else if (status === 'CLOSED') {
          this.setStatus('disconnected')
        }
      })

      setTimeout(() => {
        if (this.status === 'connecting') {
          reject(new Error('Timed out connecting to Supabase room channel.'))
        }
      }, 10_000)
    })
  }

  private syncPresence(channel: RealtimeChannel): void {
    const rawState = channel.presenceState<PresencePayload>()
    const list: RoomParticipant[] = []
    const now = Date.now()

    for (const entries of Object.values(rawState)) {
      const latest = entries[entries.length - 1]
      if (latest) {
        list.push({
          playerId: latest.playerId,
          nickname: latest.nickname,
          sectionCode: latest.sectionCode,
          isHost: latest.isHost,
          connected: true,
          lastSeenAt: now,
        })
      }
    }

    list.sort((a, b) => {
      if (a.isHost !== b.isHost) return a.isHost ? -1 : 1
      return a.nickname.localeCompare(b.nickname)
    })

    this.participants = list
    this.emitPresence()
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
