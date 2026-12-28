import { useRef, useState } from 'react'
import { countGamePlay } from '../../api/gamePlays'
import type { Member } from '../../api/members'
import { Waiting } from '../../components/Waiting'
import { prefersReducedMotion } from '../../lib/reducedMotion'
import { Link, paths } from '../../lib/router'
import { EveningDialog } from '../evenings/EveningDialog'
import type { Members } from '../evenings/useMembers'
import { Dice } from './Dice'
import {
  addRoll,
  canRoll,
  drinks,
  hold,
  isLosingNow,
  isLowestRoll,
  isRoundOver,
  losingPlace,
  maxRolls,
  MIN_PLAYERS,
  newGame,
  nextRound,
  playerAt,
  rollDice,
  rollKind,
  rollNumber,
  type MeyerGame,
  type MeyerPlayer,
  type Roll,
  type RollKind,
} from './meyer'
import type { EffectKind } from './particles'
import { RollEffect } from './RollEffect'

const pairNames = ['', 'ettere', 'toere', 'treere', 'firere', 'femmere', 'seksere']

function rollName(roll: Roll) {
  switch (rollKind(roll)) {
    case 'meyer':
      return 'Meyer'
    case 'lille-meyer':
      return 'Lille Meyer'
    case 'pair':
      return `Par i ${pairNames[roll[0]]}`
    case 'plain':
      return String(rollNumber(roll))
  }
}

const pourTexts: Record<RollKind, string | null> = {
  meyer: 'Skænk et shot til taberen.',
  'lille-meyer': 'Hæld en stor tår i koppen.',
  pair: 'Hæld en tår i koppen.',
  plain: null,
}

const lastRoll = (rolls: Roll[]): Roll | undefined => rolls[rolls.length - 1]

function effectOf(roll: Roll): EffectKind | null {
  if (isLowestRoll(roll)) return 'boo-hoo'
  const kind = rollKind(roll)
  return kind === 'plain' ? null : kind
}

const shotsText = (shots: number) => `${shots} shot${shots === 1 ? '' : 's'}`

type Props = { game: MeyerGame | null; members: Members; onChange: (game: MeyerGame | null) => void }

/** Meyer with open dice, on its own page: one screen that the players share. See docs/features/playable-games.md. */
export function MeyerPage({ game, members, onChange }: Props) {
  const [ending, setEnding] = useState(false)

  function startRound(round: MeyerGame) {
    onChange(round)
    countGamePlay(
      'meyer',
      round.players.map((player) => player.id),
    )
  }

  if (!game) return <PlayerPicker members={members} onStart={(players) => startRound(newGame(players))} />

  return (
    <>
      <Round game={game} onChange={onChange} onNextRound={() => startRound(nextRound(game))} onEnd={() => setEnding(true)} />
      {ending && (
        <EveningDialog label="Afslut spillet" onClose={() => setEnding(false)}>
          <div className="dialog-confirm" role="group" aria-labelledby="confirm-end">
            <h1 id="confirm-end" className="pong-title">
              Afslut spillet?
            </h1>
            <p className="dialog-note">Runden bliver ikke gemt.</p>
            <div className="evening-actions">
              <button
                type="button"
                className="pong-button pong-button-danger"
                onClick={() => {
                  setEnding(false)
                  onChange(null)
                }}
              >
                Ja, afslut
              </button>
              <button type="button" className="pong-button pong-button-secondary" onClick={() => setEnding(false)} autoFocus>
                Fortryd
              </button>
            </div>
          </div>
        </EveningDialog>
      )}
    </>
  )
}

function PlayerPicker({ members, onStart }: { members: Members; onStart: (players: MeyerPlayer[]) => void }) {
  /** In the order they were tapped, which is the turn order. */
  const [picked, setPicked] = useState<MeyerPlayer[]>([])

  const toggle = ({ id, name }: Member) =>
    setPicked((current) => (current.some((p) => p.id === id) ? current.filter((p) => p.id !== id) : [...current, { id, name }]))

  return (
    <div className="meyer meyer-setup">
      <div className="meyer-top">
        <Link className="pong-link" href={paths.play()}>
          ← Spil
        </Link>
      </div>
      <h1 className="pong-title">Psyko Majer</h1>
      {members.status === 'loading' ? (
        <Waiting text="Henter spillere…" />
      ) : members.status === 'error' ? (
        <p className="pong-lead">Spillerne kunne ikke hentes.</p>
      ) : (
        <>
          <p className="dialog-text">Hvem er med? Vælg i den rækkefølge, I sidder. Den første starter.</p>
          <ul className="meyer-players">
            {members.members.map((member) => {
              const place = picked.findIndex((p) => p.id === member.id)
              return (
                <li key={member.id}>
                  <button type="button" className="meyer-player" aria-pressed={place >= 0} onClick={() => toggle(member)}>
                    <span className="meyer-place">{place >= 0 && place + 1}</span>
                    {member.name}
                  </button>
                </li>
              )
            })}
          </ul>
          <button type="button" className="pong-button" disabled={picked.length < MIN_PLAYERS} onClick={() => onStart(picked)}>
            Start spillet
          </button>
        </>
      )}
    </div>
  )
}

type RoundProps = { game: MeyerGame; onChange: (game: MeyerGame) => void; onNextRound: () => void; onEnd: () => void }

