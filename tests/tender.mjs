import assert from 'node:assert/strict'

// Requires a browser already on the selected #chapter/<scene> route.
export async function testTender(page,scene){
 const q=s=>page.locator(s)
 const fits=async()=>assert.ok(await q('main').evaluate(e=>e.scrollWidth<=e.clientWidth+3),'overflow '+scene)
 const music=()=>page.waitForFunction(()=>document.querySelector('.tn-sound audio[loop]')?.currentTime>0)
 await q('.tn-'+scene).waitFor()
 await fits()
 const audio=q('.tn-sound button').first()
 await audio.click()
 assert.equal(await audio.getAttribute('aria-pressed'),'false')
 if(scene==='pulse'){
   const heart=q('.tn-heart')
   await heart.scrollIntoViewIfNeeded()
   const box=await heart.boundingBox()
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await page.mouse.down()
   await page.waitForFunction(()=>Number(document.querySelector('.tn-beats')?.getAttribute('aria-valuenow'))>0)
   await page.mouse.up()
   await audio.click()
   await q('.tn-auto').press('Enter')
   await q('.tn-revealed').waitFor()
   assert.equal(await q('.tn-beats').getAttribute('aria-valuenow'),'5')
   await fits()
   await q('.tn-reset').click()
   assert.equal(await q('.tn-beats').getAttribute('aria-valuenow'),'0')
 }else if(scene==='rain'){
   await audio.click()
   const fog=q('.tn-fog')
   await fog.scrollIntoViewIfNeeded()
   const box=await fog.boundingBox()
   for(const ratio of [.4,.6,.8]){
     if(await q('.tn-revealed').count())break
     const y=box.y+box.height*ratio
     await page.mouse.move(box.x+box.width*.08,y)
     await page.mouse.down()
     await page.mouse.move(box.x+box.width*.92,y,{steps:9})
     await page.mouse.up()
   }
   await q('.tn-revealed').waitFor()
   await music()
   await fits()
   await q('.tn-reset').click()
   await q('.tn-clear').press('Enter')
   await q('.tn-revealed').waitFor()
 }else if(scene==='hug'){
   await audio.click()
   await q('.tn-time button').first().click()
   await q('.tn-hug-button').click()
   await q('.tn-together').waitFor()
   await music()
   await q('.tn-hug-button').click()
   await q('.tn-after').waitFor()
   await q('.tn-hug-button').press('Enter')
   await q('.tn-timer').waitFor()
   await q('.tn-hug-button').click()
   await fits()
 }else throw Error('Unknown scene')
 console.log('OK tender',scene)
}
