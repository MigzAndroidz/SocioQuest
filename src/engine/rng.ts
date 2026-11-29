/**
 * Pure, deterministic FNV-1a + Mulberry32 PRNG utilities.
 * Zero external or browser dependencies.
 */

export function hashSeed(seed: string | number): number {
  const str = String(seed)
  let hash = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function createRng(seed: string | number): () => number {
  let state = hashSeed(seed) || 1
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomInt(
  rng: () => number,
  minInclusive: number,
  maxExclusive: number
): number {
  if (maxExclusive <= minInclusive) return minInclusive
  return minInclusive + Math.floor(rng() * (maxExclusive - minInclusive))
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
