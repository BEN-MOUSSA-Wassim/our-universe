// Run inside a fresh, disposable browser context with Chromium's fake media device and fake permission UI.
// These tests create recordings in memory and pages in that temporary context's IndexedDB only.
import assert from 'node:assert/strict'

async function record(page){
 const q=s=>page.locator(s)
 await q('.wv-record').click()
 await q('.wv-stop').waitFor()
 await q('.wv-stop').filter({hasText:/[1-9]/}).waitFor()
 await q('.wv-stop').click()
 await q('.wv-take audio,.wv-take [role=alert]').first().waitFor()
 assert.equal(await q('.wv-take [role=alert]').count(),0,'synthetic microphone produced no data')
 assert.ok((await q('.wv-take audio').getAttribute('src')).startsWith('blob:'))
}
async function listen(page,selector){
 const audio=page.locator(selector)
 await audio.evaluate(el=>el.play())
 await page.waitForFunction(s=>document.querySelector(s)?.currentTime>0,selector)
 await audio.evaluate(el=>el.pause())
}
async function fits(page){
 assert.ok(await page.locator('main').evaluate(node=>node.scrollWidth<=node.clientWidth+3))
}

export async function testDuet(page){
 const q=s=>page.locator(s)
 await q('.wv-begin').click()
 await page.waitForFunction(()=>document.querySelector('.wv-stage audio')?.currentTime>0)
 await q('.wv-stage audio').evaluate(a=>{a.currentTime=10.6})
 await q('.wv-prompt').waitFor()
 await fits(page)
 await q('.wv-word').first().click()
 await q('.wv-mix').waitFor()
 await listen(page,'.wv-mix')
 await q('.wv-change').click()
 await q('.wv-voice').click()
 await record(page)
 await q('.wv-discard').click()
 await record(page)
 await q('.wv-combine').click()
 await q('.wv-mix').waitFor()
 await listen(page,'.wv-mix')
 await fits(page)
 assert.ok(await q('.wv-mix').evaluate(el=>el.duration>16))
 assert.equal(await q('.wv-download').getAttribute('download'),'Our-Universe-duo.wav')
 const data=await q('.wv-download').evaluate(async a=>{
   const body=await (await fetch(a.href)).arrayBuffer()
   return [body.byteLength,String.fromCharCode(...new Uint8Array(body,0,4))]
 })
 assert.ok(data[0]>650000&&data[1]==='RIFF')
 await q('.wv-reset').click()
 await q('.wv-begin').waitFor()
 console.log('OK conversation, question cut, consent controls, local WAV and playback')
}

export async function testBook(page){
 const q=s=>page.locator(s)
 await q('.nx-editor').waitFor()
 assert.equal(await q('.nx-cancel').count(),0,'Use empty browser storage for the participatory-book test')
 await fits(page)
 await q('.nx-editor textarea').fill('رسالة تجريبية')
 await q('.nx-save').click()
 await q('.nx-prose').waitFor()
 await q('.nx-new').click()
 await q('.nx-kinds button').nth(1).click()
 await q('.nx-sky button').nth(2).click()
 assert.equal(await q('.nx-save').isEnabled(),true)
 await q('.nx-save').click()
 await q('.nx-entry .nx-bright').waitFor()
 await q('.nx-new').click()
 await q('.nx-kinds button').nth(2).click()
 await record(page)
 await q('.nx-save').click()
 await q('.nx-replay audio').waitFor()
 await page.reload()
 await q('.nx-replay audio').waitFor()
 await listen(page,'.nx-replay audio')
 await fits(page)
 await q('.nx-erase').click()
 await q('.nx-keep').click()
 await q('.nx-prev').click()
 await q('.nx-entry .nx-bright').waitFor()
 await q('.nx-prev').click()
 assert.equal(await q('.nx-prose').innerText(),'رسالة تجريبية')
 await q('.nx-next').click()
 for(let i=0;i<3;i++){
  await q('.nx-erase').click()
  await q('.nx-remove').click()
  await q('.nx-remove').waitFor({state:'detached'})
 }
 await q('.nx-editor').waitFor()
 console.log('OK shared text, wish and voice pages, local persistence, navigation and deletion')
}
