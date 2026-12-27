import * as THREE from 'three'
import { GLTFLoader } from '../kit/three/loaders/GLTFLoader.js'
import { mergeGeometries } from '../kit/three/utils/BufferGeometryUtils.js'
import { onTap, unlock } from '../kit/unlock.js'
import { makeMoves } from '../kit/moves.js'
import { progress } from '../kit/progress.js'
import { ARENA, BASKET, newGame, step } from './herd.js'

const $ = id => document.getElementById(id)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const COUNT = 10, NIGHT = 0x2a2350

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
document.body.prepend(renderer.domElement)
const canvas = renderer.domElement
const scene = new THREE.Scene()
scene.background = new THREE.Color(NIGHT)
scene.fog = new THREE.Fog(NIGHT, 26, 48)
const camera = new THREE.PerspectiveCamera(42, 1, .1, 100)
scene.add(new THREE.HemisphereLight(0xffe2b8, 0x6a5a96, 1.9))
const sun = new THREE.DirectionalLight(0xffd9a0, 2.1)
sun.position.set(-6, 14, 7); sun.castShadow = true
sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 14, bottom: -13, near: 1, far: 34 })
scene.add(sun)

// Every still thing is baked into one colored mesh, so the iPad draws the whole market in one go
const V = (x, y, z) => new THREE.Vector3(x, y, z)
function part(geo, color, pos = V(0, 0, 0), rot = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...scale)))
  g.deleteAttribute('uv')
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(a, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n)
const sph = (r, n = 16) => new THREE.SphereGeometry(r, n, n * .7 | 0)
const solid = [], glow = []
const add = (...a) => solid.push(part(...a)), shine = (...a) => glow.push(part(...a))

function sign(text, color, pos, ry) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160
  const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 512, 160)
  x.strokeStyle = '#fff6e0'; x.lineWidth = 10; x.strokeRect(12, 12, 488, 136)
  x.fillStyle = '#fff6e0'; x.font = '800 92px ui-rounded, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillText(text, 256, 86, 450)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .72), new THREE.MeshBasicMaterial({ map: t }))
  m.position.copy(pos); m.rotation.y = ry; scene.add(m)
}

