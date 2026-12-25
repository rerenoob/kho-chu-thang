import * as THREE from 'three'
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js'
import { makeMoves } from './moves.js'
import { makeNet, middle, place, resting, SCALE, skin, tumbleCloth } from './cloth.js'
import { makeFluff } from './fluff.js'
import { makeSounds } from './sound.js'
import { makeSuds } from './suds.js'
import { onTap, unlock } from './unlock.js'
import { clockTime, dryer, dryPlan, gap, machine, makePuzzle, MAX, plan, R, stageAt, tumble } from './wash.js'

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
const FRONT = 1.5, HOLE = V(0, 3.05, FRONT - 1.1), DIAL = V(-.28, 5.55, FRONT), LINE = 7.9
const DX = 4.6, CLOCK = V(DX + .5, 7.75, -1.9)              // the dryer is a second machine, this far to the right of the washer; the clock hangs above it
const COLORS = { Fill: 0x3f9fd8, Wash: 0x2fb39f, Rinse: 0x8a78e0, Spin: 0xff9636, Warm: 0xf2a63b, Dry: 0xee6148, Cool: 0x4fa8e0 }
const DOING = { Fill: 'Filling up', Wash: 'Washing', Rinse: 'Rinsing', Spin: 'Spinning', Warm: 'Warming up', Dry: 'Drying', Cool: 'Cooling down' }

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
const canvas = renderer.domElement; document.body.prepend(canvas)
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xbcd6ea)
const camera = new THREE.PerspectiveCamera(26, 1, 1, 120)
scene.add(new THREE.HemisphereLight(0xffffff, 0xf0dccb, 2.65))
const sun = new THREE.DirectionalLight(0xfff3e0, 1.7); sun.position.set(-6, 14, 12); sun.target.position.set(0, 3, 0); sun.castShadow = true
sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 }); scene.add(sun, sun.target)
const lamp = new THREE.PointLight(0xffffff, 5, 4, 1.4); lamp.position.set(0, 3.7, 1); const lamp2 = lamp.clone(); lamp2.position.x = DX; scene.add(lamp, lamp2)          // a light inside the drum
const paint = new THREE.MeshLambertMaterial({ vertexColors: true }), soft = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })

const unit = new THREE.Group(), unit2 = new THREE.Group(); unit2.position.x = DX; scene.add(unit, unit2)             // the whole machine, so it can shake
const drumSpace = new THREE.Group(); drumSpace.position.copy(HOLE); unit.add(drumSpace)
let dialMesh, startMesh, dial2, start2, drum2, door2, lint, fluff, hourHand, minuteHand, drawer, drum, door, basket, soap, pegGeo, khaan, moves, suds, models = {}

// The countdown around the door: a full turn is 60 minutes, like the dial. Each stage has its own color, and the color runs out at the top.
function makeRing(where, names) {
const ringU = { left: { value: 0 }, ends: { value: V(0, 0, 0) }, plain: { value: 1 }, glow: { value: 0 }, ...Object.fromEntries(['Fill', 'Wash', 'Rinse', 'Spin'].map((n, i) => ['c' + n, { value: new THREE.Color(COLORS[names[i]]) }])) }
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
ringMesh.position.set(0, HOLE.y, FRONT + .012); where.add(ringMesh); return ringU
}
const ringU = makeRing(unit, ['Fill', 'Wash', 'Rinse', 'Spin']), ringU2 = makeRing(unit2, ['Warm', 'Warm', 'Dry', 'Cool'])

// The little screen, with old-style digits
const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
function makeScreen(where) {
const screen = document.createElement('canvas'); screen.width = 384; screen.height = 256
const screenTex = new THREE.CanvasTexture(screen); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8
const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(.93, .61), new THREE.MeshBasicMaterial({ map: screenTex })); screenMesh.position.set(.92, 5.55, FRONT + .083); where.add(screenMesh)
let screenShows = ''
return function drawScreen(n, word, color, on = true) {
  const key = [n, word, color, on].join(); if (key === screenShows) return; screenShows = key
  const x = screen.getContext('2d'); x.fillStyle = '#0d1526'; x.fillRect(0, 0, 384, 256)
  const digit = (d, ox) => { const w = 92, h = 156, t = 20, y = 24
    const bar = (bx, by, len, flat) => { x.beginPath(); const e = t / 2, g = 3; if (flat) { x.moveTo(bx + g, by); x.lineTo(bx + e + g, by - e); x.lineTo(bx + len - e - g, by - e); x.lineTo(bx + len - g, by); x.lineTo(bx + len - e - g, by + e); x.lineTo(bx + e + g, by + e) } else { x.moveTo(bx, by + g); x.lineTo(bx + e, by + e + g); x.lineTo(bx + e, by + len - e - g); x.lineTo(bx, by + len - g); x.lineTo(bx - e, by + len - e - g); x.lineTo(bx - e, by + e + g) } x.fill() }
    const parts = { a: [ox, y, w, 1], b: [ox + w, y, h / 2], c: [ox + w, y + h / 2, h / 2], d: [ox, y + h, w, 1], e: [ox, y + h / 2, h / 2], f: [ox, y, h / 2], g: [ox, y + h / 2, w, 1] }
    for (const [s, a] of Object.entries(parts)) { x.fillStyle = d !== null && SEG[d].includes(s) && on ? color : '#1b2740'; bar(...a) } }
  digit(n > 9 ? Math.floor(n / 10) : null, 74); digit(n % 10, 218)
  x.fillStyle = color; x.font = '700 38px ui-rounded, "SF Pro Rounded", system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(word, 192, 236); screenTex.needsUpdate = true
}
}
const drawScreen = makeScreen(unit), drawScreen2 = makeScreen(unit2)

