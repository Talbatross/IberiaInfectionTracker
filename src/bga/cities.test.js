import { describe, it, expect } from 'vitest'
import { CITIES, cityColor } from '../cities.js'
import { cityNameForBgaId } from './cities.js'

const bgaIds = Array.from({ length: 48 }, (_, index) => index + 1)

describe("BGA's city numbers", () => {
  it('name each of the 48 infection cards once', () => {
    const names = bgaIds.map(cityNameForBgaId)
    expect([...names].sort()).toEqual(CITIES.map(city => city.name).sort())
  })

  it('match the ones seen in table 967183201', () => {
    expect(cityNameForBgaId(1)).toBe('Almería')
    expect(cityNameForBgaId('3')).toBe('Cádiz')
    expect(cityNameForBgaId(12)).toBe('Toledo')
    expect(cityNameForBgaId(20)).toBe('Ourense')
    expect(cityNameForBgaId(28)).toBe('Huesca')
    expect(cityNameForBgaId(29)).toBe('León')
    expect(cityNameForBgaId(48)).toBe('Albacete')
  })

  // BGA numbers the cities a disease at a time, black, blue, red, yellow.
  it('run a disease at a time, as on the board', () => {
    const colors = bgaIds.map(id => cityColor(cityNameForBgaId(id)))
    expect(colors).toEqual([
      ...Array(12).fill('black'), ...Array(12).fill('blue'),
      ...Array(12).fill('red'), ...Array(12).fill('yellow')
    ])
  })

  it('name no city for an unknown number', () => {
    expect(cityNameForBgaId(0)).toBeUndefined()
    expect(cityNameForBgaId(49)).toBeUndefined()
  })
})
