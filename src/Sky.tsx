import {useEffect,useRef} from 'react'
import {ArrowLeft,Clock3,TreePine} from 'lucide-react'
import {ui} from './copy'
import {season,winter} from './winterText'

export function Sky({still,low}:{still:boolean,low:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const el=canvas.current!, c=el.getContext('2d')
  if(!c)return
  const sky=c
  let raf=0,w=0,h=0,previous=0,time=0,wind=0,target=0
  const count=low?36:Math.round(Math.min(185,Math.max(68,innerWidth/8)))
  const snow=Array.from({length:count},(_,i)=>({
   x:Math.random(),y:Math.random(),a:Math.random()*Math.PI*2,
   r:Math.random()**2*1.75+.5,spark:i%8===0
  }))
  function draw(now:number){
   if(!still&&!document.hidden)raf=requestAnimationFrame(draw)
   const elapsed=now-previous
   if(now&&elapsed<32)return
   previous=now
   time+=Math.max(0,Math.min(elapsed,80))*.001
   wind+=(target-wind)*.035
   sky.clearRect(0,0,w,h)
   for(const {x,y,r,a,spark} of snow){
    const px=((1+x)*(w+72)+Math.sin(a+time*.45)*r*11+wind*r*16+time*5*r)%(w+72)-36
    const py=(y*(h+18)+time*r*13)%(h+18)-9
    sky.globalAlpha=.47+.26*Math.sin(a+time*.85)
    sky.fillStyle=spark?'#ffdd9f':'#f2fbff'
    sky.beginPath()
    if(spark){
     const s=r*2.5
     sky.moveTo(px,py-s)
     sky.quadraticCurveTo(px+.5,py-.5,px+s*.74,py)
     sky.quadraticCurveTo(px+.5,py+.5,px,py+s)
     sky.quadraticCurveTo(px-.5,py+.5,px-s*.74,py)
     sky.quadraticCurveTo(px-.5,py-.5,px,py-s)
    }else sky.arc(px,py,r,0,2*Math.PI)
    sky.fill()
   }
  }
  function resize(){
   w=el.clientWidth;h=el.clientHeight
   const d=low?1:Math.min(1.6,devicePixelRatio)
   el.width=w*d;el.height=h*d;sky.scale(d,d);cancelAnimationFrame(raf);draw(0)
  }
  function move(e:PointerEvent){target=e.clientX/(w||1)-.5}
  resize()
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',resize)
  if(!still)window.addEventListener('pointermove',move)
  return ()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',resize);window.removeEventListener('pointermove',move)}
 },[still,low])
 return <canvas className="sky-dust" ref={canvas} aria-hidden/>
}

export function Emblem(){
 return <svg className="orbit-mark" viewBox="0 0 72 72" fill="none" aria-hidden>
  {Array.from({length:6},(_,i)=><path key={i} transform={'rotate('+i*60+' 36 36)'}
    d="M36 6V35M29 11L36 18L43 11M25 17L36 28L47 17M32 4L36 1L40 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>)}
  <path d="M36 23L48 29.5V42.5L36 49L24 42.5V29.5Z" fill="#09282c" stroke="currentColor" strokeWidth="1.8"/>
  <path d="M36 43C25 36 32 29 36 34C40 29 47 36 36 43" fill="#f09b80"/>
 </svg>
}

// Fine gold pine boughs frame the date on the opening page and on the letter.
function Bough(){
 return <svg className="bough" viewBox="0 0 110 38" fill="none" aria-hidden>
  <g stroke="currentColor" strokeLinecap="round">
   <path d="M1 18C30 18 54 31 107 12M52 22Q64 19 72 5M75 20Q83 21 92 30"/>
   {[0,1,2,3,4,5].map(i=><path d="M0 0L-14 -10M1 0L-8 -11M0 0L-13 7M2 0L-6 9" key={i} transform={`translate(${29+i*5},${21+i*.32}) rotate(${9-i*3})`} strokeWidth=".85"/>)}
   <path d="M82 18Q91 5 101 6Q95 13 82 18M87 17Q97 24 106 21Q99 17 87 17M62 17L62 8M66 13L68 4M66 13L76 10M63 17L73 15M80 21L91 23M82 23L83 30"/>
  </g>
  <g fill="#db6551" stroke="#ffc887" strokeWidth=".7"><circle cx="67" cy="25" r="3.4"/><circle cx="74" cy="26" r="3.6"/><circle cx="70" cy="31.5" r="3"/></g>
 </svg>
}
export function DateMark(){
 return <div className="date-mark"><Bough/><span>{winter.christmas}</span><i/><bdi>{season}</bdi><Bough/></div>
}

type IntroProps={text:string,name:string,enter:()=>void,midnight:()=>void}
export function Intro({text,name,enter,midnight}:IntroProps){
 return <main className="portal">
  <div className="meeting" aria-hidden><i/><i/><b/></div>
  <div className="portal-type">
   <DateMark/>
   <h1 dir="ltr" lang="en">{ui.brand}</h1>
   <div className="arabic-title">{winter.greeting(name)}</div>
   {text&&<p tabIndex={text.length>100?0:undefined}>{text}</p>}
   <button className="enter" onClick={enter}><TreePine size={21} strokeWidth={1.55}/>{ui.enter}<ArrowLeft strokeWidth={1.45} size={22}/></button>
   <button className="midnight-link" onClick={midnight} aria-haspopup="dialog"><Clock3 size={17}/>{winter.midnight}</button>
  </div>
 </main>
}