// The wall clock. A colored wedge shows how long the dryer will run: from now to when it ends
const wall = new THREE.Group(); wall.position.copy(CLOCK); scene.add(wall)
const wedgeU = { from: { value: 0 }, len: { value: 0 } }, wedge = new THREE.Mesh(new THREE.CircleGeometry(.76, 60), new THREE.ShaderMaterial({ transparent: true, uniforms: wedgeU, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float from, len; varying vec2 p; void main() { float m = mod(atan(p.x, p.y) / 6.2831853 * 60. - from, 60.); if (m > len) discard; gl_FragColor = vec4(1., .62, .25, .5);
    #include <colorspace_fragment>
  }` }))
wedge.position.z = .115; wall.add(wedge)
const goal = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 12), new THREE.MeshLambertMaterial({ color: 0x2fb39f })); goal.visible = false; wall.add(goal)      // marks the minute the clothes must be dry
let clockMin = 180, clockShown = 180, ranFrom = 180, help = false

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
    const mesh = new THREE.Mesh(geo, soft); mesh.morphTargetInfluences = [0]; mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh)
    const flat = pos.array.slice(), net = makeNet(flat), slump = net.flat.slice(), a = i * 2.1        // slump: lying loosely over the pile in the basket
    for (let k = 0; k < slump.length; k += 3) { const x = slump[k], y = slump[k + 1], s = x * Math.cos(a) + y * Math.sin(a); slump[k] = x * .86 + .05 * Math.sin(y * 7 + a); slump[k + 1] = y * .72 - .22 * x * x + .05 * Math.sin(x * 8 + a); slump[k + 2] = .16 * Math.cos(s * 4.2) + .07 * Math.sin(x * 9 + y * 4 + a) - .3 * s * s }
    const pegs = [-1, 1].map(() => { const p = new THREE.Mesh(pegGeo, paint); p.visible = false; scene.add(p); return p })
    const c = { kind, i, mesh, pegs, base, mud, flat, normal: geo.attributes.normal.array.slice(), net, slump, shape: slump.slice(), from0: null, bent: false, color: tint, shown: -1, damp: -1, wet: 0, dx: 0, fold: 0, at: 'basket', k: 1, z: -.62 + (i % 3) * .2, tilt: (Math.random() - .5) * .7 }
    dirty(c, 1); mesh.position.copy(basketSpot(c)); return c
  })
}
const MUD = new THREE.Color(0x6b4423)
/** k: mud, 1 to 0. wet: damp cloth is darker */
function dirty(c, k, wet = c.wet) {
  const near = (a, b) => a === b || Math.abs(a - b) < .04 && a !== 0; c.wet = wet; if (near(k, c.shown) && near(wet, c.damp)) return; c.shown = k; c.damp = wet; const dim = 1 - .36 * wet
  const a = c.mesh.geometry.attributes.color, d = a.array
  for (let v = 0; v < c.mud.length; v++) { const m = clamp(c.mud[v] - (1 - k) * .95, 0, 1); for (let j = 0; j < 3; j++) d[v * 3 + j] = (c.base[v * 3 + j] * (1 - m) + [MUD.r, MUD.g, MUD.b][j] * m) * dim }
  a.needsUpdate = true
}
let spots = { basket: V(-4.05, 0, 2.7), dog: V(3.7, 0, 2), dog2: V(DX + 3.95, 0, 3.3), dogSize: .85, k: 1 }
function basketSpot(c) { const row = c.i > 2, k = spots.k; return V(spots.basket.x + ((c.i % 3) - 1 + (row ? .22 : -.12)) * .72 * k, (row ? 1.05 : 1.42) * k + .05, spots.basket.z + (row ? .3 : -.2) * k) }
const lineSpot = c => { const x = -2.5 + c.i, s = .8; return V(x, LINE - .22 * (1 - (x / 4) ** 2) - (c.kind === 'Bandana' ? .3 : c.kind === 'Sock' ? .38 : .43) * s, .42) }
/** Show the garment bent to c.shape, or lying flat as it was made */
function bend(c, on, thin = 1) {
  if (!on && !c.bent) return; const { position, normal } = c.mesh.geometry.attributes
  if (on) skin(c.net, c.shape, c.flat, c.normal, position.array, normal.array, thin); else { position.array.set(c.flat); normal.array.set(c.normal) }
  c.bent = on; position.needsUpdate = normal.needsUpdate = true
}
const blend = (c, a, b, w) => { for (let i = 0; i < c.shape.length; i++) c.shape[i] = a[i] + (b[i] - a[i]) * w }
const stackSpot = n => V(DX + .25, 6.42 + n * .2, 0)
const send = (c, at, to) => { c.at = 'fly'; c.next = at; c.from = c.mesh.position.clone(); c.to = to; c.k = 0; c.from0 = c.shape.slice(); for (const o of clothes) o.net.asleep = 0; c.sizeFrom = c.mesh.scale.x; c.tiltFrom = c.mesh.rotation.z }

// ---------- Game ----------
let phase = 'menu', kind = 'just', clock = 0, puzzle = null, stages = [], left = 0, value = 0, raw = 0, shownDial = 0, chips = [], paused = false, speed = 1, extra = 0, stage = -1, soapT = 0, since = 0, solvedAt = 0
let turn = 0, now = { water: 0, suds: 0, turn: 0, flow: 0, dirt: 0 }, doorOpen = 0, doorWant = 0, flopAt = 0, drawerK = 0, shake = 0, wonAt = 0, count = 0
let inDry = false, dryPuzzle = null, dogThere = false, dogWalk = 1, air = { turn: 0, heat: 0, wet: 0 }, turn2 = 0, doorOpen2 = 0, doorWant2 = 0, shownDial2 = 0, startK2 = 0, lintK = 0, thudAt = 0, balls = []
const level = { build: 0, plan: 0, until: 0 }                         // rises after each solved puzzle; forgotten when the page closes
const total = () => chips.reduce((a, b) => a + b, 0), playing = () => phase !== 'menu'
const at = (v, dry = inDry) => v.clone().add(V(dry ? DX : 0, 0, 0))                       // the same spot on the washer or the dryer
function go(p) { phase = p; since = 0; ui() }
function begin(k) {
  kind = k; bits.visible = false; document.body.classList.add('play'); wake(); dress(); paused = false; speed = 1; extra = 0; value = raw = 0; solved = false; chips = []; stages = []; left = 0; stage = -1; now = { water: 0, suds: 0, turn: 0, flow: 0, dirt: 0 }
  puzzle = k === 'time' ? (count++ % 2 ? makePuzzle('plan', level.plan) : makePuzzle('build', level.build)) : null; inDry = dogThere = help = false; doorWant2 = 0; air = { turn: 0, heat: 0, wet: 0 }; dropBalls(); fluff.reset()
  dryPuzzle = k === 'time' ? makePuzzle('until', Math.min(3, level.until)) : null; if (dryPuzzle) clockMin = (dryPuzzle.start - puzzle.total + 720) % 720
  doorWant = 1; play('doorOpen'); go('load')
}
const dropBalls = () => { for (const b of balls) unit2.remove(b.mesh); balls = [] }
function toDryer() { dogThere = true; doorWant2 = 1; play('doorOpen'); go('move') }
function startDryer() { doorWant = doorWant2 = 0; play('doorShut'); inDry = true; puzzle = dryPuzzle; value = raw = 0; solved = false; chips = []; stages = []; stage = -1; speed = 1; go('set') }
function menu(title, line) { phase = 'menu'; dogThere = false; stages = []; sounds?.machine(null); held = null; document.body.classList.remove('play'); $('title').textContent = title; $('line').textContent = line }
for (const b of document.querySelectorAll('#pick button')) b.onclick = () => begin(b.dataset.kind)
$('stop').onclick = () => { play('off'); doorWant = doorWant2 = 0; air = { turn: 0, heat: 0, wet: 0 }; dropBalls(); fluff.reset(); inDry = help = false; bits.visible = false; value = 0; left = 0; now = { water: 0, suds: 0, turn: 0, flow: 0, dirt: 0 }; for (const c of clothes) if (c.at !== 'line' && c.at !== 'stack') { scene.remove(c.mesh, ...c.pegs); c.at = 'gone' } clothes = clothes.filter(c => c.at !== 'gone'); menu('Laundry Day', "Let's run the washing machine!") }

function say(t) { if ($('say').textContent !== t) $('say').textContent = t }
function ui() {                                             // rebuilt only when something changed, so buttons never move under a finger
  const sum = $('sum'), tools = $('tools'); let html = '', buttons = ''
  if (phase === 'set' && puzzle?.kind === 'build') {
    html = `<span class="q">${puzzle.total}</span> = ` + [...chips.map((c, i) => `<button data-i="${i}" aria-label="Take back ${c}">${c}</button>`), ...(total() < puzzle.total ? ['<span class="q">?</span>'] : [])].join(' + ')
    buttons = puzzle.chips.map(c => `<button class="chip" data-c="${c}" ${total() + c > MAX || chips.length > 6 ? 'disabled' : ''}>+${c}</button>`).join('')
  } else if (phase === 'set' && puzzle?.kind === 'plan') html = ['wash', 'rinse', 'spin'].map(k => { const n = k[0].toUpperCase() + k.slice(1); return `<span class="${n}">${puzzle.given[k]}<small>${n}</small></span>` }).join(' + ') + ` = <span class="q">${value === puzzle.total ? puzzle.total : '?'}</span>`
  if (phase === 'set' && puzzle?.kind === 'until') html = `<span class="Dry">${clockTime(puzzle.start)}</span> to <span class="q">${clockTime(puzzle.end)}</span> = <span class="q">${value === puzzle.total ? value : '?'}</span> min`
  if (phase === 'wash') html = `<span class="${stageAt(stages, left).name}">${value}</span>`
  if (phase === 'wash') buttons = `<button data-do="pause">${paused ? 'Go on' : 'Pause'}</button><button data-do="bubbles">Bubbles</button><button data-do="speed" aria-label="Drum speed ${speed + 1} of 3">Drum <i>${[0, 1, 2].map(i => i <= speed ? '<b>●</b>' : '●').join('')}</i></button>`
  if (phase === 'wash' && inDry) buttons = `<button data-do="pause">${paused ? 'Go on' : 'Pause'}</button><button data-do="ball" aria-label="Dryer balls: ${balls.length} of 3">Balls <i>${[0, 1, 2].map(i => i < balls.length ? '<b>●</b>' : '●').join('')}</i></button><button data-do="speed" aria-label="Drum speed ${speed + 1} of 3">Drum <i>${[0, 1, 2].map(i => i <= speed ? '<b>●</b>' : '●').join('')}</i></button>`
  if (phase === 'choose') buttons = '<button class="way" data-do="dryer">Dryer</button><button class="way" data-do="line">Washing line</button>'
  if (sum.dataset.html !== html) { sum.innerHTML = html; sum.dataset.html = html } if (tools.dataset.html !== buttons) { tools.innerHTML = buttons; tools.dataset.html = buttons }
  const waiting = clothes.filter(c => c.at === 'basket').length
  if (phase === 'load') say(waiting ? 'Put the clothes in' : 'Close the door')
  if (phase === 'soap') say(soapT ? 'Glug, glug, glug' : 'Add the soap')
  if (phase === 'set' && inDry) say(!value ? (puzzle ? `Dry at ${clockTime(puzzle.end)}. How many minutes?` : 'Turn the dryer dial') : !puzzle ? `Dry at ${clockTime(clockMin + value)}. Press the green button` : value === puzzle.total ? 'Press the green button' : help ? `That is ${clockTime(puzzle.start + value)}` : `Dry at ${clockTime(puzzle.end)}. How many minutes?`)
  else if (phase === 'set') say(!puzzle ? (value ? 'Press the green button' : 'Turn the dial') : value === puzzle.total ? 'Press the green button' : puzzle.kind === 'build' ? (value > puzzle.total ? gap(value, puzzle.total) + '. Tap one to take it back' : `Make ${puzzle.total} minutes`) : 'How long is it? Turn the dial')
  if (phase === 'wash') say(paused ? 'Paused' : DOING[stageAt(stages, left).name])
  if (phase === 'done') say(inDry ? 'All dry! Pull up the lint screen' : 'All done! Open the door')
  if (phase === 'choose') say('How shall we dry them?'); if (phase === 'move') say(clothes.some(c => !c.dx) ? 'Move the wet clothes to the dryer' : 'Close the dryer door')
  if (phase === 'lint') say(fluff.clean ? 'Into the bin!' : 'Rub off the fluff'); if (phase === 'open') say('Open the dryer door'); if (phase === 'fold') say('Warm and dry! Fold them up')
  if (phase === 'hang') say('Hang them up'); if (phase === 'won') say('So clean!')
}
$('sum').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || phase !== 'set') return; chips.splice(+b.dataset.i, 1); play('unchip'); ui() })
$('tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.c && phase === 'set') { chips.push(+b.dataset.c); play('chip', chips.length - 1) }
  if (b.dataset.do === 'pause') { paused = !paused; play('pause', paused) }
  if (b.dataset.do === 'dryer') return toDryer()
  if (b.dataset.do === 'line') return go('hang')
  if (b.dataset.do === 'ball') {
    if (balls.length > 2) dropBalls()
    else { const mesh = new THREE.Group(), color = [0xffd84a, 0xff7a59, 0x4aa8e0][balls.length]; mesh.add(new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), new THREE.MeshLambertMaterial({ color })), new THREE.Mesh(new THREE.TorusGeometry(.197, .016, 8, 36), new THREE.MeshLambertMaterial({ color: 0xffffff }))); unit2.add(mesh); balls.push({ mesh, x: 0, y: .3, vx: balls.length - 1, vy: 0, spin: 0, turn: 0, z: .1 - balls.length * .3 }) }
    play('drop')
  }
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
  if (puzzle?.kind === 'until' && value !== puzzle.total) { help = true; play('notYet'); return say(`That is ${clockTime(puzzle.start + value)}. ${gap(value, puzzle.total)}${value > puzzle.total ? '' : ' to go'}`) }
  if (puzzle && value !== puzzle.total) { play('notYet'); return say(gap(value, puzzle.total) + (value > puzzle.total ? '' : ' to go')) }
  if (puzzle) level[puzzle.kind]++
  stages = inDry ? dryPlan(value) : plan(value, puzzle?.given); ranFrom = clockMin; left = value; stage = -1; inDry ? startK2 = 1 : startK = 1; play('start'); go('wash')
}
let startK = 0

// ---------- Finger ----------
let held = null, touchId = null
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitPlane = new THREE.Plane(V(0, 0, 1), 0), spot = V(0, 0, 0)
const onScreen = p => { const q = p.clone().project(camera); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight } }
/** Is the finger within r (world units) of a point? Never less than a fingertip on screen. */
const near = (e, p, r) => { const a = onScreen(p), b = onScreen(p.clone().add(V(r, 0, 0))); return Math.hypot(e.clientX - a.x, e.clientY - a.y) < Math.max(30, Math.abs(b.x - a.x)) }
const dialAngle = e => { const c = onScreen(at(DIAL).setZ(FRONT + .25)); return Math.atan2(e.clientX - c.x, c.y - e.clientY) }
const planeAt = (e, z) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); hitPlane.constant = -z; return ray.ray.intersectPlane(hitPlane, spot) ? spot.clone() : null }
const doorAt = V(0, HOLE.y, FRONT + .2), lintAt = () => V(DX - 1.2, 6.43 + lintK * 1.45, .65)
function rub(e) { const p = planeAt(e, .66), n = p && lintK > .9 && phase === 'lint' ? fluff.rub(p.x - DX + 1.2, p.y - 6.3 - lintK * 1.45, .2) : 0; if (n && clock > rubAt) { rubAt = clock + .09; play('rub') } return n }
let rubAt = 0
canvas.addEventListener('pointerdown', e => {
  if (touchId !== null && e.pointerType !== 'mouse') return
  touchId = e.pointerId; try { canvas.setPointerCapture(e.pointerId) } catch {} wake(); held = null
  const b = suds?.free.find(b => near(e, b.position, b.scale.x * 1.15) && b.userData.t > 0); if (b) { suds.pop(b); play('pop'); return }
  if (!playing()) return
  if (phase === 'set' && near(e, at(DIAL).setZ(FRONT + .25), .66)) { held = { what: 'dial', a: dialAngle(e) }; raw = value; return }
  if (phase === 'set' && near(e, at(V(1.62, 5.55, FRONT + .15)), .34)) { inDry ? startK2 = 1 : startK = 1; return press() }
  if (phase === 'load') { const c = clothes.filter(c => c.at === 'basket').sort((a, b) => a.mesh.position.distanceTo(planeAt(e, a.mesh.position.z)) - b.mesh.position.distanceTo(planeAt(e, b.mesh.position.z)))[0]; if (c && near(e, c.mesh.position, .62)) { held = { what: 'cloth', c, x: e.clientX, y: e.clientY }; c.at = 'held'; play('pick'); return } }
  if (phase === 'hang') { const c = clothes.find(c => c.at === 'drum'); if (c && near(e, doorAt, 1.75)) { play('pick'); send(c, 'line', lineSpot(c)); return } }
  if (phase === 'move') { const c = clothes.find(c => c.at === 'drum' && !c.dx); if (c && near(e, doorAt, 1.75)) { play('pick'); c.dx = DX; send(c, 'drum', V(DX, HOLE.y + .1, HOLE.z + c.z)); return } }
  if (phase === 'fold') { const c = clothes.find(c => c.at === 'drum'); if (c && near(e, at(doorAt), 1.75)) { play('pick'); send(c, 'stack', stackSpot(clothes.filter(c => c.next === 'stack').length)); return } }
  if (phase === 'lint' && lintK > .9 && !fluff.clean) { held = { what: 'rub' }; rub(e); return }
  held = { what: 'tap', x: e.clientX, y: e.clientY }
})
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== touchId || !held) return
  if (held.what === 'dial') { const a = dialAngle(e), by = Math.atan2(Math.sin(a - held.a), Math.cos(a - held.a)); held.a = a; raw = clamp(raw + by / Math.PI * 30, 0, MAX); const v = Math.round(raw); if (Math.abs(raw - value) > .56) dialTo(v) }
  if (held.what === 'rub') for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) rub(p)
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
  if (near(e, khaan.position.clone().add(V(0, 1.1 * spots.dogSize, 0)), .8)) { moves.trick(['Bark', 'Tilt', 'Wiggle', 'Shake', 'Jump'][Math.floor(Math.random() * 5)]); return play('bark') }
  if (phase === 'done' && inDry) { if (near(e, lintAt(), .75)) { play('slide', true); go('lint') } return }
  if ((phase === 'choose' || phase === 'move' || phase === 'open' || phase === 'wash' && inDry) && near(e, at(doorAt, true), 1.6)) {
    if (phase === 'choose') return toDryer()
    if (phase === 'move' && clothes.every(c => c.at === 'drum' && c.dx)) return startDryer()
    if (phase === 'open') { doorWant2 = 1; dropBalls(); play('doorOpen'); return go('fold') }
    if (phase === 'wash') return play('knock')
  }
  if (inDry) return
  if (!near(e, doorAt, 1.6) && !(doorOpen > .5 && near(e, V(-2.7, HOLE.y, FRONT + 1), 1.2))) return
  if (phase === 'load' && clothes.every(c => c.at === 'drum')) { doorWant = 0; play('doorShut'); soapT = 0; return go('soap') }
  if (phase === 'done') { doorWant = 1; play('doorOpen'); return go('choose') }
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
    left = Math.max(0, left - dt); clockMin = ranFrom + stages.reduce((n, s) => n + s.len, 0) - left; const v = Math.ceil(left - 1e-6), s = stageAt(stages, left)
    if (s.i !== stage) { stage = s.i; if (left) play('stage', s.i + inDry); ui() }
    if (v !== value) { play('click', 1, v || 5, true, v % 5 ? .3 : .5); value = v; ui(); if (v > 0 && v <= 3) play('beep') }
    if (!left) { clockMin = Math.round(clockMin) % 720; if (inDry) { play('dried'); fluff.fill(clamp(.55 + stages.reduce((n, s) => n + s.len, 0) / 80, 0, 1), clothes.map(c => c.color)); clothes.forEach(c => dirty(c, 0, 0)) } else { play('finished'); play('latch', .5); clothes.forEach(c => dirty(c, 0, 1)) } go('done') }
  }
  const washing = phase === 'wash' && !inDry, s = washing ? machine(stageAt(stages, left)) : { water: 0, suds: 0, turn: 0, flow: 0, dirt: phase === 'load' || phase === 'soap' || phase === 'set' || phase === 'menu' ? 0 : 1 }
  let want = 0
  if (washing && !paused) { const n = stageAt(stages, left).name, at = clock % 13 / 6.5, dir = n === 'Spin' ? 1 : at < 1 ? 1 : -1; want = dir * s.turn * (n === 'Spin' ? [.6, 1, 1.25] : [.6, 1, 1.6])[speed]; if (calm) want = clamp(want, -6, 6) }
  extra *= Math.exp(-dt * (stage === 3 ? 1.2 : .09)); now.turn += (want - now.turn) * Math.min(1, dt * 2.2); if (Math.abs(now.turn) < .01 && !want) now.turn = 0
  const f = Math.min(1, dt * 5); now.water += (s.water * .62 - now.water) * f; now.suds += ((washing ? s.suds * .8 + extra * (stage === 3 ? .4 : 1) : 0) - now.suds) * Math.min(1, dt * 2.5); now.flow = paused ? 0 : s.flow; now.dirt += ((!washing ? 0 : (stage === 2 && left < stages[3]?.len + stages[2]?.len * .7) ? .06 : stage === 1 ? s.dirt * .8 : stage === 2 ? .7 : 0) - now.dirt) * Math.min(1, dt * 2)
  if (washing) for (const c of clothes) dirty(c, 1 - s.dirt, stage ? 1 : stageAt(stages, left).k)
  const d = phase === 'wash' && inDry ? dryer(stageAt(stages, left)) : { heat: 0, wet: 0, turn: 0 }, going = d.turn && !paused
  air.turn += ((going ? d.turn * [.85, 1, 1.13][speed] : 0) - air.turn) * Math.min(1, dt * 2.2); if (Math.abs(air.turn) < .01 && !going) air.turn = 0; air.heat += (d.heat - air.heat) * Math.min(1, dt * 3); air.wet = going ? d.wet * d.heat : 0; turn2 += air.turn * dt
  if (d.turn) for (const c of clothes) dirty(c, 0, d.wet)
  for (const c of clothes) if (c.at === 'line' && c.wet) dirty(c, 0, Math.max(0, c.wet - dt / 7))                                       // the sun does it more slowly
  const drying = clothes.filter(c => c.at === 'drum' && c.dx)
  if (drying.length || balls.length) { const was = balls.map(b => [b.vx, b.vy]), hit = tumbleCloth(drying.map(c => c.net), dt, { omega: air.turn, turn: turn2, front: .3, balls: balls.map(b => ({ x: b.x * 1.1, y: b.y * 1.1, z: b.z, r: .2 })) }); tumble(balls, dt, { omega: air.turn })
    if (d.turn && !paused && clock > flopAt && hit > 1.2) { flopAt = clock + .2; play('flop', Math.min(.8, .25 + hit / 12), d.wet > .5) }
    balls.forEach((b, i) => { const k = Math.hypot(b.vx - was[i][0], b.vy - was[i][1]); if (k > 2.4 && clock > thudAt) { thudAt = clock + .13; play('thud', Math.min(1, k / 7)) } }) }
  lintK += ((phase === 'lint' && !(fluff.binned && since > 0) ? 1 : 0) - lintK) * Math.min(1, dt * 6)
  if (phase === 'lint') { if (fluff.justClean) { play('ready'); ui() } if (fluff.justBinned) { play('poof'); play('slide', false); since = 0 } if (fluff.binned && since > .7) go('open') }
  turn += now.turn * dt
  const inside = clothes.filter(c => c.at === 'drum' && !c.dx); if (inside.length) { const hit = tumbleCloth(inside.map(c => c.net), dt, { omega: now.turn, water: now.water, turn }); if (hit > 1.2 && clock > flopAt && phase === 'wash' && Math.abs(now.turn) < 8) { flopAt = clock + .16; play('flop', Math.min(1, .3 + hit / 8), now.water > .2) } }
  if (soundOn && sounds) sounds.machine(phase === 'wash' && !paused || Math.max(Math.abs(now.turn), air.turn) > .3 && playing() ? { turn: now.turn || air.turn, flow: now.flow, warm: air.heat } : null)
  if (phase === 'hang' && clothes.every(c => c.at === 'line') || phase === 'fold' && clothes.every(c => c.at === 'stack')) { play('allClean'); wonAt = clock; bits.visible = !calm; for (const b of bitData) Object.assign(b, { x: (inDry ? DX : 0) + (Math.random() - .5) * 11, y: 7 + Math.random() * 6, z: 1 + Math.random() * 3, s: .9 + Math.random() * .8, r: Math.random() * 6 }); go('won') }
  if (phase === 'won' && since > 4.5) { doorWant = doorWant2 = 0; inDry = false; value = 0; menu('All clean!', 'Another load?') }
}
function draw(dt) {
  const f = k => Math.min(1, dt * k)
  // clothes
  for (const c of clothes) {
    const m = c.mesh, w = c.at === 'fly' ? ease(c.k = Math.min(1, c.k + dt / (c.next === 'stack' ? .95 : .62))) : 1
    if (c.at === 'fly') {
      m.position.lerpVectors(c.from, c.to, w); m.position.z += Math.sin(w * Math.PI) * 2.1; m.position.y += Math.sin(w * Math.PI) * .5
      c.fold = c.next === 'stack' ? clamp(w * 2 - 1, 0, 1) : 0; const s = { basket: .8 * spots.k, drum: SCALE, line: .8, stack: 1 }[c.next]; m.scale.setScalar(c.sizeFrom + (s - c.sizeFrom) * w); m.rotation.set(0, c.next === 'line' ? (1 - w) * 3 : 0, c.tiltFrom * (1 - w) + (c.next === 'basket' ? c.tilt : 0) * w); const to = { basket: c.slump, drum: c.slump, line: c.net.flat, stack: c.net.flat }[c.next]; blend(c, c.from0, to, c.next === 'stack' ? Math.min(1, w * 2) : w); bend(c, c.k < 1 && !c.fold, .8)
      if (c.k >= 1) { c.at = c.next; if (c.at === 'drum') { c.dropped = true; place(c.net, c.shape, (Math.random() - .5) * .4, .15, c.z); m.rotation.set(0, 0, 0); play('drop') } if (c.at === 'line') { play('peg', clothes.filter(c => c.at === 'line').length - 1); c.sway = 1 } if (c.at === 'stack') play('fold', clothes.filter(c => c.at === 'stack').length - 1); ui() }
    } else if (c.at === 'basket') { m.position.copy(basketSpot(c)); m.position.y += phase === 'load' && !calm ? Math.max(0, Math.sin(clock * 2 - c.i * .8)) ** 6 * .1 : 0; m.rotation.set(-.15, 0, c.tilt); m.scale.setScalar(.8 * spots.k); if (!c.bent) { blend(c, c.slump, c.slump, 0); bend(c, true, .8) } }
    else if (c.at === 'held') { const to = held?.to || m.position; m.position.lerp(to, f(18)); for (let i = 0; i < c.shape.length; i += 3) for (let j = 0; j < 3; j++) { const x = c.net.flat[i], y = c.net.flat[i + 1], goal = j ? j > 1 ? .09 * Math.sin(x * 6 + clock * 5) * (1 - y) - .25 * x * x : y : x * (.72 + .2 * y); c.shape[i + j] += (goal - c.shape[i + j]) * f(9) } bend(c, true, .8); m.rotation.z += (0 - m.rotation.z) * f(5) }
    else if (c.at === 'drum') {
      const [x, y, z] = middle(c.net), p = c.net.p; m.position.set(c.dx + HOLE.x + x, HOLE.y + y, HOLE.z + z); m.rotation.set(0, 0, 0); m.scale.setScalar(SCALE)
      if (!resting(c.net) || !c.bent) { for (let i = 0; i < p.length; i += 3) { c.shape[i] = (p[i] - x) / SCALE; c.shape[i + 1] = (p[i + 1] - y) / SCALE; c.shape[i + 2] = (p[i + 2] - z) / SCALE } bend(c, true, .8) }
    } else if (c.at === 'stack') { m.position.copy(c.to); m.rotation.set(0, 0, 0); m.scale.setScalar(1); c.fold = 1; bend(c, false)
    } else { m.position.copy(lineSpot(c)); c.sway *= Math.exp(-dt * .8); m.rotation.set(calm ? 0 : Math.sin(clock * 1.3 + c.i) * .05 + Math.sin(clock * 7) * .25 * c.sway, 0, calm ? 0 : Math.sin(clock * .9 + c.i * 1.4) * .03); m.scale.setScalar(.8); bend(c, false) }
    m.morphTargetInfluences[0] = c.fold
    c.pegs.forEach((p, i) => { p.visible = c.at === 'line'; const top = lineSpot(c), x = top.x + (i * 2 - 1) * { Bandana: .4, Sock: .1, Towel: .26, Pants: .2 }[c.kind] * .8 || top.x + (i * 2 - 1) * .2; p.position.set(x, LINE - .22 * (1 - (x / 4) ** 2) - .02, .45) })
  }
  // machine
  const spin = Math.abs(now.turn); shake += ((spin > 7 && !calm ? Math.min(1, (spin - 7) / 13) : 0) - shake) * f(3)
  unit.position.set(Math.sin(clock * 47) * .014 * shake, Math.abs(Math.sin(clock * 53)) * .012 * shake, 0); unit.rotation.z = Math.sin(clock * 41) * .0025 * shake
  drum.rotation.z = turn; drumSpace.visible = true; suds.draw(dt, clock, now)
  doorOpen += (doorWant - doorOpen) * f(5); door.rotation.y = -doorOpen * 2.7
  shownDial += ((inDry ? 0 : value) * 6 - shownDial) * f(38); dialMesh.rotation.z = -shownDial * Math.PI / 180                        // jumps from notch to notch, like a real dial
  startK += (0 - startK) * f(7); startMesh.position.z = FRONT - .05 * startK
  drawerK += ((phase === 'soap' && soapT < 1.9 && soapT ? 1 : 0) - drawerK) * f(9); drawer.position.z = FRONT + drawerK * .62
  // dryer
  drum2.rotation.z = turn2; doorOpen2 += (doorWant2 - doorOpen2) * f(5); door2.rotation.y = -doorOpen2 * 2.7; const v1 = inDry ? 0 : value, v2 = inDry ? value : 0
  shownDial2 += (v2 * 6 - shownDial2) * f(38); dial2.rotation.z = -shownDial2 * Math.PI / 180; startK2 += (0 - startK2) * f(7); start2.position.z = FRONT - .05 * startK2
  lint.position.y = 6.3 + lintK * 1.45; for (const b of balls) { b.mesh.position.set(b.x * 1.1, HOLE.y + b.y * 1.1, HOLE.z + b.z); b.mesh.rotation.set(b.turn * .4, .6, b.turn) }
  lamp2.color.setRGB(1, 1 - .5 * air.heat, 1 - .85 * air.heat); lamp2.intensity = 5 - 1.5 * air.heat; drum2.material.color.setRGB(1, 1 - .42 * air.heat, 1 - .78 * air.heat); fluff.draw(dt, clock, air)
  const dryNow = inDry && phase === 'wash'; ringU2.left.value = dryNow ? left : v2; ringU2.plain.value = dryNow ? 0 : 1; ringU2.glow.value = dryNow && value <= 3 ? .5 + .5 * Math.sin(clock * 6) : 0
  if (inDry && stages.length) ringU2.ends.value.set(stages[2].len, stages[2].len + stages[1].len, 99)
  dryNow ? drawScreen2(value, stages[stage]?.name || '', '#' + new THREE.Color(COLORS[stages[stage]?.name] || 0xffffff).lerp(new THREE.Color(0xffffff), .25).getHexString(), !paused || clock % 1 < .6) : inDry && phase === 'done' ? drawScreen2(0, 'Dry', '#7ff0b8', clock % 1 < .6) : drawScreen2(v2, inDry && phase === 'set' ? 'min' : 'Dryer', '#ffc37a')
  // clock
  { let gapMin = ((clockMin - clockShown) % 720 + 1080) % 720 - 360; clockShown += gapMin * (Math.abs(gapMin) < 1.5 ? 1 : f(5)); minuteHand.rotation.z = -clockShown / 60 * Math.PI * 2; hourHand.rotation.z = -clockShown / 720 * Math.PI * 2 }
  wedgeU.from.value = ((clockShown % 60) + 60) % 60; wedgeU.len.value = dryNow ? left : inDry && phase === 'set' && (!puzzle || help || value === puzzle.total) ? value : 0
  goal.visible = inDry && puzzle?.kind === 'until' && (phase === 'set' || phase === 'wash'); if (goal.visible) { const a = puzzle.end / 60 * Math.PI * 2; goal.position.set(Math.sin(a) * .97, Math.cos(a) * .97, .1) }
  soap.visible = phase === 'soap'; pour.visible = phase === 'soap' && soapT > .55 && soapT < 1.75
  if (soap.visible) { const lean = clamp(soapT / .45, 0, 1) * clamp((2.1 - soapT) / .3, 0, 1), rise = Math.min(1, since * 2.5); soap.position.set(-1.15 - lean * .25, 7.45 + (1 - ease(rise)) * 1.5 - lean * .2 + (soapT || calm ? 0 : Math.sin(clock * 3) * .05), FRONT + .62); soap.rotation.z = lean * 2.05; if (pour.visible) { const y0 = soap.position.y - .06, y1 = 5.72; pour.scale.set(1, y0 - y1, 1); pour.position.set(soap.position.x - .04, (y0 + y1) / 2, FRONT + .56) } }
  const washNow = phase === 'wash' && !inDry; ringU.left.value = washNow ? left : playing() && phase !== 'won' ? v1 : 0; ringU.plain.value = washNow ? 0 : 1; ringU.glow.value = washNow && value <= 3 ? .5 + .5 * Math.sin(clock * 6) : 0
  if (!inDry && stages.length) ringU.ends.value.set(stages[3].len, stages[3].len + stages[2].len, stages[3].len + stages[2].len + stages[1].len)
  washNow ? drawScreen(value, stages[stage]?.name || '', '#' + new THREE.Color(COLORS[stages[stage]?.name] || 0xffffff).lerp(new THREE.Color(0xffffff), .25).getHexString(), !paused || clock % 1 < .6) : !inDry && phase === 'done' ? drawScreen(0, 'Done', '#7ff0b8', clock % 1 < .6) : drawScreen(v1, inDry || ['choose', 'move', 'hang'].includes(phase) ? 'Done' : playing() ? 'min' : 'Hello', '#8ff5e4')
  // what to touch next
  const todo = phase === 'load' && clothes.length && clothes.every(c => c.at === 'drum') || phase === 'done' && !inDry ? [doorAt, 1.45] : phase === 'done' ? [lintAt(), .42] : phase === 'move' && clothes.some(c => c.at === 'drum' && !c.dx) ? [doorAt, 1.3] : phase === 'move' && clothes.every(c => c.at === 'drum') || phase === 'open' ? [at(doorAt, true), 1.45] : phase === 'fold' && clothes.some(c => c.at === 'drum') ? [at(doorAt), 1.3] : phase === 'soap' && !soapT ? [V(-1.5, 5.55, FRONT + .1), .5] : phase === 'set' && value && (!puzzle || value === puzzle.total) ? [at(V(1.62, 5.55, FRONT + .06)), .33] : phase === 'set' && !value && puzzle?.kind !== 'build' ? [at(V(DIAL.x, DIAL.y, FRONT + .1)), .66] : phase === 'hang' && clothes.some(c => c.at === 'drum') ? [doorAt, 1.3] : null
  halo.visible = !!todo; if (todo) { halo.material.color.set(phase === 'done' && inDry ? 0x2fb39f : 0xffffff); halo.position.copy(todo[0]); halo.scale.setScalar(todo[1] * (1 + (calm ? 0 : .05 * Math.sin(clock * 4)))); halo.material.opacity = .55 + (calm ? 0 : .35 * Math.sin(clock * 4)) }
  // Khaan sits with the player and watches the drum
  const home = spots.dog, there = spots.dog2, goingTo = dogThere ? 1 : 0, was = khaan.position.x, len = home.distanceTo(there); dogWalk += clamp(goingTo - dogWalk, -dt * 4.4 / len, dt * 4.4 / len)
  khaan.position.lerpVectors(home, there, dogWalk); khaan.position.z += Math.sin(dogWalk * Math.PI) * .9; khaan.scale.setScalar(spots.dogSize); const running = dogWalk !== goingTo, base = dogThere ? DX : 0, d = khaan.position
  const look = running ? (goingTo ? 1 : -1) * 1.5 : phase === 'wash' ? -.95 : phase === 'load' || phase === 'hang' || phase === 'fold' ? -.65 : -.4; khaan.rotation.y += (look - khaan.rotation.y) * f(running ? 9 : 3)
  const see = phase === 'hang' || phase === 'fold' || phase === 'lint' ? V(base, 7, 0) : V(base, 3, FRONT), to = Math.atan2(see.x - d.x, see.z - d.z) - khaan.rotation.y
  moves.update(dt, { state: phase === 'won' ? 'won' : phase === 'menu' ? 'menu' : 'play', speed: running && dt ? Math.abs(d.x - was) / dt : 0, watch: playing() && !running ? Math.atan2(Math.sin(to), Math.cos(to)) : 0 })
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
  const want = views[(inDry ? { set: 'panel2', wash: 'wash2', done: 'lint', lint: 'lint', open: 'room2', fold: 'room2', won: 'room2' } : { load: 'room', soap: 'soap', set: 'panel', wash: 'wash', done: 'wash', choose: 'both', move: 'both', hang: 'room', won: 'room', menu: 'menu' })[phase]]; if (!want) return
  if (!cam || !dt) cam = { p: want.p.clone(), x: want.x, y: want.y }
  const f = 1 - Math.exp(-dt * 3.2); cam.p.lerp(want.p, f); cam.x += (want.x - cam.x) * f; cam.y += (want.y - cam.y) * f
  camera.position.copy(cam.p); camera.lookAt(cam.p.clone().sub(back)); camera.setViewOffset(innerWidth, innerHeight, cam.x, cam.y, innerWidth, innerHeight); camera.updateMatrixWorld()
  sun.position.x = cam.p.x - 6; sun.target.position.x = cam.p.x                                                     // the shadows follow along
}
function size() {
  const W = innerWidth, H = innerHeight, short = H <= 500, slim = W <= 700 && !short, wide = W / H > 1.05; renderer.setSize(W, H, false); camera.aspect = W / H
  spots = wide ? { basket: V(-4.05, 0, 2.7), dog: V(3.75, 0, 1.9), dog2: V(DX + 3.95, 0, 3.3), dogSize: .85, k: 1 } : { basket: V(-1.35, 0, 3.4), dog: V(1.75, 0, 3), dog2: V(DX + 1.75, 0, 3.4), dogSize: .66, k: .92 }
  if (basket) { basket.position.copy(spots.basket); basket.scale.setScalar(spots.k) }
  const l = inset('Left') + 8, r = W - inset('Right') - 8, t = short ? 8 : (slim ? 168 : 126) + inset('Top'), b = H - inset('Bottom') - (short ? 8 : 14), tools = b - (short ? 0 : 84)
  const mid = short ? [l + W * .275, r - 118] : [l, r], box = (x0, x1, y0, y1, z0, z1 = z0) => [V(x0, y0, z0), V(x1, y0, z0), V(x0, y1, z1), V(x1, y1, z1)]
  views = { room: fit(wide ? box(-5.2, 5, 0, 8, 2.8, .4) : box(-2.75, 2.75, 0, 8, 4.2, .4), [...(short ? [l + W * .275, r] : mid), t, b]), wash: fit(box(-2.1, 2.1, .75, 6.3, FRONT), [...mid, t, tools]), panel: fit(box(-1, 2.05, 4.9, 6.25, FRONT), [...mid, t, tools]), soap: fit(box(-2.1, 1.5, 4.7, 7.7, FRONT), [...mid, t, b]) }
  Object.assign(views, { both: fit(box(-2.1, DX + 2.1, .75, 8.6, FRONT, -1.9), [...mid, t, tools]), panel2: fit(box(DX - 1, DX + 2.05, 4.9, 8.6, FRONT, -1.9), [...mid, t, tools]), wash2: fit(box(DX - 2.1, DX + 2.1, 1.3, 8.6, FRONT, -1.9), [...mid, t, tools]), lint: fit(box(DX - 2, DX + 2, 5.7, 8.3, .6), [...mid, t, b]), room2: fit(box(DX - 2.7, DX + 2.7, 0, 8.7, 2.8, -1.9), [...mid, t, b]) })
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
  pegGeo = get('Peg').geometry; dialMesh = get('Dial'); startMesh = get('Start'); drawer = get('Drawer'); drum = get('Drum'); door = get('Door'); basket = get('Basket'); soap = get('Soap'); lint = get('Lint'); hourHand = get('HourHand'); minuteHand = get('MinuteHand'); hourHand.position.z = .13; minuteHand.position.z = .16; wall.add(get('Clock'), hourHand, minuteHand); get('Bin').position.set(1.4, 6.3, 0); unit2.add(get('Dryer'), lint, get('Bin'))
  drum.castShadow = false; get('Room').castShadow = false; unit.add(get('Machine'), dialMesh, startMesh, drawer, drum, door); scene.add(get('Room'), get('Shelf'), get('Plant'), get('Window'), get('Line'), basket, soap)
  const glass = new THREE.Mesh(new THREE.SphereGeometry(2.2, 48, 12, 0, Math.PI * 2, 0, Math.asin(1.24 / 2.2)), new THREE.MeshPhongMaterial({ color: 0xbfe3f5, transparent: true, opacity: .13, shininess: 120, specular: 0xffffff, depthWrite: false }))
  glass.rotation.x = Math.PI / 2; glass.position.set(1.55, 0, -1.72); glass.renderOrder = 6; door.add(glass)
  const shine = (r, a, len, o) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 8, 30, len), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false })); m.scale.z = .2; m.rotation.z = a; m.position.set(1.55, 0, .2); m.renderOrder = 7; door.add(m) }
  shine(1.02, 1.9, .75, .7); shine(1.02, 1.62, .13, .7); shine(1.02, -1.05, .4, .35)
  dial2 = dialMesh.clone(); start2 = startMesh.clone(); drum2 = drum.clone(); drum2.material = paint.clone(); door2 = door.clone(); const flip = new THREE.Group(); flip.scale.x = -1; flip.add(door2); unit2.add(dial2, start2, drum2, flip)      // the dryer door opens the other way
  fluff = makeFluff(unit2, lint)
  khaan = k.scene; khaan.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); scene.add(khaan); moves = makeMoves(khaan, k.animations, calm)
  suds = makeSuds(drumSpace, scene); size(); document.body.classList.remove('loading'); renderer.setAnimationLoop(frame)
}).catch(e => { console.error(e); $('line').textContent = 'Could not load. Please reload the page.' })

// For tests: read the state, skip ahead, or ask where things are on screen
window.laundry = { get playing() { return playing() }, get phase() { return phase }, get value() { return value }, get left() { return left }, set left(v) { left = v }, get stage() { return stages[stage]?.name }, get puzzle() { return puzzle }, get clothes() { return clothes }, get chips() { return chips }, get now() { return now }, get audio() { return audio?.state }, get move() { return moves?.now }, get dryer() { return { inDry, air, balls, time: clockTime(clockMin), lintK, fluff } }, get bubbles() { return suds.free }, heard, level, camera, info: renderer.info,
  where: { door: () => onScreen(doorAt), door2: () => onScreen(at(doorAt, true)), lint: (x = 0, y = .13) => onScreen(V(DX - 1.2 + x, 6.3 + lintK * 1.45 + y, .66)), dial: () => ({ ...onScreen(at(DIAL).setZ(FRONT + .25)), r: onScreen(at(DIAL).add(V(.4, 0, .25))).x - onScreen(at(DIAL).setZ(FRONT + .25)).x }), start: () => onScreen(at(V(1.62, 5.55, FRONT + .15))), drawer: () => onScreen(V(-1.5, 5.55, FRONT + .1)), dog: () => onScreen(khaan.position.clone().add(V(0, .9 * spots.dogSize, 0))), cloth: i => onScreen(clothes[i].mesh.position) } }
