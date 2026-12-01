/** Commit-reveal for a timeline slot. The hash can travel to every peer; the slot cannot. */

export function makePickNonce(bytes = 16): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function sealPick(
  roundNumber: number,
  playerId: string,
  slotIndex: number,
  nonce: string
): Promise<string> {
  const data = new TextEncoder().encode(
    `${roundNumber}:${playerId}:${slotIndex}:${nonce}`
  )
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('')
}

export async function verifySealedPick(
  commitHash: string,
  roundNumber: number,
  playerId: string,
  slotIndex: number,
  nonce: string
): Promise<boolean> {
  const actual = await sealPick(roundNumber, playerId, slotIndex, nonce)
  return actual === commitHash
}
