// Load the actual TypeScript generator without starting a server.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'
const result=await build({entryPoints:['src/dayText.ts'],format:'cjs',platform:'node',bundle:true,write:false,external:['react']})
const mod={exports:{}}
new Function('module','require',result.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {dayMessage}=mod.exports
const afternoon=dayMessage(new Date(2027,11,31,15,7))
assert.match(afternoon.time,/03:07/)
assert.match(afternoon.date,/31 ديسمبر/)
for(const [hour,minute,period] of [[0,0,0],[4,59,0],[5,0,1],[11,59,1],[12,0,2],[17,59,2],[18,0,3],[23,59,3]]){
 const d=new Date(2026,10,29,hour,minute)
 assert.equal(dayMessage(d).period,period)
}
for(const time of [1,9,15,20]){
 const letters=new Set()
 for(let i=0;i<365;i++){
   const date=new Date(2026,11,17+i,time)
   const {lines}=dayMessage(date)
   assert.equal(lines.length,3)
   assert.ok(lines.every(x=>typeof x==='string'&&x.length>0))
   letters.add(lines.join(' '))
 }
 assert.equal(letters.size,365)
}
console.log('OK local day thresholds and 365 different combinations per time of day')
