import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildState } from '../deck.js'
import { compareCityNames } from '../cities.js'
import { entriesFromLog, packetsOf } from './log.js'

// Table 967183201's log, player names and ids replaced.
const fixture = JSON.parse(readFileSync(new URL('../test/fixtures/bga-table-967183201.json', import.meta.url), 'utf8'))
const packets = packetsOf(fixture)

const sorted = cities => [...cities].sort(compareCityNames)
const deckSize = state => state.layers.reduce((sum, layer) => sum + layer.cities.length, 0)

describe('a finished BGA game (table 967183201)', () => {
  const state = buildState(entriesFromLog(packets))

  it("ends with BGA's discard pile and deck", () => {
    // BGA's end of game: discard_infection holds cities 28, 4 and 31; deck_infection 45 cards.
    expect(sorted(state.discard)).toEqual(sorted(['Huesca', 'Ciudad Real', 'San Sebastián-Donostia']))
    expect(deckSize(state)).toBe(45)
    expect(state.epidemics).toBe(5)
  })

  it('starts with the 9 setup cities BGA dealt', () => {
    // BGA's discard pile at move 2: cities 24, 7, 13, 36, 14, 37, 21, 32, 23.
    const setup = entriesFromLog(packets).slice(0, 9)
    expect(setup.every(entry => entry.type === 'draw')).toBe(true)
    expect(sorted(setup.map(entry => entry.city))).toEqual(sorted([
      'Vigo', 'Granada', 'A Coruña', 'Madrid', 'Albufeira', 'Alicante', 'Porto', 'Santander', 'Santiago de Compostela'
    ]))
  })

  it('reads the epidemics in order, with their bottom cards', () => {
    const epidemics = entriesFromLog(packets).filter(entry => entry.type === 'epidemic')
    expect(epidemics.map(entry => entry.city)).toEqual(['Huesca', 'Girona', 'Soria', 'Évora', 'San Sebastián-Donostia'])
  })

  it('stops where a replay stands', () => {
    // Packet 65 holds the first epidemic; the draws before it are 9 setup + 6.
    const before = buildState(entriesFromLog(packets, { upToPacket: 64 }))
    expect(before.epidemics).toBe(0)
    expect(before.discard).toHaveLength(15)
  })
})

describe('reading a log', () => {
  it('drops an infection draw that a player undid', () => {
    const log = [
      ...setupPackets(),
      packet(10, 5, draw(3)),
      packet(11, 6, draw(12)),
      packet(12, 7, { type: 'undoMove', log: '', args: {} })
    ]
    expect(entriesFromLog(log).slice(9)).toEqual([{ type: 'draw', city: 'Cádiz' }])
  })

  it("reads only the table's public packets, never a player's own", () => {
    const log = [...setupPackets(), { ...packet(10, 5, draw(3)), channel: '/player/p1001' }]
    expect(entriesFromLog(log)).toHaveLength(9)
  })

  it('recognises notifications by their shape, not their wording', () => {
    const log = [...setupPackets('Spanish words'), packet(10, 5, { ...draw(3), log: 'Infección: Cádiz' })]
    expect(entriesFromLog(log).at(-1)).toEqual({ type: 'draw', city: 'Cádiz' })
  })

  it('refuses a log whose epidemic reshuffles a different number of cards than it read', () => {
    const tampered = packets.filter(p => !(p.move_id === '26'))
    expect(() => entriesFromLog(tampered)).toThrow(/reshuffle/)
  })

  it('refuses a city number it does not know', () => {
    expect(() => entriesFromLog([...setupPackets(), packet(10, 5, draw(99))])).toThrow(/city 99/)
  })

  it('refuses a log without the 9 setup cities', () => {
    expect(() => entriesFromLog([packet(10, 5, draw(3))])).toThrow(/setup/)
  })

  it('reads a setup city BGA names in another language through the given lookup', () => {
    const setup = setupPackets()
    setup[0].data[0].args.city_name = 'Lisbonne'
    expect(() => entriesFromLog(setup)).toThrow(/Lisbonne/)
    const cityIdByName = name => (name === 'Lisbonne' ? 19 : undefined)
    expect(entriesFromLog(setup, { cityIdByName })[0]).toEqual({ type: 'draw', city: 'Lisboa' })
  })
})

function packet(packetId, moveId, ...data) {
  return { channel: '/table/t1', packet_id: String(packetId), move_id: String(moveId), data }
}

function draw(cityId) {
  return {
    type: 'updateItems',
    log: 'Infection: ${pre_city}${city_name}${post_city} is infected',
    args: { items: [{ item_type: 'card_infection', item_type_arg: String(cityId), item_location: 'discard_infection' }] }
  }
}

function setupInfo(cityName) {
  return { type: 'info', log: '${nb} cubes are added to ${pre_city}${city_name}${post_city} ${cubes_graf}', args: { nb: 3, city_name: cityName } }
}

function setupPackets(note = '') {
  const names = ['Vigo', 'Granada', 'A Coruña', 'Madrid', 'Albufeira', 'Alicante', 'Porto', 'Santander', 'Santiago de Compostela']
  return [packet(3, 1, ...names.map(name => ({ ...setupInfo(name), log: note || setupInfo(name).log })))]
}
