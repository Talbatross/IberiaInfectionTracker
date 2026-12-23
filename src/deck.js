import { CITIES, RATE_TRACK } from './cities.js'

// Rebuilds the infection deck from the game's entry log.
// Layers run top to bottom; the discard pile is separate.
export function buildState(entries) {
  const state = {
    layers: [{ kind: 'never-drawn', cities: CITIES.map(city => city.name) }],
    discard: [],
    epidemics: 0,
    ratePosition: 0,
    rate: RATE_TRACK[0]
  }
  for (const entry of entries) applyEntry(state, entry)
  return state
}

function applyEntry(state, entry) {
  if (entry.type === 'draw') draw(state, entry.city)
  else if (entry.type === 'epidemic') epidemic(state, entry.city)
  else if (entry.type === 'rate') moveRateMarker(state, entry.delta)
  else throw new Error(`Unknown entry: ${entry.type}`)
}

function draw(state, city) {
  const layer = state.layers.find(layer => layer.cities.includes(city))
  if (!layer) throw new Error(`${city} is not in the infection deck`)
  removeFromLayer(state, layer, city)
  state.discard.push(city)
}

// Increase, Infect (bottom card to the discard pile), Intensify (discard pile on top).
function epidemic(state, city) {
  const bottom = state.layers[state.layers.length - 1]
  if (!bottom || !bottom.cities.includes(city)) {
    throw new Error(`${city} is not in the bottom layer of the infection deck`)
  }
  state.epidemics += 1
  moveRateMarker(state, 1)
  removeFromLayer(state, bottom, city)
  state.layers.unshift({ kind: 'epidemic', cities: [...state.discard, city] })
  state.discard = []
}

function moveRateMarker(state, delta) {
  state.ratePosition = Math.min(Math.max(state.ratePosition + delta, 0), RATE_TRACK.length - 1)
  state.rate = RATE_TRACK[state.ratePosition]
}

function removeFromLayer(state, layer, city) {
  layer.cities = layer.cities.filter(name => name !== city)
  if (layer.cities.length === 0) state.layers = state.layers.filter(other => other !== layer)
}
