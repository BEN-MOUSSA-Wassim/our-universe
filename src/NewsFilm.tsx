import {useEffect,useMemo,useRef,useState} from 'react'
import {Expand,Heart,Minimize,Pause,Play,RotateCcw,SkipBack,SkipForward,Volume2,VolumeX,X} from 'lucide-react'
import type {ModuleProps,Photo,Video} from './types'
import {newsText as t} from './newsText'
import {story as s} from './storyText'
import {ui} from './copy'
import {clock as stamp} from './numbers'
import './film.css'

type Part={src:string,photos:Photo[],clip?:Video,seconds:number,start:number}
const trackSeconds=[34.07,35.44,35.96]

// Play one local instrument per group, with the original soundtrack between groups.
// The media clock drives both captions and photos, including after a seek.
function compose(photos:Photo[],videos:Video[]){
  const parts:Part[]=[]
  let start=0,track=0
  const add=(part:Omit<Part,'start'>)=>{parts.push({...part,start});start+=part.seconds}
  for(let i=0;i<=videos.length;i++){
    const cut=(n:number)=>Math.round(photos.length*n/(videos.length+1))
    const batch=photos.slice(cut(i),cut(i+1))
    const count=Math.ceil(batch.length/9)
    for(let j=0;j<count;j++){
      const group=batch.slice(Math.round(batch.length*j/count),Math.round(batch.length*(j+1)/count))
      const n=track++%trackSeconds.length
      add({src:'/dedications/music-'+(n+1)+'.mp3',photos:group,seconds:Math.min(trackSeconds[n],group.length*6)})
    }
    const clip=videos[i]
    if(clip)add({src:clip.src,photos:[],clip,seconds:clip.duration})
  }
  return {parts,total:start}
}

