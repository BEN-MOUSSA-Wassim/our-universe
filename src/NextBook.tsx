import {useEffect,useRef,useState} from 'react'
import {BookOpen,Check,ChevronRight,ChevronLeft,Download,Feather,Heart,Mic,Plus,Star,Trash2} from 'lucide-react'
import type {ModuleProps} from './types'
import {ar} from './copy'
import LocalTake,{LocalPlayer,useAudioURL} from './LocalTake'
import {bookWords as t} from './sharedBookText'
import './duet.css'
import './nextBook.css'

type Kind='words'|'star'|'voice'
interface Draft{author:string,kind:Kind,text:string,star:number,recording?:Blob}
interface Sheet extends Draft{id:number}
type Operation={add:Draft}|{remove:number}

// The transaction returns a fresh snapshot, including any concurrent entries from another tab.
function ledger(operation?:Operation){
 return new Promise<Sheet[]>((resolve,reject)=>{
  const open=indexedDB.open('our.next.chapter',1)
  open.onupgradeneeded=()=>{open.result.createObjectStore('pages',{keyPath:'id',autoIncrement:true})}
  open.onerror=open.onblocked=()=>reject(new Error())
  open.onsuccess=()=>{
   const db=open.result
   try{
    const tx=db.transaction('pages',operation?'readwrite':'readonly')
    tx.onabort=()=>{db.close();reject(tx.error)}
    const store=tx.objectStore('pages')
    if(operation){
      if('add' in operation)store.add(operation.add)
      else store.delete(operation.remove)
    }
    const request=store.getAll()
    tx.oncomplete=()=>{db.close();resolve(request.result)}
   }catch(e){db.close();reject(e)}
  }
 })
}
const points=[[12,57],[30,29],[49,63],[67,37],[88,53]]
const types=[['words',t.written,Feather],['star',t.star,Star],['voice',t.voice,Mic]] as const
function Stars({active,pick}:{active:number,pick?:(i:number)=>void}){
 return <div className="nx-sky">
  <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
   <polyline points={points.map(pair=>pair.join(',')).join(' ')} stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" fill="none" strokeDasharray="4 3"/>
  </svg>
  {points.map(([x,y],i)=>{
   const style={left:x+'%',top:y+'%'}
   const icon=<Star aria-hidden size={active===i?28:19} fill="currentColor" strokeWidth="1"/>
   return pick?<button style={style} onClick={()=>pick(i)} key={i} title={t.constellations[i]}
    aria-label={t.chooseStar+t.constellations[i]} aria-pressed={active===i}>{icon}</button>:
    <span key={i} style={style} className={active===i?'nx-bright':''}>{icon}</span>
  })}
 </div>
}
function RecordedPage({recording,volume}:{recording:Blob,volume:number}){
 const url=useAudioURL(recording)
 const ext=recording.type.includes('mp4')?'m4a':recording.type.includes('ogg')?'ogg':'webm'
 return <div className="nx-replay">
   <Mic aria-hidden size={30}/>
   <LocalPlayer file={recording} volume={volume} label={t.listenAgain}/>
   <a className="soft" href={url} download={'Our-Universe.'+ext}><Download size={16}/>{t.download}</a>
 </div>
}

