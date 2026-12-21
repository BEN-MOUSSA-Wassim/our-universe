import {useEffect,useMemo,useRef,useState} from 'react'
import type {KeyboardEvent,PointerEvent} from 'react'
import {Check,Grid2X2,Heart,Orbit,Sparkle,Sparkles} from 'lucide-react'
import {ar,prettyDate} from './copy'
import {galaxyText as text} from './galaxyText'
import type {ModuleProps} from './types'
import './galaxy.css'

type Point = {x:number,y:number,z:number}
const tau=Math.PI*2
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(n,min))

// Arc-length sampling keeps the two cusps of the heart from accumulating stars.
function makeHeart(count:number):Point[]{
 const path=[{x:0,y:0,length:0}]
 for(let i=0;i<=640;i++){
  const t=tau*i/640
  const x=Math.sin(t)**3
  const y=(2.54-13*Math.cos(t)+5*Math.cos(2*t)+2*Math.cos(3*t)+Math.cos(4*t))/14.46
  const prev=path[path.length-1]
  path.push({x,y:y-.35,length:prev.length+(i?Math.hypot(x-prev.x,y-.35-prev.y):0)})
 }
 let j=1
 return Array.from({length:count},(_,i)=>{
  const target=path[path.length-1].length*i/count
  while(path[j].length<target)j++
  return {x:path[j].x,y:path[j].y,z:0}
 })
}

// A shallow rotating stellar disc, projected to the available viewing rectangle.
function project(disc:Point[],w:number,h:number,rotation:number,tilt:number,heart:boolean){
 const margin=clamp(Math.min(w,h)*.07,22,42),scaleX=w*.5-margin,scaleY=h*.5-margin
 return disc.map(({x,y,z})=>{
  if(heart){
   const s=Math.min(scaleX,scaleY*1.15)
   return {x:w/2+x*s,y:h/2+y*s/1.15,z}
  }
  const a=Math.sin(rotation),b=Math.cos(rotation),r=x*a+y*b
  const depth=r*Math.sin(tilt)+z*Math.cos(tilt)
  const perspective=1/(1.034-depth*.17)
  return {
   x:w/2+scaleX*(x*b-y*a)*perspective,
   y:h/2+scaleY*(r*Math.cos(tilt)-z*Math.sin(tilt))*perspective,
   z:depth,
  }
 })
}

// Build a reusable cloud of dust once per resize. Its rotation follows the stars.
function dust(canvas:HTMLCanvasElement,light:boolean){
 const size=light?500:1120
 canvas.width=canvas.height=size
 const c=canvas.getContext('2d')
 if(!c)return
 let seed=1911
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 c.translate(size/2,size/2)
 c.scale(size/1000,size/1000)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<(light?7000:32000);i++){
  const r=26+Math.sqrt(random())*414
  const t=i%4*Math.PI*.5-r*.009+(random()+random()+random()-1.5)*.65
  const x=r*Math.cos(t),y=r*Math.sin(t)
  const haze=i%13===0
  const a=(1-r/466)*(haze?.058:.45)*random()*(light?2:1)
  const color=i%3===0?'222,124,182':i%3===1?'132,141,237':'199,178,254'
  if(haze){
   const glow=c.createRadialGradient(x,y,0,x,y,32)
   glow.addColorStop(0,`rgba(${color},${a})`)
   glow.addColorStop(1,`rgba(${color},0)`)
   c.fillStyle=glow;c.fillRect(x-32,y-32,64,64)
  }else{
   const d=random()**4*2+.5
   c.fillStyle=`rgba(${color},${a})`
   c.fillRect(x,y,d,d)
  }
 }
}

