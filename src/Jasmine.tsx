import { useId, useRef, useState,useEffect } from 'react'
import type { CSSProperties } from 'react'
import { Heart, RotateCcw,Star } from 'lucide-react'
import { jasmineText as t } from './jasmineText'
import './jasmine.css'

type Props = {
  name: string
  reduced: boolean
  light: boolean
  sound: (n?: number) => void
  voice:string
  volume:number
}

// The endpoints of the five curved stems meet the calyxes of the buttons.
// All coordinates refer to the same 480 × 500 frame.
const buds = [
  [338, 128, 27], [214, 83, -8], [102, 176, -38], [239, 220, -8], [364, 267, 50],
]
const stems = [
  'M214 464 C247 393 236 321 287 263 Q304 241 316 182 Q320 158 338 128',
  'M248 469 C227 396 218 347 223 279 Q235 182 214 83',
  'M253 461 C214 366 180 332 165 283 Q145 221 102 176',
  'M225 469 Q265 382 247 306 Q237 256 239 220',
  'M193 457 Q239 357 289 320 T364 267',
]
const leafPositions = [
  [220, 143, 40, .86], [224, 163, -54, 1.04], [222, 200, -28, .77],
  [318, 176, -12, .72], [310, 210, 68, 1.06], [297, 241, -22, .77],
  [291, 258, 30, .93], [127, 209, -4, .73], [142, 237, -72, .86],
  [157, 260, 25, 1.04], [175, 302, -63, 1.02], [190, 325, -13, 1.08],
  [245, 307, 52, 1.04], [228, 340, -27, .97], [259, 346, 71, .99],
  [281, 326, 91, .81], [215, 369, -72, .92], [246, 374, 65, .77],
]
const stars = [[98, 65, 6], [51, 258, 5], [275, 41, 4], [418, 184, 7],
  [415, 341, 4], [338, 414, 7], [103, 405, 5], [48, 117, 3], [379, 73, 3]]
const storageKey = 'our.jasmine.blooms'

function loadBlooms(): number[] {
  try {
    const order: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (Array.isArray(order)) return [...new Set(order.filter(i => Number.isInteger(i) && i >= 0 && i < buds.length))]
  } catch { /* Private sessions can restrict storage. */ }
  return []
}

