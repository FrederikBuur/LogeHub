const NAMES = {
  wood: '--wood',
  woodLight: '--wood-light',
  green: '--green',
  greenDark: '--green-dark',
  cupRed: '--cup-red',
  cupRedDark: '--cup-red-dark',
  paint: '--paint',
  cream: '--cream',
  floor: '--floor',
  card: '--card',
  upcoming: '--upcoming',
  event: '--event',
  warning: '--warning',
  white: '--on-color',
}

export type Palette = Record<keyof typeof NAMES, string>

/** The colours from index.css, for drawing on a canvas. */
export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element)
  return Object.fromEntries(Object.entries(NAMES).map(([name, variable]) => [name, style.getPropertyValue(variable).trim()])) as Palette
}
