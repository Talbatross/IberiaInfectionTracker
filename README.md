# Iberia Infection Tracker

A phone-friendly tracker for the infection deck in the board game Pandemic Iberia. Shows which cities are most likely to be drawn next after each epidemic.

Design: [docs/design.html](docs/design.html) · BGA sync: [docs/bga-sync-design.html](docs/bga-sync-design.html)

## Use

- Tap a city when its infection card is drawn (setup and Good Season too).
- Epidemic: tap **Epidemic**, then the city drawn from the bottom.
- **↶** undoes the last tap, back to the start of the game.
- The **⋯** menu moves the infection rate by hand and starts a new game.

Every tap is saved in the browser, so closing the page never loses the game. It works offline after the first visit.

## Board Game Arena

On a computer, the tracker can follow a Pandemic Iberia game on BGA:

1. Once: **⋯** → **Link to BGA**, and drag the **Iberia tracker** bookmark onto the bookmarks bar.
2. On a BGA Iberia game or replay, click the bookmark. The tracker opens in its own tab with the game so far, and updates itself after each infection, epidemic or undo. **Resync** rebuilds it from the full log.

Each sync replaces the tracker's game. It reads only the table's public log: the 9 setup cities, the infection draws and the epidemics.

How it works: BGA's pages only run scripts from BGA's own sites, inline code and `blob:` URLs, so the bookmark asks the tracker tab for `bga-link.js` by `postMessage` and runs it as a `blob:` script (`src/bga/bookmarklet.js`). That script (`src/bga/link.js`) fetches the table's log, turns it into entries (`src/bga/log.js`) and posts them to the tracker (`src/bgaLink.js`). The bookmark points at whichever tracker shows it, so a bookmark dragged from `npm run preview` uses the local build.

## Develop

```sh
npm install
npm run dev        # local dev server
npm run dev:host   # dev server reachable from a phone on the same network
npm test           # Vitest
npm run build      # production build in dist/
npm run preview    # serve dist/ (includes the offline service worker)
```

City colors and the infection rate track come from the official rulebook; see `src/cities.js`.

## Deploy

Publishing a GitHub release runs `.github/workflows/deploy.yml`, which tests, builds and deploys `dist/` to GitHub Pages at `/IberiaInfectionTracker/`.
