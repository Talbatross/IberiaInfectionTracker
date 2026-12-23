# Iberia Infection Tracker

A phone-friendly tracker for the infection deck in the board game Pandemic Iberia. Shows which cities are most likely to be drawn next after each epidemic.

Design: [docs/design.html](docs/design.html)

## Use

- Tap a city when its infection card is drawn (setup and Good Season too).
- Epidemic: tap **Epidemic**, then the city drawn from the bottom.
- **↶** undoes the last tap, back to the start of the game.
- The **⋯** menu moves the infection rate by hand and starts a new game.

Every tap is saved in the browser, so closing the page never loses the game. It works offline after the first visit.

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
