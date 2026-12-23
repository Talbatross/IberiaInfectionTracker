import { describe, it, expect } from 'vitest'
import { createGame } from './game.js'
import { loadEntries } from './storage.js'
import { memoryStorage } from './test/memoryStorage.js'

const setup = ['Madrid', 'Porto', 'Lisboa', 'Toledo', 'Huelva', 'Teruel', 'Soria', 'Gijón', 'Burgos']

function playSetup(game) {
  for (const city of setup) game.draw(city)
}

describe('a game', () => {
  it('saves every tap before the screen is told to update', () => {
    const storage = memoryStorage()
    const game = createGame(storage)
    const savedWhenNotified = []
    game.subscribe(() => savedWhenNotified.push(loadEntries(storage).length))
    game.draw('Madrid')
    game.epidemic('Vigo')
    game.adjustRate(1)
    game.undo()
    expect(savedWhenNotified).toEqual([1, 2, 3, 2])
  })

  it('comes back exactly as it was after a reload mid-game', () => {
    const storage = memoryStorage()
    const game = createGame(storage)
    playSetup(game)
    game.epidemic('Vigo')
    game.draw('Madrid')
    game.draw('Coimbra')

    const reloaded = createGame(storage)
    expect(reloaded.state).toEqual(game.state)
    expect(reloaded.state.layers.map(layer => layer.cities.length)).toEqual([9, 37])
    expect(reloaded.state.discard).toEqual(['Madrid', 'Coimbra'])
  })

  it('undoes taps and epidemics one at a time back to the start', () => {
    const game = createGame(memoryStorage())
    playSetup(game)
    game.epidemic('Vigo')
    game.undo()
    expect(game.state.epidemics).toBe(0)
    expect(game.state.discard).toHaveLength(9)
    for (const _ of setup) game.undo()
    expect(game.state.layers[0].cities).toHaveLength(48)
    expect(game.canUndo).toBe(false)
    game.undo()
    expect(game.state.layers[0].cities).toHaveLength(48)
  })

  it('refuses a tap the deck does not allow, and saves nothing', () => {
    const storage = memoryStorage()
    const game = createGame(storage)
    game.draw('Madrid')
    expect(() => game.draw('Madrid')).toThrow()
    expect(loadEntries(storage)).toHaveLength(1)
  })

  it('starts a new game', () => {
    const storage = memoryStorage()
    const game = createGame(storage)
    playSetup(game)
    game.newGame()
    expect(game.state.discard).toEqual([])
    expect(createGame(storage).state.layers[0].cities).toHaveLength(48)
  })

  it('takes a whole synced game in place of its own, saved and undoable', () => {
    const storage = memoryStorage()
    const game = createGame(storage)
    game.draw('Madrid')
    game.replaceEntries([{ type: 'draw', city: 'Porto' }, { type: 'epidemic', city: 'Vigo' }])
    expect(createGame(storage).state).toEqual(game.state)
    expect(game.state.layers[0].cities).toEqual(['Porto', 'Vigo'])
    game.undo()
    expect(game.state.discard).toEqual(['Porto'])
  })

  it('keeps its game when a synced game cannot be played', () => {
    const storage = memoryStorage()
    const game = createGame(storage)
    game.draw('Madrid')
    expect(() => game.replaceEntries([{ type: 'draw', city: 'Porto' }, { type: 'draw', city: 'Porto' }])).toThrow()
    expect(game.state.discard).toEqual(['Madrid'])
    expect(loadEntries(storage)).toEqual([{ type: 'draw', city: 'Madrid' }])
  })

  it('keeps playing and reports it when the browser will not save', () => {
    const storage = memoryStorage()
    const game = createGame(storage)
    storage.setItem = () => { throw new Error('QuotaExceededError') }
    game.draw('Madrid')
    expect(game.state.discard).toEqual(['Madrid'])
    expect(game.saveError).toMatch(/QuotaExceededError/)
  })
})