function market() {
  add(box(60, .2, 60), 0x5b4f7d, V(0, -.16, 0)); add(box(17, .1, 28), 0xa98562, V(0, -.08, 0))
  for (let i = -8; i < 8; i++) for (let j = -14; j < 13; j++) {                  // paving stones
    const tint = new THREE.Color(0xc9a57e).offsetHSL(0, 0, ((i * 7 + j * 13 & 7) - 3.5) * .007)
    add(box(.95, .06, .95), tint, V(i + .5, -.03, j + .5))
  }
  const stalls = [['Phở', 0xd8483e], ['Bánh mì', 0x2f8f83], ['Chè', 0xe58a2d], ['Bún chả', 0x3f6fb5]]
  for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
    const [name, color] = stalls[(k + (side > 0 ? 2 : 0)) % 4], X = side * 9.1, z = -7.8 + k * 5
    const at = (dx, y, dz) => V(X - side * dx, y, z + dz)
    add(box(1.5, 1, 3.4), 0x9a6238, at(0, .5, 0)); add(box(1.7, .1, 3.6), 0xe8c48f, at(0, 1.05, 0))
    for (const p of [-1.7, 1.7]) { add(cyl(.06, .06, 2.8, 8), 0x7a4a2a, at(.75, 1.4, p)); add(cyl(.06, .06, 3.2, 8), 0x7a4a2a, at(-.75, 1.6, p)) }
    for (let s = 0; s < 6; s++) add(box(2.3, .09, .64), s % 2 ? 0xfff1d6 : color, at(.15, 2.95, -1.6 + s * .64), [0, 0, side * .2])
    sign(name, '#' + new THREE.Color(color).multiplyScalar(.75).getHexString(), at(.78, .5, 0), -side * Math.PI / 2)
    add(cyl(.36, .3, .42), 0x9aa3ad, at(0, 1.3, -1)); add(cyl(.33, .33, .03), 0xf3c46a, at(0, 1.51, -1))
    for (let b = 0; b < 3; b++) { add(cyl(.24, .14, .16), 0xfaf3e6, at(.2, 1.18, .05 + b * .56)); add(sph(.17, 10), [0x7fb54a, 0xe86d4f, 0xf6d06a][(b + k) % 3], at(.2, 1.25, .05 + b * .56), [0, 0, 0], [1, .5, 1]) }
    const wall = [0xf0c25e, 0xe9a96b, 0x8fc0a9, 0xf2d79a][(k + (side > 0)) % 4], h = 6.5 + (k * 5 + (side > 0 ? 2 : 0)) % 3    // tube houses behind
    add(box(3, h, 4.7), wall, V(side * 12.4, h / 2, z)); add(box(3.3, .25, 4.9), 0xa9573c, V(side * 12.4, h + .1, z))
    for (const wz of [-1.2, 1.2]) for (const y of [3.9, 5.7]) if (y < h - .5) {
      shine(box(.06, 1, .85), 0xffdf8e, V(side * 10.88, y, z + wz))
      for (const e of [-.6, .6]) add(box(.09, 1.1, .32), 0x3f7f6b, V(side * 10.86, y, z + wz + e))
    }
  }
  for (const [x, z] of [[-7.4, -5.4], [7.4, -.4], [-7.4, 4.7], [7.4, 9.2], [-7.4, 9.4], [7.4, -5.2]]) {                // little plastic stools
    const c = (x + z | 0) % 2 ? 0x3d7fd1 : 0xe0483f
    add(cyl(.27, .3, .09, 12), c, V(x, .5, z)); for (const a of [0, 1.57, 3.14, 4.71]) add(cyl(.045, .055, .5, 6), c, V(x + Math.cos(a) * .21, .25, z + Math.sin(a) * .21))
  }
  for (const [i, c] of [0xe9a96b, 0xf0c25e, 0x8fc0a9, 0xf2d79a, 0xe58f7a].entries()) {                                // the far end of the street
    const x = -9.6 + i * 4.8, h = 6 + i * 3 % 4; add(box(4.6, h, 2), c, V(x, h / 2, -14.5)); add(box(4.8, .25, 2.3), 0xa9573c, V(x, h + .1, -14.5))
    for (const wx of [-1, 1]) for (const y of [2.2, 4.4]) shine(box(.9, 1.1, .06), 0xffdf8e, V(x + wx, y, -13.47))
  }
  const string = (a, b, n, sag, from) => {                                                                            // lanterns: along both sides and across the far end
    const at = i => { const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin((t * (n / 6) % 1) * Math.PI) * sag; return p }
    for (let i = 0; i <= n; i++) {
      const { x, y, z } = at(i)
      if (i % 3 === 1) {
        shine(sph(.34, 14), [0xff5b45, 0xffc247, 0xff8f3a, 0x5fd0b0][(i + from) % 4], V(x, y - .5, z), [0, 0, 0], [1, .82, 1])
        add(cyl(.13, .13, .1, 10), 0x7a3a1c, V(x, y - .2, z)); add(cyl(.02, .05, .3, 6), 0xffd980, V(x, y - .93, z))
      } else shine(sph(.07, 8), 0xffeebb, V(x, y - .08, z))
      if (i < n) { const p = V(x, y, z), q = at(i + 1), g = cyl(.014, .014, p.distanceTo(q), 5)
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize())); add(g, 0x1d183a, p.add(q).multiplyScalar(.5)) }
    }
  }
  for (const side of [-1, 1]) string(V(side * 7.9, 4.6, -12.5), V(side * 7.9, 4.6, 10), 18, .7, side + 1)
  string(V(-7.9, 5.2, -12.5), V(7.9, 5.2, -12.5), 12, .8, 1)
  // The steamer basket
  const B = V(BASKET.x, 0, BASKET.z), r = BASKET.r
  add(cyl(r, r, .55, 40), 0xd9a55c, V(B.x, .28, B.z)); add(cyl(r - .14, r - .14, .02, 40), 0xf7e6bd, V(B.x, .56, B.z))
  for (const y of [.08, .5]) add(new THREE.TorusGeometry(r, .075, 8, 44), 0xa86f32, V(B.x, y, B.z), [Math.PI / 2, 0, 0])
}
market()
const world = new THREE.Mesh(mergeGeometries(solid), new THREE.MeshLambertMaterial({ vertexColors: true }))
world.receiveShadow = world.castShadow = true
scene.add(world, new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ vertexColors: true })))

