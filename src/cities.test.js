import { describe, it, expect } from 'vitest'
import { CITIES } from './cities.js'

// The list agreed in docs/design.html, with the two names the board spells
// differently ("Bilbao-Bilbo", "San Sebastián-Donostia").
const designList = 'A Coruña, Albacete, Albufeira, Alicante, Almería, Andorra la Vella, Badajoz, Barcelona, Bilbao-Bilbo, Braga, Burgos, Cáceres, Cádiz, Cartagena, Ciudad Real, Coimbra, Córdoba, Cuenca, San Sebastián-Donostia, Évora, Gibraltar, Gijón, Girona, Granada, Huelva, Huesca, Jaén, León, Lisboa, Madrid, Málaga, Ourense, Palma de Mallorca, Pamplona, Porto, Salamanca, Santander, Santiago de Compostela, Sevilla, Soria, Tarragona, Teruel, Toledo, Valencia, Valladolid, Vigo, Vitoria-Gasteiz, Zaragoza'.split(', ')

describe('the infection cards', () => {
  it('are the 48 cities of the design', () => {
    expect(CITIES.map(city => city.name).sort()).toEqual([...designList].sort())
  })

  it('have 12 cities of each disease', () => {
    const counts = {}
    for (const city of CITIES) counts[city.color] = (counts[city.color] ?? 0) + 1
    expect(counts).toEqual({ blue: 12, yellow: 12, black: 12, red: 12 })
  })
})
