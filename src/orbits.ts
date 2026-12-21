import * as T from 'three'
import type {RefObject} from 'react'
import {colors} from './Home'

// One orthographic scene for all eight ornaments. The changing light on the
// lacquer leaves the gold leaf (and the button hit area) perfectly stationary.
const vertexShader=`
 varying vec3 vNormal;
 void main(){
  vNormal=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`
const fragmentShader=`
 uniform vec3 tint;
 uniform vec2 lightShift;
 uniform float shine;
 varying vec3 vNormal;
 float gleam(vec3 n,vec3 source,float gloss){
  return pow(max(dot(n,normalize(source)),0.),gloss);
 }
 void main(){
  vec3 n=normalize(vNormal);
  vec3 ivory=vec3(1.,.89,.68),amber=vec3(1.,.51,.14);
  vec3 lamp=vec3(-.44,.55,.71)+vec3(lightShift,0.);
  float key=max(dot(n,normalize(lamp)),0.);
  float rim=pow(1.-max(n.z,0.),3.);
  vec3 glass=tint*(.09+key*1.22+.35*shine);
  glass+=tint*gleam(n,vec3(.27,-.82,.56),16.)*1.18;
  glass+=tint*(1.6+shine)*rim+vec3(.58,.67,.71)*rim;
  // Soft window reflections, candlelight and a faint silver edge.
  glass+=ivory*(.24*pow(key,19.)+1.8*pow(key,190.));
  glass+=ivory*.78*gleam(n,lamp+vec3(-.21,-.23,0.),460.);
  glass+=vec3(.7,.9,1.)*.46*gleam(n,vec3(.75,.59,.24),66.);
  vec3 glow=vec3(.83,-.38,.34)-vec3(lightShift,0.);
  glass+=amber*(.44*gleam(n,glow,28.)+1.1*gleam(n,glow,390.));
  glass+=ivory*.72*gleam(n,glow+vec3(-.11,-.18,.12),490.);
  glass+=amber*.43*gleam(n,vec3(-.78,-.58,.21),60.);
  gl_FragColor=vec4(glass,1.);
  #include <colorspace_fragment>
 }
`

export function planets(host:HTMLElement,reduced:boolean,active:RefObject<number>,lost:()=>void){
 const canvas=document.createElement('canvas')
 canvas.setAttribute('aria-hidden','true')
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!context)throw Error('WebGL2')
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,2000)
 cam.position.z=1000
 const shape=new T.SphereGeometry(1,48,32)
 const spheres=Array.from(host.querySelectorAll<HTMLElement>('.world-orb'),(el,i)=>{
  const uniforms={tint:{value:new T.Color(colors[i])},lightShift:{value:new T.Vector2()},shine:{value:0}}
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms})
  const sphere=new T.Mesh(shape,material)
  scene.add(sphere)
  return {el,sphere,uniforms}
 })
 host.prepend(canvas)
 let frame=0,last=0,x=0,y=0
 function draw(t:number){
  if(!reduced)frame=requestAnimationFrame(draw)
  if(t&&t-last<40)return
  last=t
  spheres.forEach(({uniforms},i)=>{
   const phase=t*.00069+i*1.7
   const target=active.current===i?1:0
   uniforms.shine.value+=(target-uniforms.shine.value)*.18
   const shift=uniforms.lightShift.value
   shift.x+=(x*.22+Math.sin(phase)*.048-shift.x)*.15
   shift.y+=(y*.19+Math.cos(phase)*.033-shift.y)*.15
  })
  renderer.render(scene,cam)
 }
 function resize(){
  const r=host.getBoundingClientRect()
  if(!r.width||!r.height)return
  cam.left=-r.width/2;cam.right=r.width/2;cam.top=r.height/2;cam.bottom=-r.height/2;cam.updateProjectionMatrix()
  renderer.setSize(r.width,r.height,false)
  for(const {el,sphere} of spheres){
   const b=el.getBoundingClientRect()
   sphere.scale.setScalar(b.width*.5)
   sphere.position.set(b.left-r.left+b.width/2-r.width/2,r.height/2-b.top+r.top-b.height/2,0)
  }
  cancelAnimationFrame(frame);draw(0)
 }
 function move(e:PointerEvent){x=e.clientX/innerWidth-.5;y=.5-e.clientY/innerHeight}
 const observer=new ResizeObserver(resize)
 observer.observe(host)
 // The viewport can change the size of a bauble while the grid is at its cap.
 for(const {el} of spheres)observer.observe(el)
 resize()
 if(!reduced)host.addEventListener('pointermove',move)
 let closed=false
 function dispose(){
  if(closed)return
  closed=true
  observer.disconnect();host.removeEventListener('pointermove',move);canvas.removeEventListener('webglcontextlost',onLost)
  cancelAnimationFrame(frame)
  shape.dispose()
  for(const {sphere} of spheres)sphere.material.dispose()
  renderer.dispose()
  if(!renderer.getContext().isContextLost())renderer.forceContextLoss()
  canvas.remove()
 }
 function onLost(){dispose();lost()}
 canvas.addEventListener('webglcontextlost',onLost)
 return dispose
}
