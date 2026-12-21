import {useState} from 'react'
import {Heart,MailOpen,Sunrise,Sun,Sunset,Moon} from 'lucide-react'
import type {ModuleProps} from './types'
import {chapterText as t} from './chapterText'
import {dayMessage,dayNames,useDay} from './dayText'
import {Clue} from './Clue'
import './chapter.css'
import './dayLetter.css'

export default function DayLetter(props:ModuleProps){
 const {sound,config}=props
 const now=useDay()
 const [preview,select]=useState<number>()
 const [open,set]=useState(false)
 const current=dayMessage(now)
 const date=new Date(now)
 if(preview!==undefined)date.setHours([1,8,14,20][preview],0)
 const message=dayMessage(date)
 return <section className={'dl cp-'+message.theme}>
   <div className="cp-horizon"><div className="cp-moon"/><time>{current.date} · {current.time}</time>
   <h1>{message.label}</h1></div>
   {!open?<button className="dl-envelope" onClick={()=>{sound(5);set(true)}}>
    <span>{t.yours+config.names[1]}</span><i><Heart size={25} fill="currentColor"/></i>
    <b>{t.open}</b></button>:<article className="dl-note" key={message.theme}>
    <h2>{t.yours+config.names[1]}،</h2>
    {message.lines.map(line=><p key={line}>{line}</p>)}
    <div className="dl-signature">{t.sent+config.names[0]} ♡</div>
    <Clue {...props} place="letter"/>
    <button className="dl-fold" onClick={()=>{sound(1);set(false)}}><MailOpen size={16}/>{t.fold}</button>
   </article>}
   <nav className="dl-browse" aria-label={t.preview}>{[Moon,Sunrise,Sun,Sunset].map((Icon,i)=>
    <button key={i} aria-pressed={message.period===i} onClick={()=>{select(i===current.period?undefined:i);set(true);sound(i+2)}}>
      <Icon size={20} strokeWidth={1.5}/>{dayNames[i]}{i===current.period&&<small>{t.now}</small>}
    </button>)}</nav>
   <p className="dl-hint">{t.hourHint}</p>
 </section>
}
