import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, CornerUpLeft, CornerUpRight, Expand, Grid2x2, Pause, Play, X } from 'lucide-react'
import type { ModuleProps } from './types'
import { museumText as words } from './museumText'
import { formatNumber as digit } from './numbers'
import './museum.css'

type Photo = ModuleProps['photos'][number]
type Move = 'forward' | 'back' | 'left' | 'right' | 'slideLeft' | 'slideRight'
type Gallery = {
  move: (action: Move) => void
  frame: (index: number | null) => void
  dispose: () => void
}
const roomWidth = 10.8
const half = roomWidth / 2
const height = 5.4
const centers = [-3.36, 0, 3.36]
const pi = Math.PI
const palettes = [
  ['#071f23','#155147','#bbad83'],
  ['#07242c','#255164','#b6bb9a'],
  ['#350f19','#7f2633','#df9958'],
  ['#112c26','#26543d','#cab484'],
  ['#311d19','#644030','#c9a36c'],
  ['#091c2b','#20465a','#c4af86'],
]
const paint = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  draw(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(w, h)
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

// Follow the arch with two rows of pine needles, a strand of lights and a velvet bow.
// The ornaments are part of the wall texture, including in the guided tour.
function garland(ctx:CanvasRenderingContext2D, x:number) {
  ctx.save()
  ctx.translate(x, 316)
  ctx.lineCap = 'round'
  for (let i = -66; i <= 66; i++) {
    ctx.save()
    ctx.rotate(i * .022)
    ctx.translate(0, -225)
    const dir = i < 0 ? -1 : 1
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(dir * (14 + (i & 3)), side * (10 + (i & 7)))
      ctx.strokeStyle = '#082d27'
      ctx.lineWidth = 9
      ctx.stroke()
      ctx.strokeStyle = i % 3 ? '#287057' : '#56936c'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    ctx.restore()
  }
  for (let i = -17; i <= 17; i++) {
    ctx.save()
    ctx.rotate(i * .084)
    ctx.translate(0, -225 + 7 * Math.sin(i * .86))
    const ornament = i % 4 === 2 || i % 4 === -2
    if (!ornament) glow(ctx, 0, 0, 27, 27, '#ffa938cf')
    ctx.fillStyle = ornament ? '#ac1828' : '#fff0b1'
    ctx.beginPath()
    ctx.arc(0, 0, ornament ? 8 : 3.6, 0, pi * 2)
    ctx.fill()
    glow(ctx, -2, -2, 4, 4, '#fff7b9')
    ctx.restore()
  }
  ctx.translate(0, -222)
  ctx.strokeStyle = '#f2c279'
  ctx.lineWidth = 1.4
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    ctx.fillStyle = '#941123'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(20, 7)
    ctx.lineTo(40, 45)
    ctx.lineTo(26, 41)
    ctx.lineTo(19, 54)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#b91f30'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(49, -44, 54, 44, 0, 0)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = '#ecc06d'
  ctx.beginPath()
  ctx.arc(0, 0, 8, 0, pi * 2)
  ctx.fill()
  ctx.restore()
}

// Lights and mouldings baked into local textures keep the gallery inexpensive on mobile.
function wallArt(room: number, windowWall: boolean) {
  return paint(1600, 800, ctx => {
    const [dark, middle, light] = palettes[room]
    const g = ctx.createLinearGradient(0, 0, 0, 800)
    g.addColorStop(0, dark)
    g.addColorStop(.08, middle)
    g.addColorStop(.35, middle)
    g.addColorStop(1, dark)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1600, 800)
    for (const p of centers) {
      const x = 800 + p / roomWidth * 1600
      ctx.beginPath()
      ctx.moveTo(x - 45, 39)
      ctx.bezierCurveTo(x - 55, 180, x - 300, 340, x - 280, 749)
      ctx.lineTo(x + 280, 749)
      ctx.bezierCurveTo(x + 300, 340, x + 55, 180, x + 45, 39)
      ctx.closePath()
      ctx.save()
      ctx.clip()
      glow(ctx, x, 340, 300, 550, light + '5c')
      ctx.restore()
      glow(ctx, x, 255, 245, 405, light + 'a0')
      glow(ctx, x, 265, 170, 260, '#ffe1bc65')
      glow(ctx, x, 40, 143, 65, '#ffeac89c')
      glow(ctx, x, 750, 270, 65, '#f3c88c45')
      for (const inset of [0, 9]) {
        ctx.strokeStyle = inset ? '#eecf937a' : '#1a0e1c70'
        ctx.lineWidth = inset ? 1.2 : 3
        ctx.beginPath()
        ctx.moveTo(x - 226 + inset, 720 - inset)
        ctx.lineTo(x - 226 + inset, 316)
        ctx.arc(x, 316, 226 - inset, pi, 2 * pi)
        ctx.lineTo(x + 226 - inset, 720 - inset)
        ctx.closePath()
        ctx.stroke()
      }
      garland(ctx, x)
      if (windowWall) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(x - 181, 707)
        ctx.lineTo(x - 181, 326)
        ctx.arc(x, 326, 181, pi, pi * 2)
        ctx.lineTo(x + 181, 707)
        ctx.closePath()
        ctx.lineWidth = 18
        ctx.strokeStyle = '#092222'
        ctx.stroke()
        ctx.lineWidth = 4
        ctx.strokeStyle = '#cda666'
        ctx.stroke()
        ctx.clip()
        night(ctx, x - 181, 140, 362, 567)
        ctx.fillStyle = '#0c2023'
        for (const dx of [-96, 96]) ctx.fillRect(x + dx, 140, 5, 570)
        for (const y of [326, 576]) ctx.fillRect(x - 181, y, 362, 5)
        ctx.restore()
      }
    }
    for (let i = 0; i < 68000; i++) {
      ctx.fillStyle = i % 2 ? '#fbce960a' : '#0b081b12'
      ctx.fillRect(Math.random() * 1600, Math.random() * 800, 1, 2)
    }
  })
}

