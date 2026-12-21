import {useEffect,useState} from 'react'
import type {CSSProperties} from 'react'
import {Snowflake} from 'lucide-react'
import {DateMark} from './Sky'
import {ui} from './copy'
import {chapterText as ch} from './chapterText'
import type {ModuleProps} from './types'
import {colors} from './Home'
import './finale.css'

export default function Finale({config,photos,light,reduced,back,go}:ModuleProps&{back:()=>void}){
 const [read,setRead]=useState(reduced)
 useEffect(()=>{const id=setTimeout(()=>setRead(true),light?3500:6800);return ()=>clearTimeout(id)},[light])
 return <section className={'finale'+(read?' reading':'')}>
  <div className="final-stage" aria-hidden>
   {colors.map((tone,i)=><i className="final-orb" key={i} style={{'--tone':tone,'--angle':i*45+'deg'} as CSSProperties}/>)}
   <div className="love-sky">{Array.from({length:light?68:180},(_,i)=>{
    const a=i*Math.PI*2/(light?68:180), x=16*Math.sin(a)**3, y=13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)
    return <i key={i} style={{left:50+x*3+'%',top:45-y*3+'%','--delay':1.5+(i%17)*.086+'s','--dx':Math.sin(i*11)*60+'vw','--dy':Math.cos(i*17)*55+'vh','--r':2+i%5+'px'} as CSSProperties}/>
   })}</div>
   <div className="final-images">{Array.from({length:Math.min(10,photos.length)},(_,i)=>{
    const k=i%5
    return <img key={i} src={photos[Math.floor(i*photos.length/10)].thumb} alt="" style={{'--rot':(i%2===0?1:-1)*(5+i*1.2)+'deg','--delay':2.8+i*.14+'s',top:(k*19+7)+'%',left:(i<5?1.5+Math.abs(2-k)*4:87-Math.abs(2-k)*4)+'%'} as CSSProperties}/>
   })}</div>
  </div>
  {!read?<button className="soft final-skip" onClick={()=>setRead(true)}>{ui.finaleSkip}</button>:
   <article className="final-letter">
    <DateMark/>
    <h1>{ui.greeting} {config.names[1]}</h1>
    {config.final.split(/\n+/).map((p,i)=><p key={i} style={{animationDelay:i*.68+'s'}}>{p}</p>)}
    <strong>{config.ending}</strong>
    <span>{ui.from} {config.names[0]}</span>
    <button className="chapter-link final-next" style={{animation:'reveal 1.2s 3.3s backwards'}} onClick={()=>go('next')}>{ch.finale}</button>
    <button className="soft gold final-back" onClick={back}><Snowflake/>{ui.home}</button>
   </article>}
 </section>
}
