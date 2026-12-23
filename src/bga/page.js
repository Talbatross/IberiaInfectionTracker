// Reading the BGA page that bga-link.js runs on.

// The game object is on the page itself for a live game, and inside the
// same-origin frame (/archive/archive/frame.html) on a replay page.
export function findIberiaGame(page) {
  const frames = [...page.document.querySelectorAll('iframe')].map(frame => frame.contentWindow)
  for (const gameWindow of [page, ...frames]) {
    const gameui = readGameui(gameWindow)
    if (!gameui) continue
    if (gameui.game_name !== 'iberia') throw new Error('This BGA game is not Pandemic Iberia')
    return { gameWindow, gameui }
  }
  return null
}

function readGameui(gameWindow) {
  try {
    return gameWindow?.gameui ?? null
  } catch {
    return null // A frame from another site.
  }
}

// Finds BGA's number for a city named in its log, in English or in the page's
// language (BGA translates city names with its `_` function).
export function cityIdLookup(gamedatas, translate) {
  const ids = new Map()
  for (const city of Object.values(gamedatas?.refs?.city_ref ?? {})) {
    ids.set(city.title, city.num)
    try {
      if (translate) ids.set(translate(city.title), city.num)
    } catch {
      // No translation: the English name still works.
    }
  }
  return name => ids.get(name)
}

// Runs `sync` at once when asked, then at most once every `minGap` ms, and
// never two at a time. Timers in a background tab can be held back, so a
// waiting sync also runs when nudged (on each ping from the tracker).
export function createSyncScheduler({ sync, minGap, setTimer = setTimeout }) {
  let running = false
  let waiting = false
  let lastStart = -Infinity

  function due() {
    return Date.now() - lastStart >= minGap
  }

  function run() {
    waiting = false
    running = true
    lastStart = Date.now()
    new Promise(resolve => resolve(sync()))
      .catch(() => {})
      .finally(() => {
        running = false
        if (waiting) request()
      })
  }

  function request() {
    if (!running && due()) return run()
    const firstWait = !waiting
    waiting = true
    if (!running && firstWait) setTimer(nudge, minGap - (Date.now() - lastStart))
  }

  function nudge() {
    if (waiting && !running && due()) run()
  }

  return { request, nudge }
}
