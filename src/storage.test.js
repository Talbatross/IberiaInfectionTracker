import { describe, it, expect } from 'vitest'
import { saveEntries, loadEntries, STORAGE_KEY } from './storage.js'
import { memoryStorage } from './test/memoryStorage.js'


const game = [
  { type: 'draw', city: 'Madrid' },
  { type: 'epidemic', city: 'Vigo' },
  { type: 'rate', delta: 1 }
]

describe('saving and loading', () => {
  it('loads back the entries it saved', () => {
    const storage = memoryStorage()
    saveEntries(storage, game)
    expect(loadEntries(storage)).toEqual(game)
  })

  it('loads an empty game when nothing was saved', () => {
    expect(loadEntries(memoryStorage())).toEqual([])
  })

  it('keeps unreadable saved data aside instead of overwriting it', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{not json' })
    expect(loadEntries(storage)).toEqual([])
    const backupKey = storage.keys().find(key => key !== STORAGE_KEY)
    expect(storage.getItem(backupKey)).toBe('{not json')
  })

  it('keeps the playable start of a saved game when a later entry is invalid', () => {
    const saved = [...game, { type: 'draw', city: 'Atlantis' }, { type: 'draw', city: 'Porto' }]
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 1, entries: saved }) })
    expect(loadEntries(storage)).toEqual(game)
  })

  it('lets a failed save reach the caller', () => {
    const storage = memoryStorage()
    storage.setItem = () => { throw new Error('QuotaExceededError') }
    expect(() => saveEntries(storage, game)).toThrow('QuotaExceededError')
  })
})
