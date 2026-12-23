// BGA's numbers for the 48 cities, as its Iberia game data lists them
// (gameui.gamedatas.refs.city_ref, read from table 967183201). Index 0 is
// unused: BGA counts from 1. Its names match the tracker's spelling.
const NAMES = [
  undefined,
  'Almería', 'Badajoz', 'Cádiz', 'Ciudad Real', 'Córdoba', 'Gibraltar',
  'Granada', 'Huelva', 'Jaén', 'Málaga', 'Sevilla', 'Toledo',
  'A Coruña', 'Albufeira', 'Braga', 'Cáceres', 'Coimbra', 'Évora',
  'Lisboa', 'Ourense', 'Porto', 'Salamanca', 'Santiago de Compostela', 'Vigo',
  'Bilbao-Bilbo', 'Burgos', 'Gijón', 'Huesca', 'León', 'Pamplona',
  'San Sebastián-Donostia', 'Santander', 'Soria', 'Valladolid', 'Vitoria-Gasteiz', 'Madrid',
  'Alicante', 'Andorra la Vella', 'Barcelona', 'Cartagena', 'Cuenca', 'Girona',
  'Palma de Mallorca', 'Tarragona', 'Teruel', 'Valencia', 'Zaragoza', 'Albacete'
]

export function cityNameForBgaId(id) {
  return NAMES[Number(id)]
}