function Sprig({ complete, still }: { complete: boolean, still: boolean }) {
  const id = useId()
  const paint = (k: string) => 'url(#' + id + k + ')'
  return <svg className="jm-sprig" viewBox="0 0 480 500" aria-hidden="true">
    <defs>
      <linearGradient id={id+'leaf'} x1="0" x2=".94" y1=".2" y2=".9">
        <stop stopColor="#cad8a9"/><stop offset=".27" stopColor="#6ba796"/>
        <stop offset=".64" stopColor="#387574"/><stop offset="1" stopColor="#183944"/>
      </linearGradient>
      <linearGradient id={id+'stalk'} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#c4cfa3"/><stop offset=".54" stopColor="#498477"/>
        <stop offset=".76" stopColor="#a09c67"/><stop offset="1" stopColor="#457567"/>
      </linearGradient>
      <linearGradient id={id+'ribbon'} x1=".04" x2=".89" y1=".1" y2=".94">
        <stop stopColor="#884162"/><stop offset=".17" stopColor="#e298a6"/>
        <stop offset=".28" stopColor="#f8c4b6"/><stop offset=".53" stopColor="#a64565"/>
        <stop offset=".72" stopColor="#e899a7"/><stop offset="1" stopColor="#803251"/>
      </linearGradient>
      <linearGradient id={id+'vine'}>
        <stop stopColor="#c88aae"/><stop offset=".45" stopColor="#ffe8b2"/><stop offset="1" stopColor="#ec9cba"/>
      </linearGradient>
      <g id={id+'sprout'}>
        <path d="M0 1 C-18 -19 -25 -39 -4 -66 Q7 -78 7 -83 C10 -63 34 -35 7 -11Z"
              fill={paint('leaf')} stroke="#d3d6a9" strokeOpacity=".41" strokeWidth=".65"/>
        <path d="M0 1 Q-7 -43 7 -83 C11 -62 32 -36 7 -11Z" fill="#112d40" opacity=".45"/>
        <g fill="none" stroke="#d1dba4" strokeWidth=".8">
          <path d="M0 1 Q-7 -43 7 -83" opacity=".74"/>
          <path d="M-2 -17 Q7 -25 15 -38 M-2 -33 Q10 -45 12 -54 M0 -49 Q7 -55 9 -66 M-2 -24 Q-12 -36 -14 -43 M-1 -40 Q-10 -51 -9 -56 M2 -57 Q-2 -62 -1 -69" opacity=".39"/>
        </g>
      </g>
      <g id={id+'bow'}>
        <path d="M0 0 Q44 -53 65 -35 C81 -17 46 7 5 7Z" fill={paint('ribbon')} stroke="#efb9b3" strokeWidth=".8"/>
        <path d="M8 1 C26 -3 55 -33 65 -26 C75 -15 44 3 8 1" fill="#773252"/>
        <path d="M6 -2 Q47 -41 62 -35" fill="none" stroke="#ffdec4" strokeOpacity=".75"/>
      </g>
    </defs>
    <g fill="none" stroke={paint('vine')} strokeWidth=".8" opacity=".46">
      <circle cx="240" cy="224" r="197" strokeDasharray="1.3 6"/>
      <path d="M42 292 A210 210 0 0 0 186 427 M273 16 A210 210 0 0 1 449 199"/>
      <circle cx="240" cy="224" r="189" opacity=".38"/>
    </g>
    <g fill="#ffe8b8">
      {stars.map(([x,y,r]) => <path key={x} d="M0 -1 Q.1 -.08 .79 0 Q.1 .08 0 1 Q-.1 .08 -.79 0 Q-.1 -.08 0 -1" transform={'translate('+x+' '+y+') scale('+r+')'}/>)}
      {!still && Array.from({length:46},(_,i)=>
        <circle key={i} cx={241+Math.sin(i*13)*(156+i%7*9)} cy={217+Math.cos(i*13)*(164+i%9*6)}
          r={.65+(i%4)*.27} className="jm-mote" style={{animationDelay:-(i*.4)+'s'}}/>)}
    </g>
    {complete && <path className="jm-heart-line" d="M236 425 C29 306 -10 179 68 96 C122 36 210 49 240 123 C274 43 380 42 423 113 C484 213 392 344 236 425Z"
      pathLength="1" stroke={paint('vine')} strokeWidth="2" fill="none"/>}
    {stems.map(d => <g key={d} fill="none" strokeLinecap="round">
      <path d={d} stroke={paint('stalk')} strokeWidth="4.3"/>
      <path d={d} stroke="#eadab2" strokeWidth=".9" opacity=".8" transform="translate(-1)"/>
    </g>)}
    <g stroke="#c0af7b" strokeWidth="1.1" fill="none">
      <path d="M254 347Q280 259 272 175T289 80 M272 175Q270 147 286 127 M272 139Q263 116 259 111"/>
      <path d="M204 346Q145 322 79 240 M122 286Q106 280 88 275 M175 330Q110 314 93 310"/>
      <path d="M277 331 Q388 314 402 227 M380 278Q395 269 412 264"/>
    </g>
    <g fill="#e9c394">
      {[[289,80],[286,127],[259,111],[79,240],[88,275],[93,310],[402,227],[412,264]].map(([x,y])=>
        <circle key={x} cx={x} cy={y} r="3.1" stroke="#fff5d6" strokeWidth=".8"/>)}
    </g>
    {leafPositions.map(([x,y,r,s],i)=><use key={i} href={'#'+id+'sprout'}
      transform={'translate('+x+' '+y+') rotate('+r+') scale('+s+')'}/>)}
    <g transform="translate(232 386) rotate(7)">
      <path d="M-6 -9 C-24 -4 -16 35 -81 81 L-55 76 -46 90 C-17 53 -6 38 1 -2 M-2 1 C18 12 28 66 83 60 L67 47 76 37 Q33 43 8 -9Z"
        fill={paint('ribbon')} stroke="#fcc7bb" strokeWidth=".8"/>
      <path d="M2 4 Q-21 50 -47 83 M7 0 Q26 46 63 49" fill="none" stroke="#fecec3" strokeWidth=".85"/>
      <use href={'#'+id+'bow'} transform="scale(-1 1)"/>
      <use href={'#'+id+'bow'} transform="rotate(10)"/>
      <rect x="-13" y="-13" width="26" height="26" rx="9" fill={paint('ribbon')} stroke="#ecb3a8"/>
      <circle r="7" fill="#f5dea9" stroke="#fff3d3" strokeWidth="1.5"/>
      <circle cx="-2" cy="-2" r="2" fill="white"/>
    </g>
  </svg>
}

