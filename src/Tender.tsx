import {useEffect,useRef,useState} from 'react'
import type {PointerEvent as Touch} from 'react'
import {AudioLines, CloudRain, Expand, Heart, Pause, RefreshCw, RotateCcw, Sparkles, Volume2, VolumeX} from 'lucide-react'
import type {ModuleProps} from './types'
import {ar} from './copy'
import {clock} from './numbers'
import {tenderText as t} from './tenderText'
import {Embrace, HeartLocket, WindowFrame} from './TenderArt'
import './tender.css'

type Scene='pulse'|'rain'|'hug'
type Props=ModuleProps & {scene:Scene}

// One local sound stage per visit. Audio is unlocked only by a deliberate gesture.
function useStage(scene:Scene,volume:number,voice:string){
 const [silent,mute]=useState(false),[speaking,say]=useState(false),[error,fail]=useState(false)
 const track=useRef<HTMLAudioElement>(null), message=useRef<HTMLAudioElement>(null)
 const studio=useRef<AudioContext|null>(null), bus=useRef<GainNode|null>(null)
 const active=useRef(false)
 function levels(){
   if(bus.current)bus.current.gain.value=silent?0:volume*(speaking?.12:1)
   if(track.current){
     track.current.volume=volume*(speaking?.14:.64)
     track.current.muted=silent||!volume
   }
   if(message.current){message.current.volume=volume;message.current.muted=!volume}
 }
 useEffect(levels,[silent,volume,speaking])
 function play(e:HTMLAudioElement|null){
   if(!e)return
   fail(false)
   e.play().catch(ex=>{if(ex.name!=='AbortError'&&e.isConnected)fail(true)})
 }
 function begin(force=false){
   active.current=true
   if(silent&&!force)return
   if(track.current?.paused)play(track.current)
   if(scene==='hug'||!window.AudioContext)return
   if(!studio.current){
     try{
       const ctx=studio.current=new AudioContext(), target=bus.current=ctx.createGain()
       target.connect(ctx.destination)
       levels()
       if(scene==='rain'){
         // Soft rain behind the piano, made from low-passed noise.
         const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
         const data=noise.getChannelData(0)
         for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*.055
         const drops=ctx.createBufferSource(), filter=ctx.createBiquadFilter()
         drops.buffer=noise;drops.loop=true;filter.type='lowpass';filter.frequency.value=1950
         drops.connect(filter).connect(target)
         drops.start()
       }
     }catch{fail(true);return}
   }
   if(studio.current.state==='suspended')void studio.current.resume().catch(()=>fail(true))
 }
 function beat(){
   const ctx=studio.current
   if(!ctx||!bus.current)return
   for(const [delay,freq,amp] of [[0,146,.34],[.19,120,.24]]){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),time=ctx.currentTime+delay
    osc.frequency.setValueAtTime(freq,time);osc.frequency.exponentialRampToValueAtTime(54,time+.17)
    gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(amp,time+.014);gain.gain.exponentialRampToValueAtTime(.00001,time+.23)
    osc.connect(gain).connect(bus.current)
    osc.start(time);osc.stop(time+.25)
   }
 }
 function stop(){
   active.current=false
   if(track.current){track.current.pause();track.current.currentTime=0}
   if(message.current){message.current.pause();message.current.currentTime=0}
   if(studio.current)void studio.current.close()
   studio.current=null;bus.current=null
 }
 useEffect(()=>{
   const music=track.current, speech=message.current
   const hide=()=>{
     if(document.hidden){music?.pause();speech?.pause();void studio.current?.suspend()}
     else if(active.current&&music&&!music.muted)play(music)
     if(!document.hidden&&active.current)void studio.current?.resume().catch(()=>{})
   }
   document.addEventListener('visibilitychange',hide)
   return ()=>{
     document.removeEventListener('visibilitychange',hide)
     music?.pause();speech?.pause();if(studio.current)void studio.current.close()
   }
 },[])
 const label=scene==='pulse'?t.beat:scene==='rain'?t.rain.music:t.music
 const controls=(revealed:boolean)=><div className="tn-sound">
   {scene!=='pulse'&&<audio ref={track} loop preload="none" src={'/dedications/music-'+(scene==='rain'?1:3)+'.mp3'}/>}
   {voice&&<audio ref={message} preload="none" src={voice} onPlay={()=>say(true)} onPause={()=>say(false)}/>}
   <button className="soft" aria-pressed={!silent} aria-label={(silent?t.sound:t.quiet)+' · '+label} onClick={()=>{
     if(silent&&active.current)begin(true)
     mute(!silent)
   }}>{silent?<VolumeX/>:<Volume2/>}{label}</button>
   {voice&&revealed&&<button className="soft gold tn-voice" onClick={()=>speaking?message.current?.pause():play(message.current)}>{speaking?<Pause/>:<AudioLines/>}{speaking?t.pause:t.listen}</button>}
   {error&&<p role="status">{t.error}</p>}
 </div>
 return {controls,begin,beat,stop}
}

