import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight, Expand, Heart } from 'lucide-react'
import type { ModuleProps } from './types'
import { openWhenText as t } from './openWhenText'
import './openWhen.css'

// Small ink drawings printed on the four envelopes and repeated on their paper.
function Motif({ n }: { n: number }) {
  return <svg viewBox="0 0 100 76" className="ow-motif" fill="none" stroke="currentColor"
    strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {n === 0 && <>
      <path d="M52 12a24 24 0 1 0 19 34A24 24 0 0 1 52 12Z" fill="currentColor" fillOpacity=".12"/>
      <path d="M23 39C-5 65 76 42 83 23Q85 17 72 20M32 29Q28 43 42 50"/>
      <path d="M61 12Q61 24 71 24Q61 25 61 37Q60 24 51 24Q61 23 61 12" fill="currentColor"/>
    </>}
    {n === 1 && <>
      <path d="M26 46a11 11 0 0 1 3-22 18 18 0 0 1 34-2 12 12 0 0 1 9 23Z" fill="currentColor" fillOpacity=".12"/>
      <path d="M54 31q2-10 13-9M29 24q6 1 7 6M33 50l-4 6m15-4-7 10m20-11-4 6m16-6-7 11"/>
      <path d="M47 31c-7-7-11 1 0 8 11-7 7-15 0-8Z" fill="currentColor"/>
    </>}
    {n === 2 && <>
      <path d="M50 56C-1 23 41 3 50 25 61 4 102 24 50 56Z" fill="currentColor" fillOpacity=".12"/>
      <path d="M50 45C28 30 44 23 50 32c6-9 22-2 0 13Z" fill="currentColor"/>
      <path d="M16 35q3 27 43 28m25-28Q81 62 41 63M22 50q-11 0-12-10 10 0 12 10M78 50q11 0 12-10-10 0-12 10M35 59q-8 8-16 0 5-5 16 0M65 59q8 8 16 0-5-5-16 0"/>
    </>}
    {n === 3 && <>
      <path d="M30 48a20 20 0 1 1 40 0Z" fill="currentColor" fillOpacity=".12"/>
      <path d="M19 48h62M28 54h44M38 60h24M37 40q3 4 6 0m14 0q3 4 6 0"/>
      {Array.from({length:11},(_,i)=><path key={i} transform={'rotate('+(i*15-75)+' 50 48)'}
        d={i%2?'M50 22V10':'M50 22V16'}/>)}
    </>}
    <path fill="currentColor" stroke="none" d="M20 13q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7M82 50q0 5 5 6-5 1-5 6-1-5-5-6 5-1 5-6M75 7q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4"/>
  </svg>
}

export default function OpenWhen({photos,config,sound,light,reduced,openPhoto}:ModuleProps){
  const [index,select]=useState<number|null>(null)
  const [extra,reveal]=useState(false)
  const root=useRef<HTMLElement>(null)
  const beginning=useRef<HTMLHeadingElement>(null)
  const handled=useRef<number|null>(null)
  const afterword=useRef<HTMLParagraphElement>(null)
  const label=useId(), secret=useId()
  const [sender,recipient]=config.names
  const letter=index===null?null:t.letters[index]
  const photo=index===null?undefined:photos[Math.floor(index*photos.length/t.letters.length)]
  const calm=reduced||light

  useEffect(()=>{
    if(index===handled.current)return
    const target=index===null?root.current?.querySelectorAll<HTMLButtonElement>('.ow-choice')[handled.current!]:beginning.current
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'nearest',behavior:'instant'})
    handled.current=index
  },[index])
  useEffect(()=>{
    if(extra)afterword.current?.scrollIntoView({block:'nearest',behavior:calm?'instant':'smooth'})
  },[extra,calm])

  return <section dir="rtl" className={'ow-wrap'+(calm?' ow-calm':'')} ref={root} aria-labelledby={label}>
    {letter && index!==null ? <div className={'ow-paper-stack ow-ink-'+index}>
      <button className="ow-back" onClick={()=>{select(null);reveal(false);sound(1)}}><ArrowRight size={18}/>{t.back}</button>
      <article className={'ow-letter'+(photo?'':' ow-no-photo')}>
        <div className="ow-writing">
          <h2 id={label} tabIndex={-1} ref={beginning}>{t.salutation(recipient)}</h2>
          {letter.lines.map(line=><p key={line}>{line}</p>)}
          <div className="ow-signature">{sender}<Heart size={19} strokeWidth={1.3}/></div>
        </div>
        <div className="ow-keepsake">
          {photo?<button className="ow-photo" onClick={()=>openPhoto(photo)} aria-label={t.photo}>
            <img src={photo.src} alt=""/><Expand size={16} aria-hidden/>
            <span>{letter.note}</span>
          </button>:<Motif n={index}/>}
        </div>
        <div className="ow-ending">
          <button className="ow-seal" aria-expanded={extra} aria-controls={secret}
            onClick={()=>{reveal(!extra);sound(extra?1:6)}}>
            <span className="ow-wax" aria-hidden="true"><Heart fill="currentColor" size={23}/>
              {extra&&!calm&&Array.from({length:8},(_,i)=>
                <i key={i} style={{'--direction':i*45+'deg'} as CSSProperties}><Heart size={8+i%3*3} fill="currentColor"/></i>)}
            </span>
            {extra?t.close:letter.tap}
          </button>
          <p className="ow-postscript" id={secret} ref={afterword} hidden={!extra} aria-live="polite">{extra&&letter.whisper}</p>
        </div>
      </article>
    </div>:<>
      <h2 id={label}>{t.question(recipient)}</h2>
      <p className="ow-invitation">{t.invitation}</p>
      <div className="ow-choices">
        {t.letters.map((m,i)=>
          <button className={'ow-choice ow-ink-'+i} key={m.mood} onClick={()=>{select(i);sound(i+1)}}>
            <span className="ow-mail" aria-hidden="true">
              <span className="ow-stationery"><Motif n={i}/></span>
              <span className="ow-fold"/>
              <span className="ow-wax"><Heart size={16} fill="currentColor"/></span>
            </span>
            <span className="ow-mood">{m.mood}</span>
          </button>
        )}
      </div>
    </>}
  </section>
}
