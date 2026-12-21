// Uses an ephemeral context, read-only requests and the production server on loopback.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const origin='http://127.0.0.1:4173'
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
 ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})

async function check(touch){
 const ctx=await browser.newContext({
   viewport:touch?{width:390,height:844}:{width:1366,height:768},locale:'ar',serviceWorkers:'block',
   isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'
 })
 const errors=[]
 await ctx.route('**/*',route=>{
  const req=route.request()
  if(new URL(req.url()).origin!==origin||req.method()!=='GET'){errors.push('unexpected request');return route.abort()}
  return route.continue()
 })
 const p=await ctx.newPage()
 p.setDefaultTimeout(19000)
 p.on('pageerror',e=>errors.push(e.name))
 p.on('console',e=>{if(e.type()==='error')errors.push('console error')})
 p.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status())})
 const q=s=>p.locator(s)
 const press=(s,i=0)=>touch?q(s).nth(i).tap():q(s).nth(i).click()
 const wait=s=>q(s).first().waitFor()
 const fits=async()=>{
  const ok=await p.evaluate(()=>['html','main','.bar','.yg-room'].every(selector=>{
   const el=document.querySelector(selector)
   return !el||el.scrollWidth<=el.clientWidth+3
  }))
  assert.ok(ok,'Horizontal overflow at '+(touch?'390':'1366'))
 }
 const playing=async file=>p.waitForFunction(f=>{
  const a=document.querySelector('.yg-room audio')
  return !a.paused&&a.readyState>=2&&a.currentTime>0&&a.currentSrc.endsWith(f)&&Number.isFinite(a.duration)&&a.duration>12
 },file)
 const paused=async()=>p.waitForFunction(()=>document.querySelector('.yg-room audio').paused)
 const goTab=n=>press('.yg-tabs button',n)
 try{
  await p.goto(origin)
  await wait('.gift-link')
  assert.match(await q('.gift-link').innerText(),/ياسمين/)
  await press('.bar-side button[aria-pressed]')
  await press('.gift-link')
  await wait('.yg-words')
  assert.equal(p.url(),origin+'/#yesmine')
  assert.equal(await q('.yg-list button').count(),3)
  assert.deepEqual(await q('.yg-list button bdi').allTextContents(),['01','02','03'])
  assert.equal(await q('.yg-room bdi').filter({hasText:/^0:00$/}).count(),1)
  await fits()
  await paused()
  await press('.yg-play')
  await playing('mix-1.mp3')
  await press('.bar-side>button[aria-pressed]')
  await p.waitForFunction(()=>document.querySelector('.yg-room audio').muted)
  await press('.bar-side>button[aria-pressed]')
  await press('.yg-words button',2)
  await wait('.yg-words button:nth-child(3).yg-lit')
  assert.ok(await q('.yg-room audio').evaluate(a=>a.currentTime>6&&a.currentTime<10))
  await press('.yg-controls button',3)
  assert.ok(await q('.yg-room audio').evaluate(a=>a.loop))
  await press('.yg-controls button',3)
  await press('.yg-play')
  await paused()
  await q('.yg-scrub input').press('Home')
  await p.waitForFunction(()=>document.querySelector('.yg-room audio').currentTime<.01)
  await press('.yg-cover')
  await wait('.viewer img')
  await press('.viewer header .round')
  await press('.yg-play')
  for(const i of [0,1,2]){
   if(i)await press('.yg-list button',i)
   for(const [j,version] of ['mix','voice','music'].entries()){
     await press('.yg-modes button',j)
     const file=version+'-'+(i+1)+'.mp3'
     await playing(file)
     assert.equal(await q('.yg-controls a').getAttribute('href'),'/dedications/'+file)
     assert.equal(await q('.yg-words button').count(),j===2?0:6)
     await fits()
   }
  }
  console.log('OK',touch?'mobile':'desktop','9 audio tracks, seeking, highlighting, mute, repeat, viewer')
  await press('.yg-controls button',2)
  await playing('music-1.mp3')
  await press('.yg-controls button',0)
  await playing('music-3.mp3')
  await press('.yg-modes button',0)
  await press('.yg-list button',0)
  await playing('mix-1.mp3')
  const finish=()=>q('.yg-room audio').evaluate(a=>{a.currentTime=a.duration-.2})
  await finish()
  await playing('mix-2.mp3')
  await goTab(1)
  await wait('.yg-mini')
  await press('.yg-mini .yg-play')
  await paused()
  await fits()
  assert.equal(await q('.jm-bud').count(),5)
  const words=new Set()
  for(const i of [1,0,4,2,3]){
   await press('.jm-bud',i)
   words.add(await q('.jm-verse').innerText())
  }
  assert.equal(words.size,5)
  await wait('.jm-finale')
  await fits()
  await p.reload()
  await goTab(1)
  await wait('.jm-finale')
  await press('.jm-replay')
  assert.equal(await q('.jm-bud[aria-pressed=true]').count(),0)
  await goTab(0)
  await press('.yg-list button',2)
  await playing('mix-3.mp3')
  await finish()
  await press('.yg-next')
  await wait('.jm-stage')
  await goTab(2)
  assert.equal(await q('.ow-choice').count(),4)
  const whispers=new Set()
  for(let i=0;i<4;i++){
   await press('.ow-choice',i)
   await wait('.ow-letter')
   await fits()
   assert.equal(await q('.ow-postscript').isVisible(),false)
   await press('.ow-seal')
   await wait('.ow-postscript')
   whispers.add(await q('.ow-postscript').innerText())
   if(i===0){
    await press('.ow-photo')
    await wait('.viewer img')
    await press('.viewer header .round')
   }
   await press('.ow-seal')
   await press('.ow-back')
  }
  assert.equal(whispers.size,4)
  await press('.bar .back')
  await wait('.world-grid')
  assert.equal(await q('[data-world]').count(),8)
  assert.equal(await q('.bar-side button[aria-pressed]').getAttribute('aria-pressed'),'false')
  await press('.world-heading .gift-link')
  await wait('.yg-room')
  await fits()
  await paused()
  assert.deepEqual(errors,[])
  console.log('OK playlist, mini-player, five flowers, persistence, four letters, hidden notes, home, network')
 }finally{await ctx.close()}
}

async function textOnly(){
 const p=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 await p.route('**/api/catalog',r=>r.fulfill({json:[]}))
 await p.route('**/api/config',r=>r.fulfill({json:{dedication:{voice:'',text:'رسالة تجريبية'}}}))
 await p.goto(origin+'/#yesmine')
 await p.locator('.yg-list button').nth(3).tap()
 await p.locator('.yg-words p').waitFor()
 assert.equal(await p.locator('.yg-play').count(),0)
 await p.locator('.yg-list button').first().tap()
 await p.waitForFunction(()=>document.querySelector('.yg-room audio').currentTime>0)
 await p.locator('.yg-tabs button').nth(2).tap()
 await p.locator('.ow-choice').first().tap()
 await p.locator('.ow-no-photo').waitFor()
 assert.ok(await p.locator('main').evaluate(e=>e.scrollWidth<=e.clientWidth+3))
 await p.close()
 console.log('OK text-only dedication and no-photo letter at 320 px')
}
try{
 await check(false)
 await check(true)
 await textOnly()
}finally{await browser.close()}