function usePortrait({photos,openPhoto,sound}:Props,seed:number){
 const [index,select]=useState(0)
 const photo=photos[(index+Math.floor(photos.length*seed))%photos.length]
 return {
   photo,
   actions:photo&&<>
     <button className="round tn-expand" aria-label={t.expand} title={t.expand} onClick={()=>openPhoto(photo)}><Expand/></button>
     {photos.length>1&&<button className="round tn-other" aria-label={t.nextPhoto} title={t.nextPhoto} onClick={()=>{select(n=>n+1);sound(3)}}><RefreshCw/></button>}
   </>
 }
}

function Pulse(props:Props){
 const {config,volume}=props, h=t.pulse, total=5
 const stage=useStage('pulse',volume,config.chapter.voices.pulse)
 const {photo,actions}=usePortrait(props,.23)
 const [vibrate,setVibrate]=useState(false),[unsupported,noVibration]=useState(false)
 const [beats,setBeats]=useState(0),[holding,setHold]=useState(false)
 const timer=useRef(0), auto=useRef(false), vib=useRef(false),count=useRef(0)
 const done=beats===total
 function release(){
   window.clearInterval(timer.current);timer.current=0
   if(vib.current){navigator.vibrate?.(0);vib.current=false}
   auto.current=false
   setHold(false)
 }
 function start(handsFree:boolean){
   if(timer.current||count.current===total)return
   stage.begin()
   setHold(true)
   auto.current=handsFree
   function thump(){
    stage.beat()
    if(vibrate&&navigator.vibrate){
      vib.current=navigator.vibrate([48,117,32])
      if(!vib.current){setVibrate(false);noVibration(true)}
    }
   }
   thump()
   timer.current=window.setInterval(()=>{
     setBeats(++count.current)
     if(count.current===total)release()
     else thump()
   },840)
 }
 useEffect(()=>{
   window.addEventListener('blur',release)
   return ()=>{
    window.removeEventListener('blur',release)
    window.clearInterval(timer.current)
    if(vib.current)navigator.vibrate?.(0)
   }
 },[])
 return <section className={'tn-scene tn-pulse'+(holding?' tn-holding':'')+(done?' tn-revealed':'')}>
   <div className="tn-art">
    <HeartLocket src={photo?.src} beats={beats} name={config.names[1]}/>
    {!done&&<button className="tn-heart" aria-label={h.hold}
      onPointerDown={e=>{if(done||e.button!==0||!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);start(false)}}
      onContextMenu={e=>e.preventDefault()}
      onPointerUp={()=>{if(!auto.current)release()}} onPointerCancel={release}
      onLostPointerCapture={()=>{if(!auto.current)release()}}
      onClick={e=>{if(!e.detail&&!done)start(true)}}/>}
   </div>
   <div className="tn-copy">
    <h2>{h.title}</h2>
    <p className="tn-verse" aria-live="polite">{done?h.letter(config.names[1]):holding?h.wait:beats?h.more:h.intro}</p>
    <div className="tn-beats" role="progressbar" aria-label={t.beat} aria-valuemin={0} aria-valuenow={beats} aria-valuemax={total}>
      {Array.from({length:total},(_,i)=><Heart key={i} size={19} fill={beats>i?'currentColor':'none'}/>)}
    </div>
    <div className="tn-actions">
      {done?<><button className="soft gold tn-reset" onClick={()=>{stage.stop();count.current=0;setBeats(0)}}><RotateCcw/>{t.replay}</button>{actions}</>:
      <button className="soft gold tn-auto" onClick={()=>holding?release():start(true)}><Heart/>{holding?h.stop:h.auto}</button>}
    </div>
    <div className="tn-settings">
      {stage.controls(done)}
      {!done&&typeof navigator.vibrate==='function'&&!unsupported&&<label><input type="checkbox" checked={vibrate} onChange={e=>setVibrate(e.target.checked)}/>{h.vibration}</label>}
      {unsupported&&<span>{h.unavailable}</span>}
    </div>
   </div>
 </section>
}