function night(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#051b2a'
  ctx.fillRect(x, y, w, h)
  glow(ctx, x + w * .31, y + h * .42, w * .81, h * .59, '#3b8c9695')
  glow(ctx, x + w * .83, y + h * .91, w * .94, h * .81, '#ffba70aa')
  if (w < h) {
    // Snow drifts and two layers of fir silhouettes behind the panes.
    for (const layer of [0, 1]) {
      for (let i = 0; i < 16; i++) {
        const u = x + w * (i + layer * .5) / 15
        const v = y + h * (.74 + layer * .15 + Math.sin(i * .5) * .04)
        const size = 48 + (i * 37 + layer * 7) % 100
        for (let j = 0; j < 4; j++) {
          ctx.fillStyle = layer ? '#0e383e' : '#28535e'
          const top = v - size + j * size * .19
          const radius = size * (.1 + j * .05)
          ctx.beginPath()
          ctx.moveTo(u, top)
          ctx.lineTo(u + radius, top + size * .44)
          ctx.lineTo(u - radius, top + size * .44)
          ctx.fill()
        }
      }
      ctx.fillStyle = layer ? '#adc4cf' : '#7294a2'
      ctx.beginPath()
      ctx.ellipse(x + w * (.25 + .5 * layer), y + h * (1.07 + layer * .14), w, h * .36, 0, 0, pi * 2)
      ctx.fill()
    }
  }
  for (let i = 0; i < w * h / 370; i++) {
    ctx.fillStyle = i % 2 ? '#fff8dc8e' : '#b7cef5be'
    const size = Math.random() ** 3 * 2 + .5
    ctx.fillRect(x + Math.random() * w, y + Math.random() * h, size, size)
  }
}

function skylight() {
  return paint(1024, 1024, ctx => {
    night(ctx, 0, 0, 1024, 1024)
    ctx.translate(512, 512)
    glow(ctx, 0, 0, 408, 408, '#f8d8ad92')
    ctx.strokeStyle = '#ccac7e'
    for (const r of [86, 101, 347, 469, 497]) {
      ctx.lineWidth = r === 497 ? 9 : 2
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, pi * 2)
      ctx.stroke()
    }
    for (let i = 0; i < 20; i++) {
      ctx.rotate(pi / 10)
      ctx.beginPath()
      ctx.moveTo(0, 101)
      ctx.lineTo(0, 493)
      ctx.lineWidth = 3
      ctx.stroke()
    }
    ctx.fillStyle = '#fff3d5'
    ctx.beginPath()
    ctx.arc(0, 0, 75, 0, pi * 2)
    ctx.fill()
  })
}

