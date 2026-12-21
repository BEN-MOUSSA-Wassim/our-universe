import {useEffect,useRef,useState} from 'react'
import {Check,Download,Plus,RotateCcw,Save,Trash2,Upload} from 'lucide-react'
import type {Config,Photo} from './types'
import {modules,voiceKeys} from './types'
import {chapterText as ch} from './chapterText'
import {ar} from './copy'
import {numericLocale} from './numbers'
import {adminText as t} from './adminText'
import {api,readConfig} from './state'
import VoiceRecorder from './VoiceRecorder'
import './admin.css'

type Props={config:Config,catalog:Photo[],saved:(c:Config)=>void,initialTab:number,reload:()=>Promise<void>}
type Task=(d:Config)=>void
export default function Admin({config,catalog,saved,initialTab,reload}:Props){
 const [tab,setTab]=useState(initialTab),[d,set]=useState(config)
 const [busy,working]=useState(false),[status,notify]=useState('')
 const [selection,pick]=useState('')
 const [voiceBox,setVoiceBox]=useState('')
 const top=useRef<HTMLDivElement>(null)
 const photo=catalog.find(p=>p.id===selection)||catalog[0],meta=d.edits[photo?.id]||{}
 const draft=d!==config
 useEffect(()=>{
  if(!draft)return
  const warn=(e:BeforeUnloadEvent)=>e.preventDefault()
  const leave=(e:MouseEvent)=>{
   if((e.target as HTMLElement).closest('.bar .back,.options .exit-admin')&&!window.confirm(t.confirm))e.stopPropagation()
  }
  document.addEventListener('click',leave,true);window.addEventListener('beforeunload',warn)
  return ()=>{document.removeEventListener('click',leave,true);window.removeEventListener('beforeunload',warn)}
 },[draft])
 function change(fn:Task){
  set(old=>{const next=structuredClone(old);fn(next);return next});notify('')
 }
 function updatePhoto(p:Config['edits'][string]){
  change(c=>{c.edits[photo.id]={...c.edits[photo.id],...p}})
 }
 function updateDedication(p:Partial<NonNullable<Config['dedication']>>){
  change(c=>{c.dedication={text:'',voice:'',...c.dedication,...p}})
 }
 async function task(job:()=>Promise<void>,err=t.uploadError){
  working(true);notify('')
  try{await job();return true}catch{notify(err);return false}finally{working(false)}
 }
 function save(){
  const required=(s:string)=>!s.trim()
  let bad=-1
  if([...d.names,...Object.values(d.labels)].some(required))bad=0
  else if(d.places.some(p=>required(p.name)||!(Math.abs(p.lat)<=90)||!(Math.abs(p.lng)<=180)))bad=2
  else if([...d.episodes,...d.chapters].some(required))bad=3
  else if(d.secrets.some(s=>required(s.title)||!s.text.trim()&&!s.photoId))bad=4
  else if(d.quiz.some(q=>required(q.question)||q.answers.some(required)))bad=5
  else if(d.events.some(e=>!e.date||required(e.title))||d.letters.some(e=>!e.date||required(e.title)||required(e.text))||d.dreams.some(x=>required(x.title)))bad=6
  else if(required(d.chapter.reward))bad=8
  if(bad!==-1){setTab(bad);notify(t.invalidTab+' '+t.tabs[bad]);return}
  void task(async()=>{
   const c=readConfig(d)
   const result=await api<Config>('config',c)
   saved(result);set(result);notify(t.success)
  },t.fail)
 }
 function backup(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}))
  a.download='our-universe.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 function upload(text:string,accept:string,run:(files:File[])=>Promise<void>,multiple=false){
  return <label className="soft upload"><Upload/>{text}<input aria-label={text} type="file" multiple={multiple} accept={accept} onChange={e=>{
   const files=Array.from(e.target.files||[]);e.target.value=''
   if(files.length)void task(()=>run(files),accept==='.json'?t.invalid:t.uploadError)
  }}/></label>
 }
 function audioField(name:string,url:string|undefined,assign:(s:string)=>void){
  return <div className="ad-audio"><h3>{name}</h3>
   {url&&<><audio controls src={url}/><button className="round" aria-label={t.removeVoice} onClick={()=>assign('')}><Trash2/></button></>}
   {upload(t.audio,'audio/*',async files=>{assign((await api<{url:string}>('audio',files[0])).url);notify(t.audioAdded)})}
  </div>
 }
 const field=(label:string,s:string|undefined,on:(v:string)=>void,type='text',rows=0)=>{
  const numeric=['number','date','datetime-local'].includes(type)
  return <label className="ad-field">{label}{rows?
   <textarea rows={rows} value={s||''} onChange={e=>on(e.target.value)}/>:
   <input type={type} lang={numeric?numericLocale:undefined} dir={numeric?'ltr':undefined}
    step={type==='datetime-local'?1:'any'} value={s??''} onChange={e=>on(e.target.value)}/>}</label>
 }
 const check=(label:string,checked:boolean,on:(b:boolean)=>void)=><label className="ad-check"><input type="checkbox" checked={checked} onChange={e=>on(e.target.checked)}/>{label}</label>
 const add=(action:Task,label=t.add)=><button className="soft gold ad-add" onClick={()=>change(action)}><Plus/>{label}</button>
 const remove=(action:Task)=><button className="soft ad-remove" onClick={()=>change(action)}><Trash2/>{t.remove}</button>
 const grid=(selected:string[],on:(id:string)=>void)=><div className="ad-grid">{catalog.map((p,i)=>
  <button key={p.id} aria-pressed={selected.includes(p.id)} onClick={()=>on(p.id)} title={t.photo+' '+ar(i+1)}>
   <img alt={t.photo+' '+ar(i+1)} loading="lazy" src={p.thumb}/>{selected.includes(p.id)&&<Check/>}
  </button>)}</div>
 const choose=(id:string|undefined,on:(id:string)=>void,auto=false)=><details className="ad-choice">
  <summary>{t.select} · {id?ar(catalog.findIndex(p=>p.id===id)+1):auto?t.auto:t.none}</summary>
  {grid(id?[id]:[],v=>on(v===id?'':v))}
  {id&&<button className="soft" onClick={()=>on('')}>{t.clear}</button>}
 </details>
 const number=(n:number)=>Number.isFinite(n)?String(n):''
 const numeric=(s:string)=>s?Number(s):NaN
 return <section className="edit" data-dirty={draft}>
  <div className="edit-top">
   <nav>{t.tabs.map((label,i)=><button key={i} aria-pressed={tab===i} onClick={()=>{setTab(i);top.current?.scrollTo(0,0)}}>{label}</button>)}</nav>
   <div className="ad-actions"><button className="soft gold ad-save" disabled={busy} onClick={save}><Save/>{t.save}</button>
   {draft&&<button className="round" disabled={busy} title={t.undo} aria-label={t.undo} onClick={()=>{set(config);notify('')}}><RotateCcw/></button>}
   <span role="status">{busy?t.wait:status||(draft?t.dirty:'')}</span></div>
  </div>
  <div className="ad-scroll" ref={top}>
  <fieldset disabled={busy} key={tab}>
   <h2>{t.tabs[tab]}</h2>
   {tab===0&&<>
    <div className="ad-col">{field(t.first,d.names[0],s=>change(c=>c.names[0]=s))}{field(t.second,d.names[1],s=>change(c=>c.names[1]=s))}</div>
    {field(t.intro,d.intro,s=>change(c=>c.intro=s),'text',2)}
    {field(t.final,d.final,s=>change(c=>c.final=s),'text',7)}
    {field(t.end,d.ending,s=>change(c=>c.ending=s))}
    <details><summary>{t.planet}</summary><div className="ad-col">{modules.map((k,i)=><div key={k}>{field(ar(i+1),d.labels[k],s=>change(c=>c.labels[k]=s))}</div>)}</div></details>
    <details><summary>{t.captions}</summary><p>{t.lyrics}</p>{d.poems.map((p,i)=><div key={i}>{field(ar(i+1),p,s=>change(c=>c.poems[i]=s),'text',2)}</div>)}{add(c=>c.poems.push(''))}</details>
   </>}
   {tab===1&&<>
    <p>{t.originals}</p>
    {upload(t.images,'image/jpeg,image/webp,image/png,.heic,.heif',async files=>{
     let item:Photo|undefined
     try{for(const file of files)item=await api<Photo>('photo',file)}finally{await reload();if(item)pick(item.id)}
     notify(t.loaded)
    },true)}
    {photo&&<div className="ad-box">
     {grid([photo.id],pick)}
     <div className="ad-photo">
      <img alt={t.photo} src={photo.thumb}/>
      <div className="ad-stack">
       {field(t.caption,meta.caption,s=>updatePhoto({caption:s}),'text',3)}
       {field(t.date,meta.date??photo.date,s=>updatePhoto({date:s}),'datetime-local')}
       {field(t.order,String(meta.order??''),s=>updatePhoto({order:s?+s:undefined}),'number')}
       {check(t.hide,!!meta.hidden,b=>updatePhoto({hidden:b}))}
      </div>
     </div>
     {audioField(t.voice,meta.voice,voice=>updatePhoto({voice}))}
    </div>}
    <p>{t.musicNote}</p>
    {audioField(t.music,d.music,s=>change(c=>c.music=s))}
    <div className="ad-box ad-dedication">
     <h3>{t.dedication}</h3>
     <p>{t.dedicationNote}</p>
     {field(t.dedicationText,d.dedication?.text,text=>updateDedication({text}),'text',4)}
     {audioField(t.dedicationVoice,d.dedication?.voice,voice=>updateDedication({voice}))}
     <VoiceRecorder onUse={file=>task(async()=>{
      const {url}=await api<{url:string}>('audio',file)
      updateDedication({voice:url});notify(t.audioAdded)
     })}/>
    </div>
   </>}
   {tab===2&&<>
    <p>{t.emptyPlace}</p>
    {d.places.map((p,i)=><div className="ad-box" key={p.id}>
     {field(t.place,p.name,s=>change(c=>c.places[i].name=s))}
     <div className="ad-col">{field(t.lat,number(p.lat),s=>change(c=>c.places[i].lat=numeric(s)),'number')}{field(t.lng,number(p.lng),s=>change(c=>c.places[i].lng=numeric(s)),'number')}</div>
     {field(t.date,p.date,s=>change(c=>c.places[i].date=s),'date')}
     {field(t.description,p.description,s=>change(c=>c.places[i].description=s),'text',2)}
     {check(t.future,p.future,b=>change(c=>c.places[i].future=b))}
     <details><summary>{t.attached} · {ar(p.photoIds.length)}</summary>
     {grid(p.photoIds,key=>change(c=>{c.places[i].photoIds=p.photoIds.includes(key)?p.photoIds.filter(x=>x!==key):[...p.photoIds,key]}))}</details>
     {remove(c=>c.places.splice(i,1))}
    </div>)}
    {add(c=>c.places.push({id:crypto.randomUUID(),name:'',lat:NaN,lng:NaN,description:'',photoIds:[],future:false}))}
   </>}
   {tab===3&&d.episodes.map((e,i)=><div key={i} className="ad-box">
    {field(t.episode+' '+ar(i+1),e,s=>change(c=>c.episodes[i]=s))}
    {field(t.chapter,d.chapters[i],s=>change(c=>c.chapters[i]=s),'text',3)}
   </div>)}
   {tab===4&&<>
    <p>{t.private}</p>
    {d.secrets.map((e,i)=><div key={i} className="ad-box">
     {field(t.title,e.title,s=>change(c=>c.secrets[i].title=s))}
     {field(t.body,e.text,s=>change(c=>c.secrets[i].text=s),'text',3)}
     {field(t.open,e.date,s=>change(c=>c.secrets[i].date=s),'date')}
     {choose(e.photoId,s=>change(c=>c.secrets[i].photoId=s),i===1)}
     {d.secrets.length>1&&remove(c=>c.secrets.splice(i,1))}
    </div>)}
    {add(c=>c.secrets.push({title:'',text:''}))}
   </>}
   {tab===5&&<>
    <h3>{t.puzzle}</h3>
    {choose(d.puzzleId,s=>change(c=>c.puzzleId=s),true)}<p>{t.correct}</p>
    {d.quiz.map((q,i)=><div key={i} className="ad-box">
     {field(t.question,q.question,s=>change(c=>c.quiz[i].question=s))}
     {q.answers.map((a,j)=><div className="ad-row" key={j}>
      <input type="radio" name={'quiz'+i} aria-label={t.answer+' '+ar(j+1)} checked={q.correct===j} onChange={()=>change(c=>c.quiz[i].correct=j)}/>
      {field(t.answer+' '+ar(j+1),a,s=>change(c=>c.quiz[i].answers[j]=s))}
     </div>)}
     {d.quiz.length>1&&remove(c=>c.quiz.splice(i,1))}
    </div>)}
    {add(c=>c.quiz.push({question:'',answers:['','',''],correct:0}))}
   </>}
   {tab===6&&<>
    <h3>{t.event}</h3>
    {d.events.map((e,i)=><div key={i} className="ad-box">
     {field(t.title,e.title,s=>change(c=>c.events[i].title=s))}
     {field(t.date,e.date,s=>change(c=>c.events[i].date=s),'datetime-local')}
     {remove(c=>c.events.splice(i,1))}
    </div>)}
    {add(c=>c.events.push({title:'',date:''}),t.event)}
    <h3>{t.letter}</h3><p>{t.private}</p>
    {d.letters.map((e,i)=><div key={i} className="ad-box">
     {field(t.title,e.title,s=>change(c=>c.letters[i].title=s))}
     {field(t.body,e.text,s=>change(c=>c.letters[i].text=s),'text',3)}
     {field(t.open,e.date,s=>change(c=>c.letters[i].date=s),'date')}
     {remove(c=>c.letters.splice(i,1))}
    </div>)}
    {add(c=>c.letters.push({id:crypto.randomUUID(),title:'',text:'',date:''}),t.letter)}
    <h3>{t.dreams}</h3>
    {d.dreams.map((e,i)=><div key={e.id} className="ad-box">
     {field(t.title,e.title,s=>change(c=>c.dreams[i].title=s))}
     <label className="ad-field">{t.kind}<select value={e.kind} onChange={ev=>change(c=>c.dreams[i].kind=ev.target.value as typeof e.kind)}>
      {(['dream','trip','project'] as const).map(k=><option key={k} value={k}>{t[k]}</option>)}
     </select></label>
     {remove(c=>c.dreams.splice(i,1))}
    </div>)}
    {add(c=>c.dreams.push({id:crypto.randomUUID(),title:'',kind:'dream'}))}
   </>}
   {tab===8&&<>
    <div className="ad-box ad-prize">
     <h3>{t.prize}</h3><p>{t.prizeNote}</p>
     {field(t.body,d.chapter.reward,s=>change(c=>c.chapter.reward=s),'text',3)}
     {choose(d.chapter.photoId,id=>change(c=>c.chapter.photoId=id))}
    </div>
    <p>{t.chapterHelp}</p>
    {voiceKeys.map(key=><details key={key} open={voiceBox===key} className="ad-box ad-voice" onToggle={e=>{
      if(e.currentTarget.open)setVoiceBox(key)
      else setVoiceBox(box=>box===key?'':box)
    }}>
     <summary>{ch.names[key]}{d.chapter.voices[key]?' ♫':''}</summary>
     {voiceBox===key&&<><p>{t.samples[key]}</p>
     {audioField(t.dedicationVoice,d.chapter.voices[key],s=>change(c=>c.chapter.voices[key]=s))}
     <VoiceRecorder onUse={file=>task(async()=>{
      const {url}=await api<{url:string}>('audio',file)
      change(c=>c.chapter.voices[key]=url);notify(t.audioAdded)
     })}/>
     </>}
    </details>)}
   </>}
   {tab===7&&<>
    <p>{t.backupNote}</p>
    <button className="soft gold" onClick={backup}><Download/>{t.download}</button>
    {upload(t.restore,'.json',async files=>{
     const raw=JSON.parse(await files[0].text())
     if(!raw?.names||!raw?.labels||!raw?.quiz)throw Error()
     set(readConfig(raw));notify(t.restored)
    })}
   </>}
  </fieldset>
  </div>
 </section>
}
