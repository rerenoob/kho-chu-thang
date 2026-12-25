import * as THREE from 'three'
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js'
import { makeMoves } from './moves.js'
import { makeSounds } from './sound.js'
import { makeSuds } from './suds.js'
import { onTap, unlock } from './unlock.js'
import { gap, machine, makePuzzle, MAX, plan, R, stageAt, tumble } from './wash.js'

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
const FRONT = 1.5, HOLE = V(0, 3.05, FRONT - 1.1), DIAL = V(-.28, 5.55, FRONT), LINE = 7.9
const COLORS = { Fill: 0x3f9fd8, Wash: 0x2fb39f, Rinse: 0x8a78e0, Spin: 0xff9636 }
const DOING = { Fill: 'Filling up', Wash: 'Washing', Rinse: 'Rinsing', Spin: 'Spinning' }

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
const canvas = renderer.domElement; document.body.prepend(canvas)
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xbcd6ea)
const camera = new THREE.PerspectiveCamera(26, 1, 1, 120)
scene.add(new THREE.HemisphereLight(0xffffff, 0xf0dccb, 2.65))
const sun = new THREE.DirectionalLight(0xfff3e0, 1.7); sun.position.set(-6, 14, 12); sun.target.position.set(0, 3, 0); sun.castShadow = true
sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 }); scene.add(sun, sun.target)
const lamp = new THREE.PointLight(0xffffff, 5, 4, 1.4); lamp.position.set(0, 3.7, 1); scene.add(lamp)          // a light inside the drum
const paint = new THREE.MeshLambertMaterial({ vertexColors: true }), soft = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })

const unit = new THREE.Group(); scene.add(unit)             // the whole machine, so it can shake
const drumSpace = new THREE.Group(); drumSpace.position.copy(HOLE); unit.add(drumSpace)
let dialMesh, startMesh, drawer, drum, door, basket, soap, pegGeo, khaan, moves, suds, models = {}

