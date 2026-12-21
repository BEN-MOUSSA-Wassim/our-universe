// Run against the local production build. Only read requests are permitted.
// Keep captions, identifiers, screenshots and recordings out of test output.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const origin='http://127.0.0.1:4173'
const browser=await chromium.launch({
  headless:true,
  args:['--disable-background-networking','--disable-gpu','--enable-unsafe-swiftshader'],
  ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
})
let phase='launch'

async function session(mobile){
  const device=mobile?'390×844 touch':'1440×900 desktop'
  phase=device+' #news'
  const context=await browser.newContext({
    locale:'ar',serviceWorkers:'block',
    ...(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'}
      :{viewport:{width:1440,height:900}})
  })
  const issues=[]
  await context.route('**/*',route=>{
    const req=route.request()
    if(new URL(req.url()).origin!==origin||req.method()!=='GET'){
      issues.push('external or non-GET request')
      return route.abort()
    }
    return route.continue()
  })
  const page=await context.newPage()
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>issues.push(e.name))
  page.on('console',e=>{if(e.type()==='error')issues.push('console error')})
  page.on('response',r=>{if(r.status()>=400)issues.push('HTTP '+r.status())})
  const at=selector=>page.locator(selector)
  const act=(selector,index=0)=>mobile?at(selector).nth(index).tap():at(selector).nth(index).click()
  const tabs='.news-tabs button',cards='.news-gallery button',clips='.news-clip'
  const fits=async()=>{
    const overflow=await page.evaluate(()=>[...document.querySelectorAll(
      'html,.bar,main,.news-album,.news-tabs,.news-gallery,.news-films,dialog[open],dialog[open] header'
    )].filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>el.tagName+'.'+el.className))
    assert.deepEqual(overflow,[],'Horizontal overflow')
  }
  const progress=()=>page.evaluate(()=>localStorage.getItem('our.progress'))
  try{
    const [catalog,config,videos]=await Promise.all([
      ...['catalog','config','videos'].map(name=>page.waitForResponse(origin+'/api/'+name).then(r=>r.json())),
      page.goto(origin+'/#news')
    ])
    const recent=catalog.filter(p=>p.news&&!config.edits?.[p.id]?.hidden)
    assert.ok(recent.length>1&&videos.length>0,'This test requires a mixed news album')
    await at('.news-tabs').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await at('html').getAttribute('lang'),'ar')
    assert.equal(await at('html').getAttribute('dir'),'rtl')
    assert.equal(await at('.news-album').evaluate(el=>getComputedStyle(el).direction),'rtl')
    const before=await progress()
    const filter=async index=>{
      if(index!==0||await at(tabs).first().getAttribute('aria-pressed')!=='true')await act(tabs,index)
      assert.deepEqual(await at(tabs).evaluateAll(list=>list.map(b=>b.getAttribute('aria-pressed')==='true')),
        [0,1,2].map(i=>i===index))
      assert.equal(await at(cards).count(),index===1?0:recent.length)
      assert.equal(await at(clips).count(),index===2?0:videos.length)
      await fits()
    }
    await filter(0)
    assert.deepEqual(await at('.news-tabs small').allTextContents(),[String(videos.length),String(recent.length)])
    phase=device+' home link'
    await act('.bar .back')
    await at('.bar.home .news-link').waitFor()
    await fits()
    await act('.bar.home .news-link')
    await at('.news-tabs').waitFor()
    assert.equal(new URL(page.url()).hash,'#news')
    await filter(2)

    // Follow the gallery's edited order. The viewer must wrap within this exact set.
    const thumbs=await at(cards+' img').evaluateAll(list=>list.map(img=>img.getAttribute('src')))
    const byThumb=new Map(recent.map(p=>[p.thumb,p]))
    assert.equal(new Set(thumbs).size,recent.length)
    assert.ok(thumbs.every(src=>byThumb.has(src)),'Gallery contains non-news media')
    const photo=async i=>{
      phase=device+' photo '+(i+1)
      await page.waitForFunction(src=>{
        const img=document.querySelector('dialog.viewer[open] .view-image img')
        return img?.getAttribute('src')===src&&img.complete&&img.naturalWidth>0
      },byThumb.get(thumbs[i]).src)
      assert.equal(await at('.viewer header bdi').textContent(),(i+1)+' / '+recent.length)
    }
    await act(cards)
    await photo(0)
    await fits()
    const move=next=>mobile?act('.viewer .view-image button',next?1:0)
      :page.keyboard.press(next?'ArrowLeft':'ArrowRight')
    for(let i=1;i<=recent.length;i++){
      await move(true)
      await photo(i%recent.length)
    }
    await move(false)
    await photo(recent.length-1)
    if(mobile)await act('.viewer header button')
    else await page.keyboard.press('Escape')
    await at('.viewer').waitFor({state:'detached'})
    await filter(1)

    const orientations=new Set()
    const player='.news-theater[open] video'
    const playing=async i=>{
      await page.waitForFunction(src=>{
        const v=document.querySelector('.news-theater[open] video')
        return v?.getAttribute('src')===src&&!v.error&&v.readyState>=2&&!v.paused&&v.currentTime>0
      },videos[i].src)
      assert.equal(await at('.news-theater [role="alert"]').count(),0)
    }
    for(const [i,clip] of videos.entries()){
      phase=device+' clip '+(i+1)
      await act(clips,i)
      await playing(i)
      await fits()
      const details=await at(player).evaluate(v=>({
        width:v.videoWidth,height:v.videoHeight,duration:v.duration,
        controls:v.controls,inline:v.playsInline,poster:v.getAttribute('poster')
      }))
      assert.ok(details.controls&&details.inline&&details.poster===clip.poster)
      assert.ok(Math.abs(details.duration-clip.duration)<1)
      assert.ok(details.width>0&&details.height>0)
      orientations.add(Math.sign(details.width-details.height))
      phase=device+' seek '+(i+1)
      const target=await at(player).evaluate(v=>{
        v.pause()
        v.currentTime=v.duration/2
        return v.duration/2
      })
      await page.waitForFunction(t=>{
        const v=document.querySelector('.news-theater video')
        return !v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-t)<0.1
      },target)
      await at(player).evaluate(v=>v.play())
      await page.waitForFunction(t=>document.querySelector('.news-theater video').currentTime>t,target)
      if(i===0&&videos.length>1){
        await act('.news-theater header div button',1)
        await playing(1)
        await act('.news-theater header div button',0)
        await playing(0)
      }
      if(mobile)await act('.news-theater header > button')
      else await page.keyboard.press('Escape')
      await at('.news-theater').waitFor({state:'detached'})
      assert.equal(await at('.news-album video').count(),0)
    }
    assert.ok(orientations.has(1)&&orientations.has(-1),'Expected landscape and portrait clips')
    await filter(0)
    await act('.bar .back')
    await at('.bar.home .news-link').waitFor()
    assert.ok((await progress())===before,'Album changed saved progress')
    phase=device+' film and cinema'
    await act('[data-world="cinema"]')
    await at('.flx-news').waitFor()
    assert.equal(await at('.flx-list button').count(),6)
    await act('.flx-news .reel-watch')
    const running=()=>page.waitForFunction(()=>{
      const media=document.querySelector('.reel-stage :is(audio,video)')
      return media&&!media.paused&&media.currentTime>0
    })
    await running()
    await act('.reel-toggle')
    assert.ok(await at('.reel audio').evaluate(el=>el.paused))
    await act('.reel-nav button',2)
    await page.waitForFunction(src=>document.querySelector('.reel-image')?.getAttribute('src')===src,byThumb.get(thumbs[1]).src)
    await act('.reel-nav button',0)
    await act('.reel header [aria-pressed]')
    assert.equal(await at('.reel audio').evaluate(el=>el.muted),true)
    await fits()
    await act('.reel header > button')
    await act('.flx-news .soft')
    await at('.news-tabs').waitFor()
    await act('.news-album .reel-watch')
    await running()
    // Exercise the actual media clocks, while keeping the full run practical in CI.
    await page.evaluate(()=>{
      window.played={images:new Set(),videos:new Set(),tracks:new Set()}
      const observe=()=>{
        const el=document.querySelector('.reel-stage :is(audio,video)')
        if(el){
          if(el.playbackRate!==6)el.playbackRate=6
          window.played[el.tagName==='VIDEO'?'videos':'tracks'].add(el.getAttribute('src'))
        }
        const img=document.querySelector('.reel-image')
        if(img)window.played.images.add(img.getAttribute('src'))
      }
      observe()
      const observer=new MutationObserver(observe)
      observer.observe(document.querySelector('.reel'),{childList:true,subtree:true})
      window.stopWatch=()=>observer.disconnect()
    })
    phase=device+' automatic transitions and ending'
    await at('.reel-end').waitFor({timeout:125000})
    const complete=await page.evaluate(({photos,videos})=>{
      window.stopWatch()
      return window.played.images.size===photos.length&&photos.every(src=>window.played.images.has(src))
        &&window.played.videos.size===videos.length&&videos.every(src=>window.played.videos.has(src))
        &&window.played.tracks.size===3
    },{photos:recent.map(p=>p.src),videos:videos.map(v=>v.src)})
    assert.ok(complete,'Missing image, music or clip in film')
    await fits()
    await act('.reel-end .soft')
    await running()
    await act('.reel-nav button',2)
    await at('.reel-seek input').focus()
    await page.keyboard.press('End')
    await act('.reel-end .reel-watch')
    await at('.nx-chapter').waitFor()
    assert.equal(await at('.reel').count(),0)
    assert.deepEqual(issues,[])
    console.log('OK',device,'RTL, filters,',recent.length,'photos,',videos.length,
      'clips, portrait and landscape, play/seek/close, complete film, no writes or external requests')
  }finally{
    if(issues.length)console.error(issues)
    await context.close()
  }
}

try{
  if(!process.argv.includes('--mobile-only'))await session(false)
  if(!process.argv.includes('--desktop-only'))await session(true)
}catch(error){
  console.error('Failure during',phase,error.name,error.message.split('\n')[0])
  process.exitCode=1
}finally{
  await browser.close()
}
