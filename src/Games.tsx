import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, Heart, Images, MailOpen, Puzzle, RotateCcw, ScanEye, Shuffle, Sparkles, Star } from 'lucide-react'
import type { ModuleProps } from './types'
import { fragmentModules, gameText as t } from './gameText'
import { formatNumber as num } from './numbers'
import './games.css'
import {chapterText as ch} from './chapterText'

type Game = keyof typeof t.titles
type PlayProps = Pick<ModuleProps, 'photos' | 'sound'> & { win: () => void }
const games = {
  puzzle: Puzzle,
  pairs: Images,
  quiz: Sparkles,
  guess: ScanEye,
  treasure: Heart,
}

function shuffle<T>(input: T[]) {
  const items = input.slice()
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = items[i]
    items[i] = items[j]
    items[j] = tmp
  }
  return items
}

function scramble() {
  const pieces = shuffle(Array.from({ length: 9 }, (_, i) => i))
  if (pieces.every((piece, i) => piece === i)) pieces.push(pieces.shift()!)
  return pieces
}

function PhotoPuzzle({ photos, pickedId, sound, win }: PlayProps & { pickedId: string }) {
  const [pieces, setPieces] = useState(scramble)
  const [moves, setMoves] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [preview, setPreview] = useState(false)
  const photo = photos.find(p => p.id === pickedId) ?? photos[0]
  if (!photo) return <p>{t.noPhotos}</p>
  const ratio = Math.min(1.5, Math.max(0.7, photo.width / photo.height))

  function choose(i: number) {
    if (selected === undefined || selected === i) {
      sound(1)
      setSelected(i === selected ? undefined : i)
      return
    }
    const next = pieces.slice()
    next[selected] = pieces[i]
    next[i] = pieces[selected]
    setPieces(next)
    setMoves(count => count + 1)
    setSelected(undefined)
    if (next.every((piece, index) => piece === index)) win()
    else sound(2)
  }

  return <>
    <div className="g7-board" dir="ltr" style={{ aspectRatio: ratio, width: 'min(100%, 640px, ' + 51 * ratio + 'svh)' }}>
      {preview ? <img className="g7-preview" src={photo.src} alt={t.picture} /> :
        pieces.map((piece, i) => (
          <button key={piece} aria-pressed={selected === i} aria-label={t.tile + ' ' + num(i + 1)}
            onClick={() => choose(i)}>
            <img draggable={false} src={photo.src} alt="" style={{
              left: -(piece % 3) * 100 + '%', top: -Math.floor(piece / 3) * 100 + '%',
            }} />
          </button>
        ))}
    </div>
    <div className="g7-tools">
      <button onClick={() => setPreview(!preview)} aria-pressed={preview}><Eye size={16} />{preview ? t.hide : t.peek}</button>
      <span>{t.swaps} {num(moves)}</span>
      <button onClick={() => {
        setPieces(scramble())
        setMoves(0)
        setPreview(false)
        setSelected(undefined)
        sound(0)
      }}><Shuffle size={16} />{t.shuffle}</button>
    </div>
  </>
}

function Pairs({ photos, win, sound }: PlayProps) {
  const [cards] = useState(() => {
    const sample = shuffle(photos).slice(0, 6)
    return shuffle([...sample, ...sample])
  })
  const [flipped, setFlipped] = useState<number[]>([])
  const [matched, setMatched] = useState<string[]>([])
  useEffect(() => {
    if (flipped.length !== 2) return
    const timer = setTimeout(() => setFlipped([]), 1100)
    return () => clearTimeout(timer)
  }, [flipped])

  function flip(i: number) {
    if (flipped.length >= 2 || flipped.includes(i)) return
    if (flipped.length && cards[flipped[0]].id === cards[i].id) {
      const matches = [...matched, cards[i].id]
      setMatched(matches)
      setFlipped([])
      if (matches.length * 2 === cards.length) win()
      else sound(4)
    } else {
      setFlipped([...flipped, i])
      sound(1)
    }
  }
  if (cards.length < 4) return <p>{t.needPhotos}</p>

  return <>
    <div className="g7-pairs">
      {cards.map((photo, i) => {
        const paired = matched.includes(photo.id)
        const visible = flipped.includes(i) || paired
        return <button key={i} onClick={() => flip(i)} disabled={paired}
          aria-label={t.card + ' ' + num(i + 1) + (visible ? ' · ' + t.picture + ' ' + num(cards.indexOf(photo) + 1) : '')}
          aria-pressed={visible}>
          <span className="g7-card"><Star size={23} /></span>
          <span className="g7-face">
            <img src={photo.thumb} alt="" />{paired && <Check size={18} />}
          </span>
        </button>
      })}
    </div>
    <div className="g7-count" aria-live="polite">{t.matched} <bdi>{num(matched.length)} / {num(cards.length / 2)}</bdi></div>
  </>
}