function Flower({open, tilt}: {open:boolean, tilt:number}) {
  const id=useId()
  const fill=(key:string)=>'url(#'+id+key+')'
  return <svg viewBox="0 0 120 120" className="jm-flower" aria-hidden="true">
    <defs>
      <linearGradient id={id+'ivory'} x1=".2" x2=".9" y1="0" y2="1">
        <stop stopColor="#fff9dc"/><stop offset=".24" stopColor="#fffffc"/>
        <stop offset=".57" stopColor="#eee5f1"/><stop offset=".83" stopColor="#e6c8ad"/><stop offset="1" stopColor="#e8a958"/>
      </linearGradient>
      <linearGradient id={id+'bud'} x1=".05" x2=".97" y1=".35" y2=".6">
        <stop stopColor="#d7bed1"/><stop offset=".37" stopColor="#fffdf1"/>
        <stop offset=".68" stopColor="#f3dfcb"/><stop offset="1" stopColor="#ba849a"/>
      </linearGradient>
      <radialGradient id={id+'pollen'}>
        <stop stopColor="#fff3ad"/><stop offset=".45" stopColor="#ffc362"/>
        <stop offset="1" stopColor="#bf682d"/>
      </radialGradient>
      <g id={id+'petal'}>
        <path d="M-2 2 C-7 -10 -24 -24 -10 -45 Q-6 -51 5 -53 C12 -50 18 -34 12 -22 Q8 -12 2 2Z"
          fill={fill('ivory')} stroke="#fff4d8" strokeWidth=".6"/>
        <path d="M-1 1 C-5 -15 -13 -29 5 -53 Q-19 -44 -15 -26 Q-13 -13 -1 1"
          fill="#9d779f" fillOpacity=".19"/>
        <path d="M-4 -8 Q-9 -28 5 -49 M-1 -7 Q-3 -26 7 -40" stroke="#fffdfb" strokeOpacity=".74" strokeWidth=".75" fill="none"/>
      </g>
    </defs>
    <g transform={'translate(60 60) rotate('+tilt+')'}>
      {!open ? <g className="jm-closed">
        <path d="M0 35 Q-6 23 -15 8 C-24 -7 -10 -31 0 -37 C8 -30 21 -8 14 7 Q10 20 0 35" fill={fill('bud')}/>
        <path d="M3 27 C12 -10 -8 -12 0 -37 C5 -33 16 -24 16 -8 C16 9 8 16 3 27" fill={fill('ivory')}/>
        <path d="M-5 25 C-13 5 -3 -24 7 -30 C11 -7 4 10 -5 25" fill={fill('bud')}/>
        <path d="M-2 26 C-16 13 -24 -6 -12 -22 Q-19 -6 -2 26 M3 24 Q7 -7 15 -16 Q22 3 3 24" fill="#ffe8cb"/>
        <path d="M0 38 Q-11 19 -21 7 Q-7 13 -3 23 Q-7 9 1 0 Q7 11 5 22 L21 9 Q11 26 0 38"
          fill="#5c9880" stroke="#c1be85" strokeWidth=".8"/>
        <path d="M0 38 L1 6" stroke="#d5d697" strokeWidth="1" opacity=".8"/>
      </g> : <g className="jm-open">
        {[0,48,90,134,179,224,269,313].map((angle,i)=>
          <g key={angle} transform={'rotate('+angle+') scale('+(i%2?.98:.91)+' '+[1,.92,.98,.91][i%4]+')'}>
            <use className="jm-petal" href={'#'+id+'petal'} style={{animationDelay:(i*25)+'ms'}}/>
          </g>)}
        {[20,91,167,235,310].map(angle=>
          <use key={angle} href={'#'+id+'petal'} transform={'rotate('+angle+') scale(.43 .47)'}/>)}
        <circle r="9" fill={fill('pollen')}/>
        {Array.from({length:12},(_,i)=>
          <g key={i} transform={'rotate('+i*30+')'}>
            <path d="M0 1 L2 -11" stroke="#f5ba55" strokeWidth=".85"/>
            <ellipse cx="2" cy={-10-i%3} rx="1.48" ry="2.16" fill={i%2?'#ffe386':'#f3b859'} stroke="#db8b2f" strokeWidth=".45"/>
          </g>)}
        <circle r="3.25" fill="#fff7d5"/>
      </g>}
    </g>
  </svg>
}

