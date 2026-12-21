import {useEffect,useRef,useState} from 'react'
import type {CSSProperties} from 'react'
import {Armchair,BookHeart,Flame,ChefHat,ChevronLeft,ChevronRight,Flower2,Heart,House,Image,Leaf,Pause,Play,Plus,RotateCcw,RotateCw,Send,Sparkles,Sunset,Trash2} from 'lucide-react'
import {ar,ui} from './copy'
import {useLocal} from './state'
import type {ModuleProps} from './types'
import {houseText as t,houseColours} from './dreamHomeText'
import type {HouseState,HouseView} from './dreamScene'
import './dreamHome.css'

const icons=[Armchair,ChefHat,BookHeart,Sunset,Flower2,Image]
const decor=[Flower2,Flame,Leaf]
type Note={title:string,text:string}
type Contents={paint:number,decor:number,favourites:string[],recipes:Note[],letters:Note[]}
const defaults:Contents={paint:0,decor:0,favourites:[],recipes:[],letters:[]}

function Notebook({recipes,notes,onChange}:{recipes:boolean,notes:Note[],onChange:(list:Note[])=>void}){
 const [creating,setCreating]=useState(false),[confirm,setConfirm]=useState(-1)
 const [name,setName]=useState(''),[body,setBody]=useState('')
 const samples=recipes?t.recipes:[{title:t.letterTitle,text:t.letter}]
 const [active,setActive]=useState(0)
 const pages=[...notes,...samples]
 return <div className="dh-notes">
  {creating?<form onSubmit={e=>{
   e.preventDefault()
   if(!name.trim()||!body.trim())return
   onChange([{title:name.trim(),text:body.trim()},...notes])
   setName('');setBody('');setCreating(false);setConfirm(-1);setActive(0)
  }}>
   <input autoFocus required maxLength={100} value={name} aria-label={recipes?t.askRecipe:t.askLetter} placeholder={recipes?t.askRecipe:t.askLetter} onChange={e=>setName(e.target.value)}/>
   <textarea required rows={4} maxLength={2500} aria-label={recipes?t.instructions:t.body} placeholder={recipes?t.instructions:t.body} value={body} onChange={e=>setBody(e.target.value)}/>
   <div className="dh-line"><button className="soft gold dh-save" disabled={!name.trim()||!body.trim()}><Send/>{t.save}</button>
   <button className="soft" type="button" onClick={()=>setCreating(false)}>{t.cancel}</button></div>
  </form>:<>
   <div className="dh-paper">
    <div className="dh-line">
     <button className="round" aria-label={ui.prev} onClick={()=>{setActive((active+pages.length-1)%pages.length);setConfirm(-1)}}><ChevronRight/></button>
     <span>{pages[active].title}</span>
     <button className="round" aria-label={ui.next} onClick={()=>{setActive((active+1)%pages.length);setConfirm(-1)}}><ChevronLeft/></button>
    </div>
    <p>{pages[active].text}</p>
    <small><bdi>{ar(active+1)} / {ar(pages.length)}</bdi> · {recipes?t.myRecipe:t.myLetters}</small>
    {active<notes.length&&<button className="dh-delete" onClick={()=>{
      if(confirm!==active){setConfirm(active);return}
      onChange(notes.filter((_,i)=>i!==active));setActive(0);setConfirm(-1)
     }}><Trash2 size={15}/>{confirm===active?t.confirm:t.remove}</button>}
   </div>
   <button className="soft gold dh-new" onClick={()=>setCreating(true)}><Plus/>{recipes?t.addRecipe:t.addLetter}</button>
  </>}
 </div>
}

function SunsetMusic({volume}:{volume:number}){
 const ref=useRef<HTMLAudioElement>(null)
 const [playing,setPlaying]=useState(false),[error,setError]=useState(false)
 useEffect(()=>{const audio=ref.current!;return ()=>{audio.pause()}},[])
 useEffect(()=>{ref.current!.volume=volume;ref.current!.muted=volume===0},[volume])
 return <div className="dh-sunset">
  <div aria-hidden><i/></div>
  <audio ref={ref} src="/dedications/music-3.mp3" loop preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
  <button className="soft gold dh-music" aria-pressed={playing} onClick={()=>{
    const audio=ref.current!
    setError(false)
    if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')setError(true)})
    else audio.pause()
  }}>{playing?<Pause/>:<Play/>}{playing?t.pause:t.music}</button>
  {error&&<p role="alert">{t.error}</p>}
 </div>
}