// The countdown around the door: a full turn is 60 minutes, like the dial. Each stage has its own color, and the color runs out at the top.
const ringU = { left: { value: 0 }, ends: { value: V(0, 0, 0) }, plain: { value: 1 }, glow: { value: 0 }, ...Object.fromEntries(Object.entries(COLORS).map(([n, c]) => ['c' + n, { value: new THREE.Color(c) }])) }
const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.57, 1.9, 128), new THREE.ShaderMaterial({
  uniforms: ringU, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float left, plain, glow; uniform vec3 ends, cFill, cWash, cRinse, cSpin; varying vec2 p;
    void main() {
      float r = length(p), a = atan(p.x, p.y) / 6.2831853; if (a < 0.) a += 1.; float m = a * 60.;
      vec3 c = plain > .5 ? cWash : m < ends.x ? cSpin : m < ends.y ? cRinse : m < ends.z ? cWash : cFill;
      float w = fwidth(m), on = 1. - smoothstep(left - w, left + w, m); if (left > 59.99) on = 1.; if (left < .01) on = 0.;
      vec3 rgb = mix(vec3(.80, .85, .9), c, on);
      float five = abs(fract(m / 5. + .5) - .5) * 5., one = abs(fract(m + .5) - .5), px = fwidth(r);
      float line = max(1. - smoothstep(.05, .05 + w, five), (1. - smoothstep(.02, .02 + w, one)) * step(1.78, r)); rgb = mix(rgb, vec3(1.), line * .85);
      float edge = smoothstep(1.57, 1.57 + px, r) * (1. - smoothstep(1.9 - px, 1.9, r)); rgb = mix(rgb, vec3(1.), glow * on * .35);
      gl_FragColor = vec4(rgb, edge);
      #include <colorspace_fragment>
    }`, transparent: true }))
ringMesh.position.set(0, HOLE.y, FRONT + .012); unit.add(ringMesh)

// The little screen, with old-style digits
const screen = document.createElement('canvas'); screen.width = 384; screen.height = 256
const screenTex = new THREE.CanvasTexture(screen); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8
const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(.93, .61), new THREE.MeshBasicMaterial({ map: screenTex })); screenMesh.position.set(.92, 5.55, FRONT + .083); unit.add(screenMesh)
const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
let screenShows = ''
function drawScreen(n, word, color, on = true) {
  const key = [n, word, color, on].join(); if (key === screenShows) return; screenShows = key
  const x = screen.getContext('2d'); x.fillStyle = '#0d1526'; x.fillRect(0, 0, 384, 256)
  const digit = (d, ox) => { const w = 92, h = 156, t = 20, y = 24
    const bar = (bx, by, len, flat) => { x.beginPath(); const e = t / 2, g = 3; if (flat) { x.moveTo(bx + g, by); x.lineTo(bx + e + g, by - e); x.lineTo(bx + len - e - g, by - e); x.lineTo(bx + len - g, by); x.lineTo(bx + len - e - g, by + e); x.lineTo(bx + e + g, by + e) } else { x.moveTo(bx, by + g); x.lineTo(bx + e, by + e + g); x.lineTo(bx + e, by + len - e - g); x.lineTo(bx, by + len - g); x.lineTo(bx - e, by + len - e - g); x.lineTo(bx - e, by + e + g) } x.fill() }
    const parts = { a: [ox, y, w, 1], b: [ox + w, y, h / 2], c: [ox + w, y + h / 2, h / 2], d: [ox, y + h, w, 1], e: [ox, y + h / 2, h / 2], f: [ox, y, h / 2], g: [ox, y + h / 2, w, 1] }
    for (const [s, a] of Object.entries(parts)) { x.fillStyle = d !== null && SEG[d].includes(s) && on ? color : '#1b2740'; bar(...a) } }
  digit(n > 9 ? Math.floor(n / 10) : null, 74); digit(n % 10, 218)
  x.fillStyle = color; x.font = '700 38px ui-rounded, "SF Pro Rounded", system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(word, 192, 236); screenTex.needsUpdate = true
}

const halo = new THREE.Mesh(new THREE.RingGeometry(.9, 1.06, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthTest: false })); halo.renderOrder = 20; scene.add(halo)   // breathes around the thing to touch next
const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .25), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 70), tmp = new THREE.Object3D()
bits.frustumCulled = false; bits.visible = false; scene.add(bits)
const bitData = Array.from({ length: 70 }, (_, i) => (bits.setColorAt(i, new THREE.Color([0xf2b441, 0xff7a59, 0x2fb39f, 0xffffff, 0x8a78e0][i % 5])), {}))
const pour = new THREE.Mesh(new THREE.CylinderGeometry(.05, .035, 1, 12), new THREE.MeshLambertMaterial({ color: 0x4aa8e0 })); pour.visible = false; scene.add(pour)

// ---------- Sound ----------
let audio, sounds, soundOn = true
try { soundOn = localStorage.getItem('laundry-sound') !== 'off' } catch {}
const showSound = () => $('sound').setAttribute('aria-pressed', soundOn); showSound()
function wake() { try { if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sounds = makeSounds(audio) } if (audio.state !== 'running') audio.resume(); unlock(soundOn) } catch {} }
onTap(() => { if (soundOn && (phase !== 'menu' || audio)) wake() })
let heard = {}                                              // how often each sound was asked for (for tests)
const play = (name, ...a) => { heard[name] = (heard[name] || 0) + 1; if (soundOn && sounds) sounds[name](...a) }
$('sound').onclick = () => { soundOn = !soundOn; showSound(); try { localStorage.setItem('laundry-sound', soundOn ? 'on' : 'off') } catch {} if (soundOn) { wake(); play('click', 1, 5) } else { sounds?.machine(null); unlock(false) } }
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume() })

// ---------- Clothes ----------
const WEAR = [['Shirt', [0xff8a6b, 0x5aa9e6, 0x9ad17b]], ['Tee', [0x3aa0a0, 0x6c7fc4, 0xe8738f]], ['Pants', [0x5b78b8, 0x7f9a5c, 0xc08a5a]], ['Sock', [0xf2b441, 0xe85d88, 0x5bbfa8]], ['Towel', [0x8fd0e8, 0xf7c66b, 0xc6a5e8]], ['Bandana', [0xe5484d, 0x3f7fd0, 0xf08a3c]]]
let clothes = []
function dress() {                                          // six muddy things in the basket
  for (const c of clothes) { scene.remove(c.mesh, ...c.pegs); c.mesh.geometry.dispose() }
  clothes = WEAR.map(([kind, colors], i) => {
    const from = models[kind], geo = from.geometry.clone(), n = geo.attributes.position.count, base = new Float32Array(n * 3), mud = new Float32Array(n), old = geo.attributes.color, pos = geo.attributes.position, tint = new THREE.Color(colors[Math.floor(Math.random() * 3)]), seed = Math.random() * 20
    for (let v = 0; v < n; v++) {
      base[v * 3] = old.getX(v) * tint.r; base[v * 3 + 1] = old.getY(v) * tint.g; base[v * 3 + 2] = old.getZ(v) * tint.b
      const x = pos.getX(v) * 6 + seed, y = pos.getY(v) * 6 - seed; mud[v] = clamp((Math.sin(x) * Math.cos(y * 1.1) + .6 * Math.sin(x * 1.9 + y * 1.3) + .25) * 2.2, 0, 1) * .85
    }
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const mesh = new THREE.Mesh(geo, soft); mesh.morphTargetInfluences = [0, 0]; mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh)
    const pegs = [-1, 1].map(() => { const p = new THREE.Mesh(pegGeo, paint); p.visible = false; scene.add(p); return p })
    const c = { kind, i, mesh, pegs, base, mud, shown: -1, at: 'basket', crumple: .22, k: 1, x: 0, y: 0, vx: 0, vy: 0, spin: 0, turn: Math.random() * 6, z: -.62 + (i % 3) * .2, tilt: (Math.random() - .5) * .7 }
    dirty(c, 1); mesh.position.copy(basketSpot(c)); return c
  })
}
const MUD = new THREE.Color(0x6b4423)
function dirty(c, k) {
  if (Math.abs(k - c.shown) < .04 && k !== 0 || k === c.shown) return; c.shown = k
  const a = c.mesh.geometry.attributes.color, d = a.array
  for (let v = 0; v < c.mud.length; v++) { const m = clamp(c.mud[v] - (1 - k) * .95, 0, 1); for (let j = 0; j < 3; j++) d[v * 3 + j] = c.base[v * 3 + j] * (1 - m) + [MUD.r, MUD.g, MUD.b][j] * m }
  a.needsUpdate = true
}
let spots = { basket: V(-4.05, 0, 2.7), dog: V(3.7, 0, 2), dogSize: .85, k: 1 }
function basketSpot(c) { const row = c.i > 2, k = spots.k; return V(spots.basket.x + ((c.i % 3) - 1 + (row ? .22 : -.12)) * .72 * k, (row ? 1.05 : 1.42) * k + .05, spots.basket.z + (row ? .3 : -.2) * k) }
const lineSpot = c => { const x = -2.5 + c.i, s = .8; return V(x, LINE - .22 * (1 - (x / 4) ** 2) - (c.kind === 'Bandana' ? .3 : c.kind === 'Sock' ? .38 : .43) * s, .42) }
const send = (c, at, to) => { c.at = 'fly'; c.next = at; c.from = c.mesh.position.clone(); c.to = to; c.k = 0; c.crumpleFrom = c.crumple; c.sizeFrom = c.mesh.scale.x; c.tiltFrom = c.mesh.rotation.z }

// ---------- Game ----------
let phase = 'menu', kind = 'just', clock = 0, puzzle = null, stages = [], left = 0, value = 0, raw = 0, shownDial = 0, chips = [], paused = false, speed = 1, extra = 0, stage = -1, soapT = 0, since = 0, solvedAt = 0
let turn = 0, now = { water: 0, suds: 0, turn: 0, flow: 0, dirt: 0 }, doorOpen = 0, doorWant = 0, flopAt = 0, drawerK = 0, shake = 0, wonAt = 0, count = 0
const level = { build: 0, plan: 0 }                         // rises after each solved puzzle; forgotten when the page closes
const total = () => chips.reduce((a, b) => a + b, 0), playing = () => phase !== 'menu'
function go(p) { phase = p; since = 0; ui() }
function begin(k) {
  kind = k; bits.visible = false; document.body.classList.add('play'); wake(); dress(); paused = false; speed = 1; extra = 0; value = raw = 0; solved = false; chips = []; stages = []; left = 0; stage = -1; now = { water: 0, suds: 0, turn: 0, flow: 0, dirt: 0 }
  puzzle = k === 'time' ? (count++ % 2 ? makePuzzle('plan', level.plan) : makePuzzle('build', level.build)) : null; doorWant = 1; play('doorOpen'); go('load')
}
function menu(title, line) { phase = 'menu'; sounds?.machine(null); held = null; document.body.classList.remove('play'); $('title').textContent = title; $('line').textContent = line }
for (const b of document.querySelectorAll('#pick button')) b.onclick = () => begin(b.dataset.kind)
$('stop').onclick = () => { play('off'); doorWant = 0; bits.visible = false; value = 0; left = 0; now = { water: 0, suds: 0, turn: 0, flow: 0, dirt: 0 }; for (const c of clothes) if (c.at !== 'line') { scene.remove(c.mesh, ...c.pegs); c.at = 'gone' } clothes = clothes.filter(c => c.at !== 'gone'); menu('Laundry Day', "Let's run the washing machine!") }

function say(t) { if ($('say').textContent !== t) $('say').textContent = t }
function ui() {                                             // rebuilt only when something changed, so buttons never move under a finger
  const sum = $('sum'), tools = $('tools'); let html = '', buttons = ''
  if (phase === 'set' && puzzle?.kind === 'build') {
    html = `<span class="q">${puzzle.total}</span> = ` + [...chips.map((c, i) => `<button data-i="${i}" aria-label="Take back ${c}">${c}</button>`), ...(total() < puzzle.total ? ['<span class="q">?</span>'] : [])].join(' + ')
    buttons = puzzle.chips.map(c => `<button class="chip" data-c="${c}" ${total() + c > MAX || chips.length > 6 ? 'disabled' : ''}>+${c}</button>`).join('')
  } else if (phase === 'set' && puzzle) html = ['wash', 'rinse', 'spin'].map(k => { const n = k[0].toUpperCase() + k.slice(1); return `<span class="${n}">${puzzle.given[k]}<small>${n}</small></span>` }).join(' + ') + ` = <span class="q">${value === puzzle.total ? puzzle.total : '?'}</span>`
  if (phase === 'wash') html = `<span class="${stageAt(stages, left).name}">${value}</span>`
  if (phase === 'wash') buttons = `<button data-do="pause">${paused ? 'Go on' : 'Pause'}</button><button data-do="bubbles">Bubbles</button><button data-do="speed" aria-label="Drum speed ${speed + 1} of 3">Drum <i>${[0, 1, 2].map(i => i <= speed ? '<b>●</b>' : '●').join('')}</i></button>`
  if (sum.dataset.html !== html) { sum.innerHTML = html; sum.dataset.html = html } if (tools.dataset.html !== buttons) { tools.innerHTML = buttons; tools.dataset.html = buttons }
  const waiting = clothes.filter(c => c.at === 'basket').length
  if (phase === 'load') say(waiting ? 'Put the clothes in' : 'Close the door')
  if (phase === 'soap') say(soapT ? 'Glug, glug, glug' : 'Add the soap')
  if (phase === 'set') say(!puzzle ? (value ? 'Press the green button' : 'Turn the dial') : value === puzzle.total ? 'Press the green button' : puzzle.kind === 'build' ? (value > puzzle.total ? gap(value, puzzle.total) + '. Tap one to take it back' : `Make ${puzzle.total} minutes`) : 'How long is it? Turn the dial')
  if (phase === 'wash') say(paused ? 'Paused' : DOING[stageAt(stages, left).name])
  if (phase === 'done') say('All done! Open the door'); if (phase === 'hang') say('Hang them up'); if (phase === 'won') say('So clean!')
}
$('sum').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || phase !== 'set') return; chips.splice(+b.dataset.i, 1); play('unchip'); ui() })
$('tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.c && phase === 'set') { chips.push(+b.dataset.c); play('chip', chips.length - 1) }
  if (b.dataset.do === 'pause') { paused = !paused; play('pause', paused) }
  if (b.dataset.do === 'speed') { speed = (speed + 1) % 3; play('speed', speed) }
  if (b.dataset.do === 'bubbles') { extra = Math.min(.9, extra + .3); suds.blow(9, V(0, 6.35, .3)); play('bubbles') }
  ui()
})
/** The dial went to minute v: one click for each minute it passed */
function dialTo(v, vol = 1) { if (v === value) return; const up = v > value; play('click', Math.abs(v - value), v, up, vol); value = v; ticks++; const was = solved; solved = phase === 'set' && !!puzzle && v === puzzle.total; if (solved && !was) solvedAt = clock; ui() }
let ticks = 0, solved = false
function press() {
  if (phase !== 'set') return
  if (!value) { play('notYet'); return say('Turn the dial first') }
  if (puzzle && value !== puzzle.total) { play('notYet'); return say(gap(value, puzzle.total) + (value > puzzle.total ? '' : ' to go')) }
  if (puzzle) level[puzzle.kind]++
  stages = plan(value, puzzle?.given); left = value; stage = -1; startK = 1; play('start'); go('wash')
}
let startK = 0

// ---------- Finger ----------
let held = null, touchId = null
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitPlane = new THREE.Plane(V(0, 0, 1), 0), spot = V(0, 0, 0)
const onScreen = p => { const q = p.clone().project(camera); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight } }
/** Is the finger within r (world units) of a point? Never less than a fingertip on screen. */
const near = (e, p, r) => { const a = onScreen(p), b = onScreen(p.clone().add(V(r, 0, 0))); return Math.hypot(e.clientX - a.x, e.clientY - a.y) < Math.max(30, Math.abs(b.x - a.x)) }
const dialAngle = e => { const c = onScreen(DIAL.clone().setZ(FRONT + .25)); return Math.atan2(e.clientX - c.x, c.y - e.clientY) }
const planeAt = (e, z) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); hitPlane.constant = -z; return ray.ray.intersectPlane(hitPlane, spot) ? spot.clone() : null }
const doorAt = V(0, HOLE.y, FRONT + .2)
canvas.addEventListener('pointerdown', e => {
  if (touchId !== null && e.pointerType !== 'mouse') return
  touchId = e.pointerId; try { canvas.setPointerCapture(e.pointerId) } catch {} wake(); held = null
  const b = suds?.free.find(b => near(e, b.position, b.scale.x * 1.15) && b.userData.t > 0); if (b) { suds.pop(b); play('pop'); return }
  if (!playing()) return
  if (phase === 'set' && near(e, DIAL.clone().setZ(FRONT + .25), .66)) { held = { what: 'dial', a: dialAngle(e) }; raw = value; return }
  if (phase === 'set' && near(e, V(1.62, 5.55, FRONT + .15), .34)) { startK = 1; return press() }
  if (phase === 'load') { const c = clothes.filter(c => c.at === 'basket').sort((a, b) => a.mesh.position.distanceTo(planeAt(e, a.mesh.position.z)) - b.mesh.position.distanceTo(planeAt(e, b.mesh.position.z)))[0]; if (c && near(e, c.mesh.position, .62)) { held = { what: 'cloth', c, x: e.clientX, y: e.clientY }; c.at = 'held'; play('pick'); return } }
  if (phase === 'hang') { const c = clothes.find(c => c.at === 'drum'); if (c && near(e, doorAt, 1.75)) { play('pick'); send(c, 'line', lineSpot(c)); return } }
  held = { what: 'tap', x: e.clientX, y: e.clientY }
})
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== touchId || !held) return
  if (held.what === 'dial') { const a = dialAngle(e), by = Math.atan2(Math.sin(a - held.a), Math.cos(a - held.a)); held.a = a; raw = clamp(raw + by / Math.PI * 30, 0, MAX); const v = Math.round(raw); if (Math.abs(raw - value) > .56) dialTo(v) }
  if (held.what === 'cloth') { const p = planeAt(e, 3.4); if (p) held.to = p }
})
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => {
  if (e.pointerId !== touchId) return
  const h = held; touchId = held = null; if (!h) return
  if (h.what === 'cloth') { const tap = Math.hypot(e.clientX - h.x, e.clientY - h.y) < 16; if (n === 'pointerup' && (tap || near(e, doorAt, 1.7)) && phase === 'load') { send(h.c, 'drum', V(0, HOLE.y + .1, HOLE.z + h.c.z)); ui() } else { send(h.c, 'basket', basketSpot(h.c)) } }
  if (h.what === 'tap' && n === 'pointerup' && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 30) tapAt(e)
})
for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault())
function tapAt(e) {
  if (phase === 'soap' && !soapT && (near(e, V(-1.5, 5.55, FRONT + .1), .65) || near(e, soap.position.clone().add(V(0, -.4, 0)), .6))) { soapT = .001; play('drawer', true); return ui() }
  if (near(e, spots.dog.clone().add(V(0, 1.1 * spots.dogSize, 0)), .8)) { moves.trick(['Bark', 'Tilt', 'Wiggle', 'Shake', 'Jump'][Math.floor(Math.random() * 5)]); return play('bark') }
  if (!near(e, doorAt, 1.6) && !(doorOpen > .5 && near(e, V(-2.7, HOLE.y, FRONT + 1), 1.2))) return
  if (phase === 'load' && clothes.every(c => c.at === 'drum')) { doorWant = 0; play('doorShut'); soapT = 0; return go('soap') }
  if (phase === 'done') { doorWant = 1; play('doorOpen'); return go('hang') }
  if (phase === 'wash') { play('knock'); extra = Math.min(.9, extra + .06) }
}

// ---------- Every frame ----------
let autoAt = 0, tickAt = 0
function tick(dt) {
  clock += dt; since += dt
  if (phase === 'soap' && soapT) {
    const was = soapT; soapT += dt; if (was < .5 && soapT >= .5) play('glug'); if (was < 1.9 && soapT >= 1.9) play('drawer', false)
    if (soapT > 2.3) { soapT = 0; play('ready'); go('set') }
  }
  if (phase === 'set' && puzzle?.kind === 'build' && held?.what !== 'dial' && value !== total() && (autoAt -= dt) < 0) { autoAt = .032; dialTo(value + Math.sign(total() - value)) }   // the dial winds itself, click by click
  if (phase === 'set' && solved && solvedAt && clock - solvedAt > .35) { solvedAt = 0; if (value === puzzle?.total && (puzzle.kind === 'plan' || value === total())) play('ready') }
  if (phase === 'wash' && !paused) {
    left = Math.max(0, left - dt); const v = Math.ceil(left - 1e-6), s = stageAt(stages, left)
    if (s.i !== stage) { stage = s.i; if (left) play('stage', s.i); ui() }
    if (v !== value) { play('click', 1, v || 5, true, v % 5 ? .3 : .5); value = v; ui(); if (v > 0 && v <= 3) play('beep') }
    if (!left) { play('finished'); play('latch', .5); clothes.forEach(c => dirty(c, 0)); go('done') }
  }
  const s = phase === 'wash' ? machine(stageAt(stages, left)) : { water: 0, suds: 0, turn: 0, flow: 0, dirt: phase === 'load' || phase === 'soap' || phase === 'set' || phase === 'menu' ? 0 : 1 }
  let want = 0
  if (phase === 'wash' && !paused) { const n = stageAt(stages, left).name, at = clock % 13 / 6.5, dir = n === 'Spin' ? 1 : at < 1 ? 1 : -1; want = dir * s.turn * (n === 'Spin' ? [.6, 1, 1.25] : [.6, 1, 1.6])[speed]; if (calm) want = clamp(want, -6, 6) }
  extra *= Math.exp(-dt * (stage === 3 ? 1.2 : .09)); now.turn += (want - now.turn) * Math.min(1, dt * 2.2); if (Math.abs(now.turn) < .01 && !want) now.turn = 0
  const f = Math.min(1, dt * 5); now.water += (s.water * .62 - now.water) * f; now.suds += ((phase === 'wash' ? s.suds * .8 + extra * (stage === 3 ? .4 : 1) : 0) - now.suds) * Math.min(1, dt * 2.5); now.flow = paused ? 0 : s.flow; now.dirt += (((stage === 2 && left < stages[3]?.len + stages[2]?.len * .7) ? .06 : stage === 1 ? s.dirt * .8 : stage === 2 ? .7 : 0) - now.dirt) * Math.min(1, dt * 2)
  if (phase === 'wash') for (const c of clothes) dirty(c, 1 - s.dirt)
  turn += now.turn * dt
  const inside = clothes.filter(c => c.at === 'drum'); if (inside.length) { const hit = tumble(inside, dt, { omega: now.turn, water: now.water }); if (hit > 2.2 && clock > flopAt && phase === 'wash' && Math.abs(now.turn) < 8) { flopAt = clock + .16; play('flop', Math.min(1, hit / 6), now.water > .2) } }
  if (soundOn && sounds) sounds.machine(phase === 'wash' && !paused || Math.abs(now.turn) > .3 && playing() ? { turn: now.turn, flow: now.flow } : null)
  if (phase === 'hang' && clothes.every(c => c.at === 'line')) { play('allClean'); wonAt = clock; bits.visible = !calm; for (const b of bitData) Object.assign(b, { x: (Math.random() - .5) * 11, y: 7 + Math.random() * 6, z: 1 + Math.random() * 3, s: .9 + Math.random() * .8, r: Math.random() * 6 }); go('won') }
  if (phase === 'won' && since > 4.5) { doorWant = 0; menu('All clean!', 'Another load?') }
}
function draw(dt) {
  const f = k => Math.min(1, dt * k)
  // clothes
  for (const c of clothes) {
    const m = c.mesh, w = c.at === 'fly' ? ease(c.k = Math.min(1, c.k + dt / .62)) : 1, aim = { basket: .22, held: .35, drum: 1, line: 0 }
    if (c.at === 'fly') {
      m.position.lerpVectors(c.from, c.to, w); m.position.z += Math.sin(w * Math.PI) * 2.1; m.position.y += Math.sin(w * Math.PI) * .5
      c.crumple = c.crumpleFrom + (aim[c.next] - c.crumpleFrom) * w; const s = { basket: .8 * spots.k, drum: .92, line: .8 }[c.next]; m.scale.setScalar(c.sizeFrom + (s - c.sizeFrom) * w); m.rotation.set(0, c.next === 'line' ? (1 - w) * 3 : 0, c.tiltFrom * (1 - w) + (c.next === 'line' ? 0 : c.next === 'basket' ? c.tilt : c.turn % 6.28) * w)
      if (c.k >= 1) { c.at = c.next; if (c.at === 'drum') { Object.assign(c, { x: (Math.random() - .5) * .5, y: .1, vx: 0, vy: -1, spin: 0, turn: m.rotation.z }); play('drop') } if (c.at === 'line') { play('peg', clothes.filter(c => c.at === 'line').length - 1); c.sway = 1 } ui() }
    } else if (c.at === 'basket') { m.position.copy(basketSpot(c)); m.position.y += phase === 'load' && !calm ? Math.max(0, Math.sin(clock * 2 - c.i * .8)) ** 6 * .1 : 0; m.rotation.set(-.15, 0, c.tilt); m.scale.setScalar(.8 * spots.k); c.crumple = .22 }
    else if (c.at === 'held') { const to = held?.to || m.position; m.position.lerp(to, f(18)); c.crumple += (.35 - c.crumple) * f(8); m.rotation.z += (0 - m.rotation.z) * f(5) }
    else if (c.at === 'drum') {
      const d = Math.hypot(c.x, c.y), flat = clamp((Math.abs(now.turn) - 5) / 8, 0, 1) * (d > .5 ? 1 : 0); c.flat = (c.flat || 0) + (flat - (c.flat || 0)) * f(4)
      m.position.set(HOLE.x + c.x * (1 + .1 * c.flat), HOLE.y + c.y * (1 + .1 * c.flat), HOLE.z + c.z); m.rotation.set(c.turn * .35 * (1 - c.flat), c.i, c.flat > .5 ? Math.atan2(c.y, c.x) : c.turn); m.scale.set(.92 * (1 - .42 * c.flat), .92 * (1 + .2 * c.flat), .92); c.crumple = 1
    } else { m.position.copy(lineSpot(c)); c.sway *= Math.exp(-dt * .8); m.rotation.set(calm ? 0 : Math.sin(clock * 1.3 + c.i) * .05 + Math.sin(clock * 7) * .25 * c.sway, 0, calm ? 0 : Math.sin(clock * .9 + c.i * 1.4) * .03); m.scale.setScalar(.8); c.crumple = 0 }
    const wob = c.at === 'drum' ? .5 + .5 * Math.sin(clock * 1.1 + c.turn * .8 + c.i) : 0; m.morphTargetInfluences[0] = c.crumple * (1 - wob); m.morphTargetInfluences[1] = c.crumple * wob
    c.pegs.forEach((p, i) => { p.visible = c.at === 'line'; const top = lineSpot(c), x = top.x + (i * 2 - 1) * { Bandana: .4, Sock: .1, Towel: .26, Pants: .2 }[c.kind] * .8 || top.x + (i * 2 - 1) * .2; p.position.set(x, LINE - .22 * (1 - (x / 4) ** 2) - .02, .45) })
  }
  // machine
  const spin = Math.abs(now.turn); shake += ((spin > 7 && !calm ? Math.min(1, (spin - 7) / 13) : 0) - shake) * f(3)
  unit.position.set(Math.sin(clock * 47) * .014 * shake, Math.abs(Math.sin(clock * 53)) * .012 * shake, 0); unit.rotation.z = Math.sin(clock * 41) * .0025 * shake
  drum.rotation.z = turn; drumSpace.visible = true; suds.draw(dt, clock, now)
  doorOpen += (doorWant - doorOpen) * f(5); door.rotation.y = -doorOpen * 2.7
  shownDial += (value * 6 - shownDial) * f(38); dialMesh.rotation.z = -shownDial * Math.PI / 180                        // jumps from notch to notch, like a real dial
  startK += (0 - startK) * f(7); startMesh.position.z = FRONT - .05 * startK
  drawerK += ((phase === 'soap' && soapT < 1.9 && soapT ? 1 : 0) - drawerK) * f(9); drawer.position.z = FRONT + drawerK * .62
  soap.visible = phase === 'soap'; pour.visible = phase === 'soap' && soapT > .55 && soapT < 1.75
  if (soap.visible) { const lean = clamp(soapT / .45, 0, 1) * clamp((2.1 - soapT) / .3, 0, 1), rise = Math.min(1, since * 2.5); soap.position.set(-1.15 - lean * .25, 7.45 + (1 - ease(rise)) * 1.5 - lean * .2 + (soapT || calm ? 0 : Math.sin(clock * 3) * .05), FRONT + .62); soap.rotation.z = lean * 2.05; if (pour.visible) { const y0 = soap.position.y - .06, y1 = 5.72; pour.scale.set(1, y0 - y1, 1); pour.position.set(soap.position.x - .04, (y0 + y1) / 2, FRONT + .56) } }
  ringU.left.value = phase === 'wash' ? left : playing() && phase !== 'won' ? value : 0; ringU.plain.value = phase === 'wash' ? 0 : 1; ringU.glow.value = phase === 'wash' && value <= 3 ? .5 + .5 * Math.sin(clock * 6) : 0
  if (stages.length) ringU.ends.value.set(stages[3].len, stages[3].len + stages[2].len, stages[3].len + stages[2].len + stages[1].len)
  phase === 'wash' ? drawScreen(value, stages[stage]?.name || '', '#' + new THREE.Color(COLORS[stages[stage]?.name] || 0xffffff).lerp(new THREE.Color(0xffffff), .25).getHexString(), !paused || clock % 1 < .6) : phase === 'done' ? drawScreen(0, 'Done', '#7ff0b8', clock % 1 < .6) : drawScreen(value, playing() ? 'min' : 'Hello', '#8ff5e4')
  // what to touch next
  const todo = phase === 'load' && clothes.length && clothes.every(c => c.at === 'drum') || phase === 'done' ? [doorAt, 1.45] : phase === 'soap' && !soapT ? [V(-1.5, 5.55, FRONT + .1), .5] : phase === 'set' && value && (!puzzle || value === puzzle.total) ? [V(1.62, 5.55, FRONT + .06), .33] : phase === 'set' && !value && puzzle?.kind !== 'build' ? [V(DIAL.x, DIAL.y, FRONT + .1), .66] : phase === 'hang' && clothes.some(c => c.at === 'drum') ? [doorAt, 1.3] : null
  halo.visible = !!todo; if (todo) { halo.position.copy(todo[0]); halo.scale.setScalar(todo[1] * (1 + (calm ? 0 : .05 * Math.sin(clock * 4)))); halo.material.opacity = .55 + (calm ? 0 : .35 * Math.sin(clock * 4)) }
  // Khaan sits with the player and watches the drum
  const d = spots.dog, look = phase === 'wash' ? -.95 : phase === 'load' || phase === 'hang' ? -.65 : -.4; khaan.position.copy(d); khaan.scale.setScalar(spots.dogSize); khaan.rotation.y += (look - khaan.rotation.y) * f(3)
  const at = phase === 'hang' ? V(0, 7, 0) : V(0, 3, FRONT), to = Math.atan2(at.x - d.x, at.z - d.z) - khaan.rotation.y
  moves.update(dt, { state: phase === 'won' ? 'won' : phase === 'menu' ? 'menu' : 'play', speed: 0, watch: playing() ? Math.atan2(Math.sin(to), Math.cos(to)) : 0 })
  if (bits.visible) { bitData.forEach((b, i) => { b.y = Math.max(.06, b.y - b.s * dt * 1.8); b.r += dt * 2.4; tmp.position.set(b.x + Math.sin(b.r) * .3, b.y, b.z); tmp.rotation.set(b.y > .07 ? b.r : Math.PI / 2, b.r * .7, 0); tmp.updateMatrix(); bits.setMatrixAt(i, tmp.matrix) }); bits.instanceMatrix.needsUpdate = true }
  moveCamera(dt); renderer.render(scene, camera)
}

// ---------- Camera: always faces the same way, and slides between views that each fill the space the words and buttons leave free ----------
const inset = side => parseFloat(getComputedStyle($('safe'))[`padding${side}`]) || 0
let views = {}, cam = null
const TILT = .1, back = V(0, Math.sin(TILT), Math.cos(TILT))
function fit(points, free) {
  const W = innerWidth, H = innerHeight, mid = points.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(points.length)
  camera.clearViewOffset(); camera.aspect = W / H; camera.updateProjectionMatrix()
  for (let d = 5; d < 90; d += .25) {
    camera.position.copy(mid).addScaledVector(back, d); camera.lookAt(mid); camera.updateMatrixWorld()
    const p = points.map(onScreen), xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    if (points.some(q => q.clone().sub(camera.position).dot(back) > -1.5) || x1 - x0 > free[1] - free[0] || y1 - y0 > free[3] - free[2]) continue
    return { p: camera.position.clone(), x: (x0 + x1 - free[0] - free[1]) / 2, y: (y0 + y1 - free[2] - free[3]) / 2 }
  }
}
function moveCamera(dt) {
  const want = views[{ load: 'room', soap: 'soap', set: 'panel', wash: 'wash', done: 'wash', hang: 'room', won: 'room', menu: 'menu' }[phase]]; if (!want) return
  if (!cam || !dt) cam = { p: want.p.clone(), x: want.x, y: want.y }
  const f = 1 - Math.exp(-dt * 3.2); cam.p.lerp(want.p, f); cam.x += (want.x - cam.x) * f; cam.y += (want.y - cam.y) * f
  camera.position.copy(cam.p); camera.lookAt(cam.p.clone().sub(back)); camera.setViewOffset(innerWidth, innerHeight, cam.x, cam.y, innerWidth, innerHeight); camera.updateMatrixWorld()
}
function size() {
  const W = innerWidth, H = innerHeight, short = H <= 500, slim = W <= 700 && !short, wide = W / H > 1.05; renderer.setSize(W, H, false); camera.aspect = W / H
  spots = wide ? { basket: V(-4.05, 0, 2.7), dog: V(3.75, 0, 1.9), dogSize: .85, k: 1 } : { basket: V(-1.35, 0, 3.4), dog: V(1.75, 0, 3), dogSize: .66, k: .92 }
  if (basket) { basket.position.copy(spots.basket); basket.scale.setScalar(spots.k) }
  const l = inset('Left') + 8, r = W - inset('Right') - 8, t = short ? 8 : (slim ? 168 : 126) + inset('Top'), b = H - inset('Bottom') - (short ? 8 : 14), tools = b - (short ? 0 : 84)
  const mid = short ? [l + W * .275, r - 118] : [l, r], box = (x0, x1, y0, y1, z0, z1 = z0) => [V(x0, y0, z0), V(x1, y0, z0), V(x0, y1, z1), V(x1, y1, z1)]
  views = { room: fit(wide ? box(-5.2, 5, 0, 8, 2.8, .4) : box(-2.75, 2.75, 0, 8, 4.2, .4), [...(short ? [l + W * .275, r] : mid), t, b]), wash: fit(box(-2.1, 2.1, .75, 6.3, FRONT), [...mid, t, tools]), panel: fit(box(-1, 2.05, 4.9, 6.25, FRONT), [...mid, t, tools]), soap: fit(box(-2.1, 1.5, 4.7, 7.7, FRONT), [...mid, t, b]) }
  views.menu = fit(wide ? box(-5.2, 5, 0, 8, 2.8, .4) : box(-2.75, 2.75, 0, 8, 4.2, .4), [l, r, short ? 60 : 130 + inset('Top'), H - (short ? 74 : 150) - inset('Bottom')]); cam = null
}
addEventListener('resize', size); size()

let last = 0
const frame = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick(dt); draw(dt || .001) }
const load = url => new Promise((ok, no) => new GLTFLoader().load(url, ok, undefined, no))
Promise.all(['laundry', 'khaan'].map(n => load(n === 'khaan' ? '../robot/khaan.glb' : `./${n}.glb`))).then(([g, k]) => {
  const get = n => g.scene.getObjectByName(n)
  g.scene.traverse(o => { if (o.isMesh) { o.material = paint; o.castShadow = o.receiveShadow = true } })
  for (const [n] of WEAR) models[n] = get(n)
  pegGeo = get('Peg').geometry; dialMesh = get('Dial'); startMesh = get('Start'); drawer = get('Drawer'); drum = get('Drum'); door = get('Door'); basket = get('Basket'); soap = get('Soap')
  drum.castShadow = false; get('Room').castShadow = false; unit.add(get('Machine'), dialMesh, startMesh, drawer, drum, door); scene.add(get('Room'), get('Shelf'), get('Plant'), get('Window'), get('Line'), basket, soap)
  const glass = new THREE.Mesh(new THREE.SphereGeometry(2.2, 48, 12, 0, Math.PI * 2, 0, Math.asin(1.24 / 2.2)), new THREE.MeshPhongMaterial({ color: 0xbfe3f5, transparent: true, opacity: .13, shininess: 120, specular: 0xffffff, depthWrite: false }))
  glass.rotation.x = Math.PI / 2; glass.position.set(1.55, 0, -1.72); glass.renderOrder = 6; door.add(glass)
  const shine = (r, a, len, o) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 8, 30, len), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false })); m.scale.z = .2; m.rotation.z = a; m.position.set(1.55, 0, .2); m.renderOrder = 7; door.add(m) }
  shine(1.02, 1.9, .75, .7); shine(1.02, 1.62, .13, .7); shine(1.02, -1.05, .4, .35)
  khaan = k.scene; khaan.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); scene.add(khaan); moves = makeMoves(khaan, k.animations, calm)
  suds = makeSuds(drumSpace, scene); size(); document.body.classList.remove('loading'); renderer.setAnimationLoop(frame)
}).catch(e => { console.error(e); $('line').textContent = 'Could not load. Please reload the page.' })

// For tests: read the state, skip ahead, or ask where things are on screen
window.laundry = { get playing() { return playing() }, get phase() { return phase }, get value() { return value }, get left() { return left }, set left(v) { left = v }, get stage() { return stages[stage]?.name }, get puzzle() { return puzzle }, get clothes() { return clothes }, get chips() { return chips }, get now() { return now }, get audio() { return audio?.state }, get move() { return moves?.now }, get bubbles() { return suds.free }, heard, level, camera, info: renderer.info,
  where: { door: () => onScreen(doorAt), dial: () => ({ ...onScreen(DIAL.clone().setZ(FRONT + .25)), r: onScreen(DIAL.clone().add(V(.4, 0, .25))).x - onScreen(DIAL.clone().setZ(FRONT + .25)).x }), start: () => onScreen(V(1.62, 5.55, FRONT + .15)), drawer: () => onScreen(V(-1.5, 5.55, FRONT + .1)), dog: () => onScreen(spots.dog.clone().add(V(0, .9 * spots.dogSize, 0))), cloth: i => onScreen(clothes[i].mesh.position) } }