function LastLetter({sound,voice,volume,name}:Pick<Props,'sound'|'voice'|'volume'|'name'>){
  const [done,finish]=useState(()=>{try{return localStorage.getItem('our.noon')==='1'}catch{return false}})
  const [pos,move]=useState<[number,number]>([0,0])
  const start=useRef<[number,number]|null>(null)
  const target=useRef<SVGSVGElement>(null)
  const audio=useRef<HTMLAudioElement>(null)
  const dragged=useRef(false)
  useEffect(()=>{if(audio.current){audio.current.volume=volume;audio.current.muted=volume===0}},[volume])
  useEffect(()=>{const a=audio.current;return()=>a?.pause()},[voice])
  function grant(){
    if(done)return
    finish(true)
    try{localStorage.setItem('our.noon','1')}catch{}
    if(voice&&audio.current&&volume)void audio.current.play().catch(()=>sound(7))
    else sound(7)
  }
  return <div className={'jm-magic'+(done?' jm-met':'')}>
   {!done?<><p>{t.missing}</p>
    <div className="jm-charm">
     <button className="jm-star" type="button" aria-label={t.secret} style={{transform:'translate('+pos[0]+'px,'+pos[1]+'px)'}}
       onPointerDown={e=>{dragged.current=false;start.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}}
       onPointerMove={e=>{if(start.current){const x=e.clientX-start.current[0],y=e.clientY-start.current[1];if(Math.hypot(x,y)>7)dragged.current=true;move([x,y])}}}
       onPointerUp={e=>{
         const box=target.current!.getBoundingClientRect()
         if(dragged.current&&Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height*.29)<44)grant()
         start.current=null;move([0,0])
       }}
       onPointerCancel={()=>{start.current=null;move([0,0])}}
       onClick={e=>{if(e.detail===0||!dragged.current)grant()}}><Star fill="currentColor"/></button>
     <span aria-hidden/>
     <svg ref={target} role="img" aria-label={t.noon} viewBox="0 0 80 80"><circle cx="40" cy="23" r="11" fill="none" stroke="currentColor" strokeDasharray="2 3"/>
      <path d="M15 27 Q3 71 43 57 Q70 48 61 30 L66 20 Q83 58 42 68 Q-4 76 15 27Z" fill="currentColor"/></svg>
    </div></>:
    <div className="jm-answer" role="status">
     <strong>{t.name}</strong><p>{t.noon}</p><h3>{name===t.name?t.confession:t.finale(name)}</h3>
     <div>{t.why}</div>
    </div>}
    {voice&&<audio hidden={!done} controls ref={audio} src={voice} aria-label={t.listen}/>}
  </div>
}
export default function Jasmine({ name, reduced, light, sound,voice,volume }: Props) {
  const [order,setOrder]=useState(loadBlooms)
  const [fresh,setFresh]=useState(-1)
  const first=useRef<HTMLButtonElement>(null)
  const chosen=order.at(-1)
  const complete=order.length===buds.length
  const still=light||reduced
  function store(next:number[]){
    setOrder(next)
    try{localStorage.setItem(storageKey, JSON.stringify(next))}catch{ /* Maintain this visit in memory. */ }
  }
  function bloom(i:number){
    const alreadyOpen=order.includes(i)
    setFresh(alreadyOpen?-1:i)
    store([...order.filter(n=>n!==i),i])
    sound(!alreadyOpen&&order.length===buds.length-1 ? 8 : [0,2,3,5,6][i])
  }
  function replay(){
    try{localStorage.removeItem('our.noon')}catch{}
    store([])
    setFresh(-1)
    sound(0)
    first.current?.focus()
  }
  return <section dir="rtl" className={'jm-scene'+(still?' jm-still':'')+(complete?' jm-complete':'')} aria-label={t.title(name)}>
    <div className="jm-stage">
      <Sprig complete={complete} still={still}/>
      {buds.map(([x,y,tilt],i)=>{
        const open=order.includes(i)
        return <button type="button" ref={i===0?first:undefined} key={i} aria-pressed={open}
          aria-label={t.label(t.buds[i],open)}
          style={{left:x/4.8+'%', top:y/5+'%', '--jm-delay':(-i*.52)+'s'} as CSSProperties}
          className={'jm-bud'+(chosen===i?' jm-current':'')+(fresh===i?' jm-fresh':'')}
          onClick={()=>bloom(i)}>
          <Flower tilt={tilt} open={open}/>
          {!still&&fresh===i&&Array.from({length:14},(_,j)=>
            <i key={j} aria-hidden="true" className="jm-dust" style={{'--jm-ray':(j*360/14)+'deg','--jm-depth':(32+9*(j%3))+'px',animationDelay:j*.026+'s'} as CSSProperties}/>)}
        </button>
      })}
    </div>
    <div className="jm-words">
      <div className="jm-heading">
        <h2>{t.title(name)}</h2>
        <p>{complete?t.revisit:t.invitation}</p>
      </div>
      <div className="jm-reading">
        <div aria-live="polite" aria-atomic="true">
          <div className="jm-count" role="img" aria-label={t.count(order.length)}>
            {buds.map((_,i)=><b key={i} className={order.length>i?'jm-found':''}>{order.length>i?t.letters[i]:'✧'}</b>)}
          </div>
          <p className="jm-verse" key={chosen??'intro'}>{chosen===undefined?t.intro:t.lines[chosen]}</p>
          {complete&&<div className="jm-finale">
            <Heart aria-hidden="true" size={20} strokeWidth={1.3} fill="currentColor"/>
            <LastLetter sound={sound} voice={voice} volume={volume} name={name}/>
          </div>}
        </div>
        {complete&&<button type="button" className="soft jm-replay" onClick={replay}><RotateCcw aria-hidden="true"/>{t.replay}</button>}
      </div>
    </div>
  </section>
}
