import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Heart, LockKeyhole, Maximize2, Sparkle } from 'lucide-react'
import type { ModuleProps } from './types'
import { secretText as t } from './gameText'
import { formatDate } from './numbers'
import './games.css'

function Sparks() {
  return <div aria-hidden="true" className="g7-sparks">
    {Array.from({ length: 20 }, (_, i) => (
      <i key={i} style={{
        left: (i * 31 % 100) + '%',
        top: (i * 47 % 100) + '%',
        animationDelay: -(i * 0.27) + 's',
        animationDuration: (2.1 + i % 5 * 0.7) + 's',
      }} />
    ))}
  </div>
}

function Casket() {
  return <div className="g7-casket" aria-hidden="true">
    <Sparks />
    <svg viewBox="0 0 420 300" fill="none">
      <defs>
        <linearGradient id="g7-brass" x1="0" x2="1" y2=".3">
          <stop stopColor="#88613b" />
          <stop offset=".25" stopColor="#ffedba" />
          <stop offset=".48" stopColor="#c68f50" />
          <stop offset=".68" stopColor="#fff0b0" />
          <stop offset="1" stopColor="#946340" />
        </linearGradient>
        <linearGradient id="g7-velvet" x1="0" x2=".1" y2="1">
          <stop stopColor="#694867" /><stop offset=".25" stopColor="#342545" /><stop offset="1" stopColor="#191129" />
        </linearGradient>
        <linearGradient id="g7-lid" x1="0" x2="0" y2="1">
          <stop stopColor="#835575" /><stop offset=".36" stopColor="#3d294e" /><stop offset=".82" stopColor="#211932" /><stop offset="1" stopColor="#100c21" />
        </linearGradient>
        <radialGradient id="g7-gem" cx=".7" cy=".28" r=".7">
          <stop stopColor="#fff4f1" /><stop offset=".24" stopColor="#fcafbc" /><stop offset=".52" stopColor="#e7568e" /><stop offset="1" stopColor="#682747" />
        </radialGradient>
        <g id="g7-decoration" stroke="url(#g7-brass)">
          <path d="M69 136V248L94 254V136Z" fill="#604455" strokeWidth="2"/>
          <path d="M75 136V250M88 136V253M105 157V231L167 236M102 179Q113 157 150 157M105 199Q117 228 139 217C154 207 137 194 131 206M123 216Q134 236 179 225M188 207L163 197L105 192" strokeWidth="1.2" />
          <path d="M81 185L90 197L81 209L73 197Z" fill="url(#g7-brass)" />
          <path d="M58 235L102 243V258L58 248Z" fill="url(#g7-brass)" />
          <circle cx="81" cy="167" r="3" fill="url(#g7-brass)" />
          <circle cx="81" cy="226" r="3" fill="url(#g7-brass)" />
        </g>
      </defs>
      <ellipse cx="210" cy="135" rx="152" ry="24" fill="#ffe3bb" />
      <g className="g7-lid">
        <path d="M52 135V105Q53 67 88 57Q210 19 332 57Q367 67 368 105V135Q210 164 52 135Z" fill="url(#g7-lid)" stroke="url(#g7-brass)" strokeWidth="3" />
        <path d="M73 137V103Q74 66 104 52L120 48Q95 63 95 101V141Z M347 137V103Q346 66 316 52L300 48Q325 63 325 101V141Z" fill="#70485a" stroke="url(#g7-brass)" strokeWidth="3" />
        <path d="M53 121 Q210 149 367 121 M97 112Q210 127 323 112M118 96Q143 67 175 88Q200 108 210 63Q220 108 245 88Q277 67 302 96 M187 106L210 74L233 106L210 120Z" stroke="url(#g7-brass)" strokeWidth="2"/>
        <path d="M210 77L221 100L210 116L199 100Z" fill="url(#g7-gem)" stroke="url(#g7-brass)" />
        <path d="M52 130Q210 157 368 130" stroke="url(#g7-brass)" strokeWidth="7"/>
      </g>
      <path d="M58 138Q210 166 362 138V248Q210 282 58 248Z" fill="url(#g7-velvet)" stroke="url(#g7-brass)" strokeWidth="3" />
      <use href="#g7-decoration" />
      <use href="#g7-decoration" transform="translate(420 0) scale(-1 1)" />
      <path d="M58 144Q210 174 362 144M58 242Q210 276 362 242" stroke="url(#g7-brass)" strokeWidth="5"/>
      <path d="M210 130L244 156L238 201L210 222L182 201L176 156Z" fill="#3a1f38" stroke="url(#g7-brass)" strokeWidth="4"/>
      <path d="M210 203C156 161 195 146 210 166C225 146 264 161 210 203Z" fill="url(#g7-gem)" stroke="url(#g7-brass)" strokeWidth="2" />
      <path d="M207 178A5 5 0 1 1 213 178L215 188H205Z" fill="#2d1736" />
    </svg>
  </div>
}

