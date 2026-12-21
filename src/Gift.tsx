import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {AudioLines,Download,Flower2,Heart,Mail,Music2,Pause,Play,Repeat1,SkipBack,SkipForward,Sparkles} from 'lucide-react'
import {clock,twoDigits} from './numbers'
import {giftText as t,pieces} from './giftText'
import {chapterText as ch} from './chapterText'
import type {ModuleProps} from './types'
import Jasmine from './Jasmine'
import OpenWhen from './OpenWhen'
import './gift.css'

const tabs = [[t.read,AudioLines],[t.flower,Flower2],[t.letters,Mail]] as const
const editions = ['mix','voice','music']
const offset = [2.4,0,0]

export default function Gift(props:ModuleProps){
 const {config,photos,reduced,light,sound,openPhoto,volume}=props
 const [tab,setTab]=useState(0)
 const [track,setTrack]=useState(0)
 const [mode,setMode]=useState(0)
 const [playing,setPlaying]=useState(false)
 const [loop,setLoop]=useState(false)
 const [elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(0)
 const [error,setError]=useState(false),[finished,setFinished]=useState(false)
 const player=useRef<HTMLAudioElement>(null)
 const list=useRef<HTMLDivElement>(null)
 const note=config.dedication
 const hasNote=!!(note?.voice||note?.text.trim())
 const count=pieces.length+Number(hasNote)
 const personal=track===pieces.length
 const piece=pieces[track]
 const getFile=(i:number,m:number)=>i===pieces.length?note?.voice||'':'/dedications/'+editions[m]+'-'+(i+1)+'.mp3'
 const file=getFile(track,mode)
 const photo=photos[Math.floor(photos.length*(piece?.image??.7))]
 const caption=personal?note?.voice?t.custom:t.customLetter:mode===2?piece.music:piece.title
 const reciting=!personal&&mode!==2
 const spoken=elapsed-offset[mode]
 const current=reciting&&spoken<piece.end?piece.times.filter(v=>v<=spoken+.12).length-1:-1
 const toolbar=document.getElementById('gift-audio')
 useEffect(()=>{
   const audio=player.current!
   audio.src=file
   const silenceForMessage=(e:Event)=>{
    if(e.target instanceof HTMLAudioElement&&e.target!==audio)audio.pause()
   }
   document.addEventListener('play',silenceForMessage,true)
   return ()=>{
    document.removeEventListener('play',silenceForMessage,true)
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
   }
 },[])
 useEffect(()=>{player.current!.volume=volume;player.current!.muted=!volume},[volume])
 function play(){
  const audio=player.current!
  setFinished(false);setError(false)
  if(audio.error)audio.load()
  audio.play().catch(err=>{
    if(player.current&&err.name!=='AbortError')setError(true)
  })
 }
 function toggle(){
   const audio=player.current!
   if(audio.paused)play()
   else audio.pause()
 }
 // Changing source and starting playback in the same gesture keeps mobile audio unlocked.
 function choose(i:number,m=mode,start=true){
  const audio=player.current!
  const source=getFile(i,m)
  if(source!==audio.getAttribute('src')){
   audio.pause()
   setDuration(0);setElapsed(0);setError(false);setFinished(false)
   setTrack(i);setMode(m)
   if(source)audio.src=source
   else {audio.removeAttribute('src');audio.load()}
  }else if(start)audio.currentTime=0
  if(start&&source)play()
 }
 function ended(){
  if(track+1<count&&(tab===0||getFile(track+1,mode)))choose(track+1)
  else setFinished(true)
 }
 function seek(time:number){
   player.current!.currentTime=time
   setElapsed(time);setFinished(false)
 }
 function visit(i:number){
   setTab(i)
   if(!playing)sound(i+2)
   list.current?.closest('main')?.scrollTo(0,0)
 }
 const playLabel=playing?t.pause:finished?t.replay:elapsed?t.resume:t.play
 const playButton=<button className="yg-play" aria-label={playLabel} title={playLabel} onClick={toggle}>
   {playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}
 </button>
 return <div className={'yg-room'+(light?' yg-light':'')+(playing?' yg-live':'')} ref={list}>
  <audio ref={player} preload="metadata" loop={loop}
    onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={ended}
    onError={e=>{if(e.currentTarget.hasAttribute('src'))setError(true)}}
    onTimeUpdate={e=>setElapsed(e.currentTarget.currentTime)}
    onDurationChange={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}/>
  <nav className="yg-tabs" aria-label={t.giftSection}>{tabs.map(([label,Icon],i)=>
    <button key={label} aria-pressed={tab===i} onClick={()=>visit(i)}><Icon strokeWidth={1.55}/>{label}</button>
  )}</nav>
  {tab===1?<Jasmine name={config.names[1]} reduced={reduced} light={light} sound={sound} voice={config.chapter.voices.noon} volume={volume}/>:
   tab===2?<OpenWhen {...props}/>:<section className="yg-album" aria-label={t.vinyl}>
    <article className="yg-poem" key={track}>
     <div className="yg-flourish" aria-hidden><i/><Sparkles strokeWidth={1.4}/><i/></div>
     <h1>{personal?t.last:piece.title}</h1>
     <div className="yg-words">{personal?<p>{note?.text.trim()||t.customIntro}</p>:
       piece.lines.map((line,i)=>reciting?
         <button key={i} className={current===i?'yg-lit':''} onClick={()=>{seek(piece.times[i]+offset[mode]-.12);play()}}>{line}</button>:
         <span key={i}>{line}</span>)}
     </div>
     <div className="yg-sign"><Heart size={15} strokeWidth={1.5} fill="currentColor"/>{t.sign+config.names[0]}</div>
     {reciting&&<p className="yg-hint">{t.tap}</p>}
     {track===2&&<button className="soft gold" style={{margin:'12px auto 0'}} onClick={()=>props.go('duet')}><AudioLines/>{ch.duet}</button>}
    </article>
    <div className="yg-deck">
     <div className="yg-disc" aria-label={t.vinyl}>
      <div className="yg-orbit" aria-hidden><i/><i/><i/></div>
      <div className="yg-grooves" aria-hidden/>
      {photo?<button key={photo.id} className="yg-cover" aria-label={t.image} onClick={()=>openPhoto(photo)}>
       <img src={photo.src} alt=""/>
      </button>:<div className="yg-cover"><Heart strokeWidth={1}/></div>}
      <div className="yg-gem" aria-hidden><Heart fill="currentColor" size={16}/></div>
     </div>
     {file&&<>
      {!personal&&<div className="yg-modes" role="group" aria-label={t.playback}>{t.modes.map((label,i)=>
       <button key={label} aria-pressed={mode===i} onClick={()=>{if(i!==mode)choose(track,i,playing)}}>{label}</button>)}</div>}
      <div className="yg-scrub" dir="ltr">
       <bdi>{clock(elapsed)}</bdi>
       <input aria-label={t.seek} type="range" step=".01" min="0" max={duration} disabled={!duration} value={Math.min(duration,elapsed)} onChange={e=>seek(+e.target.value)}
        style={{background:'linear-gradient(90deg,#ffddad '+(duration?100*elapsed/duration:0)+'%,#ffddad45 0)'}}/>
       <bdi>{duration?clock(duration):'–:––'}</bdi>
      </div>
      <div className="yg-controls" dir="ltr">
       <a aria-label={t.download} title={t.download} href={file} download={personal?'Pour-Yesmine':('Yesmine-'+(track+1)+'-'+editions[mode]+'.mp3')}><Download size={19}/></a>
       <button aria-label={t.backward} onClick={()=>choose((track+count-1)%count)}><SkipBack size={20}/></button>
       {playButton}
       <button aria-label={t.forward} onClick={()=>choose((track+1)%count)}><SkipForward size={20}/></button>
       <button aria-label={loop?t.noLoop:t.loop} title={loop?t.noLoop:t.loop} aria-pressed={loop} onClick={()=>setLoop(!loop)}><Repeat1 size={19}/></button>
      </div>
      <div className="yg-credit" role="status">{error?t.unavailable:!volume?t.silence:personal?t.recorded:
        mode===1?t.voice:<><Music2 size={13}/>{piece.music}{mode===0&&'  ·  '+t.voice}</>}</div>
     </>}
     {(finished||!file)&&<button className="soft gold yg-next" onClick={()=>visit(1)}><Flower2/>{t.bouquet}</button>}
    </div>
    <div className="yg-list" role="group" aria-label={t.select}>
     {Array.from({length:count},(_,i)=><button key={i} aria-pressed={track===i}
      onClick={()=>{if(track!==i)choose(i);else if(file)toggle()}} disabled={track===i&&!file}>
       <bdi>{i===pieces.length?<Heart size={18}/>:twoDigits(i+1)}</bdi>
       <span>{i===pieces.length?note?.voice?t.custom:t.customLetter:mode===2?pieces[i].music:pieces[i].title}</span>
       {i===track&&playing?<AudioLines size={18}/>:i===pieces.length&&!note?.voice?<Mail size={16}/>:<Play size={14}/>}
     </button>)}
    </div>
   </section>}
  <button className="chapter-link" onClick={()=>props.go('chapter')}><Sparkles size={18}/>{ch.more}</button>
  {toolbar&&tab!==0&&file&&(playing||elapsed>0)&&createPortal(<div className="yg-mini">
    {playButton}<button onClick={()=>visit(0)}>{caption}</button>
    <button aria-label={t.forward} onClick={()=>choose((track+1)%(note?.voice?count:pieces.length))}><SkipForward size={17}/></button>
  </div>,toolbar)}
 </div>
}
