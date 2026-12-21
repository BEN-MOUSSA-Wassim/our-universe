import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Feather, Hammer, Heart, LockKeyhole, MailOpen, PencilLine, Plane, Plus, Sparkles, Star, X } from 'lucide-react'
import type { Config, Dream, Letter, ModuleProps } from './types'
import { ar, prettyDate, ui } from './copy'
import { numericLocale } from './numbers'
import { futureText as t } from './futureText'
import './future.css'

const icons = { dream: Sparkles, project: Hammer, trip: Plane }
const kinds = Object.keys(icons) as Dream['kind'][]
const stamp = (date: string) => new Date(date.length === 10 ? date + 'T00:00:00' : date).getTime()
const localDate = (date: Date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-')
const id = () => 'local-' + crypto.randomUUID()

function Modal({ children, title, close }: { children: ReactNode, title: string, close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector('input')?.focus()
    return () => dialog.close()
  }, [])
  return <dialog className="ft-modal pop" ref={ref} aria-labelledby="ft-title"
      onCancel={e => { e.preventDefault(); close() }}>
    <header>
      <h2 id="ft-title">{title}</h2>
      <button className="round" aria-label={ui.exit} onClick={close}><X/></button>
    </header>
    {children}
  </dialog>
}

function Countdown({ now, events, letter }: { now: number, events: Config['events'], letter?: Letter }) {
  const [cursor, setCursor] = useState(0)
  const sorted = events.filter(e => stamp(e.date) >= stamp(localDate(new Date(now))))
    .sort((a,b) => stamp(a.date) - stamp(b.date))
  const index = cursor % (sorted.length || 1)
  const item = sorted[index] ?? letter
  if (!item) return null
  const seconds = Math.ceil((stamp(item.date) - now) / 1000)
  const units = [Math.floor(seconds/86400), Math.floor(seconds/3600)%24, Math.floor(seconds/60)%60, seconds%60]
  return <aside className="ft-countdown">
    {sorted.length > 1 && <button className="round" aria-label={t.prior} onClick={() => setCursor((index + sorted.length - 1) % sorted.length)}><ChevronRight/></button>}
    <div className="ft-event">
      <div>
        <small>{seconds <= 0 ? t.today : sorted.length ? t.until : t.opening}</small>
        <strong>{item.title}</strong>
        <time dateTime={item.date}>{prettyDate(item.date)}</time>
      </div>
      {seconds > 0 && <div className="ft-clock" role="timer">{units.map((v,i) =>
        <span key={i}><b>{ar(v)}</b>{t.units[i]}</span>)}</div>}
    </div>
    {sorted.length > 1 && <button className="round" aria-label={t.next} onClick={() => setCursor(index + 1)}><ChevronLeft/></button>}
  </aside>
}

