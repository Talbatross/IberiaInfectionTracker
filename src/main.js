import './style.css'
import { createGame } from './game.js'
import { renderScreen } from './ui.js'

const root = document.getElementById('app')
const game = createGame(openStorage())
const view = { picking: false, menuOpen: false }

game.subscribe(render)
render()

root.addEventListener('click', event => {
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
  menu: () => { view.menuOpen = !view.menuOpen; render() },
  'rate-up': () => game.adjustRate(1),
  'rate-down': () => game.adjustRate(-1),
  'new-game': () => {
    if (!confirm('Start a new game? This game will be cleared.')) return
    view.menuOpen = false
    view.picking = false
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

function render() {
  renderScreen(root, game, view)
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
      setItem: () => { throw error }
    }
  }
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
}
