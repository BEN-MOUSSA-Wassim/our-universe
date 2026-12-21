import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react'
import type {ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowRight,ChevronsLeft,ChevronLeft,ChevronRight,Download,HeartCrack,Maximize,Minimize,Orbit,RotateCcw,Settings2,SlidersHorizontal,Volume2,VolumeX,X,ZoomIn,ZoomOut} from 'lucide-react'
import {ar,defaults,emptyProgress,prettyDate,ui} from './copy'
import {fragmentModules} from './gameText'
import {Gift as GiftIcon,BookHeart,Images,Clock3} from 'lucide-react'
import {newsText as news} from './newsText'
import {NewsFilm} from './NewsFilm'
import {chapterText as ch} from './chapterText'
import {Clue} from './Clue'
import {giftText as gift} from './giftText'
import {api,arrange,readConfig,useLocal} from './state'
import {sound,start,stop,volume} from './audio'
import {Sky,Intro,Emblem} from './Sky'
import {winter} from './winterText'
import {Midnight} from './Midnight'
import {modules,scenes} from './types'
import type {Scene,Video} from './types'
import type {Config,ModuleId,ModuleProps,Page,Photo,Progress} from './types'
import './base.css'
import './winter.css'
import './holly.css'
const Home=lazy(()=>import('./Home'))
const Galaxy=lazy(()=>import('./Galaxy'))
const Museum=lazy(()=>import('./Museum'))
const MapView=lazy(()=>import('./Map'))
const Cinema=lazy(()=>import('./Cinema'))
const News=lazy(()=>import('./News'))
const Book=lazy(()=>import('./Book'))
const Secrets=lazy(()=>import('./Secrets'))
const Games=lazy(()=>import('./Games'))
const Future=lazy(()=>import('./Future'))
const Admin=lazy(()=>import('./Admin'))
const Finale=lazy(()=>import('./Finale'))
const Gift=lazy(()=>import('./Gift'))
const Chapter=lazy(()=>import('./Chapter'))
const DreamHome=lazy(()=>import('./DreamHome'))
const Tender=lazy(()=>import('./Tender'))
const Duet=lazy(()=>import('./Duet'))
const NextBook=lazy(()=>import('./NextBook'))
const Noon=lazy(()=>import('./Jasmine'))
const Gaze=lazy(()=>import('./Gaze'))
const Starlight=lazy(()=>import('./Starlight'))
const Mission=lazy(()=>import('./Mission'))
const DayLetter=lazy(()=>import('./DayLetter'))

const isScene=(page:string):page is Scene=>scenes.includes(page as Scene)
function route():Page{
 const hash=location.hash.slice(1)
 if(hash==='news')return 'news'
 if(hash==='yesmine')return 'gift'
 if(hash==='chapter')return 'chapter'
 const scene=hash.replace(/^chapter\//,'')
 return isScene(scene)?scene:'intro'
}

function Dialog({children,onClose,styleName,label}:{children:ReactNode,onClose:()=>void,styleName:string,label:string}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
 return <dialog ref={ref} className={styleName} aria-label={label} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===ref.current)onClose()}}>{children}</dialog>
}

function Viewer({photo,photos,onClose,change,level,children}:{photo:Photo,photos:Photo[],onClose:()=>void,change:(photo:Photo)=>void,level:number,children?:ReactNode}){
 const index=photos.findIndex(p=>p.id===photo.id)
 const [full,setFull]=useState(false)
 const [loading,setLoading]=useState(true)
 const next=(direction:number)=>{if(photos.length<2)return;change(photos[(index+direction+photos.length)%photos.length]);setFull(false);setLoading(true)}
 const x=useRef(0)
 useEffect(()=>{
  function key(e:KeyboardEvent){if(e.target instanceof HTMLAudioElement)return
   if(e.key==='ArrowLeft')next(1)
   if(e.key==='ArrowRight')next(-1)
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })
 return <Dialog styleName="viewer" label={ui.photo} onClose={onClose}>
  <header><button aria-label={ui.exit} className="round" onClick={onClose}><X/></button>
  <bdi>{ar(index+1)} / {ar(photos.length)}</bdi>
  <button className="soft" onClick={()=>{setLoading(true);setFull(!full)}}>{full?<ZoomOut/>:<ZoomIn/>}{full?ui.small:ui.native}</button></header>
  <div className="view-image" onTouchStart={e=>{x.current=e.touches[0].clientX}} onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-x.current;if(!full&&Math.abs(dx)>60)next(dx>0?1:-1)}}>
   <div className={full?'photo-viewport enlarged':'photo-viewport'} key={photo.id+String(full)}>
    <img src={full?photo.full:photo.src} alt={photo.caption||ui.photo} onLoad={e=>{setLoading(false);const box=e.currentTarget.parentElement!;box.scrollTo((box.scrollWidth-box.clientWidth)/2,(box.scrollHeight-box.clientHeight)/2)}} onError={()=>{setFull(false);setLoading(false)}}/>
   </div>
   {loading&&<span style={{position:'absolute'}}>{ui.loading}</span>}
   {photos.length>1&&<><button className="round" aria-label={ui.prev} onClick={()=>next(-1)}><ChevronRight/></button>
   <button className="round" aria-label={ui.next} onClick={()=>next(1)}><ChevronLeft/></button></>}
  </div>
  <footer>{children}{photo.date&&<time>{prettyDate(photo.date)}</time>}<p>{photo.caption}</p>
   {photo.voice&&<audio ref={e=>{if(e)e.volume=level}} aria-label={ui.play} controls src={photo.voice} key={photo.id}/>}
  </footer>
 </Dialog>
}

