import { buildState } from './deck.js'

export const STORAGE_KEY = 'iberia-infection-tracker'
const VERSION = 1

// Throws when the browser refuses to save, so the caller can warn the player.
export function saveEntries(storage, entries) {
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, entries }))
}

// Returns the saved game's entries. Anything that can't be replayed is dropped
// from the end, and the raw saved text is copied aside first so it is never lost.
export function loadEntries(storage) {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return []
  const saved = parseEntries(raw)
  const playable = playablePrefix(saved ?? [])
  if (saved === null || playable.length !== saved.length) {
    try {
      storage.setItem(`${STORAGE_KEY}:unreadable:${Date.now()}`, raw)
    } catch {
      // No room for the copy: still open the playable part of the game.
    }
  }
  return playable
}

function parseEntries(raw) {
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed?.entries) ? parsed.entries : null
  } catch {
    return null
  }
}

function playablePrefix(entries) {
  const playable = []
  for (const entry of entries) {
    try {
      buildState([...playable, entry])
    } catch {
      break
    }
    playable.push(entry)
  }
  return playable
}