export default function Galaxy({photos,progress,openPhoto,sound,light,reduced}:ModuleProps){
 const [grid,setGrid]=useState(false)
 const [preview,setPreview]=useState<number|null>(null)
 const [size,setSize]=useState({w:0,h:0})
 const [spin,setSpin]=useState({angle:0,tilt:.27})
 const stage=useRef<HTMLDivElement>(null),nebula=useRef<HTMLCanvasElement>(null)
 const drag=useRef<{x:number,y:number,angle:number,tilt:number,id:number}|null>(null)
 const moved=useRef(false)
 const buttons=useRef<(HTMLButtonElement|null)[]>([])
 const count=photos.length
 const order=useMemo(()=>{
   const indices=new Map(photos.map((p,i)=>[p.id,i]))
   return progress.stars.map(id=>indices.get(id)).filter((i):i is number=>i!==undefined)
 },[photos,progress.stars])
 const seen=new Set(order)
 const heart=count>0&&order.length===count
 const next=photos.findIndex((_,i)=>!seen.has(i))
 const disc=useMemo(()=>heart?makeHeart(count):Array.from({length:count},(_,i)=>{
  const t=i*2.39996323+.47
  const r=Math.sqrt((i+.3)/count)
  return {x:r*Math.cos(t),y:r*Math.sin(t),z:Math.cos(t*2.81)*.22}
 }),[count,heart])
 const points=useMemo(()=>project(disc,size.w,size.h,spin.angle,spin.tilt,heart),[disc,size,spin,heart])
 const outline=useMemo(()=>heart?project(makeHeart(240),size.w,size.h,0,0,true):[],[size,heart])
 const diameter=clamp(Math.sqrt(size.w*size.h/Math.max(1,count))*.74,23,56)
 const toLine=(p:Point)=>p.x+','+p.y
 const selected=preview===null?null:points[preview]
 const thumb=preview===null?undefined:photos[preview]
 useEffect(()=>{
  if(!stage.current||grid)return
  const observer=new ResizeObserver(([entry])=>setSize({w:entry.contentRect.width,h:entry.contentRect.height}))
  observer.observe(stage.current)
  if(nebula.current)dust(nebula.current,light)
  return ()=>observer.disconnect()
 },[grid,light])
 const choose=(i:number)=>{
  setPreview(null)
  sound(i%9)
  openPhoto(photos[i])
 }
 function down(e:PointerEvent){
  moved.current=false
  if(heart||!e.isPrimary||e.button!==0)return
  drag.current={x:e.clientX,y:e.clientY,angle:spin.angle,tilt:spin.tilt,id:e.pointerId}
 }
 function move(e:PointerEvent){
  const d=drag.current
  if(!d||d.id!==e.pointerId)return
  const dx=e.clientX-d.x,dy=e.clientY-d.y
  if(!moved.current&&Math.hypot(dx,dy)<6)return
  stage.current?.setPointerCapture(e.pointerId)
  moved.current=true
  setPreview(null)
  setSpin({angle:d.angle+dx/Math.max(130,size.w*.38),tilt:clamp(d.tilt+dy/Math.max(120,size.h*.52),-.53,.53)})
 }
 function navigate(e:KeyboardEvent,i:number){
  const keys:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
  const dir=keys[e.key]
  if(!dir)return
  e.preventDefault()
  let closest=Infinity,best=i
  points.forEach(({x,y},j)=>{
   const dx=x-points[i].x,dy=y-points[i].y
   if(dx*dir[0]+dy*dir[1]<=0)return
   const score=Math.hypot(dx,dy)+Math.abs(dx*dir[1]-dy*dir[0])*1.65
   if(score<closest){best=j;closest=score}
  })
  buttons.current[best]?.focus()
 }
 return <section className={'gal-scene'+(heart?' gal-finished':'')+(light||reduced?' gal-calm':'')} aria-label={text.memories}>
  <div className="gal-head" aria-live="polite">
   <div>{heart?<Heart size={17}/>:<Sparkle size={16}/>} {text.progress(order.length,count)}</div>
   <div className="gal-progress"><i style={{width:100*order.length/(count||1)+'%'}}/></div>
  </div>
  {grid?<div className="gal-album">{photos.map((p,i)=>
    <button key={p.id} onClick={()=>choose(i)} aria-label={text.star(i)+(seen.has(i)?'، '+text.seen:'')}>
     <img src={p.thumb} loading="lazy" alt=""/>
     <span>{ar(i+1)} {seen.has(i)&&<Check size={16}/>}</span>
    </button>
   )}</div>:<div ref={stage} className="gal-field" onPointerDown={down} onPointerMove={move}
    onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}
    onPointerLeave={()=>setPreview(null)}>
   <div className="gal-radiance" aria-hidden="true"/>
   <div className="gal-halo" aria-hidden="true" style={{width:size.w,height:size.w,transform:'translate(-50%,-50%) scaleY('+size.h/(size.w||1)+')'}}>
    <canvas ref={nebula} style={{transform:'rotate('+spin.angle+'rad)'}}/>
   </div>
   {size.w>0&&<>
    <svg className="gal-links" aria-label={heart?text.heart:undefined} aria-hidden={!heart}>
     {heart?<polygon className="gal-heart" points={outline.map(toLine).join(' ')}/>:
      <polyline points={order.map(i=>toLine(points[i])).join(' ')}/>}
    </svg>
    {photos.map((p,i)=>{
     const {x,y,z}=points[i],visited=seen.has(i)
     const featured=!heart&&i%8===1&&diameter>33
     const factor=1+z*.52
     return <button key={p.id} ref={el=>{buttons.current[i]=el}}
       className={'gal-star'+(visited?' gal-seen':'')+(featured?' gal-featured':'')}
       style={{left:x,top:y,width:diameter,height:diameter,zIndex:3+Math.round(factor*5)}}
       aria-label={text.star(i)+(visited?'، '+text.seen:'')}
       onKeyDown={e=>navigate(e,i)} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setPreview(i)}}
       onBlur={()=>setPreview(null)}
       onPointerEnter={e=>{if(e.pointerType==='mouse'&&!e.buttons)setPreview(i)}}
       onPointerLeave={()=>setPreview(null)}
       onClick={e=>{if(!moved.current||!e.detail)choose(i)}}>
       <span aria-hidden style={{width:diameter*(featured?.91:heart?.48:.36)*factor,animationDelay:-(i%11)*.31+'s'}}>
        {featured&&<img src={p.thumb} alt="" loading="lazy"/>}
       </span>
      </button>
    })}
    {selected&&thumb&&preview!==null&&<div aria-hidden className="gal-peek"
      style={{left:clamp(selected.x,89,size.w-89),top:selected.y>size.h/2?selected.y-25:selected.y+25,
       transform:selected.y>size.h/2?'translate(-50%,-100%)':'translateX(-50%)'}}>
     <img key={thumb.id} src={thumb.thumb} alt=""/><span>{prettyDate(thumb.date)||text.star(preview)}</span>
    </div>}
   </>}
  </div>}
  <div className="gal-bottom">
   {!grid&&<p>{heart?text.complete:text.hint}</p>}
   <div>
    <button className="soft gold gal-next" onClick={()=>choose(heart?0:next)}><Sparkles/>{heart?text.revisit:text.next}</button>
    <button className="soft gal-grid-toggle" onClick={()=>{setPreview(null);setGrid(!grid)}}>{grid?<Orbit/>:<Grid2X2/>}{grid?text.field:text.grid}</button>
   </div>
  </div>
 </section>
}
