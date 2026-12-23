// The 48 infection cards and their disease colors.
//
// Source: the board pictured in the official rulebook, pages 2–3 (Setup), read
// from page renders of
// https://cdn.svc.asmodee.net/production-zman/uploads/2024/10/zm7120_rules_web.pdf
// Names are spelled as the board labels them. Each disease has 12 cities.
// Four cities sit under a pawn in that picture, so their color is read from the
// visible rim and the 12-per-disease count: Gijón, Braga, Soria and Albacete.

export const DISEASE_COLORS = ['blue', 'yellow', 'black', 'red']

export const CITIES = [
  { name: 'A Coruña', color: 'blue' },
  { name: 'Albacete', color: 'yellow' },
  { name: 'Albufeira', color: 'blue' },
  { name: 'Alicante', color: 'yellow' },
  { name: 'Almería', color: 'black' },
  { name: 'Andorra la Vella', color: 'yellow' },
  { name: 'Badajoz', color: 'black' },
  { name: 'Barcelona', color: 'yellow' },
  { name: 'Bilbao-Bilbo', color: 'red' },
  { name: 'Braga', color: 'blue' },
  { name: 'Burgos', color: 'red' },
  { name: 'Cáceres', color: 'blue' },
  { name: 'Cádiz', color: 'black' },
  { name: 'Cartagena', color: 'yellow' },
  { name: 'Ciudad Real', color: 'black' },
  { name: 'Coimbra', color: 'blue' },
  { name: 'Córdoba', color: 'black' },
  { name: 'Cuenca', color: 'yellow' },
  { name: 'Évora', color: 'blue' },
  { name: 'Gibraltar', color: 'black' },
  { name: 'Gijón', color: 'red' },
  { name: 'Girona', color: 'yellow' },
  { name: 'Granada', color: 'black' },
  { name: 'Huelva', color: 'black' },
  { name: 'Huesca', color: 'red' },
  { name: 'Jaén', color: 'black' },
  { name: 'León', color: 'red' },
  { name: 'Lisboa', color: 'blue' },
  { name: 'Madrid', color: 'red' },
  { name: 'Málaga', color: 'black' },
  { name: 'Ourense', color: 'blue' },
  { name: 'Palma de Mallorca', color: 'yellow' },
  { name: 'Pamplona', color: 'red' },
  { name: 'Porto', color: 'blue' },
  { name: 'Salamanca', color: 'blue' },
  { name: 'San Sebastián-Donostia', color: 'red' },
  { name: 'Santander', color: 'red' },
  { name: 'Santiago de Compostela', color: 'blue' },
  { name: 'Sevilla', color: 'black' },
  { name: 'Soria', color: 'red' },
  { name: 'Tarragona', color: 'yellow' },
  { name: 'Teruel', color: 'yellow' },
  { name: 'Toledo', color: 'black' },
  { name: 'Valencia', color: 'yellow' },
  { name: 'Valladolid', color: 'red' },
  { name: 'Vigo', color: 'blue' },
  { name: 'Vitoria-Gasteiz', color: 'red' },
  { name: 'Zaragoza', color: 'yellow' }
]

// Infection Rate Track, left to right (rulebook page 3). The marker starts on
// the left-most space.
export const RATE_TRACK = [2, 2, 2, 3, 3, 4, 4]

const colorByName = new Map(CITIES.map(city => [city.name, city.color]))

export function cityColor(name) {
  return colorByName.get(name)
}

export function compareCityNames(a, b) {
  return a.localeCompare(b, 'es', { sensitivity: 'base' })
}