const ring = new THREE.Mesh(new THREE.RingGeometry(BASKET.r + .25, BASKET.r + .5, 56), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .6 }))
ring.rotation.x = -Math.PI / 2; ring.position.set(BASKET.x, .03, BASKET.z); scene.add(ring)
const pointer = new THREE.Mesh(new THREE.RingGeometry(.28, .42, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 }))
pointer.rotation.x = -Math.PI / 2; pointer.position.y = .04; pointer.visible = false; scene.add(pointer)

// ---------- Dumplings ----------
function dumplingGeometry() {
  const g = new THREE.SphereGeometry(.42, 44, 16), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const up = Math.max(0, y / .42), fold = 1 + .1 * up * (1 - up * .3) * Math.cos(Math.atan2(z, x) * 11), pinch = 1 - .3 * up ** 3
    y = y > 0 ? y * .84 + .15 * up ** 5 : y * .72
    p.setXYZ(i, x * fold * pinch * 1.06, y + .3, z * fold * pinch * 1.06)
  }
  const face = [part(g, 0xfff3dc), part(sph(.075, 10), 0xf4dcb4, V(0, .83, 0), [0, 0, 0], [1, .7, 1])]
  for (const s of [-1, 1]) {
    face.push(part(sph(.048, 10), 0x2a1d18, V(s * .14, .36, .405), [0, 0, 0], [1, 1.25, .6]), part(sph(.016, 6), 0xffffff, V(s * .14 - .012, .385, .436)),
      part(sph(.055, 10), 0xffa48f, V(s * .245, .275, .36), [0, s * .6, 0], [1, .6, .35]))
  }
  face.push(part(new THREE.TorusGeometry(.05, .013, 6, 12, Math.PI), 0x2a1d18, V(0, .3, .44), [0, 0, Math.PI]))
  const m = mergeGeometries(face.map(f => f)); m.computeVertexNormals(); return m
}
const dumplingGeo = dumplingGeometry(), dumplingMat = new THREE.MeshLambertMaterial({ vertexColors: true })
const dumplingMeshes = Array.from({ length: COUNT }, () => { const m = new THREE.Mesh(dumplingGeo, dumplingMat); m.castShadow = true; scene.add(m); return m })
const slotSpot = i => i < 3 ? V(Math.cos(i * 2.09) * .45, .56, Math.sin(i * 2.09) * .45) : V(Math.cos((i - 3) * .898) * 1.08, .56, Math.sin((i - 3) * .898) * 1.08)

// ---------- Steam and paper confetti ----------
const puffGeo = sph(.2, 10)
const steam = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.userData.t = i / 7; scene.add(m); return m })
const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .24), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 90)
bits.frustumCulled = false; bits.visible = false; scene.add(bits)
const bitData = Array.from({ length: 90 }, (_, i) => { bits.setColorAt(i, new THREE.Color([0xffc95c, 0xff7a5c, 0x7fd8c0, 0xfff6e0][i % 4])); return { x: 0, y: 0, z: 0, s: 0, r: 0 } })

// ---------- Soft sounds, made here so there is nothing to download ----------
let audio, soundOn = true
try { soundOn = localStorage.getItem('corgi-sound') !== 'off' } catch {}
const showSound = () => $('sound').setAttribute('aria-pressed', soundOn)
showSound()
$('sound').onclick = () => { soundOn = !soundOn; showSound(); try { localStorage.setItem('corgi-sound', soundOn ? 'on' : 'off') } catch {} if (soundOn) { wake(); note(660, .12) } else unlock(false) }
function wake() { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); unlock(soundOn) } catch {} }
onTap(() => { if (soundOn && (playing || audio)) wake() })
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume() })
function note(freq, len = .16, vol = .07, delay = 0, slide = 1) {
  if (!soundOn || !audio) return
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain()
  o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + len)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2.4, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len)
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .02)
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880]
let lastSqueak = 0

