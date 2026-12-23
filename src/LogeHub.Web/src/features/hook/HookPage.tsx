import type { Me } from '../../api/me'
import { HighscoreGamePage, type DistanceGame } from '../highscores/HighscoreGamePage'
import { draw } from './draw'
import { metres, newRun, press, release, step, type End, type Run } from './hook'

const ENDINGS: Record<End, string> = {
  street: 'Du ramte gaden.',
  laser: 'Du ramte en laser.',
  drone: 'Du ramte en drone.',
  helicopter: 'Helikopteren fangede dig.',
}

const game: DistanceGame<Run> = {
  key: 'hook',
  title: 'Agent på krogen',
  help: 'Hold for at skyde krogen af sted. Slip for at flyve.',
  again: 'Prøv igen',
  newRun,
  step,
  press,
  release,
  // The agent keeps hanging on the rope through a pause, until the next press and release.
  releaseOnPause: false,
  metres,
  ending: (run) => (run.crash ? ENDINGS[run.crash.how] : ''),
  draw,
}

/** "Agent på krogen": an agent flees across the rooftops with a grappling hook, for one player. See docs/features/grappling-hook.md. */
export const HookPage = ({ me }: { me: Me }) => <HighscoreGamePage game={game} me={me} />
