import * as THREE from 'three'
import { GLTFLoader } from '../kit/three/loaders/GLTFLoader.js'
import { makeSounds } from './sound.js'
import { barked, makeFace } from '../kit/face.js'
import { progress } from '../kit/progress.js'
import { turns } from '../kit/turns.js'
import { onTap, unlock } from '../kit/unlock.js'
import { makeFun } from './fun.js'
import { bedsFor, DOCK, LAYOUTS, goHome, TOP, makeProblem, newRound, setLayout, step } from './clean.js'

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const ROUNDS = 5, GOLD = 0xe89a24, PINK = 0xe85d88
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = t => 1 - (1 - t) ** 3

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
const canvas = renderer.domElement; document.body.prepend(canvas)
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfe6e0)
const camera = new THREE.PerspectiveCamera(36, 1, .5, 90)
const sky = new THREE.HemisphereLight(0xffffff, 0xd9bd98, 2); scene.add(sky)
const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(-6, 14, 6); sun.castShadow = true
sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 34 }); scene.add(sun)
const paint = new THREE.MeshLambertMaterial({ vertexColors: true })

let beds = [], models = {}, layout = 'tall', fun = null, robot, dock, bunnyGeo, crumbGeo, brushes = []
const crumbMats = [GOLD, PINK].map(color => new THREE.MeshLambertMaterial({ color }))
const views = new Map()                                     // floor item -> its mesh
const flying = []                                           // things on their way into the robot
function view(item, from) {
  const m = new THREE.Mesh(item.v === 10 ? bunnyGeo : crumbGeo, item.v === 10 ? paint : crumbMats[item.color])
  m.castShadow = true; m.userData = { t: 0, from, spin: Math.random() * 6, phase: Math.random() * 6 }
  scene.add(m); views.set(item, m); return m
}
function drop(item) { const m = views.get(item); if (m) { scene.remove(m); views.delete(item) } return m }

// Number mats
const matMeshes = LAYOUTS.tall.mats.map(() => {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: t, transparent: true }))
  m.rotation.x = -Math.PI / 2; m.position.y = .035; m.visible = false; scene.add(m)
  const fill = new THREE.Mesh(new THREE.RingGeometry(1.02, 1.17, 48, 1, 0, .001), new THREE.MeshBasicMaterial({ color: 0x0f9d8c }))
  fill.rotation.x = -Math.PI / 2; fill.position.y = .045; scene.add(fill)
  return { m, c, t, fill, shown: '', k: 0 }
})
function drawMat(v, n, state) {
  const key = n + state; if (v.shown === key) return; v.shown = key
  const x = v.c.getContext('2d'); x.clearRect(0, 0, 256, 256)
  x.fillStyle = { ask: '#ffffff', out: '#b9c4c4', right: '#35b8a6' }[state]; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill()
  x.lineWidth = 10; x.strokeStyle = state === 'out' ? '#a5b1b1' : '#0f7d70'; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.stroke()
  x.fillStyle = state === 'right' ? '#fff' : state === 'out' ? '#7d8a8a' : '#23303a'; x.font = '800 128px ui-rounded, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 128, 138)
  v.t.needsUpdate = true
}
const pointer = new THREE.Mesh(new THREE.RingGeometry(.24, .36, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 }))
pointer.rotation.x = -Math.PI / 2; pointer.position.y = .05; scene.add(pointer)
const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .25), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 80), tmp = new THREE.Object3D()
bits.frustumCulled = false; bits.visible = false; scene.add(bits)
const bitData = Array.from({ length: 80 }, (_, i) => (bits.setColorAt(i, new THREE.Color([0xf2b441, 0xe8795e, 0x35b8a6, 0xffffff, 0x9a8fc8][i % 5])), {}))

// ---------- Soft sounds ----------
let audio, sounds, soundOn = true
try { soundOn = localStorage.getItem('robot-sound') !== 'off' } catch {}
const showSound = () => $('sound').setAttribute('aria-pressed', soundOn); showSound()
function wake() { try { if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); sounds = makeSounds(audio) } if (audio.state !== 'running') audio.resume(); unlock(soundOn) } catch {} }
onTap(() => { if (soundOn && (playing || audio)) wake() })
const play = (name, ...a) => { if (name === 'bark') barked(a[0]); if (soundOn && sounds) sounds[name](...a) }
const motor = speed => sounds?.motor(soundOn ? speed : null)
$('sound').onclick = () => { soundOn = !soundOn; showSound(); try { localStorage.setItem('robot-sound', soundOn ? 'on' : 'off') } catch {} if (soundOn) { wake(); play('note', 660, .12) } else { motor(null); sounds?.hush(); unlock(false) } }
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume() })

