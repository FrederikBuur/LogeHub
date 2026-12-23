import type { Me } from '../../api/me'
import { HighscoreGamePage, type DistanceGame } from '../highscores/HighscoreGamePage'
import { draw } from './draw'
import { metres, newRun, press, release, step, type End, type Run } from './hook'

const ENDINGS: Record<End, string> = {
  sea: 'Du røg i havet.',
  heat: 'Chilien vandt. Du nåede ikke en is i tide.',
  iceberg: 'Du ramte et isbjerg. Det var ikke den slags is!',
  chilies: 'Du ramte en stribe chili. Mere chili hjalp ikke.',
  noodles: 'Du ramte en skål nudler.',
  seagull: 'Du ramte en måge.',
}

const game: DistanceGame<Run> = {
  key: 'hook',
  title: 'ThaiTanic',
  help: 'Du har spist chili og skal finde is, før det brænder helt på. Hold for at svinge, slip for at flyve.',
  again: 'Prøv igen',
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

/** "ThaiTanic": a passenger full of chili swings over a sinking ship to find ice cream, for one player. See docs/features/grappling-hook.md. */
export const HookPage = ({ me }: { me: Me }) => <HighscoreGamePage game={game} me={me} />