function Model({state,light,onSelect}:{state:HouseState,light:boolean,onSelect:(i:number)=>void}){
 const host=useRef<HTMLDivElement>(null)
 const engine=useRef<HouseView|null>(null)
 const latest=useRef({state,onSelect})
 latest.current={state,onSelect}
 const [mode,setMode]=useState<'loading'|'flat'|'model'>(light?'flat':'loading')
 useEffect(()=>{
  if(light){setMode('flat');return}
  let closed=false
  setMode('loading')
  function fail(){
   if(closed)return
   engine.current?.dispose();engine.current=null;setMode('flat')
  }
  import('./dreamScene').then(({dreamScene})=>{
    if(closed||!host.current)return
    engine.current=dreamScene(host.current,latest.current.state,n=>latest.current.onSelect(n),fail)
    setMode('model')
  }).catch(fail)
  return ()=>{closed=true;engine.current?.dispose();engine.current=null}
 },[light])
 useEffect(()=>engine.current?.update(state),[state])
 const Ornament=decor[state.decor]
 return <div className={'dh-stage dh-'+mode}>
  <div ref={host} className="dh-holder" aria-hidden/>
  {mode==='loading'&&<p role="status">{t.loading}</p>}
  {mode==='flat'&&<div className="dh-house" role="group" aria-label={t.fallback}>
   <div className="dh-roof"><Ornament/></div>
   <div className="dh-facade">{icons.map((Icon,i)=>
    <button key={i} aria-pressed={i===state.room} onClick={()=>onSelect(state.room===i?-1:i)}><Icon/>{t.room[i]}</button>)}
   </div>
  </div>}
  {mode==='model'&&<div className="dh-turn" role="group" aria-label={t.direction}>
   <button className="round" aria-label={t.turnRight} onClick={()=>engine.current?.turn(1)}><RotateCw/></button>
   <span>{state.room<0?t.visit:t.room[state.room]}</span>
   <button className="round" aria-label={t.turnLeft} onClick={()=>engine.current?.turn(-1)}><RotateCcw/></button>
  </div>}
 </div>
}

