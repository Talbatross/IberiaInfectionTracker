import { CITIES } from '../cities.js'
import { cityNameForBgaId } from './cities.js'

// Turns a BGA Pandemic Iberia game log into the tracker's entries.
//
// Notifications are recognised by type and by the items they move, never by
// their log text, which BGA may send translated:
// - setup: the 9 "cubes are added" infos before the first infection card moves
//   (the only record of the setup cities, by name);
// - a draw: an infection card moved to the infection discard pile;
// - an epidemic's bottom card: the first such move after onEpidemic;
// - Intensify (replaceItems): only its card count is read, to check the log,
//   never where BGA says the cards went.
// undoMove takes back the latest move before it. undoRestorePoint needs nothing:
// BGA has already removed the packets it took back.

const SETUP_CITIES = 9
const trackerNames = new Set(CITIES.map(city => city.name))

export class BgaLogError extends Error {}

// The packets of a log answer, from the archive ({data:{logs}}) or from a live
// table's history ({data:{data}}).
export function packetsOf(response) {
  const packets = response?.data?.logs ?? response?.data?.data
  if (!Array.isArray(packets)) throw new BgaLogError('BGA sent no game log')
  return packets
}

export function entriesFromLog(packets, { upToPacket = Infinity, cityIdByName = () => undefined } = {}) {
  const moves = readMoves(packets.filter(packet => isPublic(packet) && Number(packet.packet_id) <= upToPacket))
  const items = moves.filter(move => !move.undone).flatMap(move => move.items)
  checkSetup(items)
  checkReshuffles(items)
  return items
    .filter(item => item.type !== 'intensify')
    .map(item => item.setupName === undefined ? item : { type: 'draw', city: setupCity(item.setupName, cityIdByName) })
}

function readMoves(packets) {
  const ordered = [...packets].sort((a, b) => Number(a.packet_id) - Number(b.packet_id))
  const moves = []
  let drawing = false
  let epidemicPending = false
  for (const packet of ordered) {
    let move = moves.findLast(other => other.id === packet.move_id)
    if (!move) moves.push(move = { id: packet.move_id, items: [], undone: false })
    for (const notif of packet.data ?? []) {
      if (notif.type === 'undoMove') {
        undoMoveBefore(moves, move)
      } else if (notif.type === 'onEpidemic') {
        epidemicPending = true
      } else if (notif.type === 'replaceItems' && movesInfectionCards(notif)) {
        move.items.push({ type: 'intensify', count: Number(notif.args.nb) })
      } else if (notif.type === 'updateItems') {
        for (const card of infectionCardsDiscarded(notif)) {
          drawing = true
          move.items.push({ type: epidemicPending ? 'epidemic' : 'draw', city: cityFromId(card.item_type_arg) })
          epidemicPending = false
        }
      } else if (notif.type === 'info' && !drawing && notif.args?.city_name && notif.args?.nb !== undefined) {
        move.items.push({ type: 'draw', setupName: notif.args.city_name })
      }
    }
  }
  return moves
}

// Each player's own channel can hold private notes; only the table's is read.
function isPublic(packet) {
  return packet.channel === undefined || packet.channel.startsWith('/table/')
}

function undoMoveBefore(moves, undoMove) {
  const undone = moves.findLast(move => move !== undoMove && !move.undone && !move.undoing)
  undoMove.undoing = true
  if (undone) undone.undone = true
}

function movesInfectionCards(notif) {
  return (notif.args?.items ?? []).some(item => item.item_type === 'card_infection')
}

function infectionCardsDiscarded(notif) {
  return (notif.args?.items ?? []).filter(item =>
    item.item_type === 'card_infection' && item.item_location === 'discard_infection')
}

function cityFromId(id) {
  const name = cityNameForBgaId(id)
  if (!name) throw new BgaLogError(`BGA's log names an unknown city ${id}`)
  return name
}

function setupCity(name, cityIdByName) {
  if (trackerNames.has(name)) return name
  const city = cityNameForBgaId(cityIdByName(name))
  if (!city) throw new BgaLogError(`BGA's log names an unknown setup city: ${name}`)
  return city
}

function checkSetup(items) {
  const setup = items.filter(item => item.setupName !== undefined)
  if (setup.length !== SETUP_CITIES) {
    throw new BgaLogError(`BGA's log shows ${setup.length} setup cities, not ${SETUP_CITIES}`)
  }
}

// At each Intensify, BGA's card count must equal the discard pile the log built.
function checkReshuffles(items) {
  let discard = 0
  for (const item of items) {
    if (item.type === 'intensify') {
      if (item.count !== discard) {
        throw new BgaLogError(`BGA's log reshuffles ${item.count} cards but shows ${discard} in the discard pile`)
      }
      discard = 0
    } else {
      discard += 1
    }
  }
}