function Capsule() {
  return <svg className="ft-capsule" viewBox="0 0 300 190" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ft-brass" x2=".75" y2="1">
        <stop stopColor="#965d53"/><stop offset=".34" stopColor="#fff0c6"/><stop offset=".65" stopColor="#e5a174"/><stop offset=".86" stopColor="#995445"/><stop offset="1" stopColor="#f7c081"/>
      </linearGradient>
      <linearGradient id="ft-glass" x2="1" y2=".2">
        <stop stopColor="#f7efff" stopOpacity=".55"/><stop offset=".09" stopColor="#a0e2cd" stopOpacity=".6"/><stop offset=".26" stopColor="#a0e2cd" stopOpacity=".18"/><stop offset=".6" stopColor="#063540" stopOpacity=".85"/><stop offset=".94" stopColor="#4abfad" stopOpacity=".52"/><stop offset="1" stopColor="#a0e2cd" stopOpacity=".8"/>
      </linearGradient>
      <radialGradient id="ft-sand" cx=".44" cy=".35" r=".62">
        <stop stopColor="#fff6d5"/><stop offset=".38" stopColor="#ffc38a"/><stop offset=".83" stopColor="#c15f79"/><stop offset="1" stopColor="#92354a"/>
      </radialGradient>
    </defs>
    <g stroke="#f4c599" transform="rotate(-16 150 94)">
      <ellipse cx="150" cy="94" rx="129" ry="33" strokeWidth=".6" strokeDasharray="2 5" opacity=".8"/>
      <ellipse cx="150" cy="94" rx="141" ry="48" strokeWidth=".6" opacity=".38"/>
      <circle cx="36" cy="110" r="3" fill="#fddfac"/>
      <circle cx="268" cy="67" r="4" fill="#f4c599"/>
    </g>
    <g transform="rotate(10 150 95)">
      <path d="M108 32 C104 75 143 77 145 94 C144 112 104 114 108 158 H192 C196 114 156 112 155 94 C157 77 196 75 192 32Z" fill="url(#ft-glass)" stroke="#f8deb2" strokeOpacity=".8"/>
      <path d="M119 56 Q168 63 181 56 C173 74 153 75 150 90 C147 75 127 74 119 56 M111 155 Q116 148 151 134 Q182 145 189 155Z" fill="url(#ft-sand)"/>
      <path d="M150 90V134" stroke="#ffd596" strokeWidth="1.8" strokeDasharray="1 4" className="ft-sandfall" />
      <path d="M114 39q-1 15 10 26m-11 79q2-16 19-27" stroke="#fff4fa" strokeWidth="3" strokeLinecap="round" opacity=".64"/>
      <g fill="url(#ft-brass)">
        <rect x="99" y="24" width="102" height="10" rx="4"/>
        <rect x="99" y="156" width="102" height="10" rx="4"/>
        <rect x="105" y="18" width="90" height="5" rx="2"/>
        <rect x="105" y="167" width="90" height="5" rx="2"/>
        <rect x="100" y="33" width="4" height="124"/>
        <rect x="196" y="33" width="4" height="124"/>
        <circle cx="102" cy="95" r="5"/><circle cx="198" cy="95" r="5"/>
      </g>
    </g>
    <path d="M72 33Q73 42 81 43Q73 44 72 53Q71 44 63 43Q71 42 72 33M236 105Q237 123 251 124Q237 125 236 143Q235 125 221 124Q235 123 236 105" fill="#ffedc2"/>
  </svg>
}

type Editor = { wish: Dream } | { draft: Letter } | { read: Letter }

