import type { Me } from '../../api/me'
import { HighscoreGamePage, type DistanceGame } from '../highscores/HighscoreGamePage'
import { draw } from './draw'
import { metres, newRun, press, release, step, type Run } from './runner'

const game: DistanceGame<Run> = {
  key: 'runner',
  title: 'Hjem fra Logen',
  help: 'Tryk for at hoppe. Hold for at hoppe højere.',
  again: 'Kør igen',
  hint: 'Tryk her for at hoppe',
  newRun,
  step,
  press,
  release,
  releaseOnPause: true,
  metres,
  draw,
}

/** "Hjem fra Logen": the pong ball rolls home, for one player. See docs/features/side-runner.md. */
export const RunnerPage = ({ me }: { me: Me }) => <HighscoreGamePage game={game} me={me} />
