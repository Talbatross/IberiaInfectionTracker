import { isBgaOrigin, MESSAGE_APP } from './bga/messages.js'

const LINK_KEY = 'iberia-infection-tracker:bga'
const PING_EVERY = 5000
const LINKED_FOR = 12000
const READ_ERROR = "Couldn't read the BGA game"

// The tracker's side of BGA sync. The BGA bookmark asks for bga-link.js's code
// (`loadScript`), which BGA's page can't load from this site itself. That
// script then sends the whole game as entries; each sync replaces the tracker's
// game. The tracker pings the BGA tab so it notices when that tab is reloaded
// or closed.
export function createBgaLink({ game, storage, win, loadScript }) {
  let saved = loadLink(storage)
  let bga = null
  let lastHeard = -Infinity
  let error = null
  const listeners = []

  const link = {
    get status() {
      if (!saved && !error && !isLinked()) return { shown: false }
      return { shown: true, linked: isLinked(), table: saved?.table ?? null, syncedAt: saved?.syncedAt ?? null, error }
    },
    subscribe(listener) { listeners.push(listener) },
    resync() { send('resend') },
    forget() {
      saved = null
      bga = null
      error = null
      storage.removeItem?.(LINK_KEY)
      notify()
    }
  }

  win.addEventListener('message', event => {
    if (!isBgaOrigin(event.origin) || event.data?.app !== MESSAGE_APP) return
    if (event.data.kind === 'want-script') return sendScript(event.source, event.origin)
    bga = { tab: event.source, origin: event.origin }
    lastHeard = Date.now()
    if (event.data.kind === 'sync') applySync(event.data)
    else if (event.data.kind === 'error') fail()
    else notify()
  })

  let wasLinked = false
  setInterval(() => {
    send('ping')
    if (wasLinked !== isLinked()) notify()
  }, PING_EVERY)

  win.opener?.postMessage({ app: MESSAGE_APP, kind: 'ready' }, '*')

  function applySync({ table, entries }) {
    try {
      game.replaceEntries(validEntries(entries))
    } catch {
      return fail()
    }
    error = null
    saved = { table: String(table), syncedAt: Date.now() }
    try {
      storage.setItem(LINK_KEY, JSON.stringify(saved))
    } catch {
      // The game's own save reports a full or blocked storage.
    }
    notify()
  }

  async function sendScript(tab, origin) {
    try {
      tab.postMessage({ app: MESSAGE_APP, kind: 'script', code: await loadScript() }, origin)
    } catch {
      fail()
    }
  }

  function fail() {
    error = READ_ERROR
    notify()
  }

  function isLinked() {
    return bga !== null && Date.now() - lastHeard <= LINKED_FOR
  }

  function send(kind) {
    try {
      bga?.tab?.postMessage({ app: MESSAGE_APP, kind }, bga.origin)
    } catch {
      // The BGA tab is gone; the ping timer will show it.
    }
  }

  function notify() {
    wasLinked = isLinked()
    for (const listener of listeners) listener(link)
  }

  return link
}

function validEntries(entries) {
  if (!Array.isArray(entries)) throw new Error('No entries')
  return entries.map(entry => {
    if (!['draw', 'epidemic'].includes(entry?.type) || typeof entry.city !== 'string') throw new Error('Bad entry')
    return { type: entry.type, city: entry.city }
  })
}

function loadLink(storage) {
  try {
    const link = JSON.parse(storage.getItem(LINK_KEY))
    return typeof link?.table === 'string' && typeof link.syncedAt === 'number' ? link : null
  } catch {
    return null
  }
}
