// Render the app's own bouquet as a square album sleeve, using a blank catalogue.
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {mkdir} from 'node:fs/promises'
const origin='http://127.0.0.1:4173'
const dest=fileURLToPath(new URL('../.runtime/',import.meta.url))
await mkdir(dest,{recursive:true})
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
try{
 const page=await browser.newPage({viewport:{width:1080,height:1080},reducedMotion:'reduce',serviceWorkers:'block'})
 await page.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.origin!==origin||url.pathname.startsWith('/media/'))return r.abort()
  if(url.pathname==='/api/catalog')return r.fulfill({json:[]})
  if(url.pathname==='/api/config')return r.fulfill({json:{}})
  return r.continue()
 })
 await page.addInitScript(()=>{
  localStorage.setItem('our.settings',JSON.stringify({effects:false,volume:0,light:true,reduced:true}))
  localStorage.setItem('our.jasmine.blooms','[0,1,2,3,4]')
 })
 await page.goto(origin+'/#yesmine')
 await page.locator('.yg-tabs button').nth(1).click()
 await page.locator('.jm-finale').waitFor()
 await page.addStyleTag({content:`
 .page-gift.shell{background:radial-gradient(ellipse at center,#452444 0%,#171333 48%,#07091e 78%)}
 .shell.page-gift:before{opacity:.54;background-size:190% auto;mask-image:linear-gradient(145deg,black,transparent 58%)}
 .page-gift .bar,.yg-tabs,.jm-words{display:none}
 .page-gift main{min-height:100%;overflow:hidden}
 .yg-room{padding:0;width:100%;display:block}
 .jm-scene{display:block;padding:0;width:100%}
 .jm-stage{position:absolute;width:635px;left:50%;transform:translateX(-50%);top:252px}
 .sleeve{position:absolute;inset:34px;display:flex;align-items:center;flex-direction:column;border:1px solid #edc58a99;border-radius:12px;box-shadow:inset 0 0 38px #fcc5910a;color:var(--gold)}
 .sleeve:before{content:'';position:absolute;inset:8px;border:1px solid #f8c89149;border-radius:10px}
 .sleeve h1{font:104px/1.42 var(--script);color:#ffe0ae;text-shadow:0 0 45px #fdaf8a5c;margin:0}
 .sleeve strong{margin-top:44px;font:31px/1.4 var(--latin);letter-spacing:13px;text-indent:13px}
 .sleeve footer{display:flex;align-items:center;gap:24px;margin-top:auto;margin-bottom:44px;font:49px/1.6 var(--serif);color:#ffe2d8}
 .sleeve footer:before,.sleeve footer:after{content:'';width:110px;height:1px;background:linear-gradient(to left,#e7c08a38,#ebc687)}
 .sleeve footer:after{transform:rotate(180deg)}
 .sleeve i{position:absolute;color:#ffe9bf;filter:drop-shadow(0 0 8px #ffc169)}
 `})
 await page.evaluate(()=>{
  const sleeve=document.createElement('div')
  sleeve.className='sleeve'
  sleeve.innerHTML='<strong dir="ltr">OUR UNIVERSE</strong><h1>إلى ياسمين</h1><footer>ثلاث قصائد لكِ وحدكِ</footer>'
  for(const [x,y,w] of [[12,32,36],[88,32,36],[22,61,19],[77,58,19],[19,80,29],[81,80,29],[50,1,24],[50,99,24]]){
   const star=document.createElement('i')
   star.style.cssText='top:'+y+'%;left:'+x+'%;transform:translate(-50%,-50%);font-size:'+w+'px'
   star.textContent='✦'
   sleeve.append(star)
  }
  document.querySelector('main').append(sleeve)
 })
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:join(dest,'sleeve.jpg'),quality:95})
}finally{await browser.close()}
