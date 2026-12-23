import type { Me } from '../../api/me'
import { HighscoreGamePage, type DistanceGame } from '../highscores/HighscoreGamePage'
import { draw } from './draw'
import { metres, newRun, press, release, step, type End, type Run } from './hook'

const ENDINGS: Record<End, string> = {
  sea: 'Du røg i havet.',
  heat: 'Chilien vandt. Og du fik aldrig din is.',
  iceberg: 'Du ramte et isbjerg. Endelig is, men ikke den slags!',
  chilies: 'Du ramte en stribe chili. Mere chili hjalp ikke.',
  noodles: 'Du ramte en skål nudler.',
  seagull: 'Du ramte en måge.',
}

const game: DistanceGame<Run> = {
  key: 'hook',
  title: 'ThaiTanic',
  help: 'Du har spist chili og vil have is, men her er kun mælk og creme fraiche. Hold for at svinge, slip for at flyve.',
  again: 'Prøv igen',
  hint: 'Hold her for at svinge',
  newRun,
  step,
  press,
  release,
  // The passenger keeps hanging on the rope through a pause, until the next press and release.
  releaseOnPause: false,
  metres,
  ending: (run) => (run.crash ? ENDINGS[run.crash.how] : ''),
  draw,
}

/** "ThaiTanic": a passenger full of chili swings over a sinking ship looking for ice cream, but finds only milk and creme fraiche, for one player. See docs/features/grappling-hook.md. */
export const HookPage = ({ me }: { me: Me }) => <HighscoreGamePage game={game} me={me} />
