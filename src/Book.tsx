import {useEffect, useRef, useState} from 'react'
import {ChevronLeft, ChevronRight, Heart, X} from 'lucide-react'
import {prettyDate,ar,ui} from './copy'
import type {ModuleProps} from './types'
import {story as s} from './storyText'
import './stories.css'

function Petals() {
  return <svg className="sb-petals" aria-hidden viewBox="0 0 132 156">
    <g fill="none" stroke="#8d8854" strokeWidth="1.5">
      <path d="M4 154Q79 120 90 26M39 132Q34 99 42 79M60 107Q80 88 109 87M72 85Q78 61 62 45"/>
    </g>
    <g fill="#878750">
      <path d="M31 138Q24 125 5 122Q10 137 31 138M36 132Q16 105 20 94Q34 95 36 132M37 120Q47 113 48 92Q37 102 37 120M57 112Q69 110 86 109Q78 120 57 112M74 96Q85 78 86 68Q77 73 74 96M77 96Q101 102 116 96Q87 89 77 96M72 80Q55 59 55 52Q67 56 72 80M80 65Q99 59 104 46Q93 45 80 65"/>
    </g>
    {[[91,25,1],[61,39,.57],[111,83,.76],[43,74,.55]].map(([x,y,size])=>
      <g key={x} transform={'translate('+x+' '+y+') scale('+size+')'}>
        {Array.from({length:8},(_,k)=><ellipse key={k} transform={'rotate('+(k*45)+')'} cx="0" cy="-10" rx="6.8" ry="11" fill={k%2?'#bc6172':'#e49295'} fillOpacity=".87"/>)}
        <circle r="6" fill="#9a4b4f"/><circle r="3.2" fill="#efc77a"/>
      </g>)}
  </svg>
}

export default function Book({photos, config, reduced, light, sound,openPhoto}:ModuleProps) {
  const [page,setPage]=useState(0)
  const [old,setOld]=useState<number|null>(null)
  const [letter,setLetter]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const swipe=useRef<[number,number]|null>(null)
  const still=reduced||light
  const list=[...photos].sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
  // Keep the original letters paired with their photographs when another album is added.
  const originalCount=list.filter(p=>!p.news).length
  let original=0,recent=0
  const chapters=list.map(p=>Math.floor(config.chapters.length*(p.news
    ?recent++/(list.length-originalCount):original++/originalCount)))
  const chapter=(n:number)=>chapters[n]
  const n=chapter(page)
  function go(target:number){
    if(target===page||target<0||target>=list.length||old!==null||letter)return
    if(!still) setOld(page)
    setPage(target)
    sound(target>page?2:1)
  }
  useEffect(()=>{
    if(old===null)return
    const id=window.setTimeout(()=>setOld(null),780)
    return ()=>window.clearTimeout(id)
  },[old])
  useEffect(()=>{
    if(letter)dialog.current?.showModal()
    else dialog.current?.close()
  },[letter])
  useEffect(()=>{
    function onKey(e:KeyboardEvent){
      if(e.defaultPrevented||document.querySelector('dialog[open]')||['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement).tagName))return
      if(e.key==='ArrowLeft'){e.preventDefault();go(page+1)}
      if(e.key==='ArrowRight'){e.preventDefault();go(page-1)}
    }
    document.addEventListener('keydown',onKey)
    return ()=>document.removeEventListener('keydown',onKey)
  })
  if(!list.length)return <p className="flx-empty">{ui.empty}</p>

  function photo(i:number){
    const p=list[i]
    return <div className="sb-page sb-photo">
      <button className="sb-polaroid" onClick={()=>openPhoto(p)} aria-label={ui.photo}>
        <img src={p.src} alt=""/>
        <span>{s.notes[chapter(i)]}</span>
      </button>
      {p.date&&<time dateTime={p.date}>{prettyDate(p.date)}</time>}
    </div>
  }
  function prose(i:number){
    return <div className="sb-page sb-text">
      <Petals/>
      <h2>{config.episodes[chapter(i)]}</h2>
      <span className="sb-mark" aria-hidden>✦</span>
      <p>{list[i].caption}</p>
      <button className="sb-envelope" onClick={()=>{sound(4);setLetter(true)}}>
        <span><Heart size={14} fill="currentColor"/></span>
        {s.invite}
      </button>
      <small>{ar(i+1)}</small>
    </div>
  }
  const forward=old!==null&&page>old
  return <section className={'sb'+(still?' sb-still':'')} dir="rtl">
    <div className="sb-cover">
      <div className="sb-ribbon" aria-hidden/>
      <div className="sb-spread" onTouchStart={e=>{const t=e.touches[0];swipe.current=[t.clientX,t.clientY]}}
           onTouchEnd={e=>{
             if(!swipe.current)return
             const [x,y]=swipe.current,t=e.changedTouches[0],dx=t.clientX-x
             if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(t.clientY-y)*1.3)go(page+(dx>0?1:-1))
             swipe.current=null
           }}>
        <div className="sb-flat" inert={old!==null}>
          {photo(page)}{prose(page)}
        </div>
        {old!==null&&<div className={'sb-flip '+(forward?'sb-forward':'sb-back')} inert aria-hidden>
          <div className="sb-under">{forward?photo(old):prose(old)}</div>
          <div className="sb-leaf">
            <div className="sb-first">{forward?prose(old):photo(old)}</div>
            <div className="sb-last">{forward?photo(page):prose(page)}</div>
          </div>
          <div className="sb-compact">
            <div className="sb-first">{photo(old)}{prose(old)}</div>
            <div className="sb-last">{photo(page)}{prose(page)}</div>
          </div>
        </div>}
      </div>
    </div>
    <nav className="sb-nav" aria-label={s.page}>
      <button aria-label={s.prevPage} disabled={page===0||old!==null} onClick={()=>go(page-1)}><ChevronRight/></button>
      <span aria-live="polite">{s.page} <bdi>{ar(page+1)} / {ar(list.length)}</bdi></span>
      <select aria-label={s.page} value={page} onChange={e=>go(+e.target.value)} disabled={old!==null}>
        {list.map((p,i)=><option value={i} key={p.id}>{ar(i+1)} · {config.episodes[chapter(i)]}</option>)}
      </select>
      <button aria-label={s.nextPage} disabled={page===list.length-1||old!==null} onClick={()=>go(page+1)}><ChevronLeft/></button>
    </nav>
    <dialog ref={dialog} className="sb-letter" onCancel={()=>setLetter(false)}
      onClick={e=>{if(e.target===e.currentTarget)setLetter(false)}} aria-label={s.invite}>
      <article>
        <button aria-label={ui.exit} onClick={()=>setLetter(false)}><X size={20}/></button>
        <h3>{ui.greeting} {config.names[1]}</h3>
        <p>{config.chapters[n]}</p>
        <p>{s.letters[n]}</p>
        <strong>{config.names[0]} ♡</strong>
        <Petals/>
      </article>
    </dialog>
  </section>
}