// ---------- Finger ----------
let finger = null, touchId = null, tapped = null      // tapped: a toy or the dog under the finger, until it moves
const ray = new THREE.Raycaster(), floor = new THREE.Plane(V(0, 1, 0), 0), spot = V(0, 0, 0)
const place = e => { finger = { x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 } }
canvas.addEventListener('pointerdown', e => { if (touchId !== null && e.pointerType !== 'mouse') return; touchId = e.pointerId; try { canvas.setPointerCapture(e.pointerId) } catch {}
  place(e); wake(); const on = playing && fun?.at(finger, camera); tapped = on ? { on, x: e.clientX, y: e.clientY, t: performance.now() } : null; if (on && on !== 'dock') finger = null })
canvas.addEventListener('pointermove', e => { if (e.pointerId !== touchId) return
  if (tapped && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 22) return
  tapped = null; place(e) })                                  // sliding off a toy drives as usual
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => { if (e.pointerId !== touchId) return
  const t = tapped; touchId = finger = tapped = null; if (!t || !playing || n !== 'pointerup') return
  if (t.on === 'dock') { if (performance.now() - t.t < 400) $('base').click() } else fun.tap(t.on) })
for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault())
function target() { if (!finger) return null; ray.setFromCamera(finger, camera); return ray.ray.intersectPlane(floor, spot) ? { x: spot.x, z: spot.z } : null }

// ---------- Game ----------
let emptying = null                                        // the bin on its way out after a right answer: { left, amount, wait }
let game = null, playing = false, kind = 'mix', round = 0, clock = 0, aim = null, nextAt = 0, happy = -9, askedAt = -9
const level = { add: 0, sub: 0 }, track = progress('robot', level)                            // rises after a round with no misses; kept for this sitting (kit/progress.js)
const span = (cls, t) => `<span class="${cls}">${t}</span>`
function board() {
  const p = game.problem, two = p.kind === 'add' ? 'b two' : 'b'
  $('sum').innerHTML = `${span('a', p.a)} ${p.kind === 'add' ? '+' : '−'} ${span(two, p.b)} = ${span('q', game.phase === 'done' ? p.answer : '?')}`
  $('say').textContent = game.phase === 'clean' ? (p.kind === 'add' ? 'Vacuum it all up' : game.bin ? `${game.need} more` : `Vacuum up ${p.b}`)
    : game.phase === 'base' ? 'Back to base!' : game.phase === 'count' ? (game.misses ? 'Count them. Try again' : p.kind === 'add' ? 'How many altogether?' : 'Count what\'s left') : 'Yes!'
  $('base').classList.toggle('now', game.phase === 'base')
  const bin = emptying ? Math.ceil(emptying.left) : game.bin, tens = Math.floor(bin / 10), ones = bin % 10
  $('tens').innerHTML = '<i>10</i>'.repeat(tens); $('ones').innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < ones ? 'in' : ''}"></i>`).join('')
  $('rooms').innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < round + (game.phase === 'done') ? 'in' : ''}"></i>`).join('')
}
function deal() {
  for (const it of [...views.keys()]) drop(it)
  emptying = null; const k = kind === 'mix' ? (round % 2 ? 'add' : 'sub') : kind, old = game?.robot, parked = game?.docked
  game = newRound(makeProblem(k, level[k]), Math.random, layout); if (old) { Object.assign(game.robot, old, { speed: 0 }); game.docked = parked }
  game.beds = beds; nextAt = 0; board()
}
function start(k) { kind = k; round = 0; game = null; playing = true; bits.visible = false; document.body.classList.add('play'); touchId = finger = null; wake(); play('turnOn'); deal() }
function menu(title, line) { playing = false; fun?.rest(); aim = null; document.body.classList.remove('play'); $('title').textContent = title; $('line').textContent = line; for (const it of [...views.keys()]) drop(it) }
for (const b of document.querySelectorAll('#pick button')) b.onclick = () => start(b.dataset.kind)
$('base').onclick = () => { if (!playing || game.docked || game.phase === 'done') return; touchId = finger = null; goHome(game); play('toBase') }
$('stop').onclick = () => { sounds?.hush(); play('turnOff'); bits.visible = false; menu('Bíp', 'Help the robot clean up!') }

