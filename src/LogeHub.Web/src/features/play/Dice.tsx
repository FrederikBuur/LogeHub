import type { Roll } from './meyer'

/** Where the pips sit on each face, in a 3 by 3 grid. */
const pips: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
}

const Die = ({ face }: { face: number | null }) => (
  <svg className={face === null ? 'die die-blank' : 'die'} viewBox="0 0 60 60" aria-hidden="true">
    <rect x="1" y="1" width="58" height="58" rx="12" />
    {face !== null && pips[face].map(([x, y]) => <circle key={`${x}${y}`} cx={15 + x * 15} cy={15 + y * 15} r="5.5" />)}
  </svg>
)

/** Two dice, or two blank ones before the first roll. Decorative: the roll is written below them. */
export const Dice = ({ roll, rolling }: { roll: Roll | null; rolling: boolean }) => (
  <div className={rolling ? 'dice dice-rolling' : 'dice'}>
    <Die face={roll?.[0] ?? null} />
    <Die face={roll?.[1] ?? null} />
  </div>
)
