import type { Palette } from './palette'

const FLAG_LOWEST = 3
const FLAG_LEVEL = 0.62
const FLAG_LEVELS = 6
const FLAG_FONT = 0.42

/** Stands where a member's record ended. */
export type Flag = { x: number; name: string; own: boolean }

/** Draws the flags that are between `left` and `right`, on poles standing at a height of 0. */
export function drawFlags(ctx: CanvasRenderingContext2D, flags: Flag[], left: number, right: number, palette: Palette) {
  ctx.font = `600 ${FLAG_FONT}px Jost, system-ui, sans-serif`
  ctx.textBaseline = 'middle'
  // Each flag takes the lowest height where it does not cover the ones before it.
  const taken: number[] = []
  for (const { x, name, own } of [...flags].sort((a, b) => a.x - b.x)) {
    const width = ctx.measureText(name).width + 0.4
    let level = 0
    while (level < FLAG_LEVELS - 1 && (taken[level] ?? -Infinity) > x) level++
    taken[level] = x + width + 0.1
    if (x > right || x + width < left) continue

    const y = -(FLAG_LOWEST + level * FLAG_LEVEL)
    ctx.fillStyle = own ? palette.upcoming : palette.cream
    ctx.fillRect(x - 0.04, y - 0.05, 0.08, -y + 0.05)
    ctx.fillRect(x, y - 0.05, width, FLAG_LEVEL - 0.06)
    ctx.fillStyle = palette.paint
    ctx.fillText(name, x + 0.2, y + 0.24)
  }
}
