import {useEffect,useState} from 'react'
import type {Photo, Config} from './types'
import {voiceKeys} from './types'
import {defaults} from './copy'
import {newVerses} from './newsText'

export function useLocal<T>(key:string,initial:T){
 const [value,set]=useState<T>(()=>{
   try{const saved=localStorage.getItem('our.'+key); return saved ? {...initial,...JSON.parse(saved)}:initial}catch{return initial}
 })
 useEffect(()=>{try{localStorage.setItem('our.'+key,JSON.stringify(value))}catch{ /* e.g. ephemeral browser session */ }},[value,key])
 return [value,set] as const
}
export async function api<T>(path:string,body?:Blob|Config):Promise<T>{
 const options=body instanceof Blob?{method:'POST',body}:body?{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}
 const r=await fetch('/api/'+path,{...options,cache:'no-store'})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}
const audio=(s:string)=> !s||/^\/media\/audio\/[0-9a-f]{64}\.(mp3|wav|ogg|webm|flac|m4a|aac)$/.test(s)
export function readConfig(raw:Partial<Config>):Config{
 if(!raw||Array.isArray(raw)||typeof raw!=='object') throw Error()
 const c={...structuredClone(defaults),...raw}
 const strings=(items:unknown[])=>items.every(x=>typeof x==='string')
 const date=(s?:string)=>s===undefined||s===''||typeof s==='string'&&/^\d{4}-\d\d-\d\d/.test(s)&&!Number.isNaN(Date.parse(s))
 if(!Array.isArray(c.names)||c.names.length!==2||!strings([...c.names,c.intro,c.final,c.ending,c.music,c.puzzleId])||!audio(c.music)||
    !c.dedication||!strings([c.dedication.text,c.dedication.voice])||!audio(c.dedication.voice)||
    !c.chapter||!strings([c.chapter.reward,c.chapter.photoId])||!c.chapter.reward.trim()||
    (c.chapter.photoId!==''&&!/^[0-9a-f]{64}$/.test(c.chapter.photoId))||
    !c.chapter.voices||!voiceKeys.every(k=>typeof c.chapter.voices[k]==='string'&&audio(c.chapter.voices[k]))||
    !Object.keys(defaults.labels).every(k=>typeof c.labels[k as keyof typeof c.labels]==='string')||
    ![c.episodes,c.chapters,c.poems].every(y=>Array.isArray(y)&&y.length&&strings(y))||c.episodes.length!==6||c.chapters.length!==6||
    !c.quiz.length||!c.quiz.every(q=>strings([q.question])&&Array.isArray(q.answers)&&strings(q.answers)&&q.answers.length>1&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.answers.length)||
    !c.secrets.length||!c.secrets.every(s=>strings([s.title,s.text])&&date(s.date))||
    !c.places.every(p=>strings([p.name,p.id,p.description])&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180&&Array.isArray(p.photoIds)&&date(p.date))||
    !c.events.every(e=>strings([e.title,e.date])&&e.date&&date(e.date))||!c.letters.every(l=>strings([l.title,l.id,l.text,l.date])&&l.date&&date(l.date))||
    !c.dreams.every(d=>strings([d.title,d.id])&&['dream','project','trip'].includes(d.kind))||
    !c.edits||Array.isArray(c.edits)||typeof c.edits!=='object'||!Object.entries(c.edits).every(([id,e])=>
      /^[a-f0-9]{64}$/.test(id)&&e&&typeof e==='object'&&Object.keys(e).every(k=>['caption','voice','date','order','hidden'].includes(k))&&
      (e.hidden===undefined||typeof e.hidden==='boolean')&&(e.order===undefined||Number.isFinite(e.order))&&
      strings([e.caption??'',e.voice??''])&&audio(e.voice||'')&&date(e.date))) throw Error()
 return c
}
export function arrange(photos:Photo[],config:Config){
 let original=0, recent=0
 return photos.map(p=>({...p,...config.edits[p.id]})).filter(p=>!p.hidden)
   .sort((a,b)=>(a.order??Infinity)-(b.order??Infinity)||(a.date||'z').localeCompare(b.date||'z'))
   .map(p=>{
     const verse=p.news?newVerses[recent++%newVerses.length]:config.poems[original++%config.poems.length]
     return {...p,caption:p.caption||verse}
   })
}
