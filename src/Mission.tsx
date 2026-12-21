import {useState} from 'react'
import {Check,Fingerprint,KeyRound,LockKeyhole,RotateCcw,ScanLine} from 'lucide-react'
import {chapterText as t} from './chapterText'
import {ar} from './copy'
import type {ModuleProps} from './types'
import {Clue,type Place} from './Clue'
import './mission.css'

const locations=Object.keys(t.keys) as Place[]
export default function Mission(props:ModuleProps){
 const {progress,updateProgress,sound,go,config,photos,openPhoto}=props
 const [order,arrange]=useState<Place[]>([])
 const [mistake,warn]=useState(false)
 const clues=locations.filter(id=>progress.clues?.includes(id))
 const code=order.map(place=>t.chars[place]).join('')
 const full=clues.length===locations.length
 const reward=photos.find(p=>p.id===config.chapter.photoId)
 function solve(){
   if(code!==t.password){warn(true);sound(0);arrange([]);return}
   sound(8);updateProgress({solved:true});arrange([]);warn(false)
 }
 function reset(){
   if(window.confirm(t.confirm)){arrange([]);updateProgress({caseOpen:false,clues:[],solved:false})}
 }
 return <section className="case-file">
   {!progress.caseOpen?<div className="case-call">
    <div className="case-signal" aria-hidden><Fingerprint strokeWidth={1.1}/></div>
    <p>{t.signal}</p><h1>{t.caseTitle+config.names[0]}</h1>
    <blockquote>{t.message}</blockquote>
    <button className="chapter-link case-accept" onClick={()=>{updateProgress({caseOpen:true,clues:[],solved:false});sound(5)}}><ScanLine/>{t.accept}</button>
   </div>:progress.solved?<article className="case-reward">
    <KeyRound/><h1>{t.won}</h1>
    {reward&&<button onClick={()=>openPhoto(reward)}><img src={reward.src} alt={reward.caption}/></button>}
    <p>{config.chapter.reward}</p><strong>{config.names[0]}</strong>
    <button className="soft case-reset" onClick={reset}><RotateCcw/>{t.againCase}</button>
   </article>:<div className="case-desk">
    <div className="case-head"><Fingerprint size={36} strokeWidth={1.4}/><bdi>{ar(clues.length)} / {ar(locations.length)}</bdi></div>
    <h1>{full?t.code:t.caseTitle+config.names[0]}</h1>
    <p>{full?t.cipher:t.message}</p>
    <div className="case-cards">{locations.map((place,i)=>{
     const found=clues.includes(place),index=order.indexOf(place)
     return <div key={place} className={'case-card'+(found?' case-found':'')}>
       <small>{t.clue} {ar(i+1)} {found&&<Check size={16}/>}</small>
       {found?<button className="case-token" data-place={place} aria-pressed={index>=0} disabled={!full} onClick={()=>{
         arrange(index>=0?order.filter(x=>x!==place):[...order,place]);warn(false);sound(i+1)
       }}>{t.chars[place]}{index>=0&&<small>{ar(index+1)}</small>}</button>:
       !photos.length&&(place==='book'||place==='museum')?<><p>{t.missing}</p><Clue {...props} place={place}/></>:
       <><p>{t.keys[place]}</p><button data-trace={place} className="soft gold" onClick={()=>go(place)}>{t.go}</button></>}
     </div>
    })}</div>
    {full&&<div className="case-unlock">
      <div className="case-word" aria-live="polite">{code||'∙ ∙ ∙ ∙'}</div>
      {mistake&&<p role="alert">{t.wrong}</p>}
      <div className="paired-links">
       <button className="chapter-link case-key" disabled={order.length<4} onClick={solve}><LockKeyhole size={18}/>{t.unlock}</button>
       <button className="soft" disabled={!order.length} onClick={()=>arrange([])}>{t.empty}</button>
      </div>
    </div>}
   </div>}
 </section>
}