function Round({ game, onChange, onNextRound, onEnd }: RoundProps) {
  /** The roll in the air. It joins the game when it lands. */
  const [thrown, setThrown] = useState<Roll | null>(null)
  /** The effect of the roll that just landed. Not kept, so a reload does not play it again. */
  const [effect, setEffect] = useState<EffectKind | null>(null)
  const table = useRef<HTMLDivElement>(null)
  const rolling = thrown !== null

  const over = isRoundOver(game)
  const losing = losingPlace(game)
  const place = game.turns.length
  // While the dice are in the air, the previous roll is still the latest one in the game, so its texts are hidden.
  const latest = rolling ? undefined : lastRoll(game.current)
  const pour = latest && pourTexts[rollKind(latest)]
  const panic = !rolling && !over && isLosingNow(game)
  const rollsUsed = game.current.length + (rolling ? 1 : 0)

  function land(roll: Roll) {
    setThrown(null)
    if (!prefersReducedMotion()) setEffect(effectOf(roll))
    onChange(addRoll(game, roll))
  }

  function roll() {
    setEffect(null)
    const result = rollDice()
    if (prefersReducedMotion()) land(result)
    else setThrown(result)
  }

  function keep() {
    setEffect(null)
    onChange(hold(game))
  }

  const shownRoll = thrown ?? latest

  return (
    <div className={['meyer', panic && 'meyer-panic', effect && `meyer-shake-${effect}`].filter(Boolean).join(' ')}>
      <div className="meyer-top">
        <Link className="pong-link" href={paths.play()}>
          ← Spil
        </Link>
        <button type="button" className="pong-link" onClick={onEnd} disabled={rolling}>
          Afslut spillet
        </button>
      </div>

      <div className="meyer-play">
        <div className="meyer-table" ref={table}>
          <h1 className="pong-title">{over && losing !== null ? `${playerAt(game, losing).name} taber` : playerAt(game, place).name}</h1>
          {over && losing !== null ? (
            <LoserDrinks game={game} />
          ) : !game.poured ? (
            <p className="meyer-drink">Du starter runden. Hæld op i den fælles kop.</p>
          ) : (
            <>
              <p className="meyer-count">
                Slag {rollsUsed} af {maxRolls(game)}
              </p>
              <div className="meyer-dice">
                {shownRoll && <Dice roll={shownRoll} rolling={rolling} onLanded={() => thrown && land(thrown)} table={table} />}
              </div>
              <div className="meyer-result" role="status">
                {latest ? (
                  <>
                    <strong>{rollName(latest)}</strong>
                    {pour && <span>{pour}</span>}
                    {panic && <span className="meyer-alarm">Panik! Du taber lige nu</span>}
                  </>
                ) : (
                  !rolling && <span>Klar til at slå</span>
                )}
              </div>
            </>
          )}
        </div>

        <div className="meyer-actions">
          {over ? (
            <button type="button" className="pong-button" onClick={onNextRound}>
              Næste runde
            </button>
          ) : !game.poured ? (
            <button type="button" className="pong-button" onClick={() => onChange({ ...game, poured: true })}>
              Der er hældt op
            </button>
          ) : (
            <>
              {canRoll(game) && (
                <button type="button" className="pong-button" disabled={rolling} onClick={roll}>
                  {game.current.length === 0 ? 'Slå' : 'Slå igen'}
                </button>
              )}
              {game.current.length > 0 && (
                <button
                  type="button"
                  className={canRoll(game) ? 'pong-button pong-button-secondary' : 'pong-button'}
                  disabled={rolling}
                  onClick={keep}
                >
                  {canRoll(game) ? 'Behold' : place + 1 < game.players.length ? 'Videre til næste' : 'Se hvem der taber'}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="meyer-side">
        {!over && <Pot game={game} />}
        <ol className="meyer-standings board-box">
          {game.players.map((_, i) => {
            const held = game.turns[i] && lastRoll(game.turns[i])
            return (
              <li key={playerAt(game, i).id} aria-current={!over && i === place ? 'true' : undefined}>
                <span className="meyer-standing-name">{playerAt(game, i).name}</span>
                {i === losing && <span className="meyer-losing">{over ? 'Taber' : 'Taber lige nu'}</span>}
                <span className="meyer-held">{held ? rollName(held) : '–'}</span>
              </li>
            )
          })}
        </ol>
      </div>

      {panic && <div className="meyer-vignette" aria-hidden="true" />}
      {effect && <RollEffect key={game.current.length} kind={effect} table={table} />}
    </div>
  )
}

/** What is in the shared cup and how many shots wait for the loser. */
function Pot({ game }: { game: MeyerGame }) {
  const { sips, bigSips, shots } = drinks(game)
  const cup = [
    sips > 0 && `${sips} ${sips === 1 ? 'tår' : 'tårer'}`,
    bigSips > 0 && `${bigSips} ${bigSips === 1 ? 'stor tår' : 'store tårer'}`,
  ].filter(Boolean)
  return (
    <dl className="meyer-pot">
      <div>
        <dt>Lagt i koppen</dt>
        <dd>{cup.length > 0 ? cup.join(' og ') : 'Intet endnu'}</dd>
      </div>
      <div>
        <dt>Shots</dt>
        <dd>{shotsText(shots)}</dd>
      </div>
    </dl>
  )
}

function LoserDrinks({ game }: { game: MeyerGame }) {
  const { shots } = drinks(game)
  return (
    <p className="meyer-drink" role="status">
      Drik den fælles kop{shots > 0 && ` og ${shotsText(shots)}`}. Du starter næste runde.
    </p>
  )
}