function Rain(props:Props){
 const {config,volume}=props,h=t.rain
 const stage=useStage('rain',volume,config.chapter.voices.rain)
 const {photo,actions}=usePortrait(props,.56)
 const canvas=useRef<HTMLCanvasElement>(null)
 const [progress,setProgress]=useState(0)
 const cells=useRef(new Set<number>()), last=useRef<[number,number]|null>(null)
 const done=progress>=100
 function mist(){
   const ctx=canvas.current?.getContext('2d')
   if(!ctx)return
   const fog=ctx.createLinearGradient(0,0,500,600)
   fog.addColorStop(0,'#4f637e');fog.addColorStop(.5,'#91a4b5');fog.addColorStop(1,'#63536e')
   ctx.globalCompositeOperation='source-over'
   ctx.fillStyle=fog;ctx.fillRect(0,0,600,600)
   for(let i=0;i<4300;i++){
    const x=Math.random()*600,y=Math.random()*600,r=Math.random()**4*3+.4
    ctx.fillStyle='#1b2c491c';ctx.beginPath();ctx.ellipse(x,y,r,r*1.5,0,0,6.29);ctx.fill()
    ctx.fillStyle='#fff8de70';ctx.fillRect(x-r*.6,y-r*.68,r,r*.45)
   }
   ctx.globalCompositeOperation='destination-out'
 }
 useEffect(mist,[])
 function clear(){
   last.current=null
   setProgress(100)
 }
 function wipe(e:Touch<HTMLCanvasElement>){
   const el=e.currentTarget
   if(!el.hasPointerCapture(e.pointerId)||done)return
   const rect=el.getBoundingClientRect()
   const x=(e.clientX-rect.left)*600/rect.width,y=(e.clientY-rect.top)*600/rect.height
   const [px,py]=last.current??[x,y]
   const ctx=el.getContext('2d')
   if(!ctx)return
   ctx.lineWidth=70;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x+.001,y);ctx.stroke()
   // A small independent area map avoids pixel readbacks and ignores repeated strokes.
   const steps=Math.ceil(Math.hypot(x-px,y-py)/15)||1
   for(let i=0;i<=steps;i++){
    const cx=Math.floor((px+(x-px)*i/steps)/20),cy=Math.floor((py+(y-py)*i/steps)/20)
    for(let a=cx-1;a<=cx+1;a++)for(let b=cy-1;b<=cy+1;b++){
     if(a>=0&&a<30&&b>=0&&b<30)cells.current.add(a+b*30)
    }
   }
   last.current=[x,y]
   if(cells.current.size>=162)clear()
   else setProgress(Math.floor(cells.current.size/1.62))
 }
 return <section className={'tn-scene tn-rain'+(done?' tn-revealed':'')}>
  <div className="tn-art">
   <WindowFrame still={props.light||props.reduced}>
    <div className="tn-print">
      {photo?<img src={photo.src} alt={photo.caption||t.expand} draggable={false}/>:<Heart size={84} strokeWidth={1.2}/>}
      <div>{config.names[0]} <Heart size={18} fill="currentColor"/> {config.names[1]}</div>
    </div>
    <canvas ref={canvas} className="tn-fog" width="600" height="600" aria-label={h.wipe}
      onPointerDown={e=>{if(done||!e.isPrimary||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);stage.begin();wipe(e)}}
      onPointerMove={wipe} onLostPointerCapture={()=>last.current=null}/>
   </WindowFrame>
  </div>
  <div className="tn-copy">
    <h2>{h.title}</h2>
    <p className="tn-verse" aria-live="polite">{done?h.letter:progress>40?h.more:h.intro}</p>
    {done?<p className="tn-sign">{h.sign+config.names[0]}</p>:<progress aria-label={h.wipe} max={100} value={progress}/>}
    <div className="tn-actions">
     {done?<><button className="soft gold tn-reset" onClick={()=>{stage.stop();setProgress(0);cells.current.clear();mist()}}><CloudRain/>{h.replay}</button>{actions}</>:
       <button className="soft gold tn-clear" onClick={()=>{stage.begin();clear()}}><Sparkles/>{h.clear}</button>}
    </div>
    {stage.controls(done)}
  </div>
 </section>
}

function Hug(props:Props){
 const h=t.hug
 const stage=useStage('hug',props.volume,props.config.chapter.voices.hug)
 const [duration,choose]=useState(30),[seconds,tick]=useState<number|null>(null)
 const running=seconds!==null&&seconds>0,done=seconds===0
 const end=useRef(0)
 function start(){stage.begin();end.current=Date.now()+duration*1000;tick(duration)}
 function close(){stage.stop();tick(0)}
 useEffect(()=>{
   if(!running)return
   const id=window.setInterval(()=>{
    const s=Math.ceil((end.current-Date.now())/1000)
    if(s<=0)close()
    else tick(s)
   },240)
   return ()=>clearInterval(id)
 },[running])
 return <section className={'tn-scene tn-hug'+(running?' tn-together':'')+(done?' tn-after':'')}>
   <div className="tn-art"><Embrace/></div>
   <div className="tn-copy">
    <h2>{h.title}</h2>
    <p className="tn-verse" aria-live="polite">{done?h.end(props.config.names[1]):running?h.letter:h.intro}</p>
   {running?<div className="tn-timer" role="timer" aria-label={h.left}><Heart size={18} fill="currentColor"/><bdi dir="ltr">{clock(seconds)}</bdi></div>:
      <div className="tn-time" role="group" aria-label={h.duration}>{[10,30,60].map((n,i)=><button key={n} aria-pressed={duration===n} onClick={()=>choose(n)}>{[ar(10)+' '+h.seconds,h.half,h.minute][i]}</button>)}</div>}
    <div className="tn-actions">
     <button className="soft gold tn-hug-button" onClick={running?close:start}><Heart/>{running?h.stop:done?h.again:h.start}</button>
    </div>
    {stage.controls(running||done)}
   </div>
 </section>
}

export default function Tender(props:Props){
 return <div className={'tn-wrap'+(props.light||props.reduced?' tn-still':'')}>
   {props.scene==='pulse'?<Pulse {...props}/>:props.scene==='rain'?<Rain {...props}/>:<Hug {...props}/>}
 </div>
}
