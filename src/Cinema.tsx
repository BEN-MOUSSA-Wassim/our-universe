import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Captions, Expand, Minimize, Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import type { ModuleProps, Photo } from './types'
import { ar, ui } from './copy'
import { story as s } from './storyText'
import { newsText } from './newsText'
import './stories.css'

const episodeLabel = (n:number) => s.episode + ' ' + s.ordinals[n]

function Projector({episodes, start, close, config, reduced, light, volume}: ModuleProps & {
  episodes: Photo[][], start:number, close:()=>void
}) {
  const [ep, setEp] = useState(start)
  const [index,setIndex] = useState(0)
  const [playing,setPlaying] = useState(true)
  const [finished,setFinished] = useState(false)
  const [subtitles,setSubtitles] = useState(true)
  const [voice,setVoice] = useState(true)
  const [seconds,setSeconds] = useState(6)
  const [expanded,setExpanded] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const dlg=useRef<HTMLDialogElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const audio=useRef<HTMLAudioElement>(null)
  const entries=episodes[ep], current=entries[index]
  const still=light||reduced

  useEffect(()=>{
    const d=dlg.current!
    d.showModal()
    const sync=()=>setExpanded(document.fullscreenElement===panel.current)
    document.addEventListener('fullscreenchange',sync)
    const visibility=()=>{ if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      document.removeEventListener('fullscreenchange',sync)
      document.removeEventListener('visibilitychange',visibility)
      d.close()
    }
  },[])
  useEffect(()=>{
    if(!light) {
      const next=entries[index+1]||episodes[ep+1]?.[0]
      if(next) new Image().src=next.src
    }
    setAudioError(false)
  },[entries,ep,index,light,episodes])

  function jump(n:number, i:number) {
    setFinished(false); setEp(n); setIndex(i)
  }
  function switchEpisode(n:number){
    jump(n,0); setPlaying(true)
  }
  function advance(){
    if(index<entries.length-1) jump(ep,index+1)
    else if(ep<episodes.length-1) jump(ep+1,0)
    else {setPlaying(false);setFinished(true)}
  }
  function toggle(){
    if(finished) switchEpisode(ep)
    else setPlaying(x=>!x)
  }
  function expand(){
    const panelEl=panel.current
    if(!panelEl)return
    if(document.fullscreenElement===panelEl) void document.exitFullscreen().catch(()=>{})
    else if(panelEl.requestFullscreen) void panelEl.requestFullscreen().catch(()=>setExpanded(e=>!e))
    else setExpanded(e=>!e)
  }

  useEffect(()=>{
    const a=audio.current
    if(!a) return
    a.volume=volume
    if(!voice || !playing || !volume) a.pause()
    else void a.play().catch(e=>{ if (e.name!=='AbortError') setAudioError(true) })
    return ()=>a.pause()
  },[current,playing,voice,volume])

  useEffect(()=>{
    if(!playing)return
    const id=window.setTimeout(()=>{
      // Keep a longer recorded dedication intact before advancing to the next frame.
      const a=audio.current
      if(a && voice && volume && !a.ended && !a.paused && !audioError) {
        a.onended=advance
      } else advance()
    },seconds*1000)
    const a=audio.current
    return ()=>{ window.clearTimeout(id); if(a)a.onended=null }
  },[playing,ep,index,seconds,voice,volume,audioError])

  const VoiceIcon=voice?Volume2:VolumeX
  const MainIcon=finished?RotateCcw:playing?Pause:Play
  return <dialog className="flx-dialog" ref={dlg} onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>{
    e.stopPropagation()
    if((e.target as HTMLElement).matches('input,select,option'))return
    if(e.key==='ArrowLeft') {e.preventDefault();advance()}
    if(e.key==='ArrowRight') {e.preventDefault(); if(index>0)jump(ep,index-1);else if(ep>0)jump(ep-1,episodes[ep-1].length-1)}
    if(e.code==='Space'&& !(e.target as HTMLElement).closest('button')) {e.preventDefault();toggle()}
  }} aria-label={config.episodes[ep]}>
    <div className={'flx-player'+(still?' flx-still':'')+(expanded?' flx-expanded':'')} ref={panel} tabIndex={-1} dir="rtl">
      <button className="flx-stage" onClick={toggle} aria-label={finished?s.replay:playing?s.pause:s.play}>
        {entries.map((p,i)=>Math.abs(index-i)<=1&&
          <span key={p.id} className={i===index?'flx-frame current':'flx-frame'}>
            <img src={p.src} alt={ui.photo} style={{animationDuration:(seconds+1)+'s',animationPlayState:playing?'running':'paused'}}/>
          </span>)}
      </button>
      {current.voice&&<audio key={current.id} ref={audio} src={current.voice} preload="metadata" onError={()=>setAudioError(true)}/>}
      <div className="flx-top">
        <span><small>{episodeLabel(ep)}</small> {config.episodes[ep]}</span>
        <button onClick={close} aria-label={ui.exit}><X/></button>
      </div>
      <div className="flx-controls">
        {audioError&&voice&&<small role="alert">{ui.noAudio}</small>}
        {finished?<p>{s.done}</p>:subtitles&&<p key={current.id}>{current.caption}</p>}
        <div className="flx-seek">
          <input type="range" aria-label={s.seek} min={0} max={entries.length-1} value={index}
            disabled={entries.length<2} onChange={e=>jump(ep,+e.target.value)}/>
          <bdi>{ar(index+1)} / {ar(entries.length)}</bdi>
        </div>
        <div className="flx-tools">
          <button title={s.back} aria-label={s.back} disabled={!ep} onClick={()=>switchEpisode(ep-1)}><SkipForward/></button>
          <button title={finished?s.replay:playing?s.pause:s.play} aria-label={finished?s.replay:playing?s.pause:s.play} onClick={toggle} className="flx-toggle"><MainIcon fill="currentColor"/></button>
          <button title={s.next} aria-label={s.next} disabled={ep===episodes.length-1} onClick={()=>switchEpisode(ep+1)}><SkipBack/></button>
          <span/>
          <select value={seconds} onChange={e=>setSeconds(+e.target.value)} title={s.speed} aria-label={s.speed}>
            {[3,6,9].map(sec=><option key={sec} value={sec}>{ar(sec)} ث</option>)}
          </select>
          {current.voice&&<button onClick={()=>setVoice(!voice)} title={s.voice} aria-label={s.voice} aria-pressed={voice}><VoiceIcon/></button>}
          <button onClick={()=>setSubtitles(!subtitles)} title={s.subtitles} aria-label={s.subtitles} aria-pressed={subtitles}><Captions/></button>
          <button onClick={expand} title={expanded?ui.window:ui.full} aria-label={expanded?ui.window:ui.full}>{expanded?<Minimize/>:<Expand/>}</button>
        </div>
      </div>
    </div>
  </dialog>
}

