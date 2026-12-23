import { buildState } from './deck.js'
import { loadEntries, saveEntries } from './storage.js'

// The game is its entry log. Every change is saved before listeners hear of it,
// so a closed tab never loses the last tap.
export function createGame(storage) {
  let entries = loadEntries(storage)
  const listeners = []

  const game = {
    state: buildState(entries),
    saveError: null,
    get canUndo() { return entries.length > 0 },
    subscribe(listener) { listeners.push(listener) },
    draw(city) { commit([...entries, { type: 'draw', city }]) },
    epidemic(city) { commit([...entries, { type: 'epidemic', city }]) },
    adjustRate(delta) { commit([...entries, { type: 'rate', delta }]) },
    undo() { if (entries.length > 0) commit(entries.slice(0, -1)) },
    replaceEntries(synced) { commit([...synced]) },
    newGame() { commit([]) }
  }

  function commit(next) {
    const state = buildState(next)
    entries = next
    game.state = state
    try {
      saveEntries(storage, entries)
      game.saveError = null
    } catch (error) {
      game.saveError = String(error?.message ?? error)
    }
    for (const listener of listeners) listener(game)
  }

  return game
}