const initialSettings={reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,light:false,volume:.45,effects:true}
type InstallEvent=Event&{prompt:()=>Promise<void>}
function App(){
 const [config,setConfig]=useState(defaults)
 const [catalog,setCatalog]=useState<Photo[]>([])
 const [videos,setVideos]=useState<Video[]>([])
 const [film,setFilm]=useState(false)
 const [newsParent,setNewsParent]=useState<'home'|'cinema'|'intro'>('home')
 const [ready,setReady]=useState(false),[error,setError]=useState(false)
 const [page,setPage]=useState<Page>(route)
 const [muted,setMuted]=useState(false)
 const [settings,setSettings]=useLocal('settings',initialSettings)
 const [progress,setProgress]=useLocal<Progress>('progress',emptyProgress)
 const [options,setOptions]=useState(false),[photo,setPhoto]=useState<Photo>()
 const [midnight,setMidnight]=useState(false)
 const openMidnight=()=>{setOptions(false);setMidnight(true);sound(6)}
 const [music,setMusic]=useState(false),[full,setFull]=useState(false)
 const [message,setMessage]=useState(''), timer=useRef(0)
 const [adminTab,setAdminTab]=useState(0)
 const [install,setInstall]=useState<InstallEvent>()
 const photos=useMemo(()=>arrange(catalog,config),[catalog,config])
 const recent=useMemo(()=>photos.filter(p=>p.news),[photos])
 const hasNews=!!(recent.length||videos.length)
 const isModule=modules.includes(page as ModuleId)
 const extra=isScene(page)
 const internalAudio=extra||page==='gift'||page==='chapter'||page==='news'
 const quest=progress.caseOpen&&!progress.solved&&(['book','museum','stars','letter'].includes(page))
 const parent=page==='news'?newsParent:quest?'mission':extra?'chapter':'home'
 const backTitle=quest?ch.backCase:extra?ch.back:ui.home
 const id=page as ModuleId
 const updateProgress=(p:Partial<Progress>)=>setProgress(old=>({...old,...p}))
 const flash=(text:string)=>{clearTimeout(timer.current);setMessage(text);timer.current=window.setTimeout(()=>setMessage(''),2600)}
 const load=()=>{setError(false);Promise.all([api<Photo[]>('catalog'),api<Config>('config'),api<Video[]>('videos').catch(()=>[])]).then(([list,raw,clips])=>{
   setConfig(readConfig(raw));setCatalog(list);setVideos(clips);setReady(true)
 }).catch(()=>setError(true))}
 function go(target:Page){
   if(target==='final'&&!modules.every(m=>progress.visited.includes(m)))return
   if(target==='news')setNewsParent(page==='cinema'||page==='intro'?page:'home')
   if((target==='gift'||target==='admin'||target==='chapter'||target==='news'||isScene(target))&&music){stop();setMusic(false)}
   const hash=target==='gift'?'#yesmine':target==='chapter'?'#chapter':target==='news'?'#news':isScene(target)?'#chapter/'+target:''
   if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash)
   setOptions(false);setMidnight(false);setPhoto(undefined);setFilm(false);setPage(target)
   if(target!=='admin')setAdminTab(0)
   if(modules.includes(target as ModuleId)){
    const k=target as ModuleId
    if(!progress.visited.includes(k))updateProgress({visited:[...progress.visited,k]})
    sound(modules.indexOf(k)+1)
   }else{
    if(isScene(target)&&!progress.explored?.includes(target))updateProgress({explored:[...progress.explored||[],target]})
    sound(target==='home'?2:4)
   }
 }
 function openPhoto(p:Photo){
   setPhoto(p)
   if(page==='galaxy'&&!progress.stars.includes(p.id))updateProgress({stars:[...progress.stars,p.id]})
 }
 function watchFilm(){
   if(music){stop();setMusic(false)}
   setFilm(true)
 }
 useEffect(()=>{
  load()
  function screen(){setFull(!!document.fullscreenElement)}
  function prompt(e:Event){e.preventDefault();setInstall(e as InstallEvent)}
  document.addEventListener('fullscreenchange',screen);window.addEventListener('beforeinstallprompt',prompt)
  return ()=>{document.removeEventListener('fullscreenchange',screen);window.removeEventListener('beforeinstallprompt',prompt)}
 },[])
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.defaultPrevented||document.querySelector('dialog[open]')||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return
   if(e.key==='Escape'&&!document.fullscreenElement&&page!=='admin') {
    if(page==='intro')go('home')
    else if(page==='home')setOptions(true)
    else go(parent)
   }
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 useEffect(()=>{
   function changeHash(){go(route())}
   window.addEventListener('hashchange',changeHash)
   return ()=>window.removeEventListener('hashchange',changeHash)
 })
 const level=internalAudio&&muted?0:settings.volume
 useEffect(()=>{volume(level,settings.effects)},[level,settings.effects])
 const toggleMusic=()=>{
  if(music)stop()
  else start(config.music).catch(()=>{setMusic(false);flash(ui.noAudio)})
  setMusic(!music)
 }
 const toggleFull=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{flash(ui.noFull)}}
 const title=page==='news'?news.title:extra?ch.names[page]:page==='chapter'?ch.chapter:isModule?page==='galaxy'?ui.galaxy:config.labels[id]:page==='admin'?ui.admin:page==='gift'?gift.to+config.names[1]:ui.reward
 const props:ModuleProps={photos,config,progress,updateProgress,go,openPhoto,sound,light:settings.light,reduced:settings.reduced,volume:level}
 const invitation=<div className="portals"><button className="gift-link" onClick={()=>go('gift')}><GiftIcon size={19} strokeWidth={1.5}/><span>{gift.open+config.names[1]}</span><i aria-hidden><b/><b/><b/><b/><b/></i></button>
  <button className="chapter-link" onClick={()=>go('chapter')}><BookHeart size={19} strokeWidth={1.5}/>{ch.chapter}</button></div>
 const wait=<div className="wait" role="status"><Orbit/>{ui.loading}</div>
 const view=()=>{
  if(error)return <div className="wait">{ui.error}<button className="soft" onClick={load}>{ui.retry}</button></div>
  if(!ready)return wait
  if(isModule&&!photos.length&&!['future','map','secrets'].includes(page))return <div className="wait">{ui.empty}<button className="soft" onClick={()=>go('admin')}>{ui.admin}</button></div>
  switch(page){
   case 'chapter':return <Chapter {...props}/>
   case 'noon':return <div className="noon-page"><Noon name={config.names[1]} reduced={settings.reduced} light={settings.light} sound={sound} voice={config.chapter.voices.noon} volume={level}/></div>
   case 'duet':return <Duet {...props}/>
   case 'next':return <NextBook {...props}/>
   case 'house':return <DreamHome {...props}/>
   case 'pulse':case 'rain':case 'hug':return <Tender {...props} scene={page}/>
   case 'gaze':return <Gaze {...props}/>
   case 'letter':return <DayLetter {...props}/>
   case 'mission':return <Mission {...props}/>
   case 'stars':return <Starlight {...props}/>
   case 'home':return <Home {...props} invitation={invitation} finale={()=>go('final')}/>
   case 'gift':return <Gift {...props}/>
   case 'galaxy':return <Galaxy {...props}/>
   case 'museum':return <Museum {...props}/>
   case 'map':return <MapView {...props} edit={()=>{setAdminTab(2);go('admin')}}/>
   case 'cinema':return <Cinema {...props} hasNews={hasNews} watchFilm={watchFilm}/>
   case 'news':return <News {...props} photos={recent} videos={videos} watchFilm={watchFilm}/>
   case 'book':return <Book {...props}/>
   case 'games':return <Games {...props}/>
   case 'secrets':return <Secrets {...props}/>
   case 'future':return <Future {...props}/>
   case 'final':return <Finale {...props} back={()=>go('home')}/>
   case 'admin':return <Admin initialTab={adminTab} config={config} catalog={catalog} reload={async()=>setCatalog(await api<Photo[]>('catalog'))} saved={c=>{if(c.music!==config.music&&music){stop();setMusic(false)}setConfig(c)}}/>
  }
 }
 const screenButton=<button className="round screen-toggle" onClick={toggleFull} aria-label={full?ui.window:ui.full} title={full?ui.window:ui.full}>{full?<Minimize/>:<Maximize/>}</button>
 return <div className={'shell page-'+page+(settings.reduced?' still':'')+(settings.light?' light':'')}>
  {page==='intro'&&<div className="intro-art" aria-hidden/>}
  <Sky still={settings.reduced||settings.light||page==='museum'} low={settings.light}/>
  <header className={'bar '+page}>
   {page==='intro'? <button className="skip" onClick={()=>go('home')}>{ui.skip}<ChevronsLeft/></button>:
    page==='home'? <button className="bar-identity" dir="ltr" title={ui.restart} onClick={()=>go('intro')}><Emblem/>{ui.brand}</button>:
    <button className="back" title={backTitle} onClick={()=>go(parent)}><span className="round" aria-label={backTitle}><ArrowRight/></span>{quest?ch.backCase:title}</button>}
   {hasNews&&(page==='home'||page==='intro')&&<button className="news-link" onClick={()=>go('news')} title={news.title}><Images size={18}/>{news.link}</button>}
   <div className="bar-side">
    {page==='gift'&&<div id="gift-audio"/>}
    {page==='admin'?null:internalAudio?<button className="round" aria-label={muted?gift.unmute:gift.mute} title={muted?gift.unmute:gift.mute} aria-pressed={muted} onClick={()=>setMuted(!muted)}>{muted?<VolumeX/>:<Volume2/>}</button>:
    <button className={'round'+(music?' playing':'')} aria-label={music?ui.off:ui.on} title={music?ui.off:ui.on} aria-pressed={music} onClick={toggleMusic}>{music?<Volume2/>:<VolumeX/>}</button>}
    {document.fullscreenEnabled&&screenButton}
    <button className="round" aria-label={ui.settings} title={ui.settings} onClick={()=>setOptions(true)}><SlidersHorizontal/></button>
   </div>
  </header>
  {page==='intro'?<Intro text={config.intro} name={config.names[1]} midnight={openMidnight} enter={()=>go('home')}/>:<main className="content" key={page}>
    <Suspense fallback={wait}>{view()}</Suspense>
    {isModule&&fragmentModules.includes(id)&&!progress.fragments.includes(id)&&<button className="shard" title={ui.shard} aria-label={ui.shard} onClick={()=>{sound(5);flash(ui.found);updateProgress({fragments:[...progress.fragments,id]})}}><HeartCrack strokeWidth={1.5}/></button>}
  </main>}
  {page==='intro'&&invitation}
  {midnight&&<Dialog styleName="winter-wish" label={winter.midnight} onClose={()=>setMidnight(false)}>
    <Midnight names={config.names} close={()=>setMidnight(false)} still={settings.light||settings.reduced}/>
  </Dialog>}
  {film&&<NewsFilm {...props} photos={recent} videos={videos} close={()=>setFilm(false)}/>}
  {photo&&<Viewer photo={photo} photos={page==='news'?recent:photos} onClose={()=>setPhoto(undefined)} change={openPhoto} level={level}>
   {(page==='museum'||page==='book')&&<Clue {...props} place={page} key={photo.id}/>}
  </Viewer>}
  {options&&<Dialog styleName="pop options" label={ui.settings} onClose={()=>setOptions(false)}>
   <header><h2>{ui.settings}</h2><button className="round" aria-label={ui.exit} onClick={()=>setOptions(false)}><X/></button></header>
   <label>{ui.volume}<input type="range" min={0} max={1} step={.01} value={settings.volume} onChange={e=>setSettings({...settings,volume:+e.target.value})}/></label>
   {(['effects','light','reduced'] as const).map(k=><label key={k}>{k==='effects'?ui.mutefx:ui[k]}<input type="checkbox" checked={settings[k]} onChange={e=>setSettings({...settings,[k]:e.target.checked})}/></label>)}
   <hr/>
   <button className="soft" onClick={openMidnight}><Clock3/>{winter.midnight}</button>
   {document.fullscreenEnabled&&<button className="soft" onClick={toggleFull}>{full?<Minimize/>:<Maximize/>}{full?ui.window:ui.full}</button>}
   {install&&<button className="soft" onClick={()=>{void install.prompt();setInstall(undefined)}}><Download/>{ui.install}</button>}
   {page!=='intro'&&<button className="soft exit-admin" onClick={()=>go('intro')}><RotateCcw/>{ui.restart}</button>}
   {page!=='admin'&&<button disabled={!ready} className="soft gold" onClick={()=>go('admin')}><Settings2/>{ui.admin}</button>}
  </Dialog>}
  {message&&<div role="status" className="toast">{message}</div>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
if(import.meta.env.PROD&&'serviceWorker' in navigator)window.addEventListener('load',()=>{void navigator.serviceWorker.register('/sw.js')})