function tick(dt) {
  clock += dt; if (!playing) return motor(null)
  motor(Math.min(1, game.robot.speed / 5))
  aim = target()
  for (const e of step(game, dt, aim)) {
    if (e.type === 'bump') { fun.bump(e.name); continue }
    if (e.type === 'suck') { const m = drop(e.item); if (m) { scene.add(m); Object.assign(m.userData, { t: 0, x: m.position.x, z: m.position.z }); flying.push(m) }
      e.item.v === 10 ? play('bunny') : play('crumb', game.bin % 10 || 10) }
    if (e.type === 'pop') { drop(e.item); for (const c of e.crumbs) view(c, { x: c.fx, z: c.fz }); play('puff') }
    if (e.type === 'roll') { for (const c of e.items) drop(c); view(e.bunny); play('roll') }
    if (e.type === 'cleaned') play('roll')
    if (e.type === 'docked') if (game.phase !== 'done') play('docked')
    if (e.type === 'empty') { emptying = { left: e.amount, amount: e.amount, wait: .9, puff: 0 }; nextAt = clock + 5.7; play('empty') }
    if (e.type === 'asks') { play('asks'); askedAt = clock }
    if (e.type === 'notyet') play('notYet')
    if (e.type === 'right') {
      happy = clock; play('right')
      const { kind: k, a, b } = game.problem; track.solved(k === 'add' ? 'plus' : b % 10 > a % 10 ? 'borrow' : 'minus', !game.misses); if (!game.misses) level[k] = Math.min(TOP, level[k] + (round % 2 || kind === 'mix' ? 1 : 0))
    }
    board()
  }
  if (emptying && (emptying.wait -= dt) < 0 && emptying.left > 0) {      // the bin counts down while its dust flies to the base
    const was = Math.ceil(emptying.left); emptying.left = Math.max(0, emptying.left - dt * emptying.amount / 2.9); if (Math.ceil(emptying.left) !== was) board()
    if ((emptying.puff -= dt) < 0) { emptying.puff = .09; const m = new THREE.Mesh(crumbGeo, crumbMats[Math.random() < .5 ? 0 : 1]), at = robot.position
      m.userData = { t: 0, x: at.x, z: at.z, up: 1.1, to: V(DOCK.x + (Math.random() - .5) * .5, .4, DOCK.z - .5), len: .55 }; m.position.copy(at); scene.add(m); flying.push(m) }
  }
  if (nextAt && clock > nextAt) {
    if (++round < ROUNDS) return deal()
    nextAt = 0; turns.didMath(); track.finished(); play('allClean'); bits.visible = !calm
    for (const b of bitData) Object.assign(b, { x: (Math.random() - .5) * 13, y: 5 + Math.random() * 6, z: (Math.random() - .5) * 9, s: .9 + Math.random() * .8, r: Math.random() * 6 })
    game.robot.home = true; menu('All clean!', 'Thank you for helping!')
  }
}

