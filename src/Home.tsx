import {useEffect,useRef,useState} from 'react'
import type {CSSProperties,ReactNode} from 'react'
import {BookHeart,Check,Clapperboard,Gift,Images,Landmark,LockKeyhole,MailOpen,MapPinned,Puzzle,Telescope} from 'lucide-react'
import {modules} from './types'
import type {ModuleId,ModuleProps} from './types'
import {ar,ui} from './copy'
import './space.css'

export const colors=['#b81d35','#08775a','#146e90','#b94521','#255c83','#a3112d','#b57520','#08736d']

// Gold leaf stays crisp over both the WebGL shell and the lightweight glass.
const emblems={galaxy:Images,museum:Landmark,map:MapPinned,cinema:Clapperboard,book:BookHeart,secrets:Gift,games:Puzzle,future:Telescope}
const bands={
 galaxy:'M14 18Q50 39 86 18 M46 22L50 17L54 22L50 27Z',
 museum:'M14 18L21 24L29 20L38 28L50 23L62 28L71 20L79 24L86 18',
 map:'M14 18Q26 31 38 22Q50 36 62 22Q74 31 86 18',
 cinema:'M14 18Q50 40 86 18 M21 17L19 21M31 20L29 25M42 22L40 28M58 22L60 28M69 20L71 25M79 17L81 21',
 book:'M14 18Q31 27 44 21L50 28L56 21Q69 27 86 18 M43 25L50 31L57 25',
 secrets:'M14 18Q23 30 34 21Q42 34 50 23Q58 34 66 21Q77 30 86 18',
 games:'M14 18L20 17L25 24L33 21L41 28L50 23L59 28L67 21L75 24L80 17L86 18',
 future:'M13 18Q37 36 55 23T84 17 M87 18Q63 36 45 23T16 17',
}
function Bauble({id}:{id:ModuleId}){
 const Icon=emblems[id],metal='metal-'+id
 return <span className="world-orb" aria-hidden="true">
  <span className="world-glass"/>
  <svg className="world-enamel" viewBox="0 0 100 100" fill="none" strokeLinecap="round" strokeLinejoin="round">
   <defs>
    <linearGradient id={metal}>
     <stop stopColor="#bd7e35"/><stop offset=".23" stopColor="#ffe4a5"/><stop offset=".38" stopColor="#fff6ca"/>
     <stop offset=".64" stopColor="#e2a548"/><stop offset=".85" stopColor="#ffdf8b"/><stop offset="1" stopColor="#ad6723"/>
    </linearGradient>
   </defs>
   <path d="M46 -8V-13a4 4 0 0 1 8 0V-8" stroke="#f6c973" strokeWidth="1.5"/>
   <path d="M39 3L41 -6Q42 -9 50 -9T59 -6L61 3Q50 -1 39 3Z" fill={'url(#'+metal+')'} stroke="#f6cb86" strokeWidth=".7"/>
   <path d="M44 -5l-.6 5M48 -5v4M52 -5v4M56 -5l.6 5" stroke="#97551c"/>
   <g stroke={'url(#'+metal+')'} strokeWidth="1.05">
    {['','translate(0 100) scale(1 -1)'].map(transform=><g key={transform} transform={transform}>
     <path d="M17 14Q50 31 83 14" strokeWidth="1.35"/>
     <path d={bands[id]}/>
    </g>)}
   </g>
   <path fill="#ffe8ac" d="M14 43Q14 50 19 50Q14 50 14 57Q14 50 9 50Q14 50 14 43M86 43Q86 50 91 50Q86 50 86 57Q86 50 81 50Q86 50 86 43"/>
  </svg>
  <Icon className="world-symbol" strokeWidth={1.4}/>
 </span>
}

export default function Home({progress,config,go,light,reduced,finale,invitation}:ModuleProps&{finale:()=>void,invitation:ReactNode}){
 const [ready,setReady]=useState(false)
 const holder=useRef<HTMLDivElement>(null)
 const activeRef=useRef(-1)
 const n=modules.filter(m=>progress.visited.includes(m)).length
 useEffect(()=>{
  setReady(false)
  if(light)return
  let dispose:(()=>void)|undefined,closed=false
  import('./orbits').then(({planets})=>{
   if(closed||!holder.current)return
   dispose=planets(holder.current,reduced,activeRef,()=>setReady(false))
   setReady(true)
  }).catch(()=>setReady(false))
  return ()=>{closed=true;dispose?.()}
 },[light,reduced])
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{
   if(document.querySelector('dialog[open]'))return
   const row=matchMedia('(max-width: 700px) and (min-height: 521px), (max-width: 519px)').matches?2:4
   const delta=({ArrowLeft:1,ArrowRight:-1,ArrowUp:-row,ArrowDown:row} as Record<string,number>)[e.key]
   if(!delta)return
   e.preventDefault()
   const buttons=holder.current?.querySelectorAll('button')
   if(!buttons)return
   const focused=Array.from(buttons).findIndex(button=>button===document.activeElement)
   buttons[focused<0?0:(focused+buttons.length+delta)%buttons.length].focus()
  }
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 },[])
 return <section className="universe">
  <div className="world-heading"><h1>{ui.title}</h1>{invitation}</div>
  <div ref={holder} className={'world-grid'+(ready?' true-space':'')} aria-label={ui.orbitHint}>
   {modules.map((m,i)=><button data-world={m} key={m} onMouseEnter={()=>activeRef.current=i} onMouseLeave={()=>activeRef.current=-1} onFocus={()=>activeRef.current=i} onBlur={()=>activeRef.current=-1} onClick={()=>go(m)}
    style={{'--tone':colors[i]} as CSSProperties}>
     <Bauble id={m}/>
     <span className="world-label" title={config.labels[m]}>{config.labels[m]}{progress.visited.includes(m)&&<Check size={15} aria-label={ui.explored}/>}</span>
   </button>)}
  </div>
  <div className="world-status">
   <div className="world-count" aria-label={ui.progress}>{modules.map(m=><i key={m} className={progress.visited.includes(m)?'lit':''}/>)}</div>
   {n===8?<button className="soft gold" onClick={finale}><MailOpen/>{ui.reward}</button>:<p title={ui.unlock}><LockKeyhole size={15}/>{ui.reward}<span>·</span><bdi>{ar(n)} / {ar(8)}</bdi>{ui.explored}</p>}
  </div>
 </section>
}
