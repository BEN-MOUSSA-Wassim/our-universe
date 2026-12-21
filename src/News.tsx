import {useEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,Play,X} from 'lucide-react'
import {ar,ui} from './copy'
import {clock} from './numbers'
import type {ModuleProps,Video} from './types'
import {newsText as t} from './newsText'
import './news.css'

function duration(seconds:number){
  return clock(Math.round(seconds))
}

function ClipPlayer({videos,index,volume,select,close}:{
  videos:Video[],index:number,volume:number,select:(n:number)=>void,close:()=>void
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const player=useRef<HTMLVideoElement>(null)
  const [failure,setFailure]=useState(false)
  const clip=videos[index]
  const label=t.clip+' '+ar(index+1)
  useEffect(()=>{
    const modal=dialog.current!
    modal.showModal()
    return ()=>modal.close()
  },[])
  useEffect(()=>{
    const film=player.current!
    film.volume=volume
    film.muted=!volume
  },[clip,volume])
  useEffect(()=>{
    const film=player.current!
    setFailure(false)
    // A browser may require a second tap. The native controls remain available.
    void film.play().catch(()=>{})
    return ()=>{film.pause();film.removeAttribute('src');film.load()}
  },[clip])
  return <dialog className="news-theater" aria-label={label} ref={dialog}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
    <header>
      <button className="round" aria-label={ui.exit} onClick={close}><X/></button>
      <span aria-live="polite">{t.clip} <bdi>{ar(index+1)} / {ar(videos.length)}</bdi></span>
      {videos.length>1&&<div>
        <button className="round" aria-label={t.prev} onClick={()=>select((index+videos.length-1)%videos.length)}><ChevronRight/></button>
        <button className="round" aria-label={t.next} onClick={()=>select((index+1)%videos.length)}><ChevronLeft/></button>
      </div>}
    </header>
    <video key={clip.id} ref={player} aria-label={label} src={clip.src} poster={clip.poster} controls
      playsInline dir="ltr" preload="metadata" onError={()=>setFailure(true)}/>
    {failure&&<p role="alert">{t.error}</p>}
  </dialog>
}

export default function News({photos,videos,config,volume,openPhoto,light,reduced,watchFilm}:ModuleProps & {videos:Video[],watchFilm:()=>void}){
  const [filter,setFilter]=useState<'all'|'films'|'pictures'>('all')
  const [current,setCurrent]=useState<number>()
  const mixed=!!(videos.length&&photos.length)
  if(!photos.length&&!videos.length)return <div className="wait">{t.empty}</div>
  return <section className={'news-album'+(light||reduced?' news-simple':'')}>
    <header>
      <h1>{t.greeting}{config.names[1]}</h1>
      <p>{t.dedication}</p>
      <button className="reel-watch" onClick={watchFilm}><Play size={16} fill="currentColor"/>{t.watch}<i/>{t.film}</button>
    </header>
    {mixed&&<div className="news-tabs" role="group" aria-label={t.title}>
      {(['all','films','pictures'] as const).map(k=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(k)}>
        {t[k]}{k!=='all'&&<small>{ar(k==='films'?videos.length:photos.length)}</small>}
      </button>)}
    </div>}
    {filter!=='pictures'&&videos.length>0&&<div className="news-films">
      {videos.map((v,i)=><button className="news-clip" key={v.id} onClick={()=>setCurrent(i)} aria-label={t.play+' '+ar(i+1)}>
        {!light&&<img className="news-halo" loading="lazy" src={v.poster} alt=""/>}
        <img loading="lazy" src={v.poster} alt=""/>
        <span><Play size={23} fill="currentColor"/></span>
        <b>{t.clip} {ar(i+1)}</b>
        <time dir="ltr" dateTime={'PT'+v.duration+'S'}>{duration(v.duration)}</time>
      </button>)}
    </div>}
    {filter!=='films'&&photos.length>0&&<div className="news-gallery">
      {photos.map((p,i)=><button key={p.id} className={p.width>p.height?'news-wide':''} onClick={()=>openPhoto(p)}
        aria-label={ui.photo+' '+ar(i+1)}>
        <img loading="lazy" decoding="async" src={p.thumb} alt={p.caption}/>
      </button>)}
    </div>}
    <footer>{t.closing}</footer>
    {current!==undefined&&<ClipPlayer videos={videos} volume={volume} index={current} select={setCurrent} close={()=>setCurrent(undefined)}/>}
  </section>
}
