const ENTRY_CHOICE_KEY = 'socioquest_entry_choice_v1'

function browserStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage
  } catch {
    return null
  }
}

/** True when this browser already chose to play without an account. */
export function readGuestChoice(): boolean {
  return browserStorage()?.getItem(ENTRY_CHOICE_KEY) === 'guest'
}

/** Remember a guest entry so the welcome choice is not shown again. */
export function rememberGuestChoice(): void {
  try {
    browserStorage()?.setItem(ENTRY_CHOICE_KEY, 'guest')
  } catch {
    // Private mode and blocked storage still allow this visit to continue.
  }
}
