import { describe, it, expect } from 'vitest'
import { buildState } from './deck.js'

describe('buildState', () => {
  it('starts a new game with all 48 cities never drawn and rate 2', () => {
    const state = buildState([])
    expect(state.layers).toHaveLength(1)
    expect(state.layers[0].kind).toBe('never-drawn')
    expect(state.layers[0].cities).toHaveLength(48)
    expect(state.layers[0].cities).toContain('A Coruña')
    expect(state.discard).toEqual([])
    expect(state.epidemics).toBe(0)
    expect(state.rate).toBe(2)
  })

  it('moves a drawn city from the deck to the discard pile', () => {
    const state = buildState([
      { type: 'draw', city: 'Madrid' },
      { type: 'draw', city: 'Porto' }
    ])
    expect(state.layers[0].cities).toHaveLength(46)
    expect(state.layers[0].cities).not.toContain('Madrid')
    expect(state.discard).toEqual(['Madrid', 'Porto'])
  })

  it('puts the discard pile and the bottom card on top at an epidemic', () => {
    const state = buildState([
      { type: 'draw', city: 'Madrid' },
      { type: 'draw', city: 'Porto' },
      { type: 'epidemic', city: 'Vigo' }
    ])
    expect(state.layers).toHaveLength(2)
    expect(state.layers[0].kind).toBe('epidemic')
    expect(state.layers[0].cities).toEqual(['Madrid', 'Porto', 'Vigo'])
    expect(state.layers[1].kind).toBe('never-drawn')
    expect(state.layers[1].cities).toHaveLength(45)
    expect(state.layers[1].cities).not.toContain('Vigo')
    expect(state.discard).toEqual([])
    expect(state.epidemics).toBe(1)
  })

  it('moves the infection rate along the track 2, 2, 2, 3, 3, 4, 4', () => {
    const epidemics = ['Vigo', 'Lisboa', 'Toledo', 'Huelva', 'Teruel', 'Soria', 'Gijón']
    const rates = []
    const entries = []
    for (const city of epidemics) {
      entries.push({ type: 'epidemic', city })
      rates.push(buildState(entries).rate)
    }
    expect(rates).toEqual([2, 2, 3, 3, 4, 4, 4])
  })

  // Rulebook p. 6: "In this case the second epidemic's Infection card will be
  // the only card to 'reshuffle,' ending on top of the Infection Deck."
  it('leaves only the second bottom card on top after a double epidemic', () => {
    const state = buildState([
      { type: 'draw', city: 'Madrid' },
      { type: 'draw', city: 'Porto' },
      { type: 'epidemic', city: 'Vigo' },
      { type: 'epidemic', city: 'Huelva' }
    ])
    expect(state.layers.map(layer => layer.cities.length)).toEqual([1, 3, 44])
    expect(state.layers[0].cities).toEqual(['Huelva'])
    expect(state.layers[1].cities).toEqual(['Madrid', 'Porto', 'Vigo'])
    expect(state.discard).toEqual([])
    expect(state.rate).toBe(2)
  })

  it('lets the rate marker be moved by hand, within the track', () => {
    const up = { type: 'rate', delta: 1 }
    const down = { type: 'rate', delta: -1 }
    expect(buildState([up, up, up]).rate).toBe(3)
    expect(buildState([down]).rate).toBe(2)
    expect(buildState([down, up]).rate).toBe(2)
    expect(buildState([up, up, up, up, up, up, up, up]).rate).toBe(4)
    expect(buildState([up, up, { type: 'epidemic', city: 'Vigo' }]).rate).toBe(3)
    expect(buildState([up, up, up, up, up, up, { type: 'epidemic', city: 'Vigo' }]).rate).toBe(4)
  })

  it('rejects a draw of a city that is not in the deck', () => {
    expect(() => buildState([{ type: 'draw', city: 'Paris' }])).toThrow(/Paris/)
    expect(() => buildState([
      { type: 'draw', city: 'Madrid' },
      { type: 'draw', city: 'Madrid' }
    ])).toThrow(/Madrid/)
  })

  it('rejects an epidemic city that is not in the bottom layer', () => {
    expect(() => buildState([
      { type: 'draw', city: 'Madrid' },
      { type: 'epidemic', city: 'Vigo' },
      { type: 'epidemic', city: 'Madrid' }
    ])).toThrow(/Madrid/)
  })

  it('rejects an unknown kind of entry', () => {
    expect(() => buildState([{ type: 'shuffle' }])).toThrow(/shuffle/)
  })

  it('drops a layer once all of its cities are drawn', () => {
    const state = buildState([
      { type: 'draw', city: 'Madrid' },
      { type: 'epidemic', city: 'Vigo' },
      { type: 'draw', city: 'Madrid' },
      { type: 'draw', city: 'Vigo' }
    ])
    expect(state.layers).toHaveLength(1)
    expect(state.layers[0].kind).toBe('never-drawn')
    expect(state.discard).toEqual(['Madrid', 'Vigo'])
  })
})
