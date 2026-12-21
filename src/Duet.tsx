import {useEffect,useRef,useState} from 'react'
import {Download,Heart,MessageCircle,Mic,Music2,Pause,Play,RotateCcw} from 'lucide-react'
import type {ModuleProps} from './types'
import {pieces,giftText} from './giftText'
import {duetText as t} from './duetText'
import LocalTake,{LocalPlayer,useAudioURL} from './LocalTake'
import {mixDuet} from './duetMix'
import './duet.css'

const poem=pieces[2]
type Stage='intro'|'answer'|'mic'|'render'|'result'

function Echo({animated}:{animated:boolean}){
 return <svg aria-hidden className={'wv-echo'+(animated?' wv-dance':'')} viewBox="0 0 460 144">
  <defs>
   <linearGradient id="wv-spectrum"><stop stopColor="#4abfad"/><stop offset=".47" stopColor="#ffe6b5"/><stop offset=".95" stopColor="#f39cbd"/></linearGradient>
   <radialGradient id="wv-star"><stop stopColor="#fff8db"/><stop offset=".24" stopColor="#fff1ac"/><stop offset="1" stopColor="#ff948f" stopOpacity="0"/></radialGradient>
  </defs>
  <g stroke="url(#wv-spectrum)" fill="none">
   <path d="M5 72 Q46 18 88 72 T176 72 C211 24 215 24 230 72 C245 120 249 120 284 72 T372 72 T455 72" opacity=".36"/>
   <path d="M5 72 Q46 126 88 72 T176 72 C211 120 215 120 230 72 C245 24 249 24 284 72 T372 72 T455 72" opacity=".36"/>
  </g>
  {Array.from({length:59},(_,i)=>{
   const d=Math.abs(29-i)
   if(d<6)return null
   const h=3+Math.sin((29-d)/24*Math.PI)**2*(9+28*(.5+.5*Math.cos(d*1.9)))
   return <line key={i} x1={12+7.5*i} x2={12+7.5*i} y1={72-h} y2={72+h}
    stroke={i<29?'#a0e2cd':'#f9b3c7'} strokeWidth="2.5" strokeLinecap="round" style={{animationDelay:-i*.135+'s'}}/>
  })}
  <g transform="translate(230 72)" stroke="#f6d297" fill="none">
   <ellipse rx="66" ry="33" transform="rotate(48)" opacity=".48"/>
   <ellipse rx="66" ry="33" transform="rotate(-48)" opacity=".48"/>
   <circle r="39" fill="#09282a" strokeWidth=".7"/>
   <circle r="34" strokeDasharray="1 5"/>
   <circle cx="37" cy="-51" r="8" fill="url(#wv-star)" stroke="none"/>
   <circle cx="-37" cy="51" r="8" fill="url(#wv-star)" stroke="none"/>
  </g>
  <Heart x="215" y="57" width="30" height="30" strokeWidth="1.1" color="#ffd3bd" fill="#d78aab"/>
 </svg>
}
export default function Duet({config,volume,light,reduced}:ModuleProps){
 const [stage,setStage]=useState<Stage>('intro')
 const [take,setTake]=useState<Blob>()
 const [choice,setChoice]=useState(0)
 const [mix,setMix]=useState<Blob>()
 const [playing,setPlaying]=useState(false)
 const [error,setError]=useState(false)
 const [time,setTime]=useState(0)
 const intro=useRef<HTMLAudioElement>(null)
 const job=useRef<AbortController|null>(null)
 const file=useAudioURL(mix)
 const reply=config.chapter.voices.duet
 const [sender,recipient]=config.names
 useEffect(()=>{
  const audio=intro.current
  if(audio){audio.volume=volume;audio.muted=volume===0}
 },[volume,stage])
 function ask(){
  intro.current?.pause()
  setPlaying(false)
  setStage('answer')
 }
 useEffect(()=>()=>{
   job.current?.abort()
 },[])
 useEffect(()=>{
  if(stage!=='intro')return
  const audio=intro.current!
  const quizTime=11.00
  const timer=window.setInterval(()=>{
   if(audio.currentTime>=quizTime)ask()
  },60)
  return ()=>{clearInterval(timer);audio.pause()}
 },[stage])
 async function submit(answer:number){
  job.current?.abort()
  const request=new AbortController()
  job.current=request
  const mine=answer===2?take:undefined
  setChoice(answer);setMix(undefined);setStage('render')
  try{
   const result=await mixDuet(reply,mine,request.signal)
   if(!request.signal.aborted)setMix(result)
  }catch{/* Offer the original voices independently if decoding failed. */}
  if(!request.signal.aborted)setStage('result')
 }
 function reset(fromStart:boolean){
  job.current?.abort()
  setTake(undefined);setMix(undefined);setTime(0);setError(false);setPlaying(false)
  setStage(fromStart?'intro':'answer')
 }
 return <section className="wv-room" dir="rtl">
  <div className="wv-stage">
   <p className="wv-eyebrow"><Music2 size={17}/>{poem.title}</p>
   <h1>{t.title}</h1>
   <Echo animated={playing&&!light&&!reduced}/>
   {stage==='intro'?<>
    <audio preload="metadata" ref={intro} src="/dedications/mix-3.mp3" onTimeUpdate={e=>setTime(e.currentTarget.currentTime)}
     onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={ask}
     onError={()=>setError(true)}/>
    <div className="wv-verse">{poem.lines.slice(0,3).map((line,i)=>
      <p key={i} className={time>poem.times[i]+2.3&&time<poem.times[i+1]+2.3?'wv-highlight':''}>{line}</p>)}</div>
    <div className="wv-row">
     {!error&&<button className="soft gold wv-begin" onClick={()=>{
      const el=intro.current!
      el.volume=volume;el.muted=!volume
      if(el.paused)void el.play().catch(()=>{if(intro.current)setError(true)})
      else el.pause()
     }}>{playing?<Pause/>:<Play/>}{playing?giftText.pause:t.play}</button>}
     <button className="soft wv-skip" onClick={ask}><MessageCircle/>{t.answer}</button>
    </div>
    {error&&<small role="alert">{t.noIntro}</small>}
   </>:stage==='answer'||stage==='mic'?<>
    <h2 className="wv-prompt">{poem.lines[2]}</h2>
    {stage==='answer'?<>
     <p className="wv-sub">{t.reply+recipient}</p>
     <div className="wv-row">
      {t.choices.map((word,i)=><button className="soft wv-word" key={i} onClick={()=>void submit(i)}>{word}</button>)}
      <button className="soft gold wv-voice" onClick={()=>setStage('mic')}><Mic/>{t.own}</button>
     </div>
    </>:<>
     <p className="wv-sub">{t.recordHelp}</p>
     <LocalTake volume={volume} limit={15} take={take} change={setTake}/>
     {take&&<button className="soft gold wv-combine" onClick={()=>void submit(2)}><Music2/>{reply?t.mix:t.mixOne}</button>}
    </>}
    {!reply&&<small>{t.written}</small>}
   </>:stage==='render'?<p className="wv-sub" role="status">{take?t.responding:t.waiting}</p>:<>
    <h2 className="wv-caption">{take?reply?t.together:t.she:reply?t.hisOnly:t.musicOnly}</h2>
    <div className="wv-pair">
     <span>{recipient}</span><p>{take?t.yours:t.choices[choice]}</p>
     <span>{sender}</span><p>{reply?t.his+sender:t.hisWords[choice]}</p>
    </div>
    {file?<div className="wv-souvenir">
     <audio src={file} controls preload="metadata" className="wv-audio wv-mix" aria-label={t.replay}
      ref={a=>{if(a){a.volume=volume;a.muted=!volume}}} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
     {(take||reply)&&<small>{t.saved}</small>}
     <a className="soft gold wv-download" download="Our-Universe-duo.wav" href={file}><Download size={18}/>{take||reply?t.download:t.downloadLine}</a>
    </div>:<div className="wv-souvenir">
     <small role="alert">{t.noMix}</small>
     {take&&<LocalPlayer file={take} volume={volume} label={t.yours}/>}
     {reply&&<LocalPlayer file={reply} volume={volume} label={t.his+sender}/>}
     <LocalPlayer file="/dedications/mix-3.mp3" volume={volume} label={poem.title}/>
    </div>}
   </>}
   {stage!=='intro'&&<div className="wv-row wv-tail">
    <button className="soft wv-reset" onClick={()=>reset(true)}><RotateCcw/>{t.again}</button>
    {(stage==='mic'||stage==='result')&&<button className="soft wv-change" onClick={()=>reset(false)}>{t.change}</button>}
   </div>}
   <small className="wv-notice">{t.note}</small>
  </div>
 </section>
}
