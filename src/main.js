import './style.css'
import { createGame } from './game.js'
import { renderScreen } from './ui.js'
import { createBgaLink } from './bgaLink.js'
import { bookmarkletFor } from './bga/bookmarklet.js'

const root = document.getElementById('app')
const storage = openStorage()
const game = createGame(storage)
const trackerUrl = new URL(import.meta.env.BASE_URL, location.href).href
const link = createBgaLink({ game, storage, win: window, loadScript })
const view = { picking: false, menuOpen: false, bgaHelp: false, bookmarklet: bookmarkletFor(trackerUrl) }

game.subscribe(render)
link.subscribe(render)
render()

root.addEventListener('click', event => {
  // The bookmark is for dragging; clicking it here would run it on the tracker.
  if (event.target.closest('.bookmarklet')) return event.preventDefault()
  const button = event.target.closest('button')
  if (!button || button.disabled) return
  if (button.dataset.city) return tapCity(button.dataset.city)
  const action = actions[button.dataset.action]
  if (action) action()
})

const actions = {
  epidemic: () => {
    view.picking = true
    view.menuOpen = false
    render()
    root.querySelector('.pick-target')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  },
  cancel: () => { view.picking = false; render() },
  undo: () => game.undo(),
  resync: () => link.resync(),
  'bga-help': () => { view.bgaHelp = !view.bgaHelp; render() },
  menu: () => { view.menuOpen = !view.menuOpen; render() },
  'rate-up': () => game.adjustRate(1),
  'rate-down': () => game.adjustRate(-1),
  'new-game': () => {
    if (!confirm('Start a new game? This game will be cleared.')) return
    view.menuOpen = false
    view.picking = false
    link.forget()
    game.newGame()
  }
}

function tapCity(city) {
  if (view.picking) {
    view.picking = false
    game.epidemic(city)
  } else {
    game.draw(city)
  }
}

// The script BGA's bookmark runs. Fetched past the offline cache so a fix
// reaches the next sync, with the cached copy when offline.
async function loadScript() {
  const url = `${trackerUrl}bga-link.js`
  const response = await fetch(url, { cache: 'no-cache' }).catch(() => caches.match(url, { ignoreSearch: true }))
  if (!response?.ok) throw new Error('bga-link.js is missing')
  return response.text()
}

function render() {
  renderScreen(root, game, view, link)
}

// localStorage can throw when the browser blocks site data. The game then runs
// in memory and the save banner explains why.
function openStorage() {
  try {
    const storage = window.localStorage
    storage.getItem('probe')
    return storage
  } catch (error) {
    return {
      getItem: () => null,
      setItem: () => { throw error },
      removeItem: () => {}
    }
  }
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
}
