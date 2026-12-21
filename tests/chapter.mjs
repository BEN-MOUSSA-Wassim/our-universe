// Ephemeral Chrome profiles, synthetic microphone and only GETs to the local production build.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {testTender} from './tender.mjs'
import {testBook,testDuet} from './duet.mjs'
import {testHome} from './dreamhome.mjs'
const args=['--disable-background-networking','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const browser=await chromium.launch({headless:true,args,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
const url='http://127.0.0.1:4173'
let phase='opening'
async function check(touch){
 const ctx=await browser.newContext({locale:'ar',serviceWorkers:'block',viewport:touch?{width:390,height:844}:{width:1380,height:820},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
 const errors=[]
 await ctx.route('**/*',route=>{
  const req=route.request()
  if(req.url().startsWith('blob:'))return route.continue()
  if(new URL(req.url()).origin!==url||req.method()!=='GET'){errors.push('non-local GET or write');return route.abort()}
  return route.continue()
 })
 const page=await ctx.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status())})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,135))})
 page.setDefaultTimeout(23000)
 const q=s=>page.locator(s)
 const act=(s,n=0)=>touch?q(s).nth(n).tap():q(s).nth(n).click()
 const wait=s=>q(s).first().waitFor()
 const fits=async()=>assert.ok(await page.evaluate(()=>['html','.bar','main'].every(s=>{const e=document.querySelector(s);return !e||e.scrollWidth<=e.clientWidth+3})),phase+' horizontal overflow')
 const back=async()=>{await act('.bar .back');await wait('.cp-sky')}
 const visit=async id=>{phase=id;await act('[data-scene='+id+']');await wait('.page-'+id+' main')}
 try{
  await page.addInitScript(light=>{if(!localStorage.getItem('our.settings'))localStorage.setItem('our.settings',JSON.stringify({light,reduced:light,effects:false,volume:.25}))},touch)
  await page.goto(url)
  await act('.portals .chapter-link')
  await wait('.cp-sky')
  await fits()
  assert.equal(await q('[data-scene]').count(),11)
  if(!process.argv.includes('--only-core')){
   for(const id of ['pulse','rain','hug']){await visit(id);await testTender(page,id);await back()}
   await visit('house')
   await testHome(page)
   if(!touch)assert.ok(await q('.dh-holder canvas').count(),'desktop house should render in WebGL')
   await back()
   await visit('duet');await testDuet(page);await back()
   await visit('next');await testBook(page);await back()
  }
  await visit('noon')
  for(let n=0;n<5;n++)await act('.jm-bud',n)
  await wait('.jm-star')
  assert.equal(await q('.jm-found').allTextContents().then(list=>list.join('')),'ياسمي')
  if(touch)await act('.jm-star')
  else await q('.jm-star').dragTo(q('.jm-charm>svg'),{targetPosition:{x:39,y:23}})
  await wait('.jm-answer')
  await page.reload()
  await wait('.jm-answer')
  await fits()
  await act('.jm-replay')
  await back()
  console.log('OK five letters, star and persistent secret')
  await visit('gaze')
  await act('.gz-grid button',1)
  await act('.gz-begin')
  await q('.gz-spot').click({position:{x:43,y:62}})
  await q('.gz textarea').fill('الأولى')
  await act('.gz-submit')
  assert.ok(!(await q('.gz').innerText()).includes('الأولى'))
  await act('.gz-ready')
  assert.equal(await q('.gz-pin').count(),1)
  await q('.gz-spot').press('ArrowDown')
  await q('.gz textarea').fill('الثانية')
  await act('.gz-submit')
  await wait('.gz-thread')
  assert.equal(await q('.gz-answer').count(),2)
  await fits()
  await page.reload()
  await act('.gz-history button')
  await wait('.gz-thread')
  page.once('dialog',d=>d.accept())
  await act('.gz-delete')
  await wait('.gz-begin')
  await back()
  console.log('OK private two-player handoff, two markers, album persistence and deletion')
  await visit('mission')
  await act('.case-accept')
  for(const place of ['letter','stars','book','museum']){
   phase='mission '+place
   await act('[data-trace='+place+']')
   if(place==='letter'){
    await act('.dl-envelope')
    const texts=new Set()
    for(let i=0;i<4;i++){await act('.dl-browse button',i);texts.add(await q('.dl-note p').first().innerText())}
    assert.equal(texts.size,4)
   }else if(place==='stars'){
    await act('.sl-tile',5)
    await act('.sl-reset')
    for(let n=0;n<3;n++){
     for(let i=0;i<10;i++){
      if(await q('.sl-next').count())break
      await act('.sl-hint')
     }
     await wait('.sl-next')
     if(n<2)await act('.sl-next')
    }
    await wait('.sl-heart')
   }else if(place==='book')await act('.sb-flat:not([inert]) .sb-polaroid')
   else{
    if(!touch)await act('.mu-grid-switch')
    await act('.mu-grid button')
   }
   await act('.case-flip')
   await act('.case-collect')
   await act('.case-stamp .gold')
   await wait('.case-found')
   await fits()
  }
  phase='final code'
  await page.reload()
  for(const id of ['book','letter','museum','stars'])await act('[data-place='+id+']')
  await act('.case-key')
  await wait('.case-unlock [role=alert]')
  for(const id of ['letter','stars','museum','book'])await act('[data-place='+id+']')
  await act('.case-key')
  await wait('.case-reward')
  await page.reload()
  await wait('.case-reward')
  await fits()
  await back()
  await act('.bar .back')
  await wait('.world-grid')
  assert.equal(await q('[data-world]').count(),8)
  assert.deepEqual(errors,[])
  console.log('OK',touch?'touch':'desktop','day letters, 3 puzzle levels, 4 cross-world clues, solution, saved reward, 8 planets, no HTTP or console errors')
 }catch(e){console.error('Phase:',phase,errors);throw e}finally{await ctx.close()}
}
try{
 if(!process.argv.includes('--desktop-only'))await check(true)
 if(!process.argv.includes('--mobile-only'))await check(false)
}finally{await browser.close()}
