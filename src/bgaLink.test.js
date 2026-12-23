import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createGame } from './game.js'
import { createBgaLink } from './bgaLink.js'
import { memoryStorage } from './test/memoryStorage.js'

const synced = [{ type: 'draw', city: 'Porto' }, { type: 'draw', city: 'Vigo' }]

function fakeWindow() {
  const listeners = []
  return {
    opener: null,
    addEventListener: (type, listener) => listeners.push(listener),
    receive(data, { origin = 'https://boardgamearena.com', source = bgaTab() } = {}) {
      for (const listener of listeners) listener({ data, origin, source })
      return source
    }
  }
}

function bgaTab() {
  return { sent: [], postMessage(message, origin) { this.sent.push({ message, origin }) } }
}

function syncMessage(entries = synced, table = '967183201') {
  return { app: 'iberia-infection-tracker', kind: 'sync', table, entries }
}

describe('the link to a BGA tab', () => {
  let storage, game, win, link

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 21, 14))
    storage = memoryStorage()
    game = createGame(storage)
    win = fakeWindow()
    link = createBgaLink({ game, storage, win, loadScript: async () => 'the bga-link.js code' })
  })

  afterEach(() => vi.useRealTimers())

  it('shows nothing for a game played at a real table', () => {
    game.draw('Madrid')
    expect(link.status).toEqual({ shown: false })
  })

  it("takes the BGA game in place of the tracker's", () => {
    game.draw('Madrid')
    win.receive(syncMessage())
    expect(game.state.discard).toEqual(['Porto', 'Vigo'])
    expect(link.status).toEqual({ shown: true, linked: true, table: '967183201', syncedAt: Date.now(), error: null })
  })

  it('accepts BGA language subdomains and nothing else', () => {
    win.receive(syncMessage(), { origin: 'https://en.boardgamearena.com' })
    expect(game.state.discard).toEqual(['Porto', 'Vigo'])
    for (const origin of ['https://evil.com', 'http://boardgamearena.com', 'https://boardgamearena.com.evil.com', 'https://evilboardgamearena.com']) {
      win.receive(syncMessage([{ type: 'draw', city: 'Madrid' }]), { origin })
    }
    expect(game.state.discard).toEqual(['Porto', 'Vigo'])
  })

  it("keeps the saved game and says so when it can't read the BGA game", () => {
    game.draw('Madrid')
    win.receive(syncMessage([{ type: 'draw', city: 'Madrid' }, { type: 'draw', city: 'Madrid' }]))
    expect(game.state.discard).toEqual(['Madrid'])
    expect(link.status.error).toBe("Couldn't read the BGA game")
    win.receive({ app: 'iberia-infection-tracker', kind: 'sync', table: '1', entries: 'nonsense' })
    expect(link.status.error).toBe("Couldn't read the BGA game")
    win.receive({ app: 'iberia-infection-tracker', kind: 'error', table: '1', message: 'no gameui' })
    expect(game.state.discard).toEqual(['Madrid'])
    win.receive(syncMessage())
    expect(link.status.error).toBe(null)
  })

  it('asks the BGA tab to send the game again on Resync', () => {
    const tab = win.receive(syncMessage(), { origin: 'https://en.boardgamearena.com' })
    link.resync()
    expect(tab.sent.at(-1)).toEqual({ message: { app: 'iberia-infection-tracker', kind: 'resend' }, origin: 'https://en.boardgamearena.com' })
  })

  it('says it is no longer linked once the BGA tab stops answering, and keeps the game', () => {
    const tab = win.receive(syncMessage())
    vi.advanceTimersByTime(5000)
    expect(tab.sent.at(-1).message.kind).toBe('ping')
    win.receive({ app: 'iberia-infection-tracker', kind: 'pong' }, { source: tab })
    vi.advanceTimersByTime(5000)
    expect(link.status.linked).toBe(true)
    const heard = []
    link.subscribe(() => heard.push(link.status.linked))
    vi.advanceTimersByTime(15000)
    expect(heard).toEqual([false])
    expect(link.status).toMatchObject({ shown: true, linked: false, table: '967183201' })
    expect(game.state.discard).toEqual(['Porto', 'Vigo'])
  })

  it('remembers the linked table after a reload, not linked until BGA reconnects', () => {
    win.receive(syncMessage())
    const reloaded = createBgaLink({ game: createGame(storage), storage, win: fakeWindow() })
    expect(reloaded.status).toEqual({ shown: true, linked: false, table: '967183201', syncedAt: Date.now(), error: null })
  })

  it('tells the BGA tab that opened it that it is ready', () => {
    const opened = fakeWindow()
    opened.opener = bgaTab()
    createBgaLink({ game: createGame(memoryStorage()), storage: memoryStorage(), win: opened })
    expect(opened.opener.sent).toEqual([{ message: { app: 'iberia-infection-tracker', kind: 'ready' }, origin: '*' }])
  })

  it("hands BGA's bookmark the script to run there", async () => {
    const tab = win.receive({ app: 'iberia-infection-tracker', kind: 'want-script' }, { origin: 'https://en.boardgamearena.com' })
    await vi.advanceTimersByTimeAsync(0)
    expect(tab.sent).toEqual([{
      message: { app: 'iberia-infection-tracker', kind: 'script', code: 'the bga-link.js code' },
      origin: 'https://en.boardgamearena.com'
    }])
    const stranger = win.receive({ app: 'iberia-infection-tracker', kind: 'want-script' }, { origin: 'https://evil.example' })
    await vi.advanceTimersByTimeAsync(0)
    expect(stranger.sent).toEqual([])
  })

  it('forgets the link on a new game', () => {
    win.receive(syncMessage())
    link.forget()
    expect(link.status).toEqual({ shown: false })
  })
})
