import {useEffect,useRef,useState} from 'react'
import {Check,Mic,Square,Trash2} from 'lucide-react'
import {adminText as t} from './adminText'
import {ar} from './copy'

type Take={blob:Blob,url:string}
type Props={onUse:(recording:Blob)=>Promise<boolean>}
const release=(stream?:MediaStream)=>stream?.getTracks().forEach(track=>track.stop())

export default function VoiceRecorder({onUse}:Props){
 const [phase,setPhase]=useState<'idle'|'asking'|'recording'|'error'>('idle')
 const [seconds,setSeconds]=useState(0)
 const [take,setTake]=useState<Take>()
 const active=useRef<MediaRecorder|null>(null)
 const request=useRef(0)
 const supported=!!navigator.mediaDevices?.getUserMedia&&typeof MediaRecorder!=='undefined'

 function stop(){
  const recorder=active.current
  if(recorder?.state==='recording')recorder.stop()
  release(recorder?.stream)
 }
 useEffect(()=>{
  const hide=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',hide)
  window.addEventListener('pagehide',stop)
  return ()=>{
   document.removeEventListener('visibilitychange',hide)
   window.removeEventListener('pagehide',stop)
   request.current++
   stop()
  }
 },[])
 useEffect(()=>()=>{if(take)URL.revokeObjectURL(take.url)},[take])
 useEffect(()=>{
  if(phase!=='recording')return
  const start=Date.now()
  const timer=setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000)
  return ()=>clearInterval(timer)
 },[phase])

 async function record(){
  document.querySelectorAll('audio').forEach(a=>a.pause())
  const ticket=++request.current
  setPhase('asking')
  let stream:MediaStream|undefined
  const failed=()=>{
   release(stream)
   if(ticket!==request.current)return
   request.current++
   active.current=null
   setPhase('error')
  }
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   // An outstanding permissions dialog may resolve after cancellation or navigation.
   if(ticket!==request.current){release(stream);return}
   if(document.hidden){failed();return}
   const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus']
    .find(type=>MediaRecorder.isTypeSupported(type))
   const recorder=new MediaRecorder(stream,mimeType?{mimeType}:{})
   active.current=recorder
   const parts:Blob[]=[]
   let size=0
   recorder.ondataavailable=e=>{
    if(ticket!==request.current||!e.data.size)return
    parts.push(e.data)
    size+=e.data.size
    if(size>=76*1024*1024)stop()
   }
   recorder.onerror=failed
   recorder.onstop=()=>{
    release(stream)
    if(ticket!==request.current)return
    active.current=null
    if(!size){failed();return}
    const blob=new Blob(parts,{type:parts[0].type||recorder.mimeType})
    setTake({blob,url:URL.createObjectURL(blob)})
    setPhase('idle')
   }
   recorder.start(1000)
   setSeconds(0);setPhase('recording')
  }catch{failed()}
 }

 if(!supported)return <p>{t.noMic}</p>
 return <div className="ad-recorder">
  <p>{t.recordNote}</p>
  {phase==='asking'?<>
   <span role="status">{t.pendingMic}</span>
   <button className="soft" onClick={()=>{request.current++;setPhase('idle')}}>{t.cancelMic}</button>
  </>:phase==='recording'?<>
   <span className="ad-live">{t.recording} · {ar(seconds)} {t.seconds}</span>
   <button className="soft ad-stop" onClick={stop}><Square/>{t.stopRecording}</button>
  </>:take?<>
   <audio controls aria-label={t.preview} src={take.url}/>
   <button className="soft gold ad-use" onClick={async()=>{if(await onUse(take.blob))setTake(undefined)}}><Check/>{t.useRecording}</button>
   <button className="soft ad-discard" onClick={()=>setTake(undefined)}><Trash2/>{t.discard}</button>
  </>:<>
   <button className="soft ad-record" onClick={record}><Mic/>{t.record}</button>
   {phase==='error'&&<span role="alert">{t.micError}</span>}
  </>}
 </div>
}