function Questions({ photos, quiz, guess, win, sound }: PlayProps & {
  quiz: ModuleProps['config']['quiz']
  guess: boolean
}) {
  const [index, setIndex] = useState(0)
  const [tried, setTried] = useState<number[]>([])
  const [rounds] = useState(() => {
    if (guess) {
      return shuffle(photos).slice(0, 3).map(target => {
        const options = shuffle([target, ...shuffle(photos.filter(p => p.id !== target.id)).slice(0, 2)])
        return { question: target.src, answers: options.map(p => p.thumb), correct: options.indexOf(target) }
      })
    }
    return quiz.filter(q => q.question.trim() && q.answers.length > 1 && q.answers.every(a => a.trim()) && q.answers[q.correct])
  })
  if (guess && photos.length < 2) return <p>{t.needPhotos}</p>
  if (!rounds.length) return <p>{t.noQuiz}</p>
  const { question, answers, correct } = rounds[index]
  const solved = tried.includes(correct)
  const last = index === rounds.length - 1

  return <div className={'g7-round ' + (guess ? 'g7-guess' : 'g7-quiz')}>
    <div className="g7-count"><bdi>{num(index + 1)} / {num(rounds.length)}</bdi></div>
    {guess ? <div className="g7-lens">
      <img src={question} alt={t.detail} style={{ transform: solved ? 'none' : 'scale(2.5)' }} />
    </div> : <h3>{question}</h3>}
    <div className="g7-answers">
      {answers.map((answer, i) => <button key={index + '-' + i}
        className={tried.includes(i) ? i === correct ? 'is-correct' : 'is-wrong' : ''}
        disabled={solved || tried.includes(i)}
        onClick={() => {
          sound(i === correct ? 4 : 0)
          setTried([...tried, i])
          if (i === correct && last) win()
        }}>
        {guess ? <img src={answer} alt={t.picture + ' ' + num(i + 1)} /> : answer}
        {solved && i === correct && <Check size={18} />}
      </button>)}
    </div>
    <div className="g7-tools" aria-live="polite">
      {solved ? <>
        <span>{t.right}</span>
        <button onClick={() => { setIndex(index + 1); setTried([]) }}>{t.next}<ArrowLeft size={16} /></button>
      </> : tried.length ? t.wrong : ''}
    </div>
  </div>
}

// All six paths tile one heart. Pieces are filled in the same order as the destinations.
const heartParts = [
  'M100 58 C66 2 4 27 10 81 L100 88 Z',
  'M100 58 C134 2 196 27 190 81 L100 88 Z',
  'M10 81 Q12 102 49 136 L100 88 Z',
  'M190 81 Q188 102 151 136 L100 88 Z',
  'M49 136 L100 180 V88 Z',
  'M151 136 L100 180 V88 Z',
]

