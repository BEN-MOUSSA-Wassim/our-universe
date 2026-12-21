// Render in memory only. Neither microphone samples nor the assembled duet are uploaded.
const rate=24000
const pauseAt=8.58 // gap between the question and the next verse on voice-3
async function bytes(url:string, signal:AbortSignal){
 const response=await fetch(url,{signal,cache:'no-store'})
 if(!response.ok||Number(response.headers.get('content-length'))>6000000)throw Error()
 return response.arrayBuffer()
}
function wave(samples:Float32Array){
 const n=samples.length*2
 const view=new DataView(new ArrayBuffer(44+n))
 function text(offset:number,value:string){for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i))}
 function short(offset:number,value:number){view.setUint16(offset,value,true)}
 function long(offset:number,value:number){view.setUint32(offset,value,true)}
 text(0,'RIFF');long(4,36+n);text(8,'WAVEfmt ');long(16,16);short(20,1);short(22,1)
 long(24,rate);long(28,rate*2);short(32,2);short(34,16);text(36,'data');long(40,n)
 let peak=1
 for(const amp of samples)peak=Math.max(peak,Math.abs(amp))
 for(let i=0;i<samples.length;i++)view.setInt16(44+2*i,Math.round(samples[i]*31900/peak),true)
 return new Blob([view.buffer],{type:'audio/wav'})
}

export async function mixDuet(him:string,her:Blob|undefined,signal:AbortSignal){
 const reader=new OfflineAudioContext(1,1,rate)
 const decode=async (url:string|Blob)=>reader.decodeAudioData(await (typeof url==='string'?bytes(url,signal):url.arrayBuffer()))
 const [poem,melody,answer,reply]=await Promise.all([decode('/dedications/voice-3.mp3'),decode('/dedications/music-3.mp3'),
   her?decode(her):null,him?decode(him):null])
 if(signal.aborted||reply&&reply.duration>60)throw Error()
 const question=1.1
 const first=question+pauseAt+.18
 const second=first+(answer?.duration??.7)+.16
 const finish=second+(reply?.duration??.6)+.28
 const length=finish+poem.duration-pauseAt+2
 const studio=new OfflineAudioContext(1,Math.ceil(rate*length),rate)
 function add(buffer:AudioBuffer,time:number,offset=0,duration=buffer.duration,gain=1,loop=false){
  const node=studio.createBufferSource(),level=studio.createGain()
  node.buffer=buffer;node.loop=loop
  level.gain.setValueAtTime(0,time)
  level.gain.linearRampToValueAtTime(gain,time+Math.min(duration*.25,loop?.8:.024))
  level.gain.setValueAtTime(gain,time+duration-Math.min(duration*.4,loop?1.6:.024))
  level.gain.linearRampToValueAtTime(0,time+duration)
  node.connect(level).connect(studio.destination)
  node.start(time,offset,duration)
 }
 function voice(buffer:AudioBuffer,time:number){
  let peak=.12
  for(const amplitude of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(amplitude))
  add(buffer,time,0,buffer.duration,Math.min(3,.78/peak))
 }
 add(melody,0,0,length,.31,true)
 add(poem,question,0,pauseAt)
 if(answer)voice(answer,first)
 if(reply)voice(reply,second)
 add(poem,finish,pauseAt,poem.duration-pauseAt)
 const output=await studio.startRendering()
 if(signal.aborted)throw Error()
 return wave(output.getChannelData(0))
}