export default function DreamHome({photos,openPhoto,sound,light,reduced,config,progress,updateProgress,volume}:ModuleProps){
 const [house,setHouse]=useLocal('dreamHouse',defaults)
 const [room,setRoom]=useState(-1)
 const [cursor,setCursor]=useState(0),[wish,setWish]=useState('')
 const update=(v:Partial<Contents>)=>setHouse(h=>({...h,...v}))
 function choose(n:number){setRoom(n);setCursor(0);sound(n+1)}
 const liked=house.favourites.map(id=>photos.find(p=>p.id===id)).filter(p=>!!p)
 const gallery=room===5?liked:photos
 const photo=gallery[cursor%gallery.length]
 const pinned=photo&&house.favourites.includes(photo.id)
 const dreams=[...config.dreams,...config.places.filter(p=>p.future).map(p=>({title:p.name,id:'place-'+p.id})),...progress.wishes]
 const blooms=dreams.filter(w=>progress.dreams.includes(w.id)).length
 const sources=Array.from({length:6},(_,i)=>{
  const src=i>=3?liked:photos
  return src.length?src[i<3?(cursor+i)%src.length:(i-3)%src.length].thumb:''
 })
 const state={room,paint:house.paint,decor:house.decor,images:sources,blooms,reduced}
 return <section dir="rtl" className={'dh'+(light||reduced?' dh-still':'')} style={{'--dh-accent':houseColours[house.paint]} as CSSProperties}>
   <div className="dh-display">
    <header><h1>{t.title}</h1><p>{t.invitation}</p></header>
    <Model state={state} light={light} onSelect={choose}/>
    <div className="dh-options">
     <div role="group" aria-label={t.colour}>
      <span>{t.colour}</span>
      {houseColours.map((c,i)=><button className="dh-swatch" key={c} style={{'--paint':c} as CSSProperties} title={t.paints[i]}
       aria-label={t.paints[i]} aria-pressed={house.paint===i} onClick={()=>{update({paint:i});sound(i+3)}}/>)}
     </div>
     <div role="group" aria-label={t.decor}>
      <span>{t.decor}</span>
      {decor.map((Icon,i)=><button className="dh-decor" key={i} title={t.styles[i]} aria-label={t.styles[i]} aria-pressed={house.decor===i} onClick={()=>{update({decor:i});sound(i+1)}}><Icon size={19}/></button>)}
     </div>
    </div>
   </div>
   <aside className="dh-panel">
    <nav aria-label={t.rooms}>{icons.map((Icon,i)=><button className="dh-room" aria-pressed={room===i} onClick={()=>choose(room===i?-1:i)} key={i}><Icon size={21} strokeWidth={1.45}/>{t.room[i]}</button>)}</nav>
    {room<0?<div className="dh-welcome">
      <House strokeWidth={1.15}/><h2>{t.simple}</h2>
      <p>{config.names.join('  ♡  ')}</p>
    </div>:<article className="dh-interior" key={room}>
     <button className="dh-overview" onClick={()=>choose(-1)}><House size={15}/>{t.all}</button>
     <h2>{t.room[room]}</h2>
     <p>{t.verses[room]}</p>
     {(room===0||room===5)&&(photo?<div className="dh-album">
        <div className="dh-line">
         {gallery.length>1&&<button className="round" aria-label={t.prev} onClick={()=>setCursor((cursor+gallery.length-1)%gallery.length)}><ChevronRight/></button>}
         <button className="dh-photo" aria-label={ui.photo} onClick={()=>openPhoto(photo)}><img src={photo.thumb} alt=""/></button>
         {gallery.length>1&&<button className="round" aria-label={t.next} onClick={()=>setCursor((cursor+1)%gallery.length)}><ChevronLeft/></button>}
        </div>
        <button className="soft gold dh-pin" aria-pressed={pinned} onClick={()=>{
          update({favourites:pinned?house.favourites.filter(id=>id!==photo.id):[photo.id,...house.favourites]})
          if(room===5)setCursor(0)
          sound(pinned?2:7)
        }}><Heart fill={pinned?'currentColor':'none'}/>{pinned?t.unpin:t.pin}</button>
       </div>:room===5&&photos.length?<button className="soft gold" onClick={()=>choose(0)}>{t.choose}</button>:<p>{t.empty}</p>)}
     {room===1&&<Notebook recipes notes={house.recipes} onChange={recipes=>update({recipes})}/>}
     {room===2&&<Notebook recipes={false} notes={house.letters} onChange={letters=>update({letters})}/>}
     {room===3&&<SunsetMusic volume={volume}/>}
     {room===4&&<div className="dh-garden">
       <span role="status"><Flower2 size={17}/>{t.blooms} · {ar(blooms)}</span>
       <form onSubmit={e=>{
         e.preventDefault()
         if(!wish.trim())return
         updateProgress({wishes:[...progress.wishes,{id:'local-'+crypto.randomUUID(),title:wish.trim(),kind:'dream'}]})
         setWish('');sound(5)
       }}>
        <input value={wish} maxLength={180} placeholder={t.wish} aria-label={t.wish} onChange={e=>setWish(e.target.value)}/>
        <button className="soft gold" title={t.sprout} aria-label={t.sprout} disabled={!wish.trim()}><Plus/></button>
       </form>
       {dreams.map(d=>{
        const done=progress.dreams.includes(d.id)
        return <button className="dh-dream" key={d.id} aria-pressed={done} onClick={()=>{
         updateProgress({dreams:done?progress.dreams.filter(value=>value!==d.id):[...progress.dreams,d.id]})
         sound(done?3:8)
        }}>{done?<Flower2 size={18}/>:<Sparkles size={18}/>}<span>{d.title}</span></button>
       })}
     </div>}
    </article>}
    <small className="dh-local">{t.finish}</small>
   </aside>
 </section>
}