function Treasure({ fragments, labels, go, win }: { fragments: string[], labels: ModuleProps['config']['labels'], go: ModuleProps['go'], win: () => void }) {
  const found = fragmentModules.filter(m => fragments.includes(m)).length
  return <>
    <svg className="g7-heart" viewBox="0 0 200 200" role="img" aria-label={t.heart}>
      {heartParts.map((d, i) => <path d={d} key={i} fill={fragments.includes(fragmentModules[i]) ? 'var(--rose)' : '#ffac9e12'} />)}
    </svg>
    <div className="g7-count">{t.heart} <bdi>{num(found)} / {num(fragmentModules.length)}</bdi></div>
    {found === fragmentModules.length ?
      <button className="g7-gold" onClick={win}><MailOpen size={19} />{t.treasure}</button> :
      <div className="g7-locations">{fragmentModules.map(id => {
        const done = fragments.includes(id)
        return <button key={id} disabled={done} onClick={() => go(id)}>
          {labels[id]}{done ? <Check size={17} aria-label={t.collected} /> : <ArrowLeft size={17} aria-label={t.seek} />}
        </button>
      })}</div>}
  </>
}

export default function Games({ photos, sound, config, progress, updateProgress, go, reduced, light }: ModuleProps) {
  const [game, setGame] = useState<Game>()
  const [reward, setReward] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const finished = progress.won
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    title.current?.closest('.g7')?.scrollIntoView({ block: 'nearest' })
  }, [game, reward])

  function win() {
    if (!game) return
    if (!finished.includes(game)) updateProgress({ won: [...finished, game] })
    sound(6)
    setReward(true)
  }
  const common = { photos, sound, win }
  const alreadyWon = game && finished.includes(game)
  const puzzlePhoto = photos.find(p => p.id === config.puzzleId) ?? photos[0]

  return <section dir="rtl" className={'g7' + (reduced || light ? ' g7-still' : '')}>
    {!game ? <div className="g7-menu g7-enter">
      <h2 tabIndex={-1} ref={title}>{t.heading}</h2>
      <p>{t.intro}</p>
      <div className="g7-list">
        {(Object.keys(games) as Game[]).map((id, i) => {
          const Icon = games[id]
          const done = finished.includes(id)
          return <button key={id} onClick={() => { sound(i); setGame(id); setReward(done) }}>
            <span className="g7-number">{num(i + 1)}</span>
            <span className="g7-emblem"><Icon strokeWidth={1.25} /></span>
            <strong>{t.titles[id]}</strong>
            {done ? <Check size={18} aria-label={t.done} /> : <ArrowLeft size={18} />}
          </button>
        })}
      </div>
      <div className="paired-links">
        {(['stars','gaze','mission'] as const).map(s=><button key={s} className="soft gold" onClick={()=>go(s)}>{ch.names[s]}</button>)}
      </div>
    </div> : <>
      <div className="g7-tools g7-nav">
        <button onClick={() => { setGame(undefined); setReward(false) }}><ArrowRight size={16} />{t.goBack}</button>
        {!reward && alreadyWon && <button onClick={() => setReward(true)}><MailOpen size={16} />{t.readReward}</button>}
      </div>
      {reward ? <div className="g7-reward g7-enter">
        <Sparkles size={32} />
        <h2 tabIndex={-1} ref={title}>{t.complete}</h2>
        <p>{t.found}</p>
        {game === 'puzzle' && puzzlePhoto && <img src={puzzlePhoto.src} alt={t.picture} />}
        <blockquote>{t.rewards[game]}</blockquote>
        {game !== 'treasure' && <button className="g7-gold" onClick={() => setReward(false)}><RotateCcw size={17} />{t.playAgain}</button>}
      </div> : <div className="g7-play g7-enter">
        <h2 tabIndex={-1} ref={title}>{t.titles[game]}</h2>
        <p>{t.hints[game]}</p>
        {game === 'puzzle' && <PhotoPuzzle pickedId={config.puzzleId} {...common} />}
        {game === 'pairs' && <Pairs {...common} />}
        {(game === 'quiz' || game === 'guess') && <Questions guess={game === 'guess'} quiz={config.quiz} {...common} />}
        {game === 'treasure' && <Treasure fragments={progress.fragments} labels={config.labels} go={go} win={win} />}
      </div>}
    </>}
  </section>
}
