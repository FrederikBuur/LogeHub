/**
 * The rules of the lodge's Meyer with open dice, as plain functions. See docs/features/playable-games.md.
 * Everything else, such as who is losing and what is in the cup, follows from the rolls.
 */
export type Roll = [number, number]

export type MeyerPlayer = { id: string; name: string }

export type MeyerGame = {
  /** In turn order. */
  players: MeyerPlayer[]
  /** The index of the player who starts the round. */
  starter: number
  /** The starter has poured into the shared cup, so the round can begin. */
  poured: boolean
  /** The rolls of the players who are done this round, the starter first. */
  turns: Roll[][]
  /** The rolls so far of the player whose turn it is. */
  current: Roll[]
}

export const MIN_PLAYERS = 2
const STARTER_MAX_ROLLS = 3

export type RollKind = 'meyer' | 'lille-meyer' | 'pair' | 'plain'

export function rollKind([a, b]: Roll): RollKind {
  if (a === b) return 'pair'
  const low = Math.min(a, b)
  const high = Math.max(a, b)
  if (low === 1 && high === 2) return 'meyer'
  if (low === 1 && high === 3) return 'lille-meyer'
  return 'plain'
}

/** The number a roll is read as, the higher die first, e.g. 64. */
export const rollNumber = ([a, b]: Roll) => Math.max(a, b) * 10 + Math.min(a, b)

const kindRank: Record<RollKind, number> = { plain: 0, pair: 100, 'lille-meyer': 200, meyer: 300 }

/** Higher is better. */
const rollRank = (roll: Roll) => kindRank[rollKind(roll)] + rollNumber(roll)

export const newGame = (players: MeyerPlayer[], starter = 0): MeyerGame => ({
  players,
  starter,
  poured: false,
  turns: [],
  current: [],
})

/** The player in this place in the round's turn order; place 0 is the starter. */
export const playerAt = (game: MeyerGame, place: number) => game.players[(game.starter + place) % game.players.length]

export const isRoundOver = (game: MeyerGame) => game.turns.length === game.players.length

/** Nobody may roll more times than the starter did. */
export const maxRolls = (game: MeyerGame) => (game.turns.length === 0 ? STARTER_MAX_ROLLS : game.turns[0].length)

export const canRoll = (game: MeyerGame) => game.poured && !isRoundOver(game) && game.current.length < maxRolls(game)

export const addRoll = (game: MeyerGame, roll: Roll): MeyerGame =>
  canRoll(game) ? { ...game, current: [...game.current, roll] } : game

/** The player keeps the latest roll, and the turn passes on. */
export const hold = (game: MeyerGame): MeyerGame =>
  game.current.length === 0 ? game : { ...game, turns: [...game.turns, game.current], current: [] }

/** The place in the turn order of the lowest held roll. On a tie, the latest player to roll it is losing. */
export function losingPlace(game: MeyerGame): number | null {
  let losing: number | null = null
  let lowest = Infinity
  game.turns.forEach((rolls, place) => {
    const rank = rollRank(rolls[rolls.length - 1])
    if (rank <= lowest) {
      lowest = rank
      losing = place
    }
  })
  return losing
}

/** Whether keeping the latest roll would put the player in the losing position. Never for the starter: there is nobody to lose to yet. */
export const isLosingNow = (game: MeyerGame) =>
  game.turns.length > 0 && game.current.length > 0 && losingPlace(hold(game)) === game.turns.length

/** 32, the lowest roll there is. */
export const isLowestRoll = (roll: Roll) => rollNumber(roll) === 32

/** The loser starts the next round. */
export const nextRound = (game: MeyerGame): MeyerGame =>
  newGame(game.players, (game.starter + (losingPlace(game) ?? 0)) % game.players.length)

/** What this round's rolls have added. Every roll counts, also the ones that were not held. */
export function drinks(game: MeyerGame) {
  const kinds = [...game.turns, game.current].flat().map(rollKind)
  const count = (kind: RollKind) => kinds.filter((k) => k === kind).length
  return { sips: count('pair'), bigSips: count('lille-meyer'), shots: count('meyer') }
}

function rollDie(): number {
  const byte = new Uint8Array(1)
  // 252 is the highest multiple of 6 in a byte; the rest would make some faces more likely.
  do crypto.getRandomValues(byte)
  while (byte[0] >= 252)
  return (byte[0] % 6) + 1
}

export const rollDice = (): Roll => [rollDie(), rollDie()]
