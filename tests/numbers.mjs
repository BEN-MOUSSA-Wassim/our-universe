import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {build} from 'esbuild'

const {outputFiles}=await build({entryPoints:['src/numbers.ts'],format:'esm',platform:'node',bundle:true,write:false})
const n=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
assert.equal(n.clock(9.75),'0:09')
assert.equal(n.clock(60),'1:00')
assert.equal(n.clock(754),'12:34')
assert.equal(n.twoDigits(7),'07')
assert.equal(n.formatNumber(2027),'2027')
assert.equal(n.formatDate(new Date(2027,11,31)),'31 ديسمبر 2027')
assert.equal(Array.from({length:10},(_,i)=>n.formatNumber(i)).join(''),'0123456789')

const uiFiles=(await readdir('src')).filter(f=>/\.(tsx?|css)$/.test(f)).map(f=>'src/'+f)
for(const file of [...uiFiles,'index.html','public/manifest.webmanifest']){
  assert.doesNotMatch(await readFile(file,'utf8'),/[\u0660-\u0669\u06f0-\u06f9]/u,file)
}
console.log('OK 0123456789, Arabic calendar, padded clock and UI literals')
