// What the tracker and the BGA tab put in every message they send each other.
export const MESSAGE_APP = 'iberia-infection-tracker'

// boardgamearena.com and its language subdomains (en., fr., …), over https only.
export function isBgaOrigin(origin) {
  return /^https:\/\/([a-z0-9-]+\.)?boardgamearena\.com$/.test(origin)
}
