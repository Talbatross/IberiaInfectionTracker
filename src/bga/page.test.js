import { describe, it, expect, vi, afterEach } from 'vitest'
import { findIberiaGame, cityIdLookup, createSyncScheduler } from './page.js'

const gamedatas = { refs: { city_ref: { 19: { num: 19, title: 'Lisboa' }, 3: { num: 3, title: 'Cádiz' } } } }

function frame(contentWindow) {
  return { contentWindow }
}

function pageWindow({ gameui, frames = [] } = {}) {
  return { gameui, document: { querySelectorAll: () => frames } }
}

describe('finding the game on a BGA page', () => {
  it('finds it on a live game page', () => {
    const gameui = { game_name: 'iberia', table_id: 5 }
    const page = pageWindow({ gameui })
    expect(findIberiaGame(page)).toEqual({ gameWindow: page, gameui })
  })

  it("finds it inside the replay page's frame", () => {
    const gameui = { game_name: 'iberia', table_id: 5 }
    const inner = { gameui }
    const page = pageWindow({ frames: [frame({}), frame(inner)] })
    expect(findIberiaGame(page)).toEqual({ gameWindow: inner, gameui })
  })

  it('skips frames from other sites', () => {
    const foreign = { get gameui() { throw new Error('cross-origin') } }
    expect(findIberiaGame(pageWindow({ frames: [frame(foreign)] }))).toBe(null)
  })

  it('refuses another game', () => {
    expect(() => findIberiaGame(pageWindow({ gameui: { game_name: 'pandemic' } }))).toThrow(/Iberia/)
  })
})

describe('setup city names', () => {
  it('are looked up in BGA\'s city list, in English and in the page\'s language', () => {
    const translate = name => (name === 'Lisboa' ? 'Lisbonne' : name)
    const lookup = cityIdLookup(gamedatas, translate)
    expect(lookup('Lisbonne')).toBe(19)
    expect(lookup('Lisboa')).toBe(19)
    expect(lookup('Cádiz')).toBe(3)
    expect(lookup('Atlantis')).toBeUndefined()
  })

  it('still work without game data or a translator', () => {
    expect(cityIdLookup(undefined, undefined)('Lisboa')).toBeUndefined()
  })
})

describe('syncs', () => {
  afterEach(() => vi.useRealTimers())

  it('run at once, then at most one every few seconds, and never two at a time', async () => {
    vi.useFakeTimers()
    let finish
    const sync = vi.fn(() => new Promise(resolve => { finish = resolve }))
    const scheduler = createSyncScheduler({ sync, minGap: 3000 })

    scheduler.request()
    expect(sync).toHaveBeenCalledTimes(1)
    scheduler.request()
    scheduler.request()
    vi.advanceTimersByTime(3000)
    expect(sync).toHaveBeenCalledTimes(1)
    finish()
    await vi.advanceTimersByTimeAsync(0)
    expect(sync).toHaveBeenCalledTimes(2)
    finish()
    await vi.advanceTimersByTimeAsync(10000)
    expect(sync).toHaveBeenCalledTimes(2)
  })

  it('run a waiting sync when nudged, even if its timer was held back', async () => {
    vi.useFakeTimers()
    const sync = vi.fn(async () => {})
    const scheduler = createSyncScheduler({ sync, minGap: 3000, setTimer: () => {} })
    scheduler.request()
    await vi.advanceTimersByTimeAsync(0)
    scheduler.request()
    vi.setSystemTime(Date.now() + 3000)
    scheduler.nudge()
    expect(sync).toHaveBeenCalledTimes(2)
  })
})