let parkedTurn = 0
function draw(dt) {
  const r = playing ? game.robot : null
  if (r) { robot.position.set(r.x, 0, r.z); robot.rotation.y = r.face } else {   // on the start screen it rolls to the middle and looks at the player
    const f = Math.min(1, dt * 3); robot.position.lerp(V(layout === 'wide' ? 1 : 0, 0, layout === 'wide' ? .2 : 1.8), f); robot.rotation.y += turn(robot.rotation.y, Math.sin(clock * .7) * .25) * f }
  parkedTurn += ((r && game.docked && !aim ? turn(r.face, 0) : 0) - parkedTurn) * Math.min(1, dt * 5); if (r) robot.rotation.y += parkedTurn   // parked: looks at the player
  const joy = clock - happy < 1.2 && playing && !calm ? clock - happy : 0
  robot.rotation.y += joy ? ease(joy / 1.2) * Math.PI * 2 : 0
  const big = playing ? 1.12 : 1.7; robot.scale.setScalar(robot.scale.x + (big - robot.scale.x) * Math.min(1, dt * 5))
  brushes.forEach((b, i) => { b.rotation.y += (i ? 1 : -1) * dt * (r ? 3 + r.speed * 2.4 : 1.5) })

  if (playing) for (const it of game.items) {
    const m = views.get(it) || view(it), u = m.userData; u.t += dt
    const a = u.from ? ease(Math.min(1, u.t / .5)) : 1, pop = Math.min(1, u.t / .3)
    m.position.set(u.from ? u.from.x + (it.x - u.from.x) * a : it.x, u.from ? Math.sin(a * Math.PI) * .7 : 0, u.from ? u.from.z + (it.z - u.from.z) * a : it.z)
    const hop = clock - askedAt - (it.x + 5) * .07 - .35                      // a wave runs through what is left: these are the ones to count
    if (game.phase === 'count' && !calm && hop > 0 && hop < .45) m.position.y += Math.sin(hop / .45 * Math.PI) * .55
    if (it.v === 10) { const w = calm ? 0 : Math.sin(clock * 2.4 + u.phase) * .025; m.scale.set(1.08 - w, 1.08 + w, 1.08 - w).multiplyScalar(.6 + .4 * ease(pop)); m.rotation.y = Math.sin(clock * .6 + u.phase) * .15 }
    else { m.scale.setScalar(1.15 * (u.from ? 1 : ease(pop))); m.rotation.y = u.spin }
  }
  for (const m of [...flying]) {
    const u = m.userData, to = u.to || robot.position, t = (u.t += dt / (u.len || .22)); if (t >= 1) { scene.remove(m); flying.splice(flying.indexOf(m), 1); continue }
    m.position.set(u.x + (to.x - u.x) * t, u.up ? .4 + Math.sin(t * Math.PI) * u.up : 0, u.z + (to.z - u.z) * t); m.scale.setScalar(1.1 * (1 - t * (u.up ? .5 : .9)))
  }
  matMeshes.forEach((v, i) => {
    const m = playing && game.mats[i], on = m ? 1 : 0; v.k += (on - v.k) * Math.min(1, dt * 9); v.m.visible = v.k > .02
    v.m.scale.setScalar(Math.max(.01, v.k)); v.fill.visible = !!m && m.hold > 0
    if (m) { v.m.position.x = v.fill.position.x = m.x; v.m.position.z = v.fill.position.z = m.z
      drawMat(v, m.n, m.out ? 'out' : game.phase === 'done' && m.n === game.problem.answer ? 'right' : 'ask')
      if (m.hold > 0) { v.fill.geometry.dispose(); v.fill.geometry = new THREE.RingGeometry(1.02, 1.17, 48, 1, Math.PI / 2, -Math.PI * 2 * Math.min(1, m.hold / .6)); v.fill.material.side = THREE.DoubleSide } }
  })
  pointer.visible = !!aim; const { area } = LAYOUTS[layout]
  if (aim) pointer.position.set(THREE.MathUtils.clamp(aim.x, area.x0, area.x1), .05, THREE.MathUtils.clamp(aim.z, area.far, area.near))
  fun?.draw(dt, { robot, playing, joy, calm, near: layout === 'wide' ? 2.4 : 3 })
  if (bits.visible) { bitData.forEach((b, i) => { b.y = Math.max(.06, b.y - b.s * dt * 1.6); b.r += dt * 2.4; tmp.position.set(b.x + Math.sin(b.r) * .3, b.y, b.z); tmp.rotation.set(b.y > .07 ? b.r : Math.PI / 2, b.r * .7, 0); tmp.updateMatrix(); bits.setMatrixAt(i, tmp.matrix) }); bits.instanceMatrix.needsUpdate = true }
  renderer.render(scene, camera)
}

/** The camera never moves during play, so counting stays easy. Try both layouts and a few tilts, and keep whichever shows
    everything biggest in the space the sum and the bin leave free. */