function localTime(date?: string) {
  if (!date) return 0
  return new Date(date.length === 10 ? date + 'T00:00:00' : date).getTime()
}

export default function Secrets({ config, photos, progress, updateProgress, sound, openPhoto, reduced, light }: ModuleProps) {
  const [chest, setChest] = useState<'closed' | 'opening' | 'open'>('closed')
  const [picked, setPicked] = useState<number>()
  const [now, setNow] = useState(Date.now)
  const heading = useRef<HTMLHeadingElement>(null)
  const still = reduced || light
  const secrets = config.secrets
  const active = picked === undefined ? undefined : secrets[picked]
  const photo = active?.photoId ? photos.find(p => p.id === active.photoId) : picked === 1 ? photos[0] : undefined

  useEffect(() => {
    if (chest !== 'opening') return
    const timer = setTimeout(() => setChest('open'), still ? 0 : 850)
    return () => clearTimeout(timer)
  }, [chest, still])

  useEffect(() => {
    const next = Math.min(...secrets.map(s => localTime(s.date)).filter(time => time > now))
    if (!Number.isFinite(next)) return
    const timer = setTimeout(() => setNow(Date.now()), Math.min(60000, Math.max(next - Date.now(), 0) + 50))
    return () => clearTimeout(timer)
  }, [secrets, now])

  useEffect(() => {
    if (chest !== 'opening') heading.current?.focus({ preventScroll: true })
  }, [chest, picked])

  function read(i: number) {
    if (localTime(secrets[i].date) > Date.now()) return
    sound((i + 2) % 7)
    if (!progress.secrets.includes(i)) updateProgress({ secrets: [...progress.secrets, i] })
    setPicked(i)
  }

  return <section dir="rtl" className={'g7' + (still ? ' g7-still' : '')}>
    {chest !== 'open' ? <div className="g7-chest g7-enter">
      <h2 tabIndex={-1} ref={heading}>{t.closed}</h2>
      <button className={'g7-opener ' + (chest === 'opening' ? 'g7-opening' : '')}
        disabled={chest === 'opening'} onClick={() => { sound(3); setChest('opening') }}>
        <Casket />
        <span className="g7-gold"><Heart size={17} />{t.open}</span>
      </button>
    </div> : active ? <>
      <div className="g7-tools g7-nav">
        <button onClick={() => setPicked(undefined)}><ArrowRight size={16} />{t.return}</button>
      </div>
      <article className="g7-letter">
        <Sparks />
        <Sparkle size={21} />
        <h2 tabIndex={-1} ref={heading}>{active.title}</h2>
        {photo && <button className="g7-postcard" onClick={() => openPhoto(photo)} aria-label={t.showPhoto}>
          <img src={photo.src} alt="" /><Maximize2 size={16} />
        </button>}
        <p>{active.text}</p>
        <Heart size={23} />
      </article>
    </> : <div className="g7-box g7-enter">
      <h2 tabIndex={-1} ref={heading}>{secrets.length ? t.pick : t.empty}</h2>
      <div className="g7-mail">
        {secrets.map((item, i) => {
          const when = localTime(item.date)
          const locked = when > now
          const seen = progress.secrets.includes(i)
          return <button key={i} disabled={locked} onClick={() => read(i)}>
            <span className="g7-envelope">
              <span className="g7-seal">{locked ? <LockKeyhole size={15} /> : seen ? <Check size={18} aria-label={t.seen} /> : <Heart size={15} />}</span>
            </span>
            <strong>{item.title}</strong>
            {locked && <small>{t.wait} {formatDate(when)}</small>}
          </button>
        })}
      </div>
      <div className="g7-tools"><button onClick={() => setChest('closed')}>{t.close}</button></div>
    </div>}
  </section>
}
