// Run against the local production build. --preview saves only the illustrated
// intro, wishes and navigation, with default names and no personal media.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'

const preview=process.argv.includes('--preview')
const origin='http://127.0.0.1:4173'
const browser=await chromium.launch({
  headless:true,args:['--disable-background-networking','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
})
const issues=[]
async function check(width,height,light,reduce){
  const size=width+'x'+height
  const context=await browser.newContext({
    viewport:{width,height},serviceWorkers:'block',timezoneId:'Africa/Tunis',locale:'ar',
    reducedMotion:reduce?'reduce':'no-preference',hasTouch:light,isMobile:light
  })
  await context.route('**/*',route=>{
    const request=route.request()
    if(new URL(request.url()).origin!==origin||request.method()!=='GET'){
      issues.push('unexpected network request')
      return route.abort()
    }
    if(request.url()===origin+'/api/config')return route.fulfill({json:{}})
    return route.continue()
  })
  const p=await context.newPage()
  p.setDefaultTimeout(15000)
  p.on('pageerror',err=>issues.push(err.name))
  p.on('response',r=>{if(r.status()>=400)issues.push(r.status())})
  await p.addInitScript(({light,reduced})=>{
    localStorage.setItem('our.settings',JSON.stringify({light,reduced,volume:.25,effects:true}))
  },{light,reduced:reduce})
  const loc=s=>p.locator(s)
  const click=async s=>light?loc(s).tap():loc(s).click()
  const snap=async key=>{
    if(preview)await p.screenshot({path:'.runtime/winter-'+size+'-'+key+'.jpg',quality:90,animations:'disabled'})
  }
  const fits=async s=>{
    const bad=await loc(s).evaluateAll(nodes=>nodes.filter(el=>{
      const {top,left,right,bottom,width,height}=el.getBoundingClientRect()
      if(!width||!height)return false
      return left< -2||top< -2||right>innerWidth+2||bottom>innerHeight+2||
        (el.matches('button')&&!el.contains(document.elementFromPoint(left+width/2,top+height/2)))
    }).map(el=>el.getAttribute('class')))
    assert.deepEqual(bad,[],size+' hidden or clipped: '+bad)
  }
  await p.clock.setFixedTime(new Date('2027-12-31T23:59:58+01:00'))
  await p.goto(origin)
  await loc('.midnight-link').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('.midnight-link')).opacity==='1')
  assert.match(await loc('.date-mark').innerText(),/2027/)
  assert.match(await loc('.arabic-title').innerText(),/ياسمين/)
  const art=await loc('.intro-art').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.ok(art.includes(width>height?'winter-2027.webp':'winter-portrait.webp'))
  await fits('.portal-type>*, .bar button, .portals button')
  await snap('intro')
  await click('.midnight-link')
  await loc('.wish-time').waitFor()
  assert.deepEqual(await loc('.wish-time bdi').allTextContents(),['00','00','00','02'])
  assert.match(await loc('.wish-card h2').innerText(),/2027/)
  await snap('clock')
  await p.clock.setFixedTime(new Date('2028-01-01T00:00:00+01:00'))
  await loc('.wish-time').waitFor({state:'detached'})
  assert.match(await loc('.wish-card h2').innerText(),/2028/)
  const letters=new Set()
  for(let i=0;i<3;i++){
    await loc('.wish-choose button').nth(i).click()
    await loc('.wish-note').waitFor()
    assert.equal(await loc('.winter-wish canvas').count(),light||reduce?0:1)
    letters.add(await loc('.wish-note p').first().innerText())
    await click('.wish-note button')
  }
  assert.equal(letters.size,3)
  await p.keyboard.press('Escape')
  await loc('.winter-wish').waitFor({state:'detached'})
  assert.equal(await loc('.page-intro').count(),1)
  await click('.enter')
  await loc('.world-grid').waitFor()
  if(!light)await loc('.true-space canvas').waitFor()
  assert.equal(await loc('[data-world]').count(),8)
  assert.equal(await loc('.world-status bdi').innerText(),'0 / 8')
  assert.equal(await loc('.world-status bdi').evaluate(el=>getComputedStyle(el).direction),'ltr')
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(550)
  await snap('menu')
  await fits('.bar button, .world-heading button, [data-world], .world-status')
  await loc('.bar-side button').last().click()
  await click('.options .soft:has(.lucide-clock-3)')
  await click('.wish-close')
  assert.equal(await loc('.world-count .lit').count(),0)
  await context.close()
  console.log('OK',size,'clock rollover, three wishes, focus, menu,',light?'light':'WebGL',reduce?'reduced':'motion')
}
try{
  if(preview)await mkdir('.runtime',{recursive:true})
  await check(1440,900,false,false)
  await check(390,844,true,true)
  await check(320,568,true,false)
  await check(844,390,true,true)
  assert.deepEqual(issues,[])
}finally{await browser.close()}
