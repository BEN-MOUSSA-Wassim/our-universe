import {useEffect,useRef,useState} from 'react'
import {Mic,Square,Trash2} from 'lucide-react'
import {ar} from './copy'
import {micText as t} from './duetText'

export function useAudioURL(file?:Blob|string){
 const [source,setSource]=useState<{file:Blob,url:string}>()
 useEffect(()=>{
   if(typeof file==='string'||!file){setSource(undefined);return}
   const url=URL.createObjectURL(file)
   setSource({file,url})
   return ()=>URL.revokeObjectURL(url)
 },[file])
 return typeof file==='string'?file:(source&&source.file===file?source.url:undefined)
}

export function LocalPlayer({file,volume,label}:{file:Blob|string,volume:number,label:string}){
 const url=useAudioURL(file)
 const [error,setError]=useState(false)
 return <>{url&&<audio controls className="wv-audio" preload="metadata" aria-label={label} key={url} src={url}
    ref={el=>{if(el){el.volume=volume;el.muted=!volume}}}
    onPlay={e=>{document.querySelectorAll('audio').forEach(a=>{if(a!==e.currentTarget)a.pause()})}}
    onError={()=>setError(true)}/>}
    {error&&<small role="alert">{t.unavailable}</small>}</>
}

const release=(stream?:MediaStream)=>stream?.getTracks().forEach(track=>track.stop())
type Props={take?:Blob,change:(take?:Blob)=>void,volume:number,limit:number}
export default function LocalTake({take,change,volume,limit}:Props){
 const [state,setState]=useState<'idle'|'permission'|'live'|'error'>('idle')
 const [elapsed,setElapsed]=useState(0)
 const recorder=useRef<MediaRecorder|null>(null),ticket=useRef(0)
 const stop=()=>{
  const rec=recorder.current
  if(rec?.state==='recording')rec.stop()
  release(rec?.stream)
 }
 useEffect(()=>{
  function leave(){if(document.hidden)stop()}
  document.addEventListener('visibilitychange',leave)
  window.addEventListener('pagehide',stop)
  return ()=>{
   ticket.current++
   document.removeEventListener('visibilitychange',leave)
   window.removeEventListener('pagehide',stop)
   stop()
  }
 },[])
 useEffect(()=>{
  if(state!=='live')return
  const since=Date.now()
  const timer=setInterval(()=>setElapsed(Math.floor((Date.now()-since)/1000)),250)
  const expiry=setTimeout(stop,limit*1000)
  return ()=>{clearInterval(timer);clearTimeout(expiry)}
 },[state,limit])
 async function start(){
  document.querySelectorAll('audio').forEach(a=>a.pause())
  const id=++ticket.current
  setState('permission')
  let stream:MediaStream|undefined
  function fail(){
   release(stream)
   if(ticket.current!==id)return
   ticket.current++
   recorder.current=null
   setState('error')
  }
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(ticket.current!==id){release(stream);return}
   if(document.hidden){fail();return}
   const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(mime=>MediaRecorder.isTypeSupported(mime))
   const rec=new MediaRecorder(stream,mimeType?{mimeType}:{})
   recorder.current=rec
   const chunks:Blob[]=[]
   rec.onerror=fail
   rec.ondataavailable=e=>{if(e.data.size&&ticket.current===id)chunks.push(e.data)}
   rec.onstop=()=>{
    release(stream)
    if(ticket.current!==id)return
    if(!chunks.length){fail();return}
    recorder.current=null
    change(new Blob(chunks,{type:chunks[0].type||rec.mimeType}))
    setState('idle')
   }
   rec.start(500)
   setElapsed(0);setState('live')
  }catch{fail()}
 }
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')return <p>{t.noMic}</p>
 return <div className="wv-take">
  {take?<><LocalPlayer file={take} volume={volume} label={t.intro}/>
   <button className="soft wv-discard" onClick={()=>change()}><Trash2/>{t.remove}</button></>:
  state==='live'?<button className="soft wv-stop" onClick={stop}><Square fill="currentColor"/>{t.stop} · {ar(elapsed)} {t.seconds}</button>:
  state==='permission'?<><small role="status">{t.wait}</small><button className="soft" onClick={()=>{ticket.current++;setState('idle')}}>{t.cancel}</button></>:
  <><button className="soft wv-record" onClick={start}><Mic/>{t.record}</button>
  <small>{t.until} {ar(limit)} {t.seconds}</small>
  {state==='error'&&<small role="alert">{t.fail}</small>}</>}
 </div>
}
