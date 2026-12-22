import { useEffect, useRef, useState } from 'react'
import { getMembers, type Member } from '../../api/members'
import { Waiting } from '../../components/Waiting'
import { DialogHeader } from '../evenings/EveningDialog'
import { Dice } from './Dice'
import {
  addRoll,
  canRoll,
  drinks,
  hold,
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

const ROLL_MS = 600
const ROLL_STEP_MS = 75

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
  meyer: 'Læg et shot i taberpuljen.',
  'lille-meyer': 'Hæld en stor tår i koppen.',
  pair: 'Hæld en tår i koppen.',
  plain: null,
}

const lastRoll = (rolls: Roll[]): Roll | undefined => rolls[rolls.length - 1]

const shotsText = (shots: number) => `${shots} shot${shots === 1 ? '' : 's'}`

type Props = { game: MeyerGame | null; onChange: (game: MeyerGame | null) => void }

/** Meyer with open dice, in the popup: one screen that the players share. See docs/features/playable-games.md. */
export function MeyerPage({ game, onChange }: Props) {
  const [ending, setEnding] = useState(false)

  if (!game) return <PlayerPicker onStart={(players) => onChange(newGame(players))} />

  if (ending) {
    return (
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
    )
  }

  return <Round game={game} onChange={onChange} onEnd={() => setEnding(true)} />
}

function PlayerPicker({ onStart }: { onStart: (players: MeyerPlayer[]) => void }) {
  const [members, setMembers] = useState<Member[] | 'loading' | 'error'>('loading')
  /** In the order they were tapped, which is the turn order. */
  const [picked, setPicked] = useState<MeyerPlayer[]>([])

  useEffect(() => {
    let cancelled = false
    getMembers()
      .then((list) => !cancelled && setMembers(list))
      .catch(() => !cancelled && setMembers('error'))
    return () => {
      cancelled = true
    }
  }, [])

  const toggle = ({ id, name }: Member) =>
    setPicked((current) => (current.some((p) => p.id === id) ? current.filter((p) => p.id !== id) : [...current, { id, name }]))

  return (
    <>
      <DialogHeader section="Spil" title="Meyer" />
      {members === 'loading' ? (
        <Waiting text="Henter spillere…" />
      ) : members === 'error' ? (
        <p className="pong-lead">Spillerne kunne ikke hentes.</p>
      ) : (
        <>
          <p className="dialog-text">Hvem er med? Vælg i den rækkefølge, I sidder. Den første starter.</p>
          <ul className="meyer-players">
            {members.map((member) => {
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
    </>
  )
}

function Round({ game, onChange, onEnd }: { game: MeyerGame; onChange: (game: MeyerGame) => void; onEnd: () => void }) {
  const { rollingFaces, roll } = useDiceRoll((result) => onChange(addRoll(game, result)))
  const rolling = rollingFaces !== null

  const over = isRoundOver(game)
  const losing = losingPlace(game)
  const place = game.turns.length
  // While the dice roll, the previous roll is still the latest one in the game, so its texts are hidden.
  const latest = rolling ? undefined : lastRoll(game.current)
  const pour = latest && pourTexts[rollKind(latest)]
  const rollsUsed = game.current.length + (rolling ? 1 : 0)

  return (
    <>
      <DialogHeader section="Meyer" title={over && losing !== null ? `${playerAt(game, losing).name} taber` : playerAt(game, place).name} />

      {over && losing !== null ? (
        <LoserDrinks game={game} />
      ) : !game.poured ? (
        <p className="dialog-text">Du starter runden. Hæld op i den fælles kop.</p>
      ) : (
        <div className="meyer-turn">
          <Dice roll={rollingFaces ?? latest ?? null} rolling={rolling} />
          <div className="meyer-result" role="status">
            {latest ? (
              <>
                <strong>{rollName(latest)}</strong>
                {pour && <span className="meyer-pour">{pour}</span>}
              </>
            ) : (
              <span className="dialog-note">{rolling ? 'Terningerne ruller…' : 'Klar til at slå'}</span>
            )}
          </div>
          <p className="dialog-note">
            Slag {rollsUsed} af {maxRolls(game)}
          </p>
        </div>
      )}

      <div className="meyer-actions">
        {over ? (
          <button type="button" className="pong-button" onClick={() => onChange(nextRound(game))}>
            Næste runde
          </button>
        ) : !game.poured ? (
          <button type="button" className="pong-button" onClick={() => onChange({ ...game, poured: true })}>
            Der er hældt op
          </button>
        ) : (
          <>
            {(rolling || canRoll(game)) && (
              <button type="button" className="pong-button" disabled={rolling} onClick={roll}>
                {game.current.length === 0 ? 'Slå' : 'Slå igen'}
              </button>
            )}
            {game.current.length > 0 && (
              <button
                type="button"
                className={canRoll(game) || rolling ? 'pong-button pong-button-secondary' : 'pong-button'}
                disabled={rolling}
                onClick={() => onChange(hold(game))}
              >
                {canRoll(game) || rolling ? 'Behold' : place + 1 < game.players.length ? 'Videre til næste' : 'Se hvem der taber'}
              </button>
            )}
          </>
        )}
      </div>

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

      <button type="button" className="pong-link" onClick={onEnd}>
        Afslut spillet
      </button>
    </>
  )
}

/** What is in the shared cup and the losers' pool so far. */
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
        <dt>Taberpuljen</dt>
        <dd>{shots > 0 ? shotsText(shots) : 'Tom'}</dd>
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

/** Rolls the dice: random faces for a moment, then the result. No animation with reduced motion. */
function useDiceRoll(onResult: (roll: Roll) => void) {
  const [rollingFaces, setRollingFaces] = useState<Roll | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearInterval(timer.current), [])

  function roll() {
    const result = rollDice()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onResult(result)
      return
    }
    let steps = ROLL_MS / ROLL_STEP_MS
    setRollingFaces(rollDice())
    timer.current = window.setInterval(() => {
      steps -= 1
      if (steps > 0) {
        setRollingFaces(rollDice())
        return
      }
      window.clearInterval(timer.current)
      setRollingFaces(null)
      onResult(result)
    }, ROLL_STEP_MS)
  }

  return { rollingFaces, roll }
}