const inset = side => parseFloat(getComputedStyle($('safe'))[`padding${side}`]) || 0
function aimCamera(name, tilt) {
  const W = innerWidth, H = innerHeight, short = H <= 500, wide = name === 'wide', { view: area } = LAYOUTS[name]
  const top = (short ? 58 : W <= 700 ? 186 : 118) + (short ? 0 : inset('Top')), left = (wide ? (short ? 98 : 118) : 8) + inset('Left')
  const right = W - 8 - inset('Right'), bottom = H - (wide ? 8 : short ? 28 : W <= 700 ? 108 : 40) - inset('Bottom')
  const corners = [area.x0 - .6, area.x1 + (wide ? .45 : .6)].flatMap(x => [[DOCK.z - .75, .8], [area.near + .45, 0]].map(([z, y]) => V(x, y, z)))
  const mid = V((area.x0 + area.x1) / 2, 0, (area.far + area.near) / 2)
  camera.clearViewOffset(); camera.aspect = W / H; camera.updateProjectionMatrix()
  for (let d = 9; d < 60; d += .2) {
    camera.position.set(mid.x, Math.sin(tilt) * d, mid.z + Math.cos(tilt) * d); camera.lookAt(mid); camera.updateMatrixWorld()
    const p = corners.map(c => c.clone().project(camera)), xs = p.map(q => (q.x + 1) / 2 * W), ys = p.map(q => (1 - q.y) / 2 * H)
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    if (x1 - x0 > right - left || y1 - y0 > bottom - top) continue
    camera.setViewOffset(W, H, (x0 + x1 - left - right) / 2, (y0 + y1 - top - bottom) / 2, W, H); camera.updateMatrixWorld()
    return 1 / d
  }
  return 0
}
function size() {
  renderer.setSize(innerWidth, innerHeight, false)
  let best = [0]
  for (const name of ['tall', 'wide']) for (const deg of [54, 49, 44]) { const s = aimCamera(name, deg * Math.PI / 180); if (s > best[0] * 1.03) best = [s, name, deg * Math.PI / 180] }
  aimCamera(best[1], best[2]); layout = best[1]; document.body.classList.toggle('wide', layout === 'wide')
  if (game) setLayout(game, layout)
  furnish()
}
function furnish() {                                        // the dog beds move out of the way of the mats
  if (!fun) return
  beds = bedsFor(layout === 'wide' ? 'wide' : innerWidth / innerHeight < .85 ? 'upright' : 'tall'); if (game) game.beds = beds   // upright screens have room below the mats
  for (const { name, x, z } of beds) models[name].bed.position.set(x, 0, z)
  dock.position.set(DOCK.x, 0, DOCK.z - .55); if (!playing) fun.home()
}
addEventListener('resize', size); size()

let last = 0
const frame = now => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); draw(dt) }
const load = url => new Promise((ok, no) => new GLTFLoader().load(url, ok, undefined, no))
Promise.all(['./room.glb', ...['khaan', 'alii', 'pisa'].map(n => `../kit/dogs/${n}.glb`)].map(load)).then(([g, ...dogs]) => {
  const get = n => g.scene.getObjectByName(n)
  g.scene.traverse(o => { if (o.isMesh) { o.material = paint; o.castShadow = o.receiveShadow = true } })
  robot = get('Robot'); brushes = [get('BrushL'), get('BrushR')]; bunnyGeo = get('Bunny').geometry
  crumbGeo = get('Crumb').geometry; dock = get('Dock'); const room = get('Room')
  const toys = ['Sofa', 'Shelf', 'Lamp', 'Plant', 'ToyBox'].map(get); scene.add(room, get('Window'), ...toys, dock, robot); dock.scale.setScalar(1.25); robot.position.set(0, 0, 1.8)
  for (const [i, name] of ['Khaan', 'Alii', 'Pisa'].entries()) {
    const root = dogs[i].scene, bed = get('Bed' + name), mixer = new THREE.AnimationMixer(root)
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); scene.add(root, bed)
    models[name] = { root, bed, mixer, clips: dogs[i].animations, face: makeFace(root) }; models[name].face.warm(renderer)
  }
  fun = makeFun({ scene, models, dock, toys, play, sky, sun })
  furnish(); document.body.classList.remove('loading'); renderer.setAnimationLoop(frame)
}).catch(e => { console.error(e); $('line').textContent = 'Could not load. Please reload the page.' })

window.robotGame = { get fun() { return fun }, camera, get layout() { return layout }, get audio() { return audio?.state }, get game() { return game }, get playing() { return playing }, get round() { return round }, level, start, draw, info: renderer.info,
  screen: (x, z) => { const v = V(x, 0, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] } }
