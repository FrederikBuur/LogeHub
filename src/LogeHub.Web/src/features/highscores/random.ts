/** A small random number generator (mulberry32), since Math.random cannot be given a seed. */
export function randomFrom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

/** The same number between 0 and 1 for the same `n`, for details in a drawing that must keep their looks. */
export function variation(n: number) {
  const value = Math.sin(n * 127.1) * 43758.5453
  return value - Math.floor(value)
}