// ---------- Finger ----------
let finger = null, touchId = null
const ray = new THREE.Raycaster(), floor = new THREE.Plane(V(0, 1, 0), 0), spot = V(0, 0, 0)
const place = e => { finger = { x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 } }
canvas.addEventListener('pointerdown', e => { if (touchId !== null && e.pointerType !== 'mouse') return; touchId = e.pointerId; try { canvas.setPointerCapture(e.pointerId) } catch {} place(e); wake() })
canvas.addEventListener('pointermove', e => { if (e.pointerId === touchId) place(e) })
const lift = e => { if (e.pointerId === touchId) touchId = finger = null }
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, lift)
document.addEventListener('gesturestart', e => e.preventDefault())
document.addEventListener('contextmenu', e => e.preventDefault())
function target() {
  if (!finger) return null
  ray.setFromCamera(finger, camera)
  return ray.ray.intersectPlane(floor, spot) ? { x: spot.x, z: spot.z } : null
}

// ---------- Game ----------
let game = newGame(COUNT), playing = false, khaan, moves, clock = 0, wonAt = 0, aim = null
const tray = $('tray')
for (let i = 0; i < COUNT; i++) tray.append(document.createElement('i'))
function showTray() { [...tray.children].forEach((e, i) => e.classList.toggle('in', i < game.home)); tray.setAttribute('aria-label', `${game.home} of ${COUNT} dumplings home`) }
function start() { game = newGame(COUNT); playing = true; wonAt = 0; bits.visible = false; touchId = finger = null; showTray(); $('card').classList.add('hidden'); wake(); note(392, .15); note(523, .2, .07, .12) }
$('play').onclick = start
function finish() {
  SCALE.filter((_, i) => i % 2).forEach((f, i) => note(f, .35, .07, .25 + i * .13))
  wonAt = clock; bits.visible = !calm; progress('dumplings').finished()
  for (const b of bitData) Object.assign(b, { x: (Math.random() - .5) * 11, y: 6 + Math.random() * 7, z: BASKET.z + Math.random() * 9 - 2, s: .9 + Math.random() * .8, r: Math.random() * 6 })
  setTimeout(() => { if (!game.won) return; playing = false; $('title').textContent = 'All home!'; $('line').textContent = 'Good job, Khaan!'; $('play').textContent = 'Play again'; $('card').classList.remove('hidden') }, 4200)
}
function tick(dt) {
  clock += dt
  aim = playing && !game.won ? target() : null
  for (const e of step(game, dt, aim)) {
    if (!playing) continue
    if (e.type === 'home') { showTray(); e.p.from = clock; e.p.sx = e.p.x; e.p.sz = e.p.z; note(SCALE[e.p.slot], .3, .1); note(SCALE[e.p.slot] * 2, .25, .035, .05) }
    if (e.type === 'squeak' && clock - lastSqueak > .25) { lastSqueak = clock; note(900 + Math.random() * 250, .09, .022, 0, 1.35) }
    if (e.type === 'won') finish()
  }
}

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
const look = V(0, 0, 0), eye = V(0, 0, 0), M = new THREE.Object3D()
function draw(dt, snap) {
  const d = game.dog
  if (khaan) {
    khaan.position.set(d.x, 0, d.z); khaan.rotation.y = d.face
    const state = game.won && playing ? 'won' : playing ? 'play' : 'menu', near = game.dumplings.filter(p => !p.home).sort((p, q) => Math.hypot(p.x - d.x, p.z - d.z) - Math.hypot(q.x - d.x, q.z - d.z))[0]
    moves.update(dt, { state, speed: d.speed, watch: state === 'play' && near ? turn(d.face, Math.atan2(near.x - d.x, near.z - d.z)) : turn(d.face, 0) })   // keeps an eye on the nearest dumpling, or the player
    if (game.won) d.face += turn(d.face, 0) * Math.min(1, dt * 5)       // turn round and look at the player
  }
  game.dumplings.forEach((p, i) => {
    const m = dumplingMeshes[i]
    if (p.home) {
      const s = slotSpot(p.slot), t = Math.min(1, (clock - (p.from ?? -9)) / .55), a = 1 - (1 - t) ** 2
      m.position.set(THREE.MathUtils.lerp(p.sx ?? 0, BASKET.x + s.x, a), s.y * a + Math.sin(t * Math.PI) * 1.5, THREE.MathUtils.lerp(p.sz ?? 0, BASKET.z + s.z, a))
      m.rotation.set(0, t < 1 && !calm ? t * 6.28 : 0, 0)
      const w = game.won && !calm ? Math.sin(clock * 9 + i) * .1 : 0; m.scale.set(1 - w, 1 + w, 1 - w)
    } else {
      const v = Math.hypot(p.vx, p.vz), hop = Math.abs(Math.sin(clock * (v > .8 ? 11 : 4) + i)) * Math.min(.28, v * .09), k = 1 + (hop - .08) * .5
      m.position.set(p.x, hop, p.z); m.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k))
      m.rotation.set(0, m.rotation.y + turn(m.rotation.y, v > .8 ? p.face : Math.sin(i) * .5) * Math.min(1, dt * 8), 0)
    }
  })
  ring.material.opacity = .45 + Math.sin(clock * 2.2) * .15
  pointer.visible = !!aim
  if (aim) pointer.position.set(THREE.MathUtils.clamp(aim.x, -ARENA.x, ARENA.x), .04, THREE.MathUtils.clamp(aim.z, ARENA.far, ARENA.near))
  for (const s of steam) {
    const t = s.userData.t = (s.userData.t + dt * .22) % 1, n = steam.indexOf(s)
    s.position.set(BASKET.x + Math.sin(n * 2.4) * .8 + Math.sin(t * 5 + n) * .15, .8 + t * 2.4, BASKET.z + Math.cos(n * 2.4) * .8); s.scale.setScalar(.7 + t * 1.5); s.material.opacity = Math.sin(t * Math.PI) * .2
  }
  if (bits.visible) { bitData.forEach((b, i) => { b.y = Math.max(.05, b.y - b.s * dt * 1.6); b.r += dt * 2.4; M.position.set(b.x + Math.sin(b.r) * .3, b.y, b.z); M.rotation.set(b.y > .06 ? b.r : Math.PI / 2, b.r * .7, 0); M.updateMatrix(); bits.setMatrixAt(i, M.matrix) }); bits.instanceMatrix.needsUpdate = true }

  // Follow Khaan gently; stand farther back on a tall screen so the street's sides stay in view
  const back = camera.aspect < 1 ? 1.45 - camera.aspect * .3 : 1, menu = !playing && !game.won
  const lx = menu ? 0 : d.x * .35, lz = menu ? 5.6 : game.won ? BASKET.z + 2.2 : THREE.MathUtils.clamp(d.z - 1.7, -6.2, 5.5)
  const goal = menu ? [1.9, 2.9, 13.6 + (back - 1) * 6] : [lx, 9.4 * back, lz + 9.2 * back]
  const f = snap ? 1 : 1 - Math.exp(-dt * 3)
  look.lerp(V(menu && camera.aspect > 1 ? 1.1 : lx, menu ? 1.35 : 0, lz), f); eye.lerp(V(...goal), f)
  camera.position.copy(eye); camera.lookAt(look)
  renderer.render(scene, camera)
}
function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
addEventListener('resize', size); size()

let last = 0
function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); draw(dt) }
new GLTFLoader().load('../kit/dogs/khaan.glb', g => {
  khaan = g.scene; khaan.scale.setScalar(.62)
  khaan.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } })
  scene.add(khaan)
  moves = makeMoves(khaan, g.animations, calm)
  game.dog.face = .35                                     // looks at the player on the start screen
  $('play').disabled = false; $('play').textContent = 'Play'
  draw(0, true); renderer.setAnimationLoop(frame)
}, undefined, e => { console.error(e); $('play').textContent = 'Could not load' })

// For tests: read the state, or ask where a ground point is on screen
window.corgi = { draw, sync: () => { const g = renderer.getContext(), b = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b) }, get game() { return game }, get playing() { return playing }, get move() { return moves?.now }, info: renderer.info,
  screen: (x, z) => { const v = V(x, 0, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] } }