export function NewsFilm({photos,videos,config,close,volume,reduced,light,go}:ModuleProps&{videos:Video[],close:()=>void}){
  const {parts,total}=useMemo(()=>compose(photos,videos),[photos,videos])
  const [index,setIndex]=useState(0)
  const [elapsed,setElapsed]=useState(0)
  const [playing,setPlaying]=useState(true)
  const [muted,setMuted]=useState(!volume)
  const [failure,setFailure]=useState(false)
  const [full,setFull]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const media=useRef<HTMLMediaElement|null>(null)
  const offset=useRef(0)
  const part=parts[index]
  const done=!part
  const step=part?part.seconds/Math.max(1,part.photos.length):1
  const shot=part?Math.min(part.photos.length-1,Math.floor((elapsed+.001)/step)):0
  const frame=part?.photos[shot]
  const position=part?part.start+elapsed:total
  const simple=reduced||light
  function jump(time:number){
    const target=Math.max(0,time)
    let n=parts.findIndex(p=>p.start+p.seconds>target+.0001)
    if(n<0)n=parts.length
    const second=parts[n]?target-parts[n].start:0
    if(n!==index){
      offset.current=Math.max(0,second)
      setIndex(n)
      setFailure(false)
    }else if(media.current)media.current.currentTime=Math.max(0,second)
    setElapsed(Math.max(0,second))
    if(n===parts.length)setPlaying(false)
  }
  function advance(){
    if(part)jump(part.start+part.seconds)
  }
  function skip(dir:number){
    if(!part)return
    if(dir>0){
      if(frame&&shot+1<part.photos.length)jump(part.start+step*(shot+1))
      else advance()
    }else if(frame&&shot>0)jump(part.start+step*(shot-1))
    else{
      const prior=parts[index-1]
      jump(prior?prior.start+prior.seconds*(1-1/Math.max(1,prior.photos.length)):0)
    }
  }
  useEffect(()=>{
    const d=dialog.current!
    d.showModal()
    const change=()=>setFull(!!document.fullscreenElement)
    change()
    const hide=()=>{if(document.hidden)setPlaying(false)}
    document.addEventListener('fullscreenchange',change)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('fullscreenchange',change)
      document.removeEventListener('visibilitychange',hide)
      d.close()
    }
  },[])
  useEffect(()=>{
    const el=media.current
    if(!el)return
    if(offset.current>0)el.currentTime=offset.current
    offset.current=0
    return ()=>{el.pause();el.removeAttribute('src');el.load()}
  },[part])
  useEffect(()=>{
    const el=media.current
    if(!el)return
    el.muted=muted
    el.volume=volume||.45
  },[part,volume,muted])
  useEffect(()=>{
    const el=media.current
    if(!el)return
    let current=true
    if(playing)void el.play().catch(()=>{if(current)setPlaying(false)})
    else el.pause()
    return ()=>{current=false}
  },[part,playing])
  const control={
    ref:(el:HTMLMediaElement|null)=>{media.current=el},
    src:part?.src,
    onTimeUpdate:()=>{
      const el=media.current
      if(!el||!part)return
      if(el.currentTime>=part.seconds&&!el.ended)advance()
      else setElapsed(el.currentTime)
    },
    onEnded:advance,
    onError:()=>{setFailure(true);setPlaying(false)}
  }
  return <dialog ref={dialog} className={'reel'+(simple?' reel-simple':'')} aria-label={t.film}
    onCancel={e=>{e.preventDefault();close()}}
    onKeyDown={e=>{
      if(done||e.target instanceof HTMLInputElement)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();skip(e.key==='ArrowLeft'?1:-1)}
      if(e.key===' '&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();setPlaying(!playing)}
    }}>
    <header>
      <button className="round" aria-label={ui.exit} onClick={close}><X/></button>
      <span>{t.film}</span>
      <div>
        {!done&&<button className="round" aria-label={muted?t.unmute:t.mute} aria-pressed={muted} onClick={()=>setMuted(!muted)}>{muted?<VolumeX/>:<Volume2/>}</button>}
        {document.fullscreenEnabled&&<button className="round" aria-label={full?ui.window:ui.full} onClick={()=>{
          if(full)void document.exitFullscreen()
          else void document.documentElement.requestFullscreen().catch(()=>{})
        }}>{full?<Minimize/>:<Expand/>}</button>}
      </div>
    </header>
    {done?<section className="reel-end">
      <Heart strokeWidth={1} size={41}/>
      <h2>{t.greeting}{config.names[1]}</h2>
      <p>{t.last}</p>
      <span>{config.names[0]}</span>
      <button className="reel-watch" onClick={()=>go('next')}>{t.write}</button>
      <button className="soft" onClick={()=>{jump(0);setPlaying(true)}}><RotateCcw/>{s.replay}</button>
    </section>:<>
      <div className="reel-stage" key={index}>
        {part.clip?<video {...control} playsInline poster={part.clip.poster} aria-label={t.clip}/>:<>
          <audio {...control}/>
          {frame&&<figure key={frame.id}>
            {!simple&&<img className="reel-glow" src={frame.thumb} alt=""/>}
            <img className="reel-image" src={frame.src} alt={frame.caption}/>
            <figcaption>{frame.caption}</figcaption>
          </figure>}
        </>}
        {failure&&<span role="alert">{t.error}</span>}
      </div>
      <footer>
        <div className="reel-seek" dir="ltr">
          <time>{stamp(position)}</time>
          <input type="range" min="0" max={total} step="0.01" value={position}
            aria-label={s.seek} aria-valuetext={stamp(position)} onChange={e=>jump(+e.target.value)}/>
          <time>{stamp(total)}</time>
        </div>
        <div className="reel-nav" dir="ltr">
          <button className="round" aria-label={t.back} onClick={()=>skip(-1)}><SkipBack/></button>
          <button className="round reel-toggle" aria-label={playing?s.pause:s.play} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button>
          <button className="round" aria-label={t.forward} onClick={()=>skip(1)}><SkipForward/></button>
        </div>
      </footer>
    </>}
  </dialog>
}