import {chapterText as ch} from './chapterText'
export default function Future({ config, progress, updateProgress, sound, reduced, light, go }: ModuleProps) {
  const [now,setNow] = useState(Date.now)
  const [editor,setEditor] = useState<Editor>()
  const [confirm,setConfirm] = useState(false)
  const letters = [...config.letters,...progress.capsules].sort((a,b) => stamp(a.date)-stamp(b.date))
  const destinations: Dream[] = config.places.filter(p=>p.future).map(p=>({id:'place-'+p.id, title:p.name, kind:'trip'}))
  const wishes = [...config.dreams,...destinations,...progress.wishes]
  const firstLocked = letters.find(l=>stamp(l.date)>now)
  const local = new Date(now)
  const tomorrow = localDate(new Date(local.getFullYear(),local.getMonth(),local.getDate()+1))
  const wish = editor && 'wish' in editor ? editor.wish : undefined
  const draft = editor && 'draft' in editor ? editor.draft : undefined
  const read = editor && 'read' in editor ? editor.read : undefined

  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 1000)
    window.addEventListener('focus',tick)
    return () => { window.clearInterval(timer); window.removeEventListener('focus',tick) }
  }, [])

  function close(){ setEditor(undefined); setConfirm(false) }

  function toggle(key: string) {
    const done = progress.dreams.includes(key)
    sound(done ? 1 : 6)
    updateProgress({ dreams: done ? progress.dreams.filter(k=>k!==key) : [...progress.dreams,key] })
  }
  function remove() {
    if(!wish?.id)return
    if(!confirm){ setConfirm(true); return }
    updateProgress({ wishes: progress.wishes.filter(w=>w.id!==wish.id), dreams: progress.dreams.filter(k=>k!==wish.id) })
    close()
  }

  return <section className={'ft'+(reduced || light ? ' ft-static' : '')} dir="rtl">
    <div className="ft-horizon"><Heart aria-hidden size={19}/><h1>{t.quote}</h1></div>
    <div className="paired-links"><button className="chapter-link" onClick={()=>go('house')}>{ch.names.house}</button><button className="soft" onClick={()=>go('next')}>{ch.names.next}</button></div>
    <Countdown now={now} events={config.events} letter={firstLocked} />
    <div className="ft-panels">
      <article className="ft-wishes">
        <h2>{t.dreams}</h2>
        {wishes.length>0 && <p>{t.listHelp}</p>}
        <ul>
          {wishes.map(item=>{
            const Icon=icons[item.kind], done=progress.dreams.includes(item.id)
            return <li key={item.id}>
              <button className="ft-check" aria-pressed={done} onClick={()=>toggle(item.id)}>
                <Star size={23} strokeWidth={1.35} fill={done?'currentColor':'none'}/>
                <span><small><Icon size={14}/>{t.kinds[item.kind]}</small>{item.title}</span>
              </button>
              {progress.wishes.includes(item)&&<button className="round" aria-label={t.edit} onClick={()=>setEditor({wish:item})}><PencilLine/></button>}
            </li>
          })}
        </ul>
        <button className="soft gold ft-add" onClick={()=>setEditor({wish:{id:'',kind:'dream',title:''}})}><Plus/>{t.add}</button>
      </article>
      <article className="ft-time">
        <Capsule/>
        <h2>{t.capsule}</h2>
        <p>{t.intro}</p>
        <button className="soft gold ft-compose" onClick={()=>setEditor({draft:{id:'',title:'',text:'',date:''}})}><Feather/>{t.write}</button>
        {letters.map(item=>{
          const locked=stamp(item.date)>now
          return <button key={item.id} className="ft-letter" disabled={locked} onClick={()=>{sound(7);setEditor({read:item})}}>
            {locked?<LockKeyhole/>:<MailOpen/>}
            <span>{item.title}<small>{locked?t.locked:t.available} {prettyDate(item.date)}</small></span>
            {!locked&&<ChevronLeft/>}
          </button>
        })}
      </article>
    </div>
    {wish && <Modal close={close} title={wish.id?t.edit:t.add}>
      <form onSubmit={e=>{
        e.preventDefault()
        if(!wish.title.trim())return
        const entry={...wish,title:wish.title.trim(),id:wish.id||id()}
        updateProgress({ wishes: wish.id ? progress.wishes.map(w=>w.id===entry.id?entry:w) : [...progress.wishes,entry] })
        sound(4);close()
      }}>
        <label>{t.wish}<input required maxLength={180} value={wish.title} onChange={e=>setEditor({wish:{...wish,title:e.target.value}})}/></label>
        <div className="ft-kind" role="group" aria-label={t.kindLabel}>{kinds.map(k=>
          <button type="button" key={k} aria-pressed={k===wish.kind} onClick={()=>setEditor({wish:{...wish,kind:k}})}>{t.kinds[k]}</button>)}
        </div>
        <small>{t.local}</small>
        <button className="soft gold" disabled={!wish.title.trim()}>{t.save}</button>
        {wish.id && <button type="button" className="ft-remove" onClick={remove}>{confirm?t.confirmDelete:t.delete}</button>}
      </form>
    </Modal>}
    {draft && <Modal close={close} title={t.write}>
      <form onSubmit={e=>{
        e.preventDefault()
        if(!draft.title.trim() || !draft.text.trim() || stamp(draft.date)<=Date.now())return
        updateProgress({ capsules: [...progress.capsules,{...draft,id:id(),title:draft.title.trim(),text:draft.text.trim()}] })
        sound(6);close()
      }}>
        <label>{t.title}<input required maxLength={100} value={draft.title} onChange={e=>setEditor({draft:{...draft,title:e.target.value}})}/></label>
        <label>{t.content}<textarea required rows={4} maxLength={5000} value={draft.text} onChange={e=>setEditor({draft:{...draft,text:e.target.value}})}/></label>
        <label>{t.when}<input lang={numericLocale} dir="ltr" required type="date" min={tomorrow} value={draft.date} onChange={e=>setEditor({draft:{...draft,date:e.target.value}})}/></label>
        <small>{t.local} {t.warning}</small>
        <button className="soft gold" disabled={!draft.title.trim()||!draft.text.trim()||!draft.date||draft.date<tomorrow}><LockKeyhole/>{t.seal}</button>
      </form>
    </Modal>}
    {read && <Modal close={close} title={read.title}>
      <time dateTime={read.date}>{prettyDate(read.date)}</time>
      <p className="ft-read">{read.text}</p>
    </Modal>}
  </section>
}
