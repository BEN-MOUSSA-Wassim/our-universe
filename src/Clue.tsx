import {useState} from 'react'
import {KeyRound,RotateCcw,Stamp} from 'lucide-react'
import type {ModuleProps} from './types'
import {chapterText as t} from './chapterText'
import './clue.css'

export type Place=keyof typeof t.keys
export function Clue({place,progress,updateProgress,sound,go}:ModuleProps&{place:Place}){
 const [open,setOpen]=useState(false)
 if(!progress.caseOpen||progress.solved)return null
 const found=progress.clues?.includes(place)
 const picture=place==='book'||place==='museum'
 return <div className="case-stamp">
  {found?<button className="soft gold" onClick={()=>go('mission')}><KeyRound/>{t.goBack} · {t.chars[place]}</button>:
   !open?<button className="soft case-flip" onClick={()=>{setOpen(true);sound(2)}}>{picture?<RotateCcw/>:<Stamp/>}{picture?t.turn:t.symbol}</button>:
   <button className="soft case-collect" onClick={()=>{sound(7);updateProgress({clues:[...progress.clues||[],place]})}}><b>{t.chars[place]}</b>{t.keep}</button>}
 </div>
}
