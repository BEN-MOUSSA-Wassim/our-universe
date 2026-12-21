import {useState} from 'react'
import type {KeyboardEvent} from 'react'
import {Eye,EyeOff,Star,Stars,Trash2,Expand,Heart} from 'lucide-react'
import {gazeText as t} from './chapterText'
import {ar,ui} from './copy'
import type {ModuleProps} from './types'
import './gaze.css'

type Pin={x:number,y:number,text:string}
type Entry={image:string,a:Pin,b:Pin,id:string,by:[string,string]}
const key='our.gaze.album'
const inside=(n:number)=>Math.min(100,Math.max(0,n))
const point={x:50,y:50,text:''}
function restore():Entry[]{
 try{const data=JSON.parse(localStorage.getItem(key)||'[]')
   if(Array.isArray(data))return data.filter(e=>typeof e?.image==='string'&&e.a&&e.b&&Array.isArray(e.by)&&[e.a,e.b].every(v=>typeof v.text==='string'&&Number.isFinite(v.x)&&Number.isFinite(v.y)))
 }catch{}
 return []
}
export default function Gaze({photos,config,openPhoto,sound,go}:ModuleProps){
 const [album,setAlbum]=useState(restore)
 const [stage,step]=useState<'select'|'one'|'pass'|'two'|'show'>('select')
 const [chosen,pick]=useState(0)
 const [first,seal]=useState<Pin>(point)
 const [mark,put]=useState<Pin>(point)
 const [entry,show]=useState<Entry>()
 const [saved,saveStatus]=useState(true)
 const photo=photos[chosen]
 const pages=album.filter(e=>photos.some(p=>p.id===e.image))
 const [focus,highlight]=useState(-1)
 if(!photo)return <div className="wait">{t.none}<button className="soft" onClick={()=>go('admin')}>{ui.admin}</button></div>
 const writing=stage==='one'||stage==='two'
 const visible=stage==='show'&&entry
 function save(entries:Entry[]){
  setAlbum(entries)
  try{localStorage.setItem(key,JSON.stringify(entries));saveStatus(true)}
  catch{saveStatus(false)}
 }
 function home(){
  step('select');put(point);seal(point);show(undefined);highlight(-1)
 }
 function submit(){
  if(!mark.text.trim())return
  if(stage==='one'){
   seal({...mark,text:mark.text.trim()});put(point);step('pass');sound(2)
  }else{
   const e={image:photo.id,a:first,b:{...mark,text:mark.text.trim()},id:crypto.randomUUID(),by:config.names}
   save([e,...album]);show(e);step('show');sound(8)
  }
 }
 function keyboard(e:KeyboardEvent<HTMLButtonElement>){
   const by=e.shiftKey?1:4
   const delta=({ArrowLeft:[-by,0],ArrowRight:[by,0],ArrowUp:[0,-by],ArrowDown:[0,by]} as Record<string,number[]>)[e.key]
   if(delta){e.preventDefault();put({...mark,x:inside(mark.x+delta[0]),y:inside(mark.y+delta[1])})}
 }
 const text=stage==='select'?t.intro:stage==='pass'?t.pass+config.names[1]:visible?t.message:t.pin
 return <section className="gz">
  <header><h1>{writing?t.turn+config.names[stage==='one'?0:1]:visible?t.album:t.title}</h1><p>{text}</p></header>
  {stage==='pass'?<div className="gz-pass"><EyeOff size={56} strokeWidth={1.1}/>
    <button className="chapter-link gz-ready" onClick={()=>{step('two');sound(4)}}>{t.ready}</button></div>:
   <div className={'gz-split'+(visible?' gz-reveal':'')}>
    <div className="gz-art">
     <div className="gz-frame">
      <img src={photo.src} alt={photo.caption||ui.photo} draggable={false}/>
      {writing&&<button className="gz-spot" aria-label={t.map+' '+ar(Math.round(mark.x))+' / '+ar(Math.round(mark.y))} onKeyDown={keyboard} onClick={e=>{
        const box=e.currentTarget.getBoundingClientRect()
        if(e.detail)put({...mark,x:inside(100*(e.clientX-box.left)/box.width),y:inside(100*(e.clientY-box.top)/box.height)})
        sound(3)
      }}/>}
      {visible&&<svg className="gz-thread" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1={visible.a.x} y1={visible.a.y} x2={visible.b.x} y2={visible.b.y} stroke="#ffd69a" strokeWidth=".55" strokeDasharray="2 1.2"/></svg>}
      {(visible?[visible.a,visible.b]:writing?[mark]:[]).map((pin,i)=>
       <i key={i} aria-hidden className={'gz-pin gz-p'+i+(focus===i?' gz-lit':'')} style={{left:pin.x+'%',top:pin.y+'%'}}><Star fill="currentColor"/></i>)}
     </div>
     {!writing&&<button className="round gz-expand" aria-label={t.zoom} onClick={()=>openPhoto(photo)}><Expand/></button>}
    </div>
    {stage==='select'?<div className="gz-side">
     <h2>{t.pick} · <bdi>{ar(chosen+1)} / {ar(photos.length)}</bdi></h2>
     <div className="gz-grid">{photos.map((p,i)=><button key={p.id} onClick={()=>pick(i)} aria-pressed={i===chosen}><img loading="lazy" src={p.thumb} alt={ui.photo+' '+ar(i+1)}/></button>)}</div>
     <button className="chapter-link gz-begin" onClick={()=>{step('one');sound(2)}}><Stars size={19}/>{t.play}</button>
     <small>{t.private}</small>
    </div>:visible?<div className="gz-side">
     {[visible.a,visible.b].map((pin,i)=><button className="gz-answer" key={i} aria-pressed={focus===i} onClick={()=>highlight(focus===i?-1:i)}>
      <strong><Star fill="currentColor" size={15}/>{visible.by[i]}</strong><span>{pin.text}</span></button>)}
     <small role="status">{saved?t.saved:t.saveFail}</small>
     <div className="paired-links"><button className="soft gold gz-again" onClick={home}>{t.again}</button>
     <button className="round gz-delete" aria-label={t.delete} onClick={()=>{if(window.confirm(t.confirm)){save(album.filter(e=>e.id!==visible.id));home()}}}><Trash2/></button></div>
    </div>:<div className="gz-side">
     <label>{t.note}<textarea rows={3} value={mark.text} dir="auto" maxLength={420} onChange={e=>put({...mark,text:e.target.value})}/></label>
     <button className="chapter-link gz-submit" disabled={!mark.text.trim()} onClick={submit}>{stage==='one'?<EyeOff size={17}/>:<Eye size={17}/>}{stage==='one'?t.lock:t.show}</button>
    </div>}
   </div>}
  {stage==='select'&&pages.length>0&&<div className="gz-history"><h2><Heart size={20}/> {t.album}</h2>
    {pages.map((e,i)=><button key={e.id} onClick={()=>{pick(photos.findIndex(p=>p.id===e.image));show(e);step('show')}}>
    <img alt="" src={photos.find(p=>p.id===e.image)!.thumb}/>{t.page} {ar(pages.length-i)}</button>)}
  </div>}
  {(writing||stage==='pass')&&<button className="soft" onClick={()=>{if(window.confirm(t.sure))home()}}>{t.cancel}</button>}
 </section>
}