export default function NextBook({config,sound,volume,light,reduced}:ModuleProps){
 const [sender,recipient]=config.names
 const [rows,setRows]=useState<Sheet[]>()
 const [pos,setPos]=useState(0)
 const [writing,setWriting]=useState(false)
 const [kind,setKind]=useState<Kind>('words')
 const [author,setAuthor]=useState(1)
 const [words,setWords]=useState(''),[wish,setWish]=useState('')
 const [star,setStar]=useState(-1)
 const [take,setTake]=useState<Blob>()
 const [busy,setBusy]=useState(true)
 const [error,setError]=useState(''),[notice,setNotice]=useState('')
 const [confirm,setConfirm]=useState(false)
 const page=rows?.[pos]
 const who=[sender,recipient,t.both]
 const stage=useRef<HTMLDivElement>(null)
 const text=(kind==='words'?words:wish).trim()
 const valid=kind==='voice'?!!take:!!text&&(kind==='words'||star>=0)
 const invite=config.chapter.voices.next
 async function refresh(){
  setError('');setBusy(true)
  try{
   const data=await ledger()
   setRows(data);setPos(Math.max(0,data.length-1));setWriting(!data.length)
  }catch{setError(t.corrupt)}
  finally{setBusy(false)}
 }
 useEffect(()=>{void refresh()},[])
 function reset(){
  setWords('');setWish('');setStar(-1);setTake(undefined);setKind('words')
  setConfirm(false);setError('');setNotice('')
 }
 function advance(){
  const holder=stage.current!
  holder.focus({preventScroll:true})
  holder.scrollIntoView({block:'nearest',behavior:reduced||light?'instant':'smooth'})
  sound(4)
 }
 function navigate(i:number){
  reset();setWriting(false);setPos(i);advance()
 }
 function begin(){
  reset();setAuthor(page?.author===recipient?0:1);setWriting(true);advance()
 }
 async function commit(remove=false){
  if(busy||(!remove&&!valid)||!stage.current)return
  setBusy(true)
  try{
   const data=await ledger(remove?{remove:page!.id}:{add:{
     author:who[author],kind,text:kind==='voice'?'':text,star:kind==='star'?star:-1,recording:kind==='voice'?take:undefined
   }})
   if(!stage.current)return
   setRows(data);setPos(Math.max(0,Math.min(remove?pos:Infinity,data.length-1)))
   reset();setWriting(!data.length);setNotice(remove?t.deleted:t.saved);advance()
  }catch{setError(t.failure)}
  finally{setBusy(false)}
 }
 return <section className={'nx-chapter'+(light||reduced?' nx-calm':'')} dir="rtl">
  <div className="nx-spread">
   <div className="nx-cloth">
    <div className="nx-mark" aria-hidden><BookOpen strokeWidth={1}/></div>
    <h1>{t.title}</h1>
    <p className="nx-by">{t.by+sender+' و'+recipient}</p>
    <div className="nx-divider"><Heart fill="currentColor" size={13}/></div>
    <p className="nx-intro">{t.intro}</p>
    <h2>{t.question}</h2>
    {invite&&<LocalPlayer file={invite} label={t.listen} volume={volume}/>}
   </div>
   <div className="nx-leaf" ref={stage} tabIndex={-1}>
    {!rows?busy?<p role="status">{t.loading}</p>:<button className="soft" onClick={()=>void refresh()}>{t.retry}</button>:
     writing?<div className="nx-editor">
      <p className="nx-number">{rows.length?t.new:t.fill}</p>
      <div className="nx-group nx-authors" role="group" aria-label={t.author}>
       {who.map((name,i)=><button key={i} aria-pressed={author===i} onClick={()=>setAuthor(i)}>{name}</button>)}
      </div>
      <div className="nx-group nx-kinds" role="group" aria-label={t.format}>
       {types.map(([k,label,Icon])=><button key={k} aria-pressed={kind===k} onClick={()=>setKind(k)}><Icon size={16}/>{label}</button>)}
      </div>
      {kind==='voice'?<LocalTake limit={45} take={take} change={setTake} volume={volume}/>:
      <>
       {kind==='star'&&<>
        <p className="nx-choice">{star===-1?t.choose:t.chooseStar+t.constellations[star]}</p>
        <Stars active={star} pick={i=>{
          if(!wish.trim()||t.presets.includes(wish))setWish(t.presets[i])
          setStar(i);sound(i+2)
        }}/>
       </>}
       <textarea key={kind} maxLength={1400} aria-label={kind==='words'?t.written:t.wish} dir="auto" rows={kind==='words'?5:3}
        value={kind==='words'?words:wish} placeholder={kind==='words'?t.placeholder:t.wish}
        onChange={e=>kind==='words'?setWords(e.target.value):setWish(e.target.value)}/>
      </>}
      <div className="nx-actions">
       <button className="soft nx-primary nx-save" disabled={busy||!valid} onClick={()=>void commit()}><Check/>{t.save}</button>
       {rows.length>0&&<button className="soft nx-cancel" disabled={busy} onClick={()=>navigate(pos)}>{t.cancel}</button>}
      </div>
     </div>:page&&<article key={page.id} className="nx-entry">
      <header>
       <button className="nx-prev" aria-label={t.back} disabled={pos===0||busy} onClick={()=>navigate(pos-1)}><ChevronRight/></button>
       <p className="nx-number">{t.page+ar(pos+1)+t.of+ar(rows.length)}</p>
       <button className="nx-next" aria-label={t.next} disabled={pos+1===rows.length||busy} onClick={()=>navigate(pos+1)}><ChevronLeft/></button>
      </header>
      {page.kind==='star'?<><Stars active={page.star}/><h3>{t.chooseStar+t.constellations[page.star]}</h3></>:page.kind==='words'?<Feather className="nx-feather"/>:null}
      {page.recording?<RecordedPage recording={page.recording} volume={volume}/>:<p className="nx-prose" dir="auto">{page.text}</p>}
      <p className="nx-signature">{(page.kind==='voice'?t.listenTo:t.signature)+page.author}</p>
      {confirm?<><p role="alert">{t.confirm}</p>
       <div className="nx-actions">
        <button className="soft nx-remove" disabled={busy} onClick={()=>void commit(true)}>{t.remove}</button>
        <button className="soft nx-keep" disabled={busy} onClick={()=>setConfirm(false)}>{t.keep}</button>
       </div></>:<div className="nx-actions">
        <button className="soft nx-primary nx-new" onClick={begin}><Plus/>{t.new}</button>
        <button className="soft nx-erase" title={t.erase} aria-label={t.erase} onClick={()=>{setNotice('');setConfirm(true)}}><Trash2/></button>
       </div>}
     </article>}
     {error&&<small role="alert">{error}</small>}
     {notice&&<small role="status">{notice}</small>}
   </div>
  </div>
  <small className="nx-privacy">{t.local}</small>
 </section>
}
