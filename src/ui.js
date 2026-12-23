import { cityColor, compareCityNames, RATE_TRACK } from './cities.js'
import { layerChances } from './odds.js'

// Renders the whole screen from the game state. `view.picking` is true while
// the player is choosing the bottom card of an epidemic; `view.menuOpen` shows
// the menu.
export function renderScreen(root, game, view) {
  const { state } = game
  const chances = layerChances(state)
  const deckSize = state.layers.reduce((sum, layer) => sum + layer.cities.length, 0)

  root.innerHTML = `
    ${game.saveError ? `<div class="banner" role="alert">This game could not be saved (${escape(game.saveError)}). Keep this page open.</div>` : ''}
    <header class="stats">
      <span>Epidemics ${state.epidemics} · Rate ${state.rate}</span>
      <span>Deck ${deckSize} · Discard ${state.discard.length}</span>
      <button class="menu-button" data-action="menu" aria-label="Menu" aria-expanded="${view.menuOpen}">⋯</button>
    </header>
    ${view.menuOpen ? renderMenu(state) : ''}
    <main class="layers ${view.picking ? 'picking' : ''}">
      ${state.layers.map((layer, index) => renderLayer(state, layer, index, chances[index], view)).join('')}
      ${renderDiscard(state)}
    </main>
    <footer class="actions">
      ${view.picking
        ? `<div class="pick-hint">Tap the city drawn from the bottom</div>
           <button class="cancel" data-action="cancel">Cancel</button>`
        : `<button class="epidemic" data-action="epidemic" ${state.layers.length ? '' : 'disabled'}>Epidemic</button>
           <button class="undo" data-action="undo" aria-label="Undo" ${game.canUndo ? '' : 'disabled'}>↶</button>`}
    </footer>
  `
}

function renderMenu(state) {
  return `
    <div class="menu" role="menu">
      <div class="menu-row">
        <span>Infection rate</span>
        <button data-action="rate-down" aria-label="Rate down" ${state.ratePosition === 0 ? 'disabled' : ''}>−</button>
        <strong>${state.rate}</strong>
        <button data-action="rate-up" aria-label="Rate up" ${state.ratePosition === RATE_TRACK.length - 1 ? 'disabled' : ''}>+</button>
      </div>
      <button class="menu-new" data-action="new-game">New game</button>
    </div>
  `
}

function renderLayer(state, layer, index, chance, view) {
  const isTop = index === 0
  const isBottom = index === state.layers.length - 1
  const tappable = !view.picking || isBottom
  const classes = ['layer', chance > 0 ? 'live' : 'later', isTop && chance > 0 ? 'top' : '', view.picking && isBottom ? 'pick-target' : '']
  return `
    <section class="${classes.join(' ')}">
      <h2><span>${layerTitle(layer, index, isBottom)}</span><span>${layer.cities.length} · ${chanceText(chance)}</span></h2>
      <div class="cities">${cityButtons(layer.cities, tappable)}</div>
      ${isBottom ? '<p class="note">The next epidemic\'s bottom card comes from here.</p>' : ''}
    </section>
  `
}

function renderDiscard(state) {
  return `
    <section class="layer discard">
      <h2><span>Discard pile: safe until next epidemic</span><span>${state.discard.length}</span></h2>
      <div class="cities">${state.discard.length ? cityButtons(state.discard, false) : '<p class="note">Empty</p>'}</div>
    </section>
  `
}

function layerTitle(layer, index, isBottom) {
  if (layer.kind === 'never-drawn') return 'Never drawn'
  if (index === 0) return '▲ Top of deck: next up'
  if (isBottom) return 'Bottom of deck'
  return `Layer ${index + 1}: older epidemic`
}

function chanceText(chance) {
  if (chance === 0) return '0% this turn'
  if (chance < 0.01) return '<1% each'
  return `${Math.round(chance * 100)}% each`
}

function cityButtons(cities, tappable) {
  return [...cities].sort(compareCityNames).map(city => `
    <button class="city ${cityColor(city)}" data-city="${escape(city)}" ${tappable ? '' : 'disabled'}>${escape(city)}</button>
  `).join('')
}

function escape(text) {
  return String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)
}
