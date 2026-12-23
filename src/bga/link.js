// bga-link.js: run by the bookmark on a BGA Pandemic Iberia page, which first
// sets window.iberiaTrackerUrl and window.iberiaTrackerTab (see bookmarklet.js).
// It reads the table's game log (as the signed-in player, from BGA's own
// address), turns it into the tracker's entries and sends them to the tracker
// tab. It then resends after each infection draw, epidemic, intensify or undo,
// and whenever the tracker asks. It never acts in the game.
import { entriesFromLog, packetsOf } from './log.js'
import { MESSAGE_APP } from './messages.js'
import { findIberiaGame, cityIdLookup, createSyncScheduler } from './page.js'

const TRACKER_ORIGIN = new URL(window.iberiaTrackerUrl).origin
const MIN_SYNC_GAP = 3000
const WATCHED_NOTIFICATIONS = ['updateItems', 'replaceItems', 'onEpidemic', 'undoMove', 'undoRestorePoint']

if (window.iberiaTrackerLink) window.iberiaTrackerLink.relink()
else window.iberiaTrackerLink = start()

function start() {
  let tracker = window.iberiaTrackerTab ?? null
  let game = null
  try {
    game = currentGame(null)
  } catch (error) {
    report(error)
    return { relink() { window.iberiaTrackerLink = start() } }
  }

  const table = String(game.gameui.table_id)
  const scheduler = createSyncScheduler({ sync, minGap: MIN_SYNC_GAP })

  window.addEventListener('message', event => {
    if (event.origin !== TRACKER_ORIGIN || event.data?.app !== MESSAGE_APP) return
    tracker = event.source
    if (event.data.kind === 'ping') {
      send({ kind: 'pong' })
      try {
        refreshGame()
      } catch {
        // The replay's frame is reloading; the next ping or sync finds it.
      }
      scheduler.nudge()
    } else if (event.data.kind === 'ready' || event.data.kind === 'resend') {
      scheduler.request()
    }
  })

  scheduler.request()

  async function sync() {
    try {
      const { gameWindow, gameui } = refreshGame()
      const packets = await fetchLog(gameWindow, table)
      const entries = entriesFromLog(packets, {
        upToPacket: replayPosition(gameWindow, gameui),
        cityIdByName: cityIdLookup(gameui.gamedatas, gameWindow._)
      })
      send({ kind: 'sync', table, entries })
    } catch (error) {
      tellTracker(error)
    }
  }

  // A replay reloads its frame when the player jumps back, so the game is
  // looked up again on each sync and ping, and its notifications followed anew.
  function refreshGame() {
    game = currentGame(game)
    return game
  }

  function currentGame(previous) {
    const found = findIberiaGame(window)
    if (!found) throw new Error('Open a Pandemic Iberia game or replay on BGA first')
    if (found.gameWindow === previous?.gameWindow) return previous
    followNotifications(found.gameWindow)
    return found
  }

  function followNotifications(gameWindow) {
    for (const type of WATCHED_NOTIFICATIONS) {
      gameWindow.dojo.subscribe(type, notif => {
        if (type !== 'updateItems' || movesInfectionCard(notif)) scheduler.request()
      })
    }
  }

  function tellTracker(error) {
    console.warn('Iberia Infection Tracker:', error)
    send({ kind: 'error', message: String(error?.message ?? error) })
  }

  function send(message) {
    try {
      tracker?.postMessage({ app: MESSAGE_APP, table, ...message }, TRACKER_ORIGIN)
    } catch {
      // The tracker tab was closed; the next click on the bookmark reopens it.
    }
  }

  return {
    relink() {
      tracker = window.iberiaTrackerTab ?? tracker
      scheduler.request()
    }
  }
}

function movesInfectionCard(notif) {
  return (notif?.args?.items ?? []).some(item => item.item_type === 'card_infection')
}

function report(error) {
  console.warn('Iberia Infection Tracker:', error)
  const message = String(error?.message ?? error)
  try {
    window.iberiaTrackerTab?.postMessage({ app: MESSAGE_APP, kind: 'error', message }, TRACKER_ORIGIN)
  } catch {
    // No tracker tab to tell.
  }
  alert(`Iberia Infection Tracker: ${message}`)
}

// The archive log serves finished games and replays. A table still in play may
// only answer on its game server's history address, so that is the fallback.
async function fetchLog(gameWindow, table) {
  const token = gameWindow.bgaConfig?.requestToken ?? window.bgaConfig?.requestToken
  const headers = token ? { 'X-Request-Token': token } : {}
  try {
    return packetsOf(await getJson(`/archive/archive/logs.html?table=${table}&translated=true`, headers))
  } catch (archiveError) {
    const server = gameWindow.location.pathname.match(/^\/(\d+)\/(\w+)/)
    if (!server) throw archiveError
    const [, number, game] = server
    return packetsOf(await getJson(`/${number}/${game}/${game}/notificationHistory.html?table=${table}&from=0&privateinc=1&history=1`, headers))
  }
}

async function getJson(url, headers) {
  const response = await fetch(url, { credentials: 'include', headers })
  if (!response.ok) throw new Error(`BGA answered ${response.status}`)
  return response.json()
}

// On a replay, only the packets already shown count; live, the whole log does.
function replayPosition(gameWindow, gameui) {
  if (!gameWindow.g_archive_mode) return Infinity
  const last = Number(gameui.notifqueue?.last_packet_id)
  return Number.isFinite(last) ? last : Infinity
}
