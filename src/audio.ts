// Original winter waltz in G major. One row is a 3/4 bar in MIDI pitches:
// bass, three inner voices, then [beat offset, melody note] pairs.
type Bar = [number, number, number, number, ...[number, number][]]
const score:Bar[]=[
 [43,55,59,62, [0,71],[1.5,69],[2,67]],
 [42,57,62,66, [0,74],[2,69]],
 [40,55,59,62, [0,71],[1,67],[2,64]],
 [47,54,57,62, [0,66],[1.5,69]],
 [48,55,59,64, [0,67],[1.5,71],[2,72]],
 [47,55,59,62, [0,74],[1,71],[2.5,67]],
 [45,55,60,64, [0,69],[1.5,67],[2,64]],
 [38,54,57,60, [0,66],[2,62]],

 [48,55,60,64, [0,76],[1.5,74],[2,72]],
 [47,55,59,62, [0,71],[1,67],[2,69]],
 [45,55,60,64, [0,72],[1.5,71],[2,69]],
 [50,54,57,60, [0,66],[2,69],[2.5,74]],
 [40,55,59,62, [0,79],[1.5,76],[2,71]],
 [44,56,59,62, [0,74],[1,71],[2,68]],
 [45,55,60,64, [0,69],[1.5,72],[2,76]],
 [38,54,57,60, [0,74],[2,69]],

 [43,55,59,62, [0,71],[1.5,69],[2,67]],
 [42,57,62,66, [0,74],[1.5,69],[2,66]],
 [40,55,59,62, [0,67],[1,71],[2,76]],
 [47,54,57,62, [0,74],[2,71]],
 [48,55,59,64, [0,72],[1.5,71],[2,67]],
 [38,54,57,60, [0,69],[1.5,67],[2,66]],
 [43,55,59,64, [0,67]],
 [50,57,60,66, [2,62],[2.5,69]]
]
const beat=60/84
const cues=[[62,67],[67,74],[64,71],[69,76],[71,67],[62,71],[64,67,74],[67,71,76],[62,69,79]]
const pitch=(midi:number)=>440*2**((midi-69)/12)
let level=.45, effects=true
let engine:ReturnType<typeof createEngine>|undefined
let audio:HTMLAudioElement|undefined, timer:number|undefined

function createEngine(){
 const ctx=new AudioContext()
 const bus=ctx.createGain()
 bus.gain.value=level
 bus.connect(ctx.destination)
 const wave=(...partials:number[])=>ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials))
 const felt=wave(0,1,.36,.17,.055,.027)
 const strings=wave(0,1,.28,.22,.08,.06,.025,.01)

 // Each phrase has its own fader so stopping the waltz never cuts off a navigation chime.
 function phrase(){
  const output=ctx.createGain()
  output.connect(bus)
  const active=new Set<OscillatorNode>()
  function tone(hz:number,time:number,length:number,peak:number,attack:number,wave?:PeriodicWave){
   const osc=ctx.createOscillator(), gain=ctx.createGain()
   if(wave)osc.setPeriodicWave(wave)
   osc.frequency.value=hz
   gain.gain.setValueAtTime(0,time)
   gain.gain.linearRampToValueAtTime(peak,time+attack)
   if(wave===strings)gain.gain.linearRampToValueAtTime(peak*.8,time+length*.68)
   gain.gain.exponentialRampToValueAtTime(.00002,time+length)
   osc.connect(gain).connect(output)
   active.add(osc)
   osc.onended=()=>{active.delete(osc);osc.disconnect();gain.disconnect()}
   osc.start(time)
   osc.stop(time+length+.01)
  }
  function bell(hz:number,time:number,peak:number){
   tone(hz,time,2.75,peak,.012)
   // The bright, slightly inharmonic strike dies away before the bell body.
   tone(hz*2.006,time,.85,peak*.24,.007)
   tone(hz*4.11,time,.34,peak*.09,.005)
  }
  function release(){
   const now=ctx.currentTime
   output.gain.setTargetAtTime(0,now,.012)
   for(const osc of active)osc.stop(now+.08)
  }
  return {tone,bell,release}
 }
 function bar(index:number,time:number,part:ReturnType<typeof phrase>){
  const [bass,low,mid,top,...melody]=score[index%score.length]
  const reprise=Math.floor(index/score.length)%2===1
  const last=index%score.length===score.length-1
  const {tone,bell}=part
  tone(pitch(bass),time,3.5,.145,.046,felt)
  if(!last){
   // A gently rolled left hand on beats two and three, over a bowed chord.
   for(const [i,n] of [low,mid,top].entries()){
    tone(pitch(n),time+beat+i*.023,1.7,.048,.026,felt)
    tone(pitch(n),time+2*beat+i*.017,1.45,.032,.026,felt)
    tone(pitch(n)*(i===1?1.002:.998),time,3.1,.018,.62,strings)
   }
  }
  for(const [offset,n] of melody){
   const t=time+offset*beat, hz=pitch(n)
   const accent=offset===0?1:.76
   tone(hz,t,2.6,accent*(reprise?.09:.065),.025,felt)
   if(!reprise||offset===0)bell(hz,t+.009,accent*(reprise?.033:.062))
   if(offset===0&&index%2===0)bell(hz*2,t+.034,.019)
   tone(hz,t+beat*.75,1.65,.012,.06)
  }
 }
 return {ctx,bus,phrase,bar}
}
type Phrase=ReturnType<ReturnType<typeof createEngine>['phrase']>
let tune:Phrase|undefined, chime:Phrase|undefined
function init(){
 engine??=createEngine()
 if(engine.ctx.state==='suspended')void engine.ctx.resume()
 return engine
}

export function sound(n=0){
 if(!effects||!level||!window.AudioContext)return
 const {ctx,phrase}=init()
 chime?.release()
 const part=chime=phrase()
 const notes=cues[Math.abs(Math.floor(n))%cues.length]
 const t=ctx.currentTime
 notes.forEach((midi,i)=>part.bell(pitch(midi),t+i*.115,.085/(1+i*.47)))
}
export function volume(v:number,fx:boolean){
 level=v;effects=fx
 if(!fx||!v){chime?.release();chime=undefined}
 if(engine)engine.bus.gain.setTargetAtTime(v,engine.ctx.currentTime,.03)
 if(audio)audio.volume=v
}
export function stop(){
 window.clearInterval(timer)
 if(audio){audio.pause();audio=undefined}
 tune?.release();tune=undefined
}
export async function start(file:string){
 stop()
 if(file){
  const player=audio=new Audio(file)
  player.loop=true;player.volume=level
  try{await player.play()}catch(error){
   if(audio===player){audio=undefined;throw error}
  }
  return
 }
 const {ctx,phrase,bar}=init()
 const part=tune=phrase()
 let index=0,next=ctx.currentTime+.025
 // Schedule on the audio clock. A throttled tab resumes without a burst of missed bars.
 function schedule(){
  if(part!==tune)return
  const now=ctx.currentTime
  if(next<now)next=now+.025
  if(next<now+1.2){
   bar(index++,next,part)
   next+=beat*3
  }
 }
 schedule()
 timer=window.setInterval(schedule,400)
}
