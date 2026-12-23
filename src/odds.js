// Chance that one given city in a layer comes up in the next `rate` draws,
// when `cardsAbove` cards sit on top of the layer: min(max(r − C, 0), n) / n.
export function cityChance({ cards, cardsAbove, rate }) {
  return Math.min(Math.max(rate - cardsAbove, 0), cards) / cards
}

// Per-city chance for each layer of the deck, top to bottom.
export function layerChances(state) {
  let cardsAbove = 0
  return state.layers.map(layer => {
    const chance = cityChance({ cards: layer.cities.length, cardsAbove, rate: state.rate })
    cardsAbove += layer.cities.length
    return chance
  })
}
