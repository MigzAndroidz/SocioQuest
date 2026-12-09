export type TransportStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'

export interface RoomParticipant {
  playerId: string
  nickname: string
  sectionCode?: string
  isHost: boolean
  connected: boolean
  lastSeenAt: number
}

export interface MoveIntent {
  type?: 'SUBMIT_PICK' | 'NEXT_ROUND' | 'LOCK' | 'UNLOCK' | 'OPEN'
  playerId: string
  cardId: string
  /** Present on SUBMIT_PICK, NEXT_ROUND, and OPEN. Absent on LOCK and UNLOCK. */
  slotIndex?: number
  roundNumber?: number
  commitHash?: string
  nonce?: string
  clientTimestamp: number
}

export interface RoomCreateOptions {
  nickname: string
  sectionCode?: string
  chapter?: 1 | 2 | 3 | 4
  roomCode?: string
}

export interface RoomJoinOptions {
  roomCode: string
  nickname: string
  sectionCode?: string
  playerId?: string
}

export type Unsubscribe = () => void

/**
 * Transport interface decoupling room/match synchronization from UI and engine.
 * Offline modes (Solo & Vs AI) use LocalTransport; Multiplayer uses SupabaseTransport.
 */
export interface Transport<TState = unknown> {
  readonly kind: 'local' | 'supabase'
  getStatus(): TransportStatus
  createRoom(options: RoomCreateOptions): Promise<{ roomCode: string; playerId: string }>
  joinRoom(options: RoomJoinOptions): Promise<{ roomCode: string; playerId: string }>
  leaveRoom(): Promise<void>
  broadcastState(state: TState): Promise<void>
  sendMoveIntent(intent: MoveIntent): Promise<void>
  onStateUpdate(handler: (state: TState) => void): Unsubscribe
  onMoveIntent(handler: (intent: MoveIntent) => void): Unsubscribe
  onPresenceChange(handler: (participants: RoomParticipant[]) => void): Unsubscribe
  onStatusChange(handler: (status: TransportStatus) => void): Unsubscribe
}
