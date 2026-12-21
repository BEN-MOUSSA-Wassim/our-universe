import {useState} from 'react'
import {RotateCcw,Lightbulb,Star,Heart} from 'lucide-react'
import type {ModuleProps} from './types'
import {ar} from './copy'
import {gameWords as t} from './chapterText'
import {Clue} from './Clue'
import './starlight.css'

// Compass directions 0 north, 1 east, 2 south and 3 west. The two ports flank row 2.
const paths=[[5,4,3],[5,2,1,4,3],[5,8,7,4,1,0,3]]
const sides=[-3,1,3,-1]
function tile(path:number[],cell:number){
 const index=path.indexOf(cell)
 if(index<0)return {bend:cell%2===0,target:cell%4}
 const from=index===0?1:sides.indexOf(path[index-1]-cell)
 const to=index===path.length-1?3:sides.indexOf(path[index+1]-cell)
 const bend=Math.abs(to-from)!==2
 return {bend,target:bend?(from+1)%4===to?from:to:from%2}
}
function seed(level:number){
 return Array.from({length:9},(_,i)=>{
  const {target,bend}=tile(paths[level],i)
  return (target+1+((i+level)%3))%(bend?4:2)
 })
}
function trace(path:number[],angles:number[]){
 const lit:number[]=[]
 let cell=5,entry=1
 while(!lit.includes(cell)&&cell>=0&&cell<9){
   const a=angles[cell]%4,b=(a+(tile(path,cell).bend?1:2))%4
   if(entry!==a&&entry!==b)break
   lit.push(cell)
   const out=entry===a?b:a
   if(cell===3&&out===3)return {won:true,lit}
   if((out===1&&cell%3===2)||(out===3&&cell%3===0))break
   entry=(out+2)%4
   cell+=sides[out]
 }
 return {won:false,lit}
}
export default function Starlight(props:ModuleProps){
 const {sound,progress,updateProgress}=props
 const [level,setLevel]=useState(0)
 const [turns,turn]=useState(()=>seed(0))
 const [helped,hint]=useState(-1)
 const path=paths[level]
 const {won,lit}=trace(path,turns)
 const final=won&&level===paths.length-1
 const completed=progress.won.includes('starlight')
 function next(n:number){setLevel(n);turn(seed(n));hint(-1);sound(1)}
 function move(i:number,help=false){
   const copy=[...turns]
   copy[i]=help?tile(path,i).target:copy[i]+1
   turn(copy);hint(help?i:-1)
   const result=trace(path,copy)
   if(result.won&&level===2&&!completed)updateProgress({won:[...progress.won,'starlight']})
   sound(result.won?8:result.lit.length+1)
 }
 function suggest(){
  const i=path.find(i=>{const {bend,target}=tile(path,i);return turns[i]%(bend?4:2)!==target})
  if(i!==undefined)move(i,true)
 }
 return <section className="sl">
  <div className="sl-label">{t.round} <bdi>{ar(level+1)} / {ar(paths.length)}</bdi></div>
  <h1>{final?t.win:t.stages[level]}</h1>
  <p aria-live="polite">{final?t.prize:won?t.sent:t.how}</p>
  <div dir="ltr" className={'sl-puzzle'+(won?' sl-won':'')}>
   <div className="sl-star sl-left"><Star fill="currentColor"/></div>
   <div className="sl-board">
    {turns.map((angle,i)=><button key={level+'-'+i} className={'sl-tile'+(lit.includes(i)?' sl-on':'')+(i===helped?' sl-helped':'')}
     aria-label={t.turn+' '+ar(i+1)} disabled={won} onClick={()=>move(i)}>
      <svg aria-hidden viewBox="0 0 100 100" style={{transform:'rotate('+angle*90+'deg)'}}>
       <path d={tile(path,i).bend?'M50 0Q50 50 100 50':'M50 0V100'}/>
       <circle cx="50" cy="10" r="3"/><circle cx={tile(path,i).bend?90:50} cy={tile(path,i).bend?50:90} r="3"/>
      </svg>
     </button>)}
   </div>
   <div className="sl-star sl-right"><Star fill="currentColor"/></div>
   {final&&<Heart className="sl-heart" fill="currentColor"/>}
  </div>
  <div className="sl-action">
  {won?<button className="chapter-link sl-next" onClick={()=>next(final?0:level+1)}>{final?t.restart:t.next}</button>:<>
   <button className="soft gold sl-hint" onClick={suggest}><Lightbulb/>{t.hint}</button>
   <button className="soft sl-reset" onClick={()=>next(level)}><RotateCcw/>{t.reset}</button>
  </>}
  </div>
  {helped>=0&&!won&&<small role="status">{t.hinted}</small>}
  {(completed||final)&&<Clue {...props} place="stars"/>}
 </section>
}