function parquet() {
  return paint(1024, 1024, ctx => {
    ctx.fillStyle = '#251d19'
    ctx.fillRect(0, 0, 1024, 1024)
    for (const x of [193, 512, 831]) {
      glow(ctx, x, 15, 180, 342, '#ebbd8659')
      glow(ctx, x, 1010, 180, 342, '#86cec25e')
      glow(ctx, 15, x, 342, 180, '#ebbd8659')
      glow(ctx, 1010, x, 342, 180, '#ebbd8659')
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#24162733' : '#dddde009'
        ctx.fillRect(i * 128, j * 128, 128, 128)
        ctx.strokeStyle = '#b8a88e40'
        ctx.strokeRect(i * 128, j * 128, 128, 128)
      }
    }
    for (const inset of [72, 80]) {
      ctx.lineWidth = 1.6
      ctx.strokeStyle = '#d2ab70bd'
      ctx.strokeRect(inset, inset, 1024 - inset * 2, 1024 - inset * 2)
    }
    for (let i = 0; i < 44000; i++) {
      ctx.fillStyle = '#e0d5ff08'
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2)
    }
  })
}

function buildGallery(
  host: HTMLDivElement,
  photos: Photo[],
  room: number,
  reduced: boolean,
  onOpen: (photo: Photo) => void,
  onManual: () => void,
  onFailure: () => void,
): Gallery {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setClearColor('#051b20')
  renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio || 1))
  const canvas = renderer.domElement
  canvas.setAttribute('aria-label', words.keyboard)
  canvas.tabIndex = 0
  host.append(canvas)
  const scene = new THREE.Scene()
  const roomGroup = new THREE.Group()
  scene.add(roomGroup)
  const camera = new THREE.PerspectiveCamera(53, 1, .05, 35)
  camera.rotation.order = 'YXZ'
  camera.position.set(0, 1.72, reduced ? 2.3 : 3.75)
  camera.rotation.x = .065
  const destination = new THREE.Vector3(0, 1.72, 2.3)
  let yaw = 0, pitch = .065, focused: number | null = null
  let disposed = false
  const maps = new Set<THREE.Texture>()
  const remember = <T extends THREE.Texture>(texture: T) => {
    maps.add(texture)
    return texture
  }
  const art: THREE.Mesh[] = []
  const viewpoints: { center: THREE.Vector3; normal: THREE.Vector3; width: number; height: number; yaw: number }[] = []
  const sharedPlane = new THREE.PlaneGeometry()
  function panel(parent: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, material: THREE.MeshBasicMaterialParameters) {
    const mesh = new THREE.Mesh(sharedPlane, new THREE.MeshBasicMaterial(material))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, 1)
    parent.add(mesh)
    return mesh
  }
  // Draw all repeated mouldings and frame layers with one instanced mesh.
  const boxes: { matrix: THREE.Matrix4; tint: THREE.Color }[] = []
  function edge(parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, color: string) {
    const transform = new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z)
    boxes.push({ matrix: transform.premultiply(parent.matrix), tint: new THREE.Color(color) })
  }

  const walls = [remember(wallArt(room, false)), remember(wallArt(room, true))]
  const loader = new THREE.TextureLoader()
  const brass = '#c9a469'
  const shadow = '#171e1b'
  const lamp = '#fff1cf'
  for (const [wallIndex, angle] of [0, pi / 2, -pi / 2, pi].entries()) {
    const wall = new THREE.Group()
    wall.rotation.y = angle
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(wall.quaternion)
    wall.position.copy(normal).multiplyScalar(-half)
    wall.updateMatrix()
    roomGroup.add(wall)
    panel(wall, roomWidth, height, 0, height / 2, 0, {map: walls[wallIndex === 3 ? 1 : 0]})
    for (const y of [.13, height - .13]) {
      edge(wall, roomWidth, .26, .09, 0, y, .045, shadow)
      edge(wall, roomWidth, .014, .12, 0, y - .094, .065, brass)
      edge(wall, roomWidth, .018, .12, 0, y + .095, .065, brass)
      edge(wall, roomWidth, .026, .12, 0, y, .065, y > 1 ? lamp : brass)
    }
    for (const x of [-half + .13, half - .13]) {
      edge(wall, .25, height, .27, x, height / 2, .133, shadow)
      for (const dx of [-.092, .092]) edge(wall, .014, height, .025, x + dx, height / 2, .274, brass)
      edge(wall, .065, 2.6, .04, x, 2.67, .27, lamp)
    }
    if (wallIndex === 3) continue
    for (const [place, x] of centers.entries()) {
      edge(wall, .55, .074, .33, x, height - .23, .32, shadow)
      edge(wall, .42, .023, .26, x, height - .275, .33, lamp)
      const remaining = photos.length - wallIndex * 3
      if ((remaining === 1 && place !== 1) || (remaining === 2 && place === 1)) continue
      const index = wallIndex * 3 + (remaining === 1 ? 0 : remaining === 2 ? place / 2 : place)
      const photo = photos[index]
      if (!photo) continue
      const ratio = photo.width / photo.height || 1
      const w = Math.min(2.64, 2.42 * ratio), h = w / ratio
      const y = 2.2
      edge(wall, w + .31, h + .31, .028, x, y - .061, .02, '#1a1221')
      edge(wall, w + .28, h + .28, .082, x, y, .077, '#513123')
      edge(wall, w + .25, h + .25, .024, x, y, .128, '#f8d09a')
      edge(wall, w + .22, h + .22, .025, x, y, .144, '#815135')
      edge(wall, w + .167, h + .167, .016, x, y, .17, '#ecc184')
      edge(wall, w + .14, h + .14, .016, x, y, .189, '#ebe0cd')
      edge(wall, w + .02, h + .02, .012, x, y, .201, '#150d15')
      edge(wall, .42, .107, .035, x, y - h / 2 - .34, .022, brass)
      edge(wall, .24, .009, .008, x, y - h / 2 - .33, .042, '#745838')
      edge(wall, .13, .006, .008, x, y - h / 2 - .36, .042, '#745838')
      const map = remember(loader.load(photo.thumb, () => invalidate()))
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      const painting = panel(wall, w, h, x, y, .212, { map })
      painting.userData.index = index
      art.push(painting)
      viewpoints.push({
        center: painting.getWorldPosition(new THREE.Vector3()),
        normal, width: w + .33, height: h + .33, yaw: angle,
      })
    }
  }
  const mouldings = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), boxes.length)
  boxes.forEach(({matrix, tint}, index) => {
    mouldings.setMatrixAt(index, matrix)
    mouldings.setColorAt(index, tint)
  })
  roomGroup.add(mouldings)
  const ceiling = panel(roomGroup, roomWidth, roomWidth, 0, height, 0, {color:'#0e0e21'})
  ceiling.rotation.x = pi / 2
  const dome = new THREE.Mesh(new THREE.CircleGeometry(4.1, 96), new THREE.MeshBasicMaterial({map:remember(skylight())}))
  dome.rotation.x = pi / 2
  dome.position.y = height - .02
  roomGroup.add(dome)
  // The mirrored room is visible through a translucent tiled surface. No offscreen pass.
  const reflection = roomGroup.clone()
  reflection.scale.y = -1
  scene.add(reflection)
  const floor = panel(scene, roomWidth, roomWidth, 0, 0, 0, {map:remember(parquet()), transparent:true, opacity:.825})
  floor.rotation.x = -pi / 2
  scene.updateMatrixWorld(true)

  let animation = 0
  let previousTime = performance.now()
  const keys = new Set<Move>()
  function invalidate() {
    if (!disposed && !animation) {
      previousTime = performance.now()
      animation = requestAnimationFrame(draw)
    }
  }
  function constrain() {
    const max = half - .8
    destination.x = THREE.MathUtils.clamp(destination.x, -max, max)
    destination.z = THREE.MathUtils.clamp(destination.z, -max, max)
  }
  function travel(action: Move, amount: number) {
    if (action === 'left' || action === 'right') {
      yaw += amount * (action === 'left' ? 1 : -1)
    } else {
      const sliding = action === 'slideLeft' || action === 'slideRight'
      const direction = yaw + (sliding ? pi / 2 : 0)
      const step = amount * (action === 'forward' || action === 'slideLeft' ? 1 : -1)
      destination.x -= Math.sin(direction) * step
      destination.z -= Math.cos(direction) * step
      constrain()
    }
    invalidate()
  }
  function draw(now: number) {
    animation = 0
    if (disposed) return
    const dt = Math.min(.06, (now - previousTime) / 1000)
    previousTime = now
    for (const key of keys) travel(key, dt * (['left','right'].includes(key) ? 1.8 : 2.85))
    const mix = reduced ? 1 : 1 - Math.exp(-dt * (focused == null ? 8 : 3.1))
    camera.position.lerp(destination, mix)
    camera.rotation.y += (yaw - camera.rotation.y) * mix
    camera.rotation.x += (pitch - camera.rotation.x) * mix
    renderer.render(scene, camera)
    if (keys.size || destination.distanceToSquared(camera.position) > .000001 ||
      Math.abs(camera.rotation.y - yaw) + Math.abs(camera.rotation.x - pitch) > .00015) {
      if (!animation) animation = requestAnimationFrame(draw)
    }
  }
  function frame(index: number | null) {
    focused = index
    if (index == null || !viewpoints[index]) return
    keys.clear()
    const target = viewpoints[index]
    const angle = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const distance = Math.max(
      target.height / (2 * angle * .58),
      target.width / (2 * angle * camera.aspect * .83),
    )
    destination.copy(target.center).addScaledVector(target.normal, distance)
    constrain()
    pitch = 0
    yaw += Math.atan2(Math.sin(target.yaw - yaw), Math.cos(target.yaw - yaw))
    invalidate()
  }
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight)
    camera.aspect = w / h
    camera.fov = camera.aspect < .88 ? 68 : 53
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    if (focused !== null) frame(focused)
    invalidate()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()

  const ray = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  function hit(x: number, y: number) {
    const bounds = canvas.getBoundingClientRect()
    pointer.set((x - bounds.left) * 2 / bounds.width - 1, 1 - (y - bounds.top) * 2 / bounds.height)
    ray.setFromCamera(pointer, camera)
    return ray.intersectObjects([...art, floor], false)[0]
  }
  function manual() {
    focused = null
    onManual()
  }
  let drag: {id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean} | undefined
  function begin(e: PointerEvent) {
    if (drag || e.button !== 0) return
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, yaw, pitch, moved:false}
  }
  function point(e: PointerEvent) {
    if (!drag) {
      const item = hit(e.clientX, e.clientY)
      canvas.style.cursor = item && item.object !== floor ? 'zoom-in' : 'grab'
      return
    }
    if (drag.id !== e.pointerId) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 5) return
      manual()
      drag.moved = true
    }
    canvas.style.cursor = 'grabbing'
    yaw = drag.yaw + dx * 3.6 / Math.max(450, canvas.clientWidth)
    pitch = THREE.MathUtils.clamp(drag.pitch + dy * 2 / Math.max(450, canvas.clientHeight), -.72, .96)
    invalidate()
  }
  function release(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    const moved = drag.moved
    drag = undefined
    canvas.style.cursor = 'grab'
    if (moved || e.type === 'pointercancel') return
    const tapped = hit(e.clientX, e.clientY)
    if (!tapped) return
    if (tapped.object === floor) {
      manual()
      destination.set(tapped.point.x, 1.72, tapped.point.z)
      pitch = .065
      constrain()
      invalidate()
    } else {
      onOpen(photos[tapped.object.userData.index])
    }
  }
  function wheel(e: WheelEvent) {
    if (e.ctrlKey) return
    e.preventDefault()
    manual()
    travel(e.deltaY < 0 ? 'forward' : 'back', Math.min(.84, Math.abs(e.deltaY) * .008))
  }
  const bindings: Record<string, Move> = {
    ArrowUp:'forward', ArrowDown:'back', ArrowLeft:'left', ArrowRight:'right',
    KeyA:'slideLeft', KeyD:'slideRight', KeyW:'forward', KeyS:'back',
  }
  function keyboard(e: KeyboardEvent) {
    if (e.type === 'keyup') {
      keys.delete(bindings[e.code])
      return
    }
    if ((document.activeElement !== document.body && document.activeElement !== canvas) ||
      document.querySelector('dialog[open], [aria-modal="true"]') || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'Enter' && !e.repeat && document.activeElement === canvas) {
      const bounds = canvas.getBoundingClientRect()
      const item = hit(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
      if (item && item.object !== floor) onOpen(photos[item.object.userData.index])
      return
    }
    if (!bindings[e.code]) return
    e.preventDefault()
    if (e.repeat) return
    manual()
    keys.add(bindings[e.code])
    travel(bindings[e.code], .09)
  }
  const clear = () => keys.clear()
  canvas.addEventListener('pointerdown', begin)
  canvas.addEventListener('pointermove', point)
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('wheel', wheel, {passive:false})
  canvas.addEventListener('webglcontextlost', onFailure)
  window.addEventListener('keydown', keyboard)
  window.addEventListener('keyup', keyboard)
  window.addEventListener('blur', clear)
  return {
    move: action => {
      manual()
      travel(action, action === 'left' || action === 'right' ? pi / 6 : .87)
    },
    frame,
    dispose: () => {
      disposed = true
      cancelAnimationFrame(animation)
      observer.disconnect()
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('keyup', keyboard)
      window.removeEventListener('blur', clear)
      canvas.removeEventListener('webglcontextlost', onFailure)
      const assets = new Set<{dispose: () => void}>()
      scene.traverse(node => {
        if (node instanceof THREE.Mesh) {
          assets.add(node.geometry)
          assets.add(node.material)
          if (node instanceof THREE.InstancedMesh) assets.add(node)
        }
      })
      for (const item of assets) item.dispose()
      for (const map of maps) map.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

function roomsFor(photos: Photo[]) {
  return words.rooms.flatMap((title, index) => {
    const first = Math.ceil(photos.length * index / words.rooms.length)
    const last = Math.ceil(photos.length * (index + 1) / words.rooms.length)
    const wings = Math.max(1, Math.ceil((last - first) / 9))
    return Array.from({length: wings}, (_, wing) => ({
      title, index, wing: wings > 1 ? wing + 1 : null,
      photos: photos.slice(first + wing * 9, Math.min(last, first + (wing + 1) * 9)),
    }))
  })
}

export default function Museum({photos, sound, reduced, light, openPhoto}: ModuleProps) {
  const rooms = useMemo(() => roomsFor(photos), [photos])
  const [page, setPage] = useState(0)
  const [menu, setMenu] = useState(false)
  const [guide, setGuide] = useState<number | null>(null)
  const [grid, setGrid] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const gallery = useRef<Gallery | null>(null)
  const open = useRef(openPhoto)
  open.current = openPhoto
  const tone = useRef(sound)
  tone.current = sound
  const selected = Math.min(rooms.length - 1, page)
  const room = rooms[selected]
  const simple = light || unavailable
  const showGrid = simple || grid
  const current = guide == null ? undefined : room.photos[guide]
  const roomKey = room.index + '/' + room.photos.map(photo => photo.id).join(',')
  const stop = useCallback(() => {
    setMenu(false)
    setGuide(null)
  }, [])
  const view = useCallback((photo: Photo) => {
    stop()
    open.current(photo)
  }, [stop])
  function choose(index: number) {
    stop()
    setPage((index + rooms.length) % rooms.length)
    tone.current(1)
  }

  useEffect(() => {
    if (!stage.current || simple || !room.photos.length) return
    const fail = () => setUnavailable(true)
    try {
      const instance = buildGallery(stage.current, room.photos, room.index, reduced, view, stop, fail)
      gallery.current = instance
      return () => {
        gallery.current = null
        instance.dispose()
      }
    } catch {
      stage.current.replaceChildren()
      fail()
    }
  }, [roomKey, simple, reduced, stop, view])

  useEffect(() => {
    gallery.current?.frame(guide)
    if (guide === null) return
    const timer = window.setTimeout(() => {
      if (guide + 1 < room.photos.length) {
        setGuide(guide + 1)
      } else {
        const target = rooms.findIndex((item, i) => i > selected && item.photos.length)
        if (target < 0) setGuide(null)
        else {
          tone.current(1)
          setPage(target)
          setGuide(0)
        }
      }
    }, 5300)
    return () => window.clearTimeout(timer)
  }, [guide, roomKey, simple, reduced])

  const toggleTour = () => {
    setMenu(false)
    setGrid(false)
    tone.current(guide == null ? 4 : 1)
    setGuide(guide == null ? 0 : null)
  }

  return <section className={'mu' + (reduced ? ' mu-still' : '')} dir="rtl"
    onKeyDown={e => { if (e.key === 'Escape' && menu) { e.stopPropagation(); setMenu(false) } }}
    aria-label={words.walk}>
    <div className="mu-stage" ref={stage} hidden={showGrid || !room.photos.length} />
    {!room.photos.length ? <p className="mu-empty">{words.empty}</p> :
      showGrid && <div className="mu-gallery" aria-label={words.gallery} key={roomKey}>
        {current ? <button onClick={() => view(current)} aria-label={words.open} className="mu-projector">
          <img src={current.src} alt={current.caption || words.painting} />
        </button> : <div className="mu-grid">
          {room.photos.map((photo, index) =>
            <button key={photo.id} onClick={() => view(photo)}>
              <img loading="lazy" src={photo.thumb} alt={photo.caption || words.painting + ' ' + digit(index + 1)} />
            </button>)}
        </div>}
      </div>}
    <div className="mu-vignette" />
    {menu && <button className="mu-shade" onClick={() => setMenu(false)} aria-label={words.backToRoom}/>}
    <div className="mu-picker">
      <div className="mu-panel mu-head">
        <button title={words.previous} aria-label={words.previous} onClick={() => choose(selected - 1)}><ChevronRight /></button>
        <button className="mu-title" aria-expanded={menu} onClick={() => { setGuide(null); setMenu(!menu) }}>
          <span>{digit(room.index + 1)}</span>
          <strong>{room.title}{room.wing && ' · ' + digit(room.wing)}</strong>
          <ChevronDown />
        </button>
        <button title={words.next} aria-label={words.next} onClick={() => choose(selected + 1)}><ChevronLeft /></button>
      </div>
      {menu && <div className="mu-panel mu-options" aria-label={words.choose}>
        {rooms.map((item, i) => <button key={i} onClick={() => choose(i)} aria-current={i === selected}>
          <span>{digit(item.index + 1)}</span>
          {item.title}
          {item.wing && <small>{words.wing} {digit(item.wing)}</small>}
        </button>)}
      </div>}
    </div>
    {!!room.photos.length && <div className="mu-tools">
      {!showGrid && !current && <p>{words.walkHint}</p>}
        {current && <p aria-live="polite">{words.painting} <bdi>{digit((guide ?? 0) + 1)} / {digit(room.photos.length)}</bdi></p>}
      <div className="mu-panel mu-buttons">
        <button className="mu-tour" onClick={toggleTour}>
          {current ? <Pause /> : <Play />}{current ? words.stop : words.tour}
        </button>
        {current ? <button onClick={() => view(current)} className="mu-open"><Expand />{words.open}</button> :
          !showGrid && <div className="mu-move" aria-label={words.walk}>
            {([['right', CornerUpRight], ['forward', ArrowUp], ['back', ArrowDown], ['left', CornerUpLeft]] as const).map(([action, Icon]) =>
              <button key={action} title={words[action]} aria-label={words[action]} onClick={() => gallery.current?.move(action)}><Icon /></button>)}
          </div>}
        {!simple && !current && <button className="mu-grid-switch" aria-label={grid ? words.backToRoom : words.paintings}
          title={grid ? words.backToRoom : words.paintings} onClick={() => { stop(); setGrid(!grid) }}>
          {grid ? <X /> : <Grid2x2 />}<span>{grid ? words.backToRoom : words.paintings}</span>
        </button>}
      </div>
    </div>}
  </section>
}
