import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { ChevronLeft, ChevronRight, Earth, Heart, MapPinPlus, Minus, Pause, Play, Plus, Sparkles } from 'lucide-react'
import { ar, prettyDate } from './copy'
import type { ModuleProps, Place } from './types'
import { mapText as t } from './mapText'
import 'leaflet/dist/leaflet.css'
import './map.css'

const key = (place:Place) => [place.lat, place.lng].join(',')
const coords = (place:Place):L.LatLngTuple => [place.lat, place.lng]
const worldBounds: L.LatLngBoundsExpression = [[-57,-180],[81,180]]
const pinSvg = '<svg width="29" height="29" aria-hidden="true" viewBox="0 0 32 32"><path d="M16 28C13 25 2.5 18 2.5 10.8C2.5 3 12 1 16 7C20 1 29.5 3 29.5 10.8C29.5 18 19 25 16 28Z" fill="currentColor" stroke="#fff1d2" stroke-width="1.25"/></svg>'

function AtlasCompass(){
  return <svg className="atlas-compass" viewBox="0 0 84 100" aria-hidden>
    <text x="42" y="12" fill="currentColor" textAnchor="middle">{t.north}</text>
    <g stroke="currentColor" fill="none" strokeWidth=".85">
      <circle cx="42" cy="57" r="30" strokeDasharray="1 3"/>
      <circle cx="42" cy="57" r="26"/>
      <path d="M42 17L47 52L77 57L47 62L42 94L37 62L7 57L37 52Z"/>
      <path fill="currentColor" d="M42 17V57L37 52ZM42 94V57L47 62ZM7 57H42L37 62ZM77 57H42L47 52Z"/>
    </g>
  </svg>
}

