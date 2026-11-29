import { LocalTransport } from './LocalTransport'
import { isSupabaseConfigured, SupabaseTransport } from './SupabaseTransport'
import type { Transport } from './Transport'

export * from './Transport'
export * from './LocalTransport'
export * from './SupabaseTransport'

export function createTransport<TState = unknown>(): Transport<TState> {
  if (isSupabaseConfigured()) {
    try {
      return new SupabaseTransport<TState>()
    } catch {
      return new LocalTransport<TState>()
    }
  }
  return new LocalTransport<TState>()
}
