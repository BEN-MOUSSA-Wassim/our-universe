import {useId} from 'react'
import {ArrowLeft,Check,Mail,Orbit} from 'lucide-react'
import {scenes} from './types'
import type {ModuleProps,Scene} from './types'
import {chapterText as t} from './chapterText'
import {dayMessage,useDay} from './dayText'
import './chapter.css'

const colors={noon:'#9ae0c5',duet:'#f5c58f',pulse:'#ee7762',gaze:'#a0e2cd',rain:'#84c8f8',house:'#f6c48c',mission:'#f2bc9f',letter:'#ffbcb1',hug:'#ffb393',next:'#a0e2cd',stars:'#82dce2'}
function Jewel({id}:{id:Scene}){
 const uid=useId()
 const c=colors[id],fill='url(#'+uid+')'
 return <svg className="cp-gem" aria-hidden viewBox="0 0 116 104" stroke={c} fill="none" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
   <defs><linearGradient id={uid} x1="0" y1="0" x2=".45" y2="1"><stop stopColor="#fff2d2"/><stop offset=".43" stopColor={c}/><stop offset="1" stopColor={c} stopOpacity=".22"/></linearGradient></defs>
   <circle cx="58" cy="52" r="45" opacity=".34" strokeWidth=".8"/>
   <circle cx="58" cy="52" r="40" opacity=".45" strokeDasharray="1 5" strokeWidth=".8"/>
   <path d="M13 46l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z M95 19l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#ffdfa7" stroke="none"/>
   {id==='noon'&&<g>{[0,1,2,3,4].map(i=><path key={i} d="M58 54Q34 32 61 22Q73 45 58 54" transform={'rotate('+i*72+' 58 52)'} stroke="#ffefda" fill={fill}/>)}<circle cx="58" cy="52" r="6" fill="#ffca74"/></g>}
   {id==='duet'&&<><path d="M34 55q24-49 48 0M34 52q-5 24 10 18V51Q37 46 34 52ZM82 52q5 24-10 18V51Q79 46 82 52Z" fill={fill}/><path d="M54 63V45l10-2v17" strokeWidth="2"/><ellipse cx="51" cy="63" rx="4" ry="3" fill={fill}/><ellipse cx="61" cy="60" rx="4" ry="3" fill={fill}/></>}
   {id==='pulse'&&<><path d="M58 76Q18 48 39 33Q49 27 58 39Q67 27 77 33Q98 48 58 76Z" fill={fill}/><path d="M25 52H47L52 47L57 60L63 39L68 52H91" stroke="#fff2ce" strokeWidth="2"/></>}
   {id==='gaze'&&<>{[-1,1].map(i=><g key={i} transform={'translate('+12*i+',0) rotate('+15*i+' 58 52)'}><rect x="40" y="30" width="36" height="46" rx="2" fill="#16443d"/><path d="M44 34H72V65H44Z" fill={fill}/><path d="M44 61L53 48L62 59L68 54L72 60"/><circle cx="64" cy="43" r="4" fill="#ffedc8"/></g>)}</>}
   {id==='rain'&&<><path d="M37 74V48a21 21 0 0142 0V74Z" fill={fill}/><path d="M58 27V74M37 50H79M31 76H85M46 39l-3 4m25 12-4 6m5-20-4 5m-15 11-4 5m27 0-3 4" stroke="#ffedcf" strokeWidth="2"/></>}
   {id==='house'&&<><path d="M38 48l20-18 20 18v24H38Z" fill={fill}/><path d="M28 51l30-27 30 27M52 72V53h12v19M69 32v-5h6v11M34 74h48" stroke="#ffe1af" strokeWidth="2"/><circle cx="60" cy="62" r="1.5"/></>}
   {id==='mission'&&<><circle cx="64" cy="42" r="14" fill={fill}/><path d="M54 53L33 74M43 64l8 9M38 70l6 6" strokeWidth="5"/><path d="M64 50Q50 39 60 37L64 40L68 37Q78 39 64 50" fill="#742234" stroke="none"/></>}
   {id==='hug'&&<><path d="M31 75Q34 34 58 55Q72 44 80 56L86 75Q74 67 57 76Q41 61 31 75Z" fill={fill}/><circle cx="49" cy="40" r="11" fill={fill}/><circle cx="69" cy="42" r="10" fill="#ffdfbd"/><path d="M35 59q10 9 32 4M79 60q-6 10-22 8" stroke="#fff0de" strokeWidth="2"/></>}
   {id==='next'&&<><path d="M58 74Q44 65 31 70V36Q46 31 58 40Q70 31 85 36V70Q72 65 58 74Z" fill={fill}/><path d="M58 40v33M37 44l14 2M37 52l14 2M37 60l14 2M65 46l14-2M65 54l14-2M65 62l14-2" stroke="#fff1d3"/></>}
   {id==='stars'&&<><path d="M33 57L49 34L67 47L83 38L65 72L33 57" strokeDasharray="3 3"/>{[[33,57],[49,34],[67,47],[83,38],[65,72]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="M0-8L2-2L7 0L2 2L0 8L-2 2L-7 0L-2-2Z" fill={fill}/>)}</>}
 </svg>
}
export default function Chapter({config,go,progress}:ModuleProps){
 const day=dayMessage(useDay())
 return <section className={'cp cp-'+day.theme}>
  <div className="cp-heading"><h1>{t.heading}</h1><p>{t.dedication(config.names[1])}</p></div>
  <button className="cp-invite" data-scene="letter" onClick={()=>go('letter')}>
   <span className="cp-moon" aria-hidden/><span className="cp-day"><time>{day.time}</time><strong>{day.label}</strong></span>
   <span className="cp-preview">{day.lines[0]}</span>
   <span className="cp-open"><Mail size={17}/>{t.letter}<ArrowLeft size={17}/></span>
  </button>
  <div className="cp-sky">
  {scenes.filter(id=>id!=='letter').map(id=>
   <button key={id} data-scene={id} onClick={()=>go(id)}>
    <Jewel id={id}/><strong>{t.names[id]}{progress.explored?.includes(id)&&<Check size={14} aria-label={t.discovered}/>}</strong>
    <span>{id==='mission'&&progress.caseOpen&&!progress.solved?t.goBack:t.desc[id]}</span>
   </button>)}
  </div>
  <button className="soft cp-orbit" onClick={()=>go('home')}><Orbit/>{t.deck}</button>
 </section>
}
