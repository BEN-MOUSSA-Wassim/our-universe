import {useEffect,useRef,useState} from 'react'
import {HouseHeart,Plane,Hourglass,X,RotateCcw,Clock3} from 'lucide-react'
import {sound} from './audio'
import {ui} from './copy'
import {twoDigits} from './numbers'
import {winter as t,season} from './winterText'

const symbols=[HouseHeart,Plane,Hourglass]
const untilNewYear=()=>Math.max(0,Math.ceil((new Date(season+1,0,1).getTime()-Date.now())/1000))

// Bursts are drawn behind the card. The canvas only runs during the celebration.
function Fireworks(){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const canvas=ref.current!,ctx=canvas.getContext('2d')
  if(!ctx)return
  let w=0,h=0,frame=0
  const resize=()=>{
   const density=Math.min(1.5,devicePixelRatio)
   w=canvas.clientWidth;h=canvas.clientHeight
   canvas.width=w*density;canvas.height=h*density;ctx.scale(density,density)
   ctx.globalCompositeOperation='lighter'
  }
  resize()
  const sparks=[[.18,.31,0],[.83,.2,.42],[.5,.14,.95],[.09,.67,1.42],[.93,.74,1.66],[.44,.8,2.3],
   [.17,.33,3.25],[.85,.32,3.49]].flatMap(([x,y,delay],i)=>
   Array.from({length:76},(_,n)=>{
    const a=n*Math.PI/38,r=1-.52*Math.random()
    const heart=i>=6
    return {x,y,start:delay+Math.random()*.1,
     dx:heart?Math.sin(a)**3:Math.cos(a)*r,
     dy:heart?-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16:Math.sin(a)*r,
     ink:['#ffca72','#ff8a83','#8aecc8','#fff0a1'][(i+Math.floor(n/49))%4]}
   }))
  const start=performance.now()
  const draw=(now:number)=>{
   const seconds=(now-start)/1000
   ctx.clearRect(0,0,w,h)
   if(seconds>=5.7)return
   const radius=Math.min(w*.29,h*.24)
   for(const p of sparks){
    const age=seconds-p.start
    if(age<0||age>2)continue
    const r=radius*(1-Math.exp(-age*2.9))
    const x=w*p.x+r*p.dx,y=h*p.y+r*p.dy+radius*age**2*.09
    ctx.globalAlpha=Math.min(1,(2-age)*.68)
    ctx.fillStyle=p.ink
    ctx.fillRect(x,y,2.1,2.1)
    ctx.globalAlpha*=.28;ctx.fillRect(x-1.6,y-1.6,5.3,5.3)
   }
   frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw)
  window.addEventListener('resize',resize)
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize)}
 },[])
 return <canvas ref={ref} aria-hidden/>
}

export function Midnight({names,close,still}:{names:[string,string],close:()=>void,still:boolean}){
 const [seconds,setSeconds]=useState(untilNewYear)
 const [choice,setChoice]=useState<number>()
 const [chime,setChime]=useState(false)
 const finished=seconds===0
 useEffect(()=>{
  if(finished)return
  const tick=()=>{
   const left=untilNewYear()
   if(!left){setChime(true);sound(8)}
   setSeconds(left)
  }
  const timer=window.setInterval(tick,1000)
  return ()=>clearInterval(timer)
 },[finished])
 const parts=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
 const back=useRef<HTMLButtonElement>(null)
 const previous=useRef<number|undefined>(undefined)
 const choices=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(choice!==undefined)back.current?.focus()
  else if(previous.current!==undefined)choices.current?.querySelectorAll('button')[previous.current]?.focus()
  previous.current=choice
 },[choice])
 return <>
  {!still&&(choice!==undefined||chime)&&<Fireworks key={String(choice)+String(chime)}/>}
  <div className="wish-card">
   <button className="round wish-close" aria-label={ui.exit} onClick={close}><X/></button>
   <Clock3 className="wish-clock" size={33} strokeWidth={1.25}/>
   <h2>{finished?t.welcome:t.before}</h2>
   {!finished&&<div className="wish-time" role="timer">
    {parts.map((v,i)=><span key={i}><bdi>{twoDigits(v)}</bdi>{t.units[i]}</span>)}
   </div>}
   {choice===undefined?<div className="wish-choose">
    <p>{t.choose(names[1])}</p>
    <div ref={choices}>{symbols.map((Icon,i)=>
     <button key={i} onClick={()=>{sound(i+5);setChoice(i);setChime(false)}}>
      <span><Icon size={30} strokeWidth={1.4}/></span>{t.wishes[i].name}
     </button>)}</div>
   </div>:<div className="wish-note">
    <div role="status">
     <h3>{t.address(names[1])}</h3>
     <p>{t.wishes[choice].text}</p>
     <p>{t.closing}</p>
     <strong>{t.signature(names[0])}</strong>
    </div>
    <button className="soft" ref={back} onClick={()=>setChoice(undefined)}><RotateCcw/>{t.another}</button>
   </div>}
  </div>
 </>
}
