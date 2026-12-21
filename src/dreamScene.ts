import * as T from 'three'
import {houseColours} from './dreamHomeText'

export type HouseState={room:number,paint:number,decor:number,images:string[],blooms:number,reduced:boolean}
export type HouseView={update:(state:HouseState)=>void,turn:(step:number)=>void,dispose:()=>void}

// The roofless home is built on two terraces. Each space has its own model
// origin and material instances. The camera glides in and the other rooms recede.
export function dreamScene(host:HTMLElement,initial:HouseState,select:(n:number)=>void,lost:()=>void):HouseView{
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!context)throw new Error('WebGL2')
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 const sun=new T.DirectionalLight('#ffe0c4',2.45)
 sun.position.set(6,14,8)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-9,top:9,near:.25,far:42})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024)
 sun.shadow.normalBias=.021
 const bounce=new T.DirectionalLight('#ffcf91',1)
 bounce.position.set(-3,4,-7)
 scene.add(sun,bounce,new T.HemisphereLight('#fff6ed','#a1cdd0',1.85))
 const brick=new T.BoxGeometry(), globe=new T.SphereGeometry(.5,14,9),tube=new T.CylinderGeometry(.5,.5,1,24),pot=new T.CylinderGeometry(.5,.35,1,16)
 const cone=new T.ConeGeometry(.5,1,12)
 const outline=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.22:.5
  if(i===0)outline.moveTo(0,r)
  else outline.lineTo(r*Math.sin(a),r*Math.cos(a))
 }
 outline.closePath()
 const star=new T.ExtrudeGeometry(outline,{depth:.12,bevelEnabled:false})
 const solids=new Map<string,T.MeshStandardMaterial>()
 const materials=new Set<T.Material>(),textures=new Set<T.Texture>()
 let state=initial,dead=false
 const walnut='#834635',wood='#ab6743',cherry='#5a2027',linen='#fff0ce',gold='#e7aa56',leaf='#30765e',cream='#f9d5af'
 const spruce='#145344',velvet='#b21427',snow='#daecf0'
 const tint=new T.MeshStandardMaterial({color:houseColours[initial.paint]})
 const lamp=new T.MeshBasicMaterial({color:'#ffefb8'})
 materials.add(tint);materials.add(lamp)
 function colour(c:string|T.Material){
  if(typeof c!=='string')return c
  if(!solids.has(c)){
   const mat=new T.MeshStandardMaterial({color:c,roughness:.83})
   materials.add(mat);solids.set(c,mat)
  }
  return solids.get(c)!
 }
 // Batch repeated ornaments by room and material to keep the draw count low.
 const rooms=Array.from({length:6},(_,i)=>{
  const g=new T.Group()
  g.position.set((i%3-1)*4.48,i<3?1.65:0,i<3?-2.15:2.15)
  g.userData.room=i;scene.add(g);return g
 })
 let target=rooms[0]
 const batches=new Map<string,{parent:T.Group,shape:T.BufferGeometry,mat:T.Material,list:T.Matrix4[]}>()
 const tmp=new T.Object3D()
 function item(shape:T.BufferGeometry,c:string|T.Material,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,ry=0,rx=0){
  const mat=colour(c),id=target.id+'.'+shape.id+'.'+mat.uuid
  if(!batches.has(id)) batches.set(id,{parent:target,shape,mat,list:[]})
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix()
  batches.get(id)!.list.push(tmp.matrix.clone())
 }
 type Args=Parameters<typeof item> extends [unknown,...infer A]?A:never
 const box=(...p:Args)=>item(brick,...p),ball=(...p:Args)=>item(globe,...p),cyl=(...p:Args)=>item(tube,...p)
 const instanced:T.InstancedMesh[]=[]
 function child(){
  const g=new T.Group()
  target.add(g)
  return g
 }
 function canvasMat(){
  const pic=document.createElement('canvas')
  pic.width=768;pic.height=384
  const ctx=pic.getContext('2d')!
  const bg=ctx.createLinearGradient(0,0,0,384)
  for(const [n,c] of [[0,'#0f3952'],[.28,'#e68675'],[.53,'#ffda7f'],[.54,'#b76c54'],[1,'#144049']] as const)bg.addColorStop(n,c)
  ctx.fillStyle=bg;ctx.fillRect(0,0,768,384)
  ctx.beginPath();ctx.arc(372,162,39,0,6.29);ctx.fillStyle='#fff6ad';ctx.fill()
  for(let i=0;i<235;i++){
   ctx.fillStyle=i%2?'#fee3ad65':'#ff737a44'
   ctx.fillRect((i*129.6)%768,213+(i*13.4)%172,10+i%39,1.6)
   if(i<32){ctx.fillStyle='#fff5acb9';ctx.fillRect(372+Math.sin(i)*22-i,210+i*4,7+2*i,2)}
  }
  for(let i=0;i<76;i++){ctx.fillStyle='#fff2ce';ctx.fillRect(i*83%768,i*43%102,i%3+1,i%3+1)}
  // Snowy pine silhouettes on the shores of the sunset lake.
  for(const edge of [0,768]){
   const side=edge===0?1:-1
   for(let j=0;j<14;j++){
    const x=edge+j*side*19,y=344-j*9
    const size=(26-j)*(3+(j*13)%7)
    for(let n=0;n<4;n++){
     const width=size*(.1+n*.06), top=y-size+n*size*.2
     ctx.fillStyle=n%2?'#235557':'#12393e'
     ctx.beginPath()
     ctx.moveTo(x,top)
     ctx.lineTo(x+width,top+size*.48)
     ctx.lineTo(x-width,top+size*.48)
     ctx.fill()
     ctx.fillStyle=snow;ctx.fillRect(x-width,top+size*.48,width*2,3)
    }
   }
  }
  const map=new T.CanvasTexture(pic);map.colorSpace=T.SRGBColorSpace;textures.add(map)
  const mat=new T.MeshBasicMaterial({map});materials.add(mat);return mat
 }
 const horizon=canvasMat()
 // Shared geometry and materials join the same instanced batches as the furniture.
 function fir(x:number,z:number,scale:number,outdoors=false){
  const at=(h:number)=>h*scale
  cyl(walnut,x,at(.29),z,at(.21),at(.58),at(.21))
  for(let i=0;i<4;i++){
   const base=.34+.38*i,width=1.29-.21*i
   item(cone,i%2?leaf:spruce,x,at(base+.37),z,at(width),at(.74),at(width))
   if(outdoors)item(cone,snow,x,at(base+.415),z,at(width*.82),at(.67),at(width*.82))
   for(let j=0;j<16-i*2;j++){
    const a=Math.PI*2*j/(16-i*2)+i*.24
    const dy=.045+.055*Math.sin(a*3)**2
    const radius=at(width*.5*(1-dy/.74))
    const bulb=j%3===0?velvet:j%3===1?lamp:gold
    const d=at(bulb===lamp?.079:.132)
    ball(bulb,x+radius*Math.sin(a),at(base+dy),z+radius*Math.cos(a),d,d,d)
   }
  }
  item(star,lamp,x,at(2.32),z,at(.44),at(.44),at(.44),0,.28)
 }
 function parcel(x:number,z:number,size:number,c:string){
  box(c,x,size*.42,z,size,size*.84,size)
  box(gold,x,size*.43,z,size*1.02,size*.86,size*.18)
  box(gold,x,size*.43,z,size*.18,size*.86,size*1.02)
  for(const s of [-1,1])ball(gold,x+s*.16*size,size*.95,z,size*.4,size*.17,size*.18,s*.4)
 }
 function plant(x:number,y:number,z:number,s=1,flowers=false){
  item(pot,cream,x,y+.22*s,z,.48*s,.44*s,.48*s)
  cyl(walnut,x,y+.45*s,z,.43*s,.03,.43*s)
  for(let i=-2;i<=2;i++){
   const a=i*1.55
   ball(i%2?leaf:'#73aa70',x+Math.sin(a)*.17*s,y+(.75+.06*i)*s,z+Math.cos(a)*.17*s,.19*s,.76*s,.13*s,-.58,a)
   if(flowers)ball(i%2?linen:'#ed8791',x+Math.sin(a)*.26*s,y+(1+.05*i)*s,z+Math.cos(a)*.26*s,.23*s,.25*s,.2*s)
  }
 }
 function railing(x:number,z:number,w:number){
  box(walnut,x,.66,z,w,.08,.12)
  for(let i=0;i<=10;i++)box(gold,x+w*(i/10-.5),.32,z,.045,.63,.045)
 }
 function stool(x:number,z:number,wide=1){
  cyl(wood,x,.29,z,.14,.55,.14)
  cyl(walnut,x,.04,z,.62,.08,.62)
  cyl(tint,x,.59,z,.72*wide,.15,.72*wide)
  cyl(cream,x,.51,z,.65,.06,.65)
 }
 function lampStand(x:number,z:number){
  cyl(cherry,x,.06,z,.56,.12,.56);cyl(gold,x,.95,z,.06,1.84,.06)
  item(pot,lamp,x,1.9,z,.76,.55,.76,Math.PI)
  cyl(gold,x,1.61,z,.77,.035,.77)
 }
 function rug(x:number,z:number,r:number){
  cyl(linen,x,.014,z,r,.028,r*.8)
  cyl(tint,x,.031,z,r-.12,.02,(r-.12)*.8)
  cyl(linen,x,.047,z,r-.43,.018,(r-.43)*.8)
 }
 function table(x:number,z:number,r:number){
  cyl(walnut,x,.46,z,.23,.9,.23);cyl(walnut,x,.055,z,.77,.1,.77)
  cyl(wood,x,.91,z,r,.12,r)
  cyl(gold,x,.865,z,r+.01,.03,r+.01)
 }
 function windowPane(x:number,y:number,z:number,w:number,h:number){
  box(gold,x,y,z,w+.12,h+.12,.08)
  box(horizon,x,y,z+.06,w,h,.04)
  box(walnut,x,y,z+.1,.042,h,.04)
  box(walnut,x,y-h*.5,z+.1,w+.32,.11,.28)
 }
 function seat(x:number,z:number){
  box(tint,x,.4,z,.92,.29,.95)
  box(tint,x,1,z-.4,.9,1,.15,0,0,-.08)
  for(const s of [-1,1])for(const k of [-1,1])box(walnut,x+.31*s,.17,z+.33*k,.07,.34,.07)
  ball(cream,x,.61,z,.94,.2,.81)
 }
 function bookcase(x:number){
  box(cherry,x,1.28,-1.85,1.12,2.56,.38)
  const colors=[linen,tint,'#5a8584','#ef9b66','#b75155','#fcdd97']
  for(let k=0;k<4;k++){
   box(wood,x,.18+k*.58,-1.67,1.11,.06,.42)
   for(let i=0;i<7;i++){
    const h=.31+(k*4+i*3)%7*.032
    box(colors[(i*3+k+i)%6],x+(i-3)*.138,.21+h/2+k*.58,-1.62,.119,h,.25)
    if(i%2===0)box(gold,x+(i-3)*.138,.3+k*.58,-1.49,.118,.026,.015)
   }
  }
 }
 const frames:{mat:T.MeshBasicMaterial,index:number}[]=[]
 function portrait(n:number,x:number,y:number,z:number,w:number,h:number){
  const mat=new T.MeshBasicMaterial({color:'#d59790'})
  materials.add(mat);frames.push({mat,index:n})
  box(cherry,x,y,z,w+.22,h+.22,.14);box(gold,x,y,z+.08,w+.15,h+.15,.04)
  box(linen,x,y,z+.11,w+.095,h+.095,.02)
  box(mat,x,y,z+.13,w,h,.025)
 }
 rooms.forEach((g,i)=>{
  target=g
  const garden=i===4,balcony=i===3
  box(cherry,0,-.27,0,4.48,.42,4.3)
  box(gold,0,-.25,0,4.49,.052,4.31)
  for(let n=0;n<12;n++)box(garden?n%2?snow:'#cce3ea':n%2?'#db9e73':'#e2ad81',0,-.057,(n-5.5)*.358,4.45,.114,.352)
  if(garden)return
  for(let j=0;j<=28;j++){
   const x=(j-14)*.15,y=2.81-.15*Math.abs(Math.sin(j*Math.PI/14))
   ball(spruce,x,y,-1.81,.25,.13,.16)
   if(j%2===0)ball(j%7===0?velvet:lamp,x,y-.05,-1.72,.103,.125,.103)
  }
  if(balcony){
   windowPane(0,1.52,-2,4.22,2.53)
   railing(0,-1.8,4.32)
   return
  }
  box(cream,0,1.42,-2.08,4.45,2.84,.14)
  box(wood,0,2.85,-2.08,4.5,.095,.27)
  box(tint,0,.37,-1.99,4.42,.7,.05)
  box(gold,0,.73,-1.97,4.43,.055,.06)
  for(const s of [-1,1]){
   box(wood,s*2.18,1.4,-1.99,.1,2.85,.15)
   box(cream,s*2.18,.61,-.82,.11,1.22,2.36)
   box(wood,s*2.18,1.25,-.82,.13,.085,2.36)
  }
 })
 target=rooms[0]
 rug(0,.4,3.25)
 box(tint,0,.38,-1.02,2.8,.52,1.06)
 box(tint,0,.86,-1.49,2.9,1.23,.31,0,0,-.11)
 for(const s of [-1,1]){
  box(tint,s*1.38,.62,-1,.24,.64,1.15)
  ball(linen,s*.65,.69,-.94,1.55,.26,1)
  box(cream,s*.88,.99,-1.13,.6,.59,.25,.22*s,0,-.17)
 }
 table(0,.53,1.44)
 fir(1.72,.07,.74)
 parcel(1.43,.45,.35,velvet);parcel(1.82,.59,.25,spruce)
 lampStand(-1.78,-1.25)
 portrait(0,0,2.04,-1.91,1.14,.96)
 for(const s of [-1,1])portrait(s<0?1:2,1.04*s,2.04,-1.91,.54,.68)
 target=rooms[1]
 windowPane(0,1.98,-1.96,1.32,1.18)
 for(const s of [-1,1]){
  box(tint,s*1.43,1.98,-1.71,1.12,1.24,.51)
  box(cream,s*1.43,1.98,-1.43,.93,1.05,.057)
  ball(gold,s*1.14,1.58,-1.36,.09,.09,.09)
 }
 box(wood,0,.5,-1.55,4.1,1,.85)
 for(let i=-2;i<=2;i++){
  box(i===1?cherry:tint,i*.8,.52,-1.09,.75,.82,.08)
  box(gold,i*.8,.8,-1.02,.35,.055,.04)
 }
 box(linen,0,1.03,-1.55,4.23,.12,1)
 box('#627880',0,1.1,-1.54,1,.025,.63)
 cyl(gold,.33,1.33,-1.86,.068,.5,.068)
 box(gold,.33,1.6,-1.7,.068,.06,.38)
 cyl(tint,1.24,1.29,-1.56,.6,.4,.6)
 cyl(cherry,1.24,1.52,-1.56,.65,.05,.65)
 plant(-1.58,1.1,-1.46,.55)
 table(0,.43,1.86)
 for(const sign of [-1,1]){
  stool(sign*1.28,.48)
  cyl(linen,sign*.53,.99,.43,.53,.038,.53)
  ball('#ed8064',sign*.54,1.11,.39,.3,.21,.27)
 }
 target=rooms[2]
 rug(.27,.5,3.1);bookcase(-1.45);bookcase(1.45);windowPane(0,1.9,-1.95,1.27,1.21)
 box(wood,0,.85,-.37,2.8,.16,1.03)
 for(const s of [-1,1])box(walnut,s*1.21,.4,-.37,.12,.8,.84)
 seat(0,.94)
 for(const s of [-1,1])box(linen,s*.23,1,-.35,.46,.085,.57,.15*s)
 for(let i=0;i<3;i++)box([tint,cherry,gold][i],.94,1+i*.13,-.36,.61,.13,.44,0,i*.08)
 plant(-1.55,0,1.24,.86,true)
 target=rooms[3]
 rug(0,.22,3.37)
 for(const sign of [-1,1]){
  const chair=child(),parent=target
  target=chair;seat(0,0);target=parent
  chair.position.set(sign,0,-.05);chair.rotation.y=-sign*.24
  plant(sign*1.74,0,-1.22,1)
 }
 table(0,.75,.96)
 for(const sign of [-1,1]){
  cyl(linen,sign*.22,1.09,.74,.24,.24,.24)
  cyl(walnut,sign*.22,1.214,.74,.19,.01,.19)
 }
 target=rooms[4]
 for(let i=0;i<5;i++)cyl(cream,.08+Math.sin(i*1.67)*.19,.027,1.77-i*.52,.63,.052,.46)
 for(const sign of [-1,1]){
  fir(sign*1.55,-1.43,.98,true)
  parcel(sign*1.62,-.81,.33,velvet)
 }
 for(let i=0;i<6;i++)box(i%2?wood:walnut,0,.52,-.75-i*.13,1.88,.08,.117)
 for(const s of [-1,1])box(walnut,s*.68,.25,-1.04,.12,.5,.65)
 box(wood,0,.88,-1.4,1.89,.43,.11)
 const flowers=Array.from({length:16},(_,i)=>{
  const bed=child();target=bed
  const x=(i%2?1:-1)*(i%4<2?1.06:1.75),z=1.75-Math.floor(i/4)*.53
  cyl(leaf,x,.23,z,.046,.45,.046)
  ball('#448351',x+.085,.24,z,.14,.29,.09,-.7)
  for(let j=0;j<5;j++)ball([linen,'#ff95ab',gold,'#e192db'][i%4],x+Math.sin(j*1.256)*.12,.47+.06*Math.cos(j*1.256),z+Math.cos(j*1.256)*.105,.16,.16,.16)
  ball(gold,x,.52,z,.16,.16,.16)
  target=rooms[4]
  return bed
 })
 target=rooms[5]
 rug(0,.5,3.26)
 for(let i=0;i<3;i++)portrait(i+3,(i-1)*1.19,1.88,-1.88,.84,1.13)
 box(wood,0,.58,-1.3,3.28,.59,.86)
 for(const i of [-1,0,1]){
  box(tint,i*1.04,.56,-.84,1,.5,.07)
  ball(gold,i*1.04,.59,-.78,.09,.09,.1)
  box(walnut,i*1.04,.14,-1.26,.14,.28,.54)
 }
 stool(-.6,.81,1.4);stool(.6,.81,1.4)
 lampStand(1.83,.13)
 const decors=[0,1,2].map(i=>{
  const parts:T.Group[]=[]
  for(const [r,x,y,z] of [[0,0,.97,.53],[1,0,.97,.48],[2,-.91,.93,-.37],[3,0,.97,.51],[5,0,.88,-1.21]]){
   target=new T.Group();rooms[r].add(target);target.position.set(x,y,z)
   if(i===0)plant(0,0,0,.52,true)
   else if(i===1){
    for(let n=-1;n<=1;n++){
     const h=.26+.12*(n+1)
     cyl(linen,n*.17,h*.5,0,.14,h,.14)
     ball(lamp,n*.17,h+.07,0,.067,.14,.067)
    }
   }else plant(0,0,0,.68)
   parts.push(target)
  }
  return parts
 })
 for(const {parent,shape,mat,list} of batches.values()){
  const mesh=new T.InstancedMesh(shape,mat,list.length)
  list.forEach((m,index)=>mesh.setMatrixAt(index,m))
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh);instanced.push(mesh)
 }
 batches.clear()
 const loader=new T.TextureLoader()
 let intendedAngle=.33,angle=.33,focus=initial.room,zoom=initial.room<0?0:1,frame=0
 const pos=new T.Vector3(0,1.78,0),center=pos.clone()
 let drag:{id:number,x:number,from:number,y:number}|undefined
 let last=0
 function draw(now:number){
  frame=0
  if(dead)return
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  const next=state.room<0?0:1
  if(state.room!==-1)focus=state.room
  const blend=state.reduced?1:1-Math.exp(-Math.min(120,now-last)/93)
  last=now
  const smooth=(v:number,d:number)=>Math.abs(v-d)<.001?d:v+(d-v)*blend
  zoom=smooth(zoom,next);angle=smooth(angle,intendedAngle)
  const end=focus===-1?pos:new T.Vector3(rooms[focus].position.x,rooms[focus].position.y+1.15,rooms[focus].position.z)
  end.lerp(pos,1-zoom);center.lerp(end,blend)
  if(center.distanceToSquared(end)<.00005)center.copy(end)
  rooms.forEach((g,n)=>{g.visible=n===focus||zoom<.84})
  const s=Math.abs(Math.sin(angle)),c=Math.cos(angle)
  const width=(13.7*c+8.8*s)*(1-zoom)+(4.85*c+4.8*s)*zoom
  const height=((8.8*c+13.7*s)*.71+4)*(1-zoom)+((4.6*c+4.6*s)*.62+2.7)*zoom
  const span=Math.max(width,height*w/h)*.53
  camera.left=-span;camera.right=span;camera.top=span*h/w;camera.bottom=-camera.top
  camera.position.set(Math.sin(angle)*21,21-6*zoom,c*21).add(center)
  camera.lookAt(center);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  if(angle!==intendedAngle||zoom!==next||!center.equals(end))refresh()
 }
 function refresh(){if(!frame&&!dead)frame=requestAnimationFrame(draw)}
 function resize(){renderer.setSize(host.clientWidth,host.clientHeight,false);refresh()}
 function update(values:HouseState){
  state=values;tint.color.set(houseColours[state.paint])
  for(const [i,parts] of decors.entries())for(const part of parts)part.visible=i===state.decor
  flowers.forEach((g,i)=>{g.visible=i<state.blooms})
  for(const {mat,index} of frames){
   const path=state.images[index]
   if(mat.userData.url===path)continue
   if(mat.map){textures.delete(mat.map);mat.map.dispose();mat.map=null}
   mat.userData.url=path;mat.color.set('#ac7892');mat.needsUpdate=true
   if(!path)continue
   loader.load(path,map=>{
    if(dead||mat.userData.url!==path){map.dispose();return}
    map.colorSpace=T.SRGBColorSpace
    const ratio=map.image.width/map.image.height/(index>=3?.84/1.13:index===0?1.14/.96:.54/.68)
    map.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio));map.offset.set((1-map.repeat.x)/2,(1-map.repeat.y)/2)
    textures.add(map);mat.map=map;mat.color.set('#ffffff');mat.needsUpdate=true;refresh()
   })
  }
  refresh()
 }
 const constrain=(value:number)=>Math.max(-.86,Math.min(.86,value))
 function turn(step:number){intendedAngle=constrain(intendedAngle+step*.22);refresh()}
 function down(e:PointerEvent){
  if(!e.isPrimary||e.button!==0)return
  drag={id:e.pointerId,x:e.clientX,from:intendedAngle,y:e.clientY}
  canvas.setPointerCapture(e.pointerId)
 }
 function move(e:PointerEvent){
  if(!drag||drag.id!==e.pointerId)return
  intendedAngle=constrain(drag.from-(e.clientX-drag.x)*2/host.clientWidth);refresh()
 }
 function up(e:PointerEvent){
  if(!drag||drag.id!==e.pointerId)return
  const old=drag;drag=undefined
  if(Math.hypot(e.clientX-old.x,e.clientY-old.y)>7)return
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),camera)
  const hits=ray.intersectObjects(rooms.filter(g=>g.visible),true)
  for(const hit of hits){
   let current:T.Object3D|null=hit.object
   while(current?.visible&&current.userData.room===undefined)current=current.parent
   if(current?.visible&&current.userData.room!==undefined){select(current.userData.room===state.room?-1:current.userData.room);break}
  }
 }
 const cancel=()=>{drag=undefined}
 host.append(canvas)
 const observer=new ResizeObserver(resize)
 observer.observe(host);resize()
 canvas.addEventListener('webglcontextlost',lost)
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move)
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel)
 update(initial)
 function dispose(){
  dead=true;cancelAnimationFrame(frame);observer.disconnect();canvas.remove()
  canvas.removeEventListener('webglcontextlost',lost)
  canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move)
  canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancel)
  for(const list of [instanced,[brick,globe,tube,pot,cone,star],materials,textures])for(const x of list)x.dispose()
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss()
 }
 return {update,turn,dispose}
}
