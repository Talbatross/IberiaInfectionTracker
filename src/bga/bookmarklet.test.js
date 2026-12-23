import { describe, it, expect } from 'vitest'
import { bookmarkletFor } from './bookmarklet.js'

const TRACKER = 'https://talbatross.github.io/IberiaInfectionTracker/'
const APP = 'iberia-infection-tracker'

describe('the BGA bookmark', () => {
  const href = bookmarkletFor(TRACKER)

  it('is a javascript: link to whichever tracker shows it, such as a local build', () => {
    expect(href.startsWith('javascript:')).toBe(true)
    expect(decodeURIComponent(href)).toContain(`'${TRACKER}'`)
    expect(decodeURIComponent(bookmarkletFor('http://localhost:4173/IberiaInfectionTracker/'))).toContain("'http://localhost:4173/IberiaInfectionTracker/'")
  })

  it('opens the tracker in a new tab', () => {
    const tab = { location: { href: 'about:blank' }, sent: [], postMessage(message, origin) { this.sent.push({ message, origin }) } }
    const page = bgaPage(tab)
    run(href, page)
    expect(page.opened).toEqual([['', APP]])
    expect(tab.location.href).toBe(TRACKER)
    expect(page.iberiaTrackerTab).toBe(tab)
    expect(page.iberiaTrackerUrl).toBe(TRACKER)
  })

  it('reuses the tracker tab already open and asks it for the BGA script', () => {
    const tab = trackerTab()
    run(href, bgaPage(tab))
    expect(tab.sent).toEqual([{ message: { app: APP, kind: 'want-script' }, origin: 'https://talbatross.github.io' }])
  })

  it('asks again when a freshly opened tracker says it is ready', () => {
    const tab = trackerTab()
    const page = bgaPage(tab)
    run(href, page)
    page.receive({ app: APP, kind: 'ready' }, 'https://talbatross.github.io', tab)
    expect(tab.sent).toHaveLength(2)
  })

  it("runs the script only from the tracker's site, once", () => {
    const page = bgaPage(trackerTab())
    run(href, page)
    page.receive({ app: APP, kind: 'script', code: 'evil()' }, 'https://evil.example')
    expect(page.scripts).toEqual([])
    page.receive({ app: APP, kind: 'script', code: 'link()' }, 'https://talbatross.github.io')
    page.receive({ app: APP, kind: 'script', code: 'link()' }, 'https://talbatross.github.io')
    expect(page.scripts).toEqual(['link()'])
  })

  it('relinks the script already running instead of loading it twice', () => {
    const page = bgaPage(trackerTab())
    let relinked = 0
    page.iberiaTrackerLink = { relink: () => { relinked += 1 } }
    run(href, page)
    expect(relinked).toBe(1)
    expect(page.listeners).toEqual([])
  })
})

function trackerTab() {
  return {
    location: { get href() { throw new Error('cross-origin') } },
    sent: [],
    postMessage(message, origin) { this.sent.push({ message, origin }) }
  }
}

// A stand-in for the BGA page's window: it records opened tabs, message
// listeners and the code of the scripts it is asked to run.
function bgaPage(tab) {
  const page = {
    opened: [],
    listeners: [],
    scripts: [],
    open(url, name) { page.opened.push([url, name]); return tab },
    addEventListener(type, listener) { page.listeners.push(listener) },
    removeEventListener(type, listener) { page.listeners = page.listeners.filter(other => other !== listener) },
    receive(data, origin, source = tab) { for (const listener of [...page.listeners]) listener({ data, origin, source }) },
    alert() {},
    document: {
      head: { appendChild: script => page.scripts.push(script.src.code) },
      createElement: () => ({})
    },
    URL: Object.assign(function (url) { return new URL(url) }, { createObjectURL: blob => blob }),
    Blob: function ([code]) { return { code } }
  }
  return page
}

function run(href, page) {
  const code = decodeURIComponent(href.slice('javascript:'.length))
  new Function('window', 'document', 'URL', 'Blob', 'addEventListener', 'removeEventListener', 'alert', code)(
    page, page.document, page.URL, page.Blob,
    page.addEventListener, page.removeEventListener, page.alert)
}
