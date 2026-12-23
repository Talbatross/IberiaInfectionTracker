import { describe, it, expect } from 'vitest'
import { cityChance, layerChances } from './odds.js'
import { buildState } from './deck.js'

describe('cityChance', () => {
  // min(max(r − C, 0), n) / n, worked by hand.
  it('is the share of the layer reached by the next rate draws', () => {
    expect(cityChance({ cards: 8, cardsAbove: 0, rate: 2 })).toBe(0.25)
    expect(cityChance({ cards: 38, cardsAbove: 8, rate: 2 })).toBe(0)
    expect(cityChance({ cards: 1, cardsAbove: 0, rate: 3 })).toBe(1)
    expect(cityChance({ cards: 4, cardsAbove: 1, rate: 3 })).toBe(0.5)
    expect(cityChance({ cards: 46, cardsAbove: 0, rate: 2 })).toBeCloseTo(2 / 46)
  })
})

describe('layerChances', () => {
  it('gives each layer of a game its per-city chance', () => {
    const state = buildState([
      { type: 'draw', city: 'Madrid' },
      { type: 'draw', city: 'Porto' },
      { type: 'epidemic', city: 'Vigo' },
      { type: 'epidemic', city: 'Huelva' }
    ])
    // Layers of 1, 3 and 44 cards at rate 2.
    expect(layerChances(state)).toEqual([1, 1 / 3, 0])
  })
})
