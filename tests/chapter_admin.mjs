import assert from 'node:assert/strict'

// Invoked by admin.mjs only on its temporary server.
export async function testChapterAdmin(page,tab,save){
 const port=Number(process.argv[2])
 assert.ok(port>1024&&port!==4173&&port!==5173,'Use tests/admin_server.py')
 const origin='http://127.0.0.1:'+port
 assert.equal(new URL(page.url()).origin,origin)
 await tab(8)
 const reward='هدية تجريبية للمهمّة'
 await page.locator('.ad-prize textarea').fill(reward)
 const voices=page.locator('.ad-voice')
 assert.equal(await voices.count(),6)
 const first=voices.first()
 await first.locator('summary').click()
 // One second of silent mono 8-bit 8 kHz audio.
 const header=Buffer.from('52494646641f000057415645666d74201000000001000100401f0000401f00000100080064617461401f0000','hex')
 const wav=Buffer.concat([header,Buffer.alloc(8000,128)])
 await first.locator('.ad-audio input').setInputFiles({name:'chapter.wav',mimeType:'audio/wav',buffer:wav})
 await first.locator('.ad-audio audio').waitFor()
 const upload=await first.locator('.ad-audio audio').getAttribute('src')
 assert.match(upload,/^\/media\/audio\/[a-f0-9]{64}\.wav$/)
 // A distinctive 1540 Hz tone in a separate reply lets the test verify the rendered audio.
 const duet=voices.nth(1)
 await duet.locator('summary').click()
 const note=Buffer.from(wav)
 for(let i=0;i<8000;i++)note[i+44]=128+Math.round(84*Math.sin(i*2*Math.PI*1540/8000))
 await duet.locator('.ad-audio input').setInputFiles({name:'reply.wav',mimeType:'audio/wav',buffer:note})
 await duet.locator('audio').waitFor()
 const saved=page.waitForResponse(r=>r.url()===origin+'/api/config'&&r.request().method()==='PUT')
 await save()
 assert.ok((await saved).ok())
 const {chapter}=await (await page.context().request.get(origin+'/api/config')).json()
 assert.equal(chapter.reward,reward)
 assert.equal(chapter.voices.noon,upload)
 assert.notEqual(chapter.voices.duet,upload)
 assert.deepEqual(await (await page.context().request.get(origin+upload)).body(),wav)
 console.log('OK chapter mission prize, saved personal voice and local playback file')
}

export async function testTwoVoices(page){
 const port=Number(process.argv[2])
 assert.ok(port>1024&&port!==4173&&port!==5173)
 const q=s=>page.locator(s)
 await page.goto('http://127.0.0.1:'+port+'/#chapter/duet')
 await q('.wv-begin').click()
 await q('.wv-stage audio').evaluate(el=>{el.currentTime=10.8})
 await q('.wv-voice').click()
 await q('.wv-record').click()
 await q('.wv-stop').waitFor()
 await page.waitForTimeout(1100)
 await q('.wv-stop').click()
 await q('.wv-combine').click()
 await q('.wv-mix').waitFor()
 const strength=await q('.wv-mix').evaluate(async el=>{
  const pcm=new Int16Array(await (await fetch(el.src)).arrayBuffer(),44)
  const strength=[]
  for(let start=10*24000;start<16*24000;start+=6000){
   let x=0,y=0
   for(let i=0;i<6000;i++){
    const theta=i*2*Math.PI*1540/24000
    x+=pcm[i+start]*Math.sin(theta);y+=pcm[i+start]*Math.cos(theta)
   }
   strength.push(Math.hypot(x,y)/6000)
  }
  return Math.max(...strength)
 })
 assert.ok(strength>800,'the private reply is audible in the two-input mix')
 console.log('OK synthetic microphone paired with uploaded voice track, rendered WAV contains expected signal')
}