export default function StoryMap({config, sound, reduced, light, openPhoto, photos, edit}:ModuleProps & {edit:()=>void}){
  const host = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map|null>(null)
  const pins = useRef(new Map<string, L.Marker>())
  const [selected, select] = useState('')
  const [step, setStep] = useState(-1)
  const [failure, setFailure] = useState(false)
  const [attempt, retry] = useState(0)
  const still = reduced || light
  const { groups, timeline } = useMemo(()=>{
    const places = [...config.places].sort((a,b)=>Number(a.future)-Number(b.future)||(a.date||'z').localeCompare(b.date||'z'))
    const indexed = new Map<string,Place[]>()
    for (const place of places){
      const k=key(place)
      if(!indexed.has(k)) indexed.set(k,[])
      indexed.get(k)!.push(place)
    }
    return { groups:Array.from(indexed.values()), timeline:places.filter(p=>!p.future&&p.date) }
  },[config.places])
  const playing = step >= 0
  const now = timeline[step]
  const active = now ? key(now) : selected
  const index = groups.findIndex(g=>key(g[0])===active)
  const gallery = groups[index]

  function showAll(){
    setStep(-1); select('')
    mapRef.current?.fitBounds(worldBounds,{animate:!still,padding:[10,10]})
  }
  function visit(place:Place) {
    setStep(-1); select(key(place)); sound(2)
  }

  useEffect(()=>{
    const el = host.current!
    const abort = new AbortController()
    const m = L.map(el,{
      attributionControl:false, zoomControl:false, zoomSnap:0.05, zoomDelta:0.75,
      minZoom:-1,maxZoom:14,zoomAnimation:!still,fadeAnimation:!still,
      markerZoomAnimation:!still, maxBounds:[[-89,-225],[89,225]],maxBoundsViscosity:.9,
    })
    mapRef.current=m
    m.fitBounds(worldBounds,{padding:[10,10]})
    const observer = new ResizeObserver(()=>m.invalidateSize({animate:false}))
    observer.observe(el)
    // Keep the world beneath the route even when the local JSON arrives late.
    const base = m.createPane('atlas-base')
    base.style.zIndex='310'
    const lines:L.LatLngTuple[][]=[]
    for(let x=-180;x<=180;x+=30)lines.push([[-86,x],[86,x]])
    for(let y=-75;y<=75;y+=15)lines.push([[y,-180],[y,180]])
    L.polyline(lines,{pane:'atlas-base',interactive:false,color:'#a0e2cd',weight:.65,opacity:.14,dashArray:'2 4'}).addTo(m)
    setFailure(false)
    fetch('/world.json',{signal:abort.signal})
      .then(r=>r.json())
      .then(data=>{
        if(abort.signal.aborted)return
        L.geoJSON(data,{
          pane:'atlas-base',
          style:{pane:'atlas-base',color:'#a0e2cd',opacity:.65,weight:.72,fillColor:'#438572',fillOpacity:.52},
          onEachFeature(feature,layer) {
            const label=document.createElement('span')
            label.textContent=feature.properties.name
            if(label.textContent)layer.bindTooltip(label,{sticky:true,className:'atlas-label',direction:'top'})
            layer.on('mouseover',()=> (layer as L.Path).setStyle({fillColor:'#d4a566',weight:1.25}))
            layer.on('mouseout',()=> (layer as L.Path).setStyle({fillColor:'#438572',weight:.72}))
          }
        }).addTo(m)
      }).catch(()=>{if(!abort.signal.aborted)setFailure(true)})
    for (const group of groups){
      const p=group[0]
      const marker=L.marker(coords(p),{
        icon:L.divIcon({html:pinSvg,className:'atlas-pin'+(p.future?' atlas-future':''),iconAnchor:[20,30],iconSize:[40,40]}),
        title:p.name, alt:p.name, riseOnHover:true
      }).addTo(m)
      const label=document.createElement('span')
      label.textContent=p.name
      marker.bindTooltip(label,{direction:'top',offset:[0,-28],className:'atlas-label'})
      marker.getElement()?.setAttribute('aria-label',p.name)
      marker.on('click',()=>{select(key(p));setStep(-1);sound(2)})
      pins.current.set(key(p),marker)
    }
    return ()=>{ abort.abort();observer.disconnect();pins.current.clear();m.remove();mapRef.current=null }
  },[groups,still,attempt,sound])

  useEffect(()=>{
    const m=mapRef.current
    if(!m)return
    for (const [k,pin] of pins.current) {
      pin.getElement()?.classList.toggle('is-selected',k===active)
      pin.setZIndexOffset(k===active?500:0)
    }
    const route=timeline.slice(0,playing?step+1:timeline.length).map(coords)
    const trail=L.polyline(route,{interactive:false,weight:2,dashArray:'4 7',lineCap:'round',color:'#f6d09f',opacity:.96}).addTo(m)
    if (gallery){
      const target=coords(gallery[0])
      const last=timeline[step-1]
      if(last&&key(last)!==active){
        m.flyToBounds([coords(last),target],{animate:!still,maxZoom:10,padding:[40,40],duration:1.35})
      }else{
        const zoom=Math.max(m.getZoom(),4.75)
        m.flyTo(target,zoom,{animate:!still,duration:1.1})
      }
    }
    return ()=>{trail.remove()}
  },[active,attempt,gallery,playing,step,still,timeline,sound])
  useEffect(()=>{
    if(!now)return
    select(key(now))
    sound(2)
    const id=window.setTimeout(()=>setStep(step+1===timeline.length?-1:step+1),4200)
    return ()=>clearTimeout(id)
  },[step,now,timeline.length,sound])

  return <section className={'atlas'+(still?' atlas-still':'')}>
    <blockquote>{t.quote}</blockquote>
    <div className={'atlas-body'+(groups.length?' atlas-has-places':'')}>
      <div className="atlas-chart">
        <div className="atlas-map" dir="ltr" aria-label={t.map} role="region" ref={host}/>
        <div className="atlas-tools">
          <button title={t.zoomIn} aria-label={t.zoomIn} onClick={()=>mapRef.current?.zoomIn()}><Plus/></button>
          <button title={t.center} aria-label={t.center} onClick={showAll}><Earth/></button>
          <button title={t.zoomOut} aria-label={t.zoomOut} onClick={()=>mapRef.current?.zoomOut()}><Minus/></button>
        </div>
        <AtlasCompass/>
        {failure&&<div className="atlas-error" role="alert">{t.missing}<button onClick={()=>retry(n=>n+1)}>{t.retry}</button></div>}
      </div>
      {groups.length>0&&<aside className="atlas-dir">
        {timeline.length>1&&<button className="atlas-action" onClick={()=>setStep(playing?-1:0)}>
          {playing?<Pause/>:<Play/>}{playing?t.stop:t.play}{playing&&<bdi>{ar(step+1)} / {ar(timeline.length)}</bdi>}
        </button>}
        {gallery?<div className="atlas-detail" aria-live="polite">
          <div className="atlas-links">
            {groups.length>1&&<button title={t.prev} aria-label={t.prev} onClick={()=>visit(groups[(index+groups.length-1)%groups.length][0])}><ChevronRight/></button>}
            <button onClick={showAll}>{t.all}</button>
            {groups.length>1&&<button title={t.next} aria-label={t.next} onClick={()=>visit(groups[(index+1)%groups.length][0])}><ChevronLeft/></button>}
          </div>
          {(now?[now]:gallery).map(p=><article key={p.id}>
            <small>{p.future?<Sparkles/>:<Heart/>}{p.future?t.future:t.past}</small>
            <h2>{p.name}</h2>
            {p.date&&<time dateTime={p.date}>{prettyDate(p.date)}</time>}
            {p.description&&<p>{p.description}</p>}
            {p.photoIds.length>0&&<div className="atlas-photos" aria-label={t.detail}>
              {photos.filter(photo=>p.photoIds.includes(photo.id)).map((photo,i)=>
                <button key={photo.id} onClick={()=>{setStep(-1);openPhoto(photo)}} aria-label={t.photo+' '+ar(i+1)}>
                  <img src={photo.thumb} alt="" loading="lazy"/>
                </button>)}
            </div>}
          </article>)}
        </div>:<div className="atlas-list">
          {groups.map(([p,...others])=><button key={p.id} onClick={()=>visit(p)}>
            {p.future?<Sparkles/>:<Heart/>}
            <span>{p.name}<small>{p.future?t.future:prettyDate(p.date)||t.past}</small></span>
            {others.length>0&&<bdi>+{ar(others.length)}</bdi>}
            <ChevronLeft/>
          </button>)}
        </div>}
      </aside>}
    </div>
    <button className="atlas-edit" onClick={edit}><MapPinPlus/>{groups.length?t.edit:t.add}</button>
  </section>
}