export default function Cinema(props:ModuleProps & {hasNews:boolean,watchFilm:()=>void}) {
  const {config,sound,reduced,light}=props
  const originals=props.photos.filter(p=>!p.news)
  const photos=originals.length?originals:props.photos
  const [featured,setFeatured]=useState(0)
  const [watching,setWatching]=useState<number|null>(null)
  if(!photos.length) return <p className="flx-empty">{ui.empty}</p>
  const episodes=config.episodes.map((_,n)=>{
    const first=Math.min(photos.length-1, Math.ceil(n*photos.length/config.episodes.length))
    const last=Math.ceil((n+1)*photos.length/config.episodes.length)
    return photos.slice(first,Math.max(first+1,last))
  })
  const posters=episodes.map(row=>row.find(p=>p.width>p.height)??row[0])
  function watch(n:number){sound(3);setFeatured(n);setWatching(n)}
  function move(dir:number){setFeatured(n=>(n+dir+episodes.length)%episodes.length)}
  return <section className={'flx'+(reduced||light?' flx-still':'')} dir="rtl">
    <div className="flx-hero">
      <img key={featured} alt="" src={posters[featured].src}/>
      <div className="flx-feature">
        <b dir="ltr">{s.brand}</b>
        <div key={featured}>
          <small>{episodeLabel(featured)}</small>
          <h2>{config.episodes[featured]}</h2>
          <p>{config.chapters[featured]}</p>
        </div>
        <button className="flx-watch" onClick={()=>watch(featured)}><Play size={18} fill="currentColor"/>{s.watch}</button>
      </div>
      <div className="flx-scroll">
        <button onClick={()=>move(-1)} aria-label={s.back}><ArrowRight/></button>
        <button onClick={()=>move(1)} aria-label={s.next}><ArrowLeft/></button>
      </div>
    </div>
    {props.hasNews&&<div className="flx-news">
      <button className="reel-watch" onClick={props.watchFilm}><Play size={16} fill="currentColor"/>{newsText.watch}<i/>{newsText.film}</button>
      <button className="soft" onClick={()=>props.go('news')}>{newsText.title}<ArrowLeft size={17}/></button>
    </div>}
    <div className="flx-list">
      <h3>{s.episodes} <span>{s.season}</span></h3>
      <div>{episodes.map((_,i)=><button key={i} onClick={()=>watch(i)} aria-label={s.watch+' · '+config.episodes[i]}>
        <span><img src={posters[i].thumb} loading="lazy" alt=""/><i>{ar(i+1)}</i><Play size={18} fill="currentColor"/></span>
        {config.episodes[i]}
      </button>)}</div>
    </div>
    {watching!==null&&<Projector {...props} episodes={episodes} start={watching} close={()=>setWatching(null)}/>}
  </section>
}
