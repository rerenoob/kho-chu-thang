import * as THREE from 'three'
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js'
import { cups, DISHES, gap, makeRecipe, MAX } from './cook.js'
import { bundle, COLOR, lumpy, makeFlame, makeOmelet, makePool, makeSteam, nest, piece, rawEgg, vegetable } from './food.js'
import { clearTable, makeMoves, makeMuzzle } from './moves.js'
import { makeSounds } from './sound.js'
import { onTap, unlock } from './unlock.js'

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils, rnd = (a, b) => a + Math.random() * (b - a)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
const SINK = -10, PREP = -4.5, STOVE = 1.2, TABLE = 7.4                    // the four places along the counter, as in blender/kitchen.py. The counter top is y = 0
const FIRE = V(STOVE - 1.1, .28, .1), BASIN = V(SINK, -1.2, .12), SIDE = V(STOVE + 1.75, 0, 1.45), BOWL = V(PREP - 1.75, 0, .25), BOARD = V(PREP + 1.05, 0, .2), KNOB = V(STOVE - 1.1, -1.02, 2.1), BACK = V(TABLE, 0, -.78), OFF = V(0, -30, 0)
const LEAN = -.42, CLOCK = V(STOVE + 1.75, 0, -.35), PLATES = [-2.05, 0, 2.05].map(x => V(TABLE + x, 0, 1.14))

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
const canvas = renderer.domElement; document.body.prepend(canvas)
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xfbe3b5)
const camera = new THREE.PerspectiveCamera(26, 1, 1, 120); scene.add(new THREE.HemisphereLight(0xffffff, 0xf3dcc4, 2.5))
const sun = new THREE.DirectionalLight(0xfff3e0, 1.8); sun.position.set(-5, 13, 7); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 }); scene.add(sun, sun.target)
const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), lam = c => new THREE.MeshLambertMaterial({ color: c })
let T = {}, dogs = []                                         // T: every tool by name
const clockGroup = new THREE.Group(); clockGroup.position.copy(CLOCK); clockGroup.rotation.x = LEAN; scene.add(clockGroup); const onClock = (x, y, z) => clockGroup.localToWorld(V(x, y, z))
const steam = makeSteam(scene), flame = makeFlame(), water = makePool(.99), omelet = makeOmelet(); flame.group.position.copy(FIRE).setY(.1); scene.add(flame.group)

const nestGeo = nest(), noodle = { spaghetti: lam(COLOR.spaghetti), noodles: lam(COLOR.noodles) }, potNest = new THREE.Mesh(nestGeo, noodle.spaghetti), dryGeo = bundle(), dry = new THREE.Mesh(dryGeo, lam(0xf6d58a)); potNest.castShadow = dry.castShadow = true
const stream = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 1, 14), new THREE.MeshBasicMaterial({ color: 0xa9def7, transparent: true, opacity: .8 })); stream.visible = false; scene.add(stream)
const inBowl = new THREE.Group(), whites = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshPhongMaterial({ color: 0xfff6d8, transparent: true, opacity: .85, shininess: 90, specular: 0x888888 })); whites.rotation.x = -Math.PI / 2; inBowl.add(whites)
const plates = PLATES.map(() => { const g = new THREE.Group(), food = new THREE.Group(); g.add(food); g.userData = { food }; scene.add(g); return g })
const DABS = 700, dabMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial(), DABS); dabMesh.frustumCulled = false; dabMesh.castShadow = true; scene.add(dabMesh); let dabs = []
const scrapMesh = Array.from({ length: 18 }, (_, i) => { const m = new THREE.Mesh(lumpy(.13, .16, i, 9), lam(0xffffff)); m.castShadow = true; m.visible = false; scene.add(m); return m })
const halo = new THREE.Mesh(new THREE.RingGeometry(.88, 1.06, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthTest: false })); halo.renderOrder = 20; scene.add(halo)
const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.15, .22), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 60), tmp = new THREE.Object3D(); bits.frustumCulled = false; bits.visible = false; scene.add(bits)
const bitData = Array.from({ length: 60 }, (_, i) => (bits.setColorAt(i, new THREE.Color([0xf2b441, 0xff7a59, 0x2fb39f, 0xffffff, 0x8a78e0][i % 5])), {}))
const lines = [0, 1, 2].map(() => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => V(Math.sin(i * 1.3) * .05, 0, i / 8))), 24, .045, 6), m = new THREE.Mesh(g, noodle.spaghetti); m.visible = false; scene.add(m); return m })       // noodles on their way into a mouth

// The timer's screen, with old-style digits
const screen = document.createElement('canvas'); screen.width = 384; screen.height = 200; const screenTex = new THREE.CanvasTexture(screen); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8
const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(.96, .5), new THREE.MeshBasicMaterial({ map: screenTex })); screenMesh.position.set(-.32, 2.16, .262); clockGroup.add(screenMesh)
const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']; let screenShows = ''
function drawScreen(n, color, on = true) {
  const key = [n, color, on].join(); if (key === screenShows) return; screenShows = key; const x = screen.getContext('2d'); x.fillStyle = '#0d1526'; x.fillRect(0, 0, 384, 200)
  const digit = (d, ox) => { const w = 88, h = 144, t = 20, y = 28, bar = (bx, by, len, flat) => { x.beginPath(); const e = t / 2, g = 3; if (flat) { x.moveTo(bx + g, by); x.lineTo(bx + e + g, by - e); x.lineTo(bx + len - e - g, by - e); x.lineTo(bx + len - g, by); x.lineTo(bx + len - e - g, by + e); x.lineTo(bx + e + g, by + e) } else { x.moveTo(bx, by + g); x.lineTo(bx + e, by + e + g); x.lineTo(bx + e, by + len - e - g); x.lineTo(bx, by + len - g); x.lineTo(bx - e, by + len - e - g); x.lineTo(bx - e, by + e + g) } x.fill() }
    for (const [s, a] of Object.entries({ a: [ox, y, w, 1], b: [ox + w, y, h / 2], c: [ox + w, y + h / 2, h / 2], d: [ox, y + h, w, 1], e: [ox, y + h / 2, h / 2], f: [ox, y, h / 2], g: [ox, y + h / 2, w, 1] })) { x.fillStyle = d !== null && SEG[d].includes(s) && on ? color : '#1b2740'; bar(...a) } }
  digit(n > 9 ? Math.floor(n / 10) : null, 78); digit(n % 10, 218); screenTex.needsUpdate = true
}

// ---------- Sound ----------
let audio, sounds, soundOn = true; try { soundOn = localStorage.getItem('kitchen-sound') !== 'off' } catch {}
const showSound = () => $('sound').setAttribute('aria-pressed', soundOn); showSound()
function wake() { try { if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sounds = makeSounds(audio) } if (audio.state !== 'running') audio.resume(); unlock(soundOn) } catch {} }
onTap(() => { if (soundOn && (step || audio)) wake() })
const heard = {}, play = (name, ...a) => { heard[name] = (heard[name] || 0) + 1; if (soundOn && sounds) sounds[name](...a) }
$('sound').onclick = () => { soundOn = !soundOn; showSound(); try { localStorage.setItem('kitchen-sound', soundOn ? 'on' : 'off') } catch {} if (soundOn) { wake(); play('click', 1, 5) } else { sounds?.hush(); unlock(false) } }
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume() })

// ---------- Things that move by themselves ----------
let moving = []
/** Carry something to a place: over an arc, turning and resizing on the way */
function carry(o, to, { dur = .55, arc = .8, wait = 0, size, tip, then } = {}) { moving = moving.filter(m => m.o !== o || m.wait > 0 && wait > 0); o.visible = true; moving.push({ o, to: to.clone(), dur, arc, wait, size, tip, then, t: 0 }) }
/** Slide something out of sight and put it away */
const away = (o, dx = 9, wait = 0) => carry(o, V(o.position.x + dx, o.position.y, o.position.z), { wait, dur: .8, arc: .3, then: () => { o.visible = false } })
const later = (wait, then) => moving.push({ wait, then, dur: 0, t: 0 })
function carryAll(dt) {
  for (const m of [...moving]) {
    if ((m.wait -= dt) > 0 || !moving.includes(m)) continue
    if (m.o) { if (!m.from) { m.from = m.o.position.clone(); m.size0 = m.o.scale.x; m.tip0 = m.o.rotation.z } m.t = Math.min(1, m.t + dt / m.dur); const w = ease(m.t); m.o.position.lerpVectors(m.from, m.to, w); m.o.position.y += Math.sin(w * Math.PI) * m.arc; if (m.size !== undefined) m.o.scale.setScalar(m.size0 + (m.size - m.size0) * w); if (m.tip !== undefined) m.o.rotation.z = m.tip0 + (m.tip - m.tip0) * w; if (m.t < 1) continue }
    moving.splice(moving.indexOf(m), 1); m.then?.()
  }
}

// ---------- The meal ----------
let dish = null, recipe = null, si = -1, step = null, s = {}, clock = 0, over = 0, heat = 0, knobTurn = 0, waterY = 0, waterWant = 0, boil = 0, cooked = 0, whirl = 0, wet = null, value = 0, raw = 0, left = 0, shownDial = 0, paused = false, startK = 0, tapTurn = 0, switchK = 0, camp = null, bumps = 0, snap = null, photos = [], wonAt = 0, sizzle = 0
let mode = 'just'; try { mode = localStorage.getItem('kitchen-mode') === 'math' ? 'math' : 'just' } catch {}
const level = { fill: 0, each: 0, chop: 0, timer: 0 }                   // rises after each solved step; forgotten when the page closes
const D = () => DISHES[dish], pan = () => dish === 'omelet', vessel = () => pan() ? T.Pan : T.Pot, math = k => recipe?.[k]
const hide = (...n) => { for (const o of n) (typeof o === 'string' ? T[o] : o).visible = false }, put = (n, at, size = 1) => { const o = typeof n === 'string' ? T[n] : n; o.visible = true; o.position.copy(at); o.scale.setScalar(size); o.rotation.set(0, 0, 0); return o }
let eggsIn = 0, mixed = 0, spread = 0, noodleLeft = 1, drained = null, floaters = []
let loose = []                                                // things made for this meal, thrown away at the end
const add = (o, at, size = 1) => { scene.add(o); loose.push(o); o.position.copy(at); o.scale.setScalar(size); return o }
function clearAll() {
  for (const o of loose) o.parent?.remove(o); loose = []; moving = []; dabs = []; for (const n of ['Pot', 'Pan', 'Bowl', 'Board', 'Knife', 'Whisk', 'Carton', 'Colander', 'SaucePot', 'Ladle', 'Scoop', 'Grater', 'Ketchup', 'Dish', 'Shell', 'Egg', 'Plate', 'SoupBowl']) hide(n)
  hide(potNest, dry, stream, omelet.group, inBowl, water.group, ...scrapMesh, ...lines); for (const p of plates) { p.visible = false; p.userData.food.clear(); p.userData.food.scale.setScalar(1); p.userData.food.visible = true; p.userData = { food: p.userData.food, h: 0, eaten: 0 } } omelet.clear(); for (const o of [...inBowl.children]) if (o !== whites) inBowl.remove(o)
  heat = waterY = waterWant = boil = cooked = whirl = value = raw = left = sizzle = 0; eggsIn = mixed = spread = 0; noodleLeft = 1; floaters = []; paused = false; wet = null; s = {}; dabMesh.count = 0; bits.visible = false; sounds?.hush(); for (const d of dogs) { d.eat = 0; d.full = false }
}
function begin(name) {
  clearAll(); dish = name; photos = []; recipe = mode === 'math' ? { ...makeRecipe(name, level), heat: 3 + Math.floor(Math.random() * 7) } : null; document.body.classList.add('play'); wake(); play('start')
  si = -1; next()
}
function next() { si++; if (si >= D().steps.length) return won(); step = D().steps[si]; s = { n: 0 }; over = 0; hold = null; S[step].enter?.(); ui() }
/** This step is done. Keeps a picture if this one belongs in the story */
function finish(wait = .9) { if (over) return; over = wait; if (D().photo[step]) snap = { at: Math.max(.05, wait - .35), text: D().photo[step] }; ui() }
function menu(title, line) { step = null; dish = null; camp = null; document.body.classList.remove('play'); $('title').textContent = title; $('line').textContent = line; sounds?.hush() }
function won() {
  step = 'won'; wonAt = clock; play('won'); bits.visible = !calm; for (const b of bitData) Object.assign(b, { x: TABLE + rnd(-5, 5), y: rnd(5, 10), z: rnd(-2, 3), s: rnd(.9, 1.7), r: rnd(0, 6) }); ui()
}
function story() { $('story').replaceChildren(...photos.map((p, i) => { const f = document.createElement('figure'), c = document.createElement('figcaption'), b = document.createElement('b'); b.textContent = ['First', 'Then', 'Next', 'Last'][i]; c.append(b, p.text); f.append(p.canvas, c); return f })); $('story').hidden = !photos.length }
$('stop').onclick = () => { play('off'); clearAll(); photos = []; story(); menu("Khaan's Kitchen", 'What shall we cook?') }
for (const b of document.querySelectorAll('#pick button')) b.onclick = () => begin(b.dataset.dish)
const showMode = () => { for (const b of document.querySelectorAll('#mode button')) b.setAttribute('aria-pressed', b.dataset.mode === mode) }; showMode()
for (const b of document.querySelectorAll('#mode button')) b.onclick = () => { mode = b.dataset.mode; showMode(); try { localStorage.setItem('kitchen-mode', mode) } catch {} wake(); play('click', 1, 5) }

/** Steps where he decides when the number is right */
function check(k, word) { const q = math(k); if (!q || s.n === q.count) { if (q) level[k === 'crack' || k === 'deal' ? 'each' : k]++; play('ready'); return finish(.7) } play('notYet'); s.help = true; ui(); say(word || gap(s.n, q.count)) }
const cupWord = () => math('fill').count > math('fill').den ? 'cups' : 'cup'
const scoop = () => { const q = math('fill'); return cups(1, q.den) }

const S = {
  // ----- Water -----
  fill: { view: 'sink', at: SINK,
    enter() { put('Pot', BASIN); water.group.visible = true; water.top.material.color.set(0x86cdf0); water.top.material.opacity = .62; if (recipe) put('Scoop', V(SINK + 2.75, 0, .75)) },
    say: () => recipe ? `Put in ${cups(math('fill').count, math('fill').den)} ${cupWord()} of water` : s.run ? 'Glug, glug, glug' : 'Turn on the tap',
    sum: () => { const q = math('fill'); return `<span class="q">${cups(q.count, q.den)}</span> ${cupWord()} = <span class="q">${s.n === q.count ? s.n : '?'}</span> × <span>${scoop()}</span>${s.n ? `<small class="now">now ${cups(s.n, q.den)}</small>` : ''}` },
    tools: () => recipe ? [['less', '−1', !s.n], ['done', 'Done', !s.n]] : [],
    todo: () => recipe ? s.n < math('fill').count && !s.busy ? [V(SINK + 2.75, .4, .75), .6] : null : s.run ? null : [V(SINK + .8, .4, -1.35), .5],
    tap(e) { if (!recipe) { if (!s.run && (near(e, V(SINK + .6, .4, -1.35), 1) || near(e, V(SINK, 0, .12), 1.6) || near(e, V(SINK, 2, -.5), 1))) { s.run = .001; ui() } return }
      if (s.busy || s.n >= 12 || !(near(e, T.Scoop.position, .9) || near(e, V(SINK, 0, .12), 1.6))) return
      s.busy = true; carry(T.Scoop, V(SINK + 1.0, 1.75, .12), { dur: .34, arc: .3, then: () => { carry(T.Scoop, V(SINK + .75, 1.75, .12), { dur: .22, arc: 0, tip: 1.9, then: () => { play('glug'); play('drop'); s.pour = .4; s.n++; waterWant = .12 + .95 * Math.min(1.12, s.n / math('fill').count); ui(); carry(T.Scoop, V(SINK + 2.75, 0, .75), { wait: .3, dur: .4, tip: 0, arc: .3, then: () => { s.busy = false } }) } }) } }) },
    do(k) { if (k === 'less') { s.n--; play('take'); waterWant = s.n ? .12 + .95 * Math.min(1.12, s.n / math('fill').count) : 0; ui() } else { const q = math('fill'), d = Math.abs(q.count - s.n); check('fill', s.n < q.count ? `That is ${cups(s.n, q.den)}. ${d} more scoop${d > 1 ? 's' : ''}` : `That is ${cups(s.n, q.den)}. ${d} scoop${d > 1 ? 's' : ''} too many`) } },
    tick(dt) { if (s.run) { s.run += dt; if (s.run < 3.4) { waterWant = .12 + .95 * clamp((s.run - .3) / 3, 0, 1); s.jet = 1 } else if (s.jet) { s.jet = 0; play('ready'); finish(.9) } } if (s.pour > 0) s.pour -= dt } },
  // ----- Fire -----
  heat: { view: 'stove', at: STOVE - 1.55,
    enter() { if (T.Scoop.visible) away(T.Scoop, -9); const o = vessel(); if (!o.visible) put(o, FIRE.clone().add(V(-4, 0, 0))); carry(o, FIRE, { dur: 1, arc: 1.6, then: () => play('put') }) },
    say: () => over ? 'Whoosh! Nice and hot' : recipe ? `Turn the stove to ${recipe.heat}` : 'Turn on the stove', todo: () => over || hold ? null : [KNOB.clone().setZ(2.35), .5],
    down(e) { if (over || !near(e, KNOB, .75)) return false; hold = { what: 'knob', a: angleAt(e, KNOB), v: heat, x: e.clientX, y: e.clientY, moved: 0 }; return true },
    move(e) { const a = angleAt(e, KNOB), by = Math.atan2(Math.sin(a - hold.a), Math.cos(a - hold.a)); hold.a = a; hold.moved += Math.abs(by); hold.v = clamp(hold.v + by / Math.PI * 6, 0, 9); const v = Math.round(hold.v); if (Math.abs(hold.v - heat) > .56) knobTo(v) },
    up() { if (hold.moved < .12) knobTo((heat + 1) % 10); if (heat && (!recipe || heat === recipe.heat)) { finish(1.3) } else ui() } },
  // ----- Into the pot or pan -----
  add: { view: 'stove', at: STOVE - 1.55,
    enter() { s.want = dish === 'spaghetti' ? 1 : 2; if (dish === 'spaghetti') { put(dry, SIDE.clone().add(V(1.05, .3, 0))); dry.rotation.z = Math.PI / 2 }
      if (dish === 'noodles') { const n = add(new THREE.Mesh(nestGeo, noodle.noodles), SIDE.clone().add(V(-.45, 0, 0)), .62); n.castShadow = true; s.nest = n; T.Dish.visible = true; bring(T.Dish, SIDE.clone().add(V(.85, 0, 0))) }
      if (pan()) { bring(T.Bowl, SIDE.clone().add(V(-.35, 0, -.1)), .72); bring(T.Dish, SIDE.clone().add(V(1.05, 0, .15)), .85); inBowl.scale.setScalar(1) } },
    say: () => over ? (pan() ? 'Sssss!' : 'Splash!') : dish === 'spaghetti' ? 'Put the spaghetti in' : pan() ? (s.n ? 'Now the peppers' : 'Pour in the eggs') : s.n ? 'Now the carrot' : 'Put the noodles in',
    todo: () => over || s.busy ? null : dish === 'spaghetti' ? [SIDE.clone().add(V(0, .3, 0)), .75] : [(s.n ? T.Dish : pan() ? T.Bowl : s.nest).position.clone().add(V(0, .3, 0)), .7],
    tap(e) { if (over || s.busy || !(near(e, SIDE, 1.7) || near(e, FIRE, 1.4))) return; s.busy = true; const last = () => { s.busy = false; s.n++; ui(); if (s.n >= s.want) finish(1.1) }
      if (dish === 'spaghetti') carry(dry, FIRE.clone().add(V(-.1, .2, 0)), { dur: .8, arc: 2, tip: -.13, then() { play('drop'); wet = 'dry'; last() } })
      else if (dish === 'noodles' && !s.n) carry(s.nest, FIRE.clone().add(V(0, .75, 0)), { arc: 1.4, size: .75, then() { play('drop'); s.nest.visible = false; wet = 'nest'; last() } })
      else if (pan() && !s.n) carry(T.Bowl, FIRE.clone().add(V(1.15, 1.35, 0)), { arc: .8, tip: 1.5, then() { play('slop'); play('hiss'); inBowl.visible = false; omelet.group.visible = true; s.spread = .001; later(.75, () => { carry(T.Bowl, SIDE.clone().add(V(9, 0, 0)), { dur: .7, tip: 0, then: () => { T.Bowl.visible = false } }); last() }) } })
      else { const p = pan(); carry(T.Dish, FIRE.clone().add(V(.95, p ? 1.2 : 1.9, 0)), { arc: .7, tip: 1.3, then() { const all = bitsOf(); for (const [i, b] of all.entries()) { const a = i * 2.4, r = Math.sqrt((i + .5) / all.length) * (p ? .8 : .7); T.Dish.updateWorldMatrix(true, true); const at = b.getWorldPosition(V(0, 0, 0)); scene.attach(b); b.position.copy(at); carry(b, FIRE.clone().add(V(Math.cos(a) * r, p ? .2 : .95, Math.sin(a) * r)), { wait: i * .05, dur: .28, arc: .2, then() { play('plop', i); b.visible = false; if (p) { omelet.add(Math.cos(a) * r / 1.02, Math.sin(a) * r / 1.02); for (const [t, q] of [[1.3, .8], [2.6, .55], [4.1, .9]]) omelet.add(Math.cos(a + t) * r * q, Math.sin(a + t) * r * q) } else floaters.push({ a, r }) } }) } later(.9, () => { carry(T.Dish, SIDE.clone().add(V(9, 0, 0)), { dur: .7, tip: 0, then: () => { T.Dish.visible = false } }); last() }) } }) } },
    tick(dt) { if (s.spread) { s.spread = Math.min(1, s.spread + dt / .8); spread = s.spread } } },
  // ----- The kitchen timer -----
  timer: { view: 'stove', at: STOVE - 1.55,
    enter() { value = raw = 0; s.mode = 'set'; if (pan()) spread = 1 },
    say: () => over ? 'Ding! It is ready' : s.mode === 'cook' ? paused ? 'Paused' : pan() ? 'Cooking. Shake the pan!' : 'Cooking. Stir the pot!' : !recipe ? value ? 'Press the green button' : 'Turn the timer' : value === math('timer').count ? 'Press the green button' : `Needs ${math('timer').all} minutes. ${math('timer').done} are done`,
    sum: () => { const q = math('timer'); return s.mode === 'cook' ? `<span class="q">${value}</span>` : `<span>${q.all}</span> − <span class="o">${q.done}</span> = <span class="q">${value === q.count ? value : '?'}</span>` },
    count: () => s.mode === 'cook',
    help: () => { const q = math('timer'); return Array.from({ length: Math.ceil(q.all / 10) }, (_, t) => `<div>${Array.from({ length: Math.min(10, q.all - t * 10) }, (_, i) => `<i${t * 10 + i >= q.count ? ' class="x"' : ''}></i>`).join('')}</div>`).join('') },
    tools: () => s.mode === 'cook' && !over ? [['pause', paused ? 'Go on' : 'Pause']] : [],
    todo: () => s.mode !== 'set' ? null : value && (!recipe || value === math('timer').count) ? [onClock(.62, 2.16, .4), .34] : !value && !hold ? [onClock(0, .98, .5), .66] : null,
    down(e) { const c = onClock(0, .98, .45); if (s.mode === 'set') { if (near(e, onClock(.62, 2.16, .35), .36)) { startK = 1; this.press(); return true } if (near(e, c, .72)) { hold = { what: 'dial', a: angleAt(e, c) }; raw = value; return true } } else if (near(e, FIRE.clone().setY(1), 1.7)) { hold = { what: 'stir' }; this.move(e); return true } return false },
    move(e) { if (hold.what === 'dial') { const a = angleAt(e, onClock(0, .98, .45)), by = Math.atan2(Math.sin(a - hold.a), Math.cos(a - hold.a)); hold.a = a; raw = clamp(raw + by / Math.PI * 30, 0, MAX); const v = Math.round(raw); if (Math.abs(raw - value) > .56) dialTo(v) } else if (hold.what === 'stir') stir(e) },
    up() { ui() },
    press() { if (!value) { play('notYet'); return say('Turn the timer first') } const q = math('timer'); if (q && value !== q.count) { play('notYet'); s.help = true; ui(); return say(gap(value, q.count)) } if (q) level.timer++; s.mode = 'cook'; s.total = left = value; play('start'); ui() },
    do() { paused = !paused; play('put'); ui() },
    tick(dt) { if (s.mode !== 'cook' || paused || over) return; left = Math.max(0, left - dt); const v = Math.ceil(left - 1e-6); cooked = 1 - left / s.total; if (v !== value) { play('click', 1, v || 5, true, v % 5 ? .3 : .5); value = v; ui(); if (v > 0 && v <= 3) play('beep') } if (!left) { cooked = 1; play('ring'); finish(1.7) } } },
  // ----- Spaghetti: pour off the water -----
  drain: { view: 'sink', at: SINK,
    enter() { heat = 0; hide('Scoop'); put('Colander', BASIN.clone().add(V(0, .3, 0))); carry(T.Pot, V(SINK + 2.75, 0, .2), { dur: 1, arc: 1.2, then: () => play('put') }) },
    say: () => s.on ? 'Whoosh!' : 'Pour off the hot water', todo: () => s.on || moving.some(m => m.o === T.Pot) ? null : [V(SINK + 2.75, 1, .4), 1],
    tap(e) { if (s.on || moving.some(m => m.o === T.Pot) || !(near(e, V(SINK + 2.75, .8, .3), 1.5) || near(e, V(SINK, 0, .1), 1.7))) return; s.on = .001; ui()
      carry(T.Pot, V(SINK + 1.35, 1.15, .12), { dur: .5, arc: .5, tip: 1.35, then() { play('hiss'); play('drop'); s.fall = true; waterWant = 0; const n = add(new THREE.Mesh(nestGeo, noodle.spaghetti), V(SINK + .35, .9, .12), .3); n.castShadow = true; s.nest = drained = n; wet = null; carry(n, BASIN.clone().add(V(0, .5, 0)), { dur: .7, arc: .1, size: .84, then: () => play('slop') }); later(1.7, () => { s.fall = false; carry(T.Pot, V(SINK + 9, 0, .2), { dur: .8, tip: 0, then: () => { T.Pot.visible = false } }); finish(.8) }) } }) },
    tick() { if (s.fall && clock > bumps) { bumps = clock + .07; steam.puff(SINK, -.1, .1, 1.5) } } },
  // ----- Onto the plates -----
  serve: { view: 'table', at: TABLE,
    enter() { heat = 0; if (dish !== 'spaghetti') hide('Colander'); hide('Carton', 'Board', 'Knife', 'Whisk'); plates.forEach((p, i) => { p.visible = true; if (!p.userData.model) { p.userData.model = (dish === 'noodles' ? T.SoupBowl : T.Plate).clone(); p.userData.model.visible = true; p.userData.model.position.set(0, 0, 0); p.add(p.userData.model); loose.push(p.userData.model) } p.position.copy(PLATES[i]).add(V(9, 0, 0)); carry(p, PLATES[i], { wait: .15 * i, dur: .6, arc: .3, then: () => play('put', i) }) })
      const from = dish === 'spaghetti' ? T.Colander : vessel(); from.visible = true; from.position.x += TABLE - 6 - from.position.x; from.rotation.set(0, 0, 0); if (dish === 'spaghetti') { s.nest = drained; s.nest.position.set(TABLE - 6, .3, -1) } carry(from, BACK, { dur: .9, arc: .4 }); s.from = from; if (dish === 'spaghetti') carry(s.nest, BACK.clone().add(V(0, .3, 0)), { dur: .9, arc: .4 }) },
    say: () => `Give ${dish === 'omelet' ? 'an omelet' : dish === 'noodles' ? 'noodles' : 'spaghetti'} to everyone`, todo: () => over ? null : [BACK.clone().add(V(0, pan() ? .3 : .9, .2)), 1],
    tap(e) { if (over || s.n > 2) return; let i = plates.findIndex((p, k) => !p.userData.got && near(e, PLATES[k], 1)); if (i < 0) { if (!near(e, BACK.clone().add(V(0, .4, 0)), 1.8)) return; i = plates.findIndex(p => !p.userData.got) } const p = plates[i]; p.userData.got = true; const n = ++s.n; play(pan() ? 'flip' : 'slop')
      const it = pan() ? omelet.copy() : new THREE.Mesh(nestGeo, noodle[dish]); if (!pan()) it.castShadow = true; scene.add(it); it.position.copy(BACK).add(V(0, .4, 0)); it.scale.setScalar(.4)
      const rest = 1 - n / 3; if (pan()) spread = rest; else if (dish === 'spaghetti') { s.nest.scale.setScalar(.84 * Math.max(.01, Math.sqrt(rest))); s.nest.visible = rest > 0 } else noodleLeft = rest
      carry(it, PLATES[i].clone().add(pan() ? V(.42, .13, 0) : V(0, dish === 'noodles' ? .16 : .11, 0)), { arc: 1.1, size: pan() ? .78 : .62, then() { p.attach(it); p.userData.food.attach(it); play('put', n); if (n === 3) { if (pan()) away(T.Pan); if (dish === 'spaghetti') away(T.Colander); finish(.8) } } }) } },
  // ----- Sauce, or soup -----
  pour: { view: 'table', at: TABLE,
    enter() { if (dish === 'spaghetti') { put('SaucePot', BACK.clone().add(V(-7, 0, 0)), 1.25); const m = add(new THREE.Mesh(new THREE.CircleGeometry(.66, 40), lam(COLOR.sauce)), V(0, .5, 0)); m.rotation.x = -Math.PI / 2; T.SaucePot.add(m); carry(T.SaucePot, BACK, { dur: .7 }) } put('Ladle', BACK.clone().add(V(.35, .55, .1))); s.busy = false },
    say: () => dish === 'spaghetti' ? 'Pour on the tomato sauce' : 'Pour in the hot soup', todo: () => { const i = plates.findIndex(p => !p.userData.sauced); return i < 0 || s.busy ? null : [PLATES[i].clone().setY(.35), .8] },
    tap(e) { if (s.busy || over) return; let i = plates.findIndex((p, k) => !p.userData.sauced && near(e, PLATES[k], 1)); if (i < 0) { if (!near(e, BACK.clone().setY(.4), 1.8)) return; i = plates.findIndex(p => !p.userData.sauced) } const p = plates[i]; p.userData.sauced = true; s.busy = true; ui()
      carry(T.Ladle, PLATES[i].clone().add(V(.15, 1.05, 0)), { dur: .45, arc: .6, then() { carry(T.Ladle, PLATES[i].clone().add(V(.25, 1, 0)), { dur: .2, arc: 0, tip: 1.2 }); play('slop'); play('glug'); let m
        if (dish === 'spaghetti') { m = new THREE.Mesh(lumpy(.44, .07, i + 1, 26), lam(COLOR.sauce)); m.position.y = .42; m.scale.set(.1, .1, .1); m.castShadow = true; m.userData.grow = V(1.1, .4, 1.1) } else { m = new THREE.Mesh(new THREE.CircleGeometry(.8, 48), new THREE.MeshPhongMaterial({ color: COLOR.soup, transparent: true, opacity: .72, shininess: 110, specular: 0xffffff })); m.rotation.x = -Math.PI / 2; m.position.y = .2; m.scale.setScalar(.45); m.userData.rise = .47 }
        p.userData.food.add(m); p.userData.sauce = m; s.n++; later(.55, () => carry(T.Ladle, BACK.clone().add(V(.35, .55, .1)), { dur: .4, tip: 0, arc: .5, then() { s.busy = false; ui(); if (s.n === 3) { for (const o of dish === 'spaghetti' ? [T.SaucePot, T.Ladle] : [T.Pot, T.Ladle]) away(o); finish(.7) } } })) } }) } },
  // ----- The same number for everyone -----
  deal: { view: 'table', at: TABLE,
    enter() { put('Board', BACK.clone().add(V(-9, 0, -.1)), .82); s.tray = Array.from({ length: 15 }, (_, i) => { const m = piece(dish); m.position.set(((i % 5) - 2) * .62, dish === 'noodles' ? .32 : .32, (Math.floor(i / 5) - 1) * .58); T.Board.add(m); loose.push(m); return m }); carry(T.Board, BACK.clone().add(V(0, 0, -.1)), { dur: .8, arc: .4 }); s.on = [] },
    say: () => recipe ? `${math('deal').each} ${D().thing[+(math('deal').each > 1)]} for each dog` : `Give out the ${D().thing[1]}`, sum: () => { const q = math('deal'); return `<span>${q.dogs}</span> × <span class="o">${q.each}</span> = <span class="q">${s.n === q.count ? q.count : '?'}</span><small class="now">now ${s.n}</small>` },
    tools: () => recipe || s.n ? [['less', '−1', !s.n], ['done', 'Done', !s.n]] : [], todo: () => s.n ? null : [BACK.clone().add(V(0, .3, .1)), 1],
    tap(e) { if (over || s.n >= 15 || !(near(e, BACK, 1.9) || PLATES.some(p => near(e, p, 1)))) return; const m = s.tray[14 - s.n], i = s.n % 3, k = Math.floor(s.n / 3), p = plates[i], a = k * 2.1 + .6 + i, r = k === 4 ? 0 : .33; play('whoosh'); s.n++; s.on.push([m, i]); const no = s.n; ui(); scene.attach(m); m.rotation.set(0, a, 0); carry(m, PLATES[i].clone().add(V(Math.cos(a) * r, dish === 'noodles' ? .53 : k === 4 ? .85 : .62, Math.sin(a) * r)), { arc: 1, then() { p.userData.food.attach(m); play('plop', no); play('count', no - 1) } }) },
    do(k) { if (k === 'done') { if (moving.some(m => s.tray.includes(m.o))) return; check('deal'); if (over) away(T.Board) } else { if (moving.some(m => s.tray.includes(m.o))) return; const [m] = s.on.pop(); s.n--; play('take'); scene.attach(m); const j = 14 - s.n; carry(m, BACK.clone().add(V(((j % 5) - 2) * .62 * .82, .27, -.1 + (Math.floor(j / 5) - 1) * .58 * .82)), { then() { T.Board.attach(m) } }); ui() } } },
  // ----- Cheese, ketchup or green onion: rub a finger over the plates -----
  sprinkle: { view: 'table', at: TABLE, tool: () => ({ cheese: 'Grater', ketchup: 'Ketchup', onion: 'Dish' })[D().topping], home: () => BACK.clone().add(V(0, 0, .1)),
    enter() { hide('Dish'); if (D().topping === 'onion') { for (const b of bitsOf()) b.visible = false; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(.06, .025, 6, 12), lam(COLOR.onion)); m.position.set(Math.cos(i * 2.4) * .4 * Math.sqrt(i / 26), .2 + (i % 3) * .04, Math.sin(i * 2.4) * .4 * Math.sqrt(i / 26)); m.rotation.set(1.3, i, 0); T.Dish.add(m); loose.push(m) } } s.m = put(this.tool(), BACK.clone().add(V(-8, 0, 0)), 1.15); carry(s.m, this.home(), { dur: .7 }) },
    say: () => ({ cheese: 'Grate the cheese. Rub the plates', ketchup: 'Draw with the ketchup', onion: 'Sprinkle the green onion' })[D().topping], tools: () => s.n > 11 ? [['done', 'Done']] : [], todo: () => hold || s.n ? null : [PLATES[1].clone().setY(.45), .75],
    down(e) { if (over) return false; hold = { what: 'sprinkle' }; this.move(e, true); return true },
    move(e, first) { const at = planeAt(e, .55); if (!at) return; at.x = clamp(at.x, TABLE - 3.2, TABLE + 3.2); at.z = clamp(at.z, -.9, 2.1); hold.at = at; const far = hold.last ? hold.last.distanceTo(at) : 0; if (far < .06 && !first) return; const from = hold.last || at, parts = clamp(Math.ceil(far / .075), 1, 14); hold.last = at; for (let q = 1; q <= parts; q++) this.dab(from.clone().lerp(at, q / parts)); if (s.n > 11 && !$('tools').children.length) ui() },
    dab(at) { const t = D().topping, i = PLATES.findIndex(p => Math.hypot(p.x - at.x, p.z - at.z) < .84); if (clock > bumps) { bumps = clock + (t === 'ketchup' ? .1 : .055); play({ cheese: 'grate', ketchup: 'squirt', onion: 'shake' }[t]) } if (i < 0) return
      for (let k = 0; k < (t === 'ketchup' ? 1 : t === 'cheese' ? 2 : 1) && dabs.length < DABS; k++) { const j = t === 'ketchup' ? 0 : .13, x = at.x - PLATES[i].x + rnd(-j, j), z = at.z - PLATES[i].z + rnd(-j, j), r = Math.hypot(x, z); if (r > .86) continue; const y = dish === 'noodles' ? r > .74 ? .6 : .5 : dish === 'omelet' ? x > -.42 && x < .46 && Math.abs(z) < .78 ? x > -.12 ? .47 : .3 : .17 : r < .62 ? .18 + .4 * Math.sqrt(1 - (r / .63) ** 2) : .17; dabs.push({ i, x, y, z, fall: t === 'ketchup' ? .15 : 1, a: rnd(0, 6), t }); s.n++ } },
    up() { ui() }, do() { play('ready'); hold = null; away(s.m); finish(.9) },
    tick(dt) { if (!moving.some(m => m.o === s.m) && !over) { const w = hold?.at ? hold.at.clone().add(D().topping === 'cheese' ? V(0, .35, -.12) : V(0, .95, -.1)) : this.home(); s.m.position.lerp(w, Math.min(1, dt * 16)); const tip = hold?.at ? D().topping === 'ketchup' ? Math.PI : D().topping === 'onion' ? .9 + .2 * Math.sin(clock * 30) : .25 * Math.sin(clock * 26) : 0; s.m.rotation.z += (tip - s.m.rotation.z) * Math.min(1, dt * 16) } } },
  // ----- Dinner -----
  eat: { view: 'table', at: TABLE,
    enter() { plates.forEach((p, i) => carry(p, V(PLATES[i].x, 0, -1.05), { wait: i * .1, dur: .6, arc: .15 })); for (const n of ['Board', 'Ladle', 'SaucePot']) hide(n) },
    say: () => s.n > 2 ? 'Yum! All gone' : 'Dinner is ready! Tap a plate', todo: () => { const i = plates.findIndex(p => !p.userData.eaten); return i < 0 || moving.length ? null : [V(PLATES[i].x, .4, -1.05), .85] },
    tap(e) { let i = plates.findIndex((p, k) => !p.userData.eaten && (near(e, p.position, 1) || near(e, V(PLATES[k].x, .6, -2.9), 1))); if (i < 0 || moving.length) return; plates[i].userData.eaten = .001; dogs[i].eat = .001; s.n++; play('bark', dogs[i].voice); ui() },
    tick(dt) { plates.forEach((p, i) => { const u = p.userData; if (!u.eaten || u.eaten >= 1) return; const was = u.eaten; u.eaten = Math.min(1, u.eaten + dt / 3.1); for (const at of pan() ? [.12, .24, .36, .48, .6, .72, .84] : [.1, .34, .58, .8]) if (was < at && u.eaten >= at) play(pan() ? 'munch' : 'slurp'); u.food.scale.setScalar(Math.max(.001, 1 - u.eaten)); if (u.eaten >= 1) { u.food.visible = false; dogs[i].eat = 0; dogs[i].full = true; play('yum'); if (plates.every(q => q.userData.eaten >= 1)) finish(1.5) } }) } },
  // ----- The food grinder in the sink -----
  grind: { view: 'sink', at: SINK,
    enter() { hide('Pot', 'Colander', 'Scoop'); water.group.visible = false; const c = { spaghetti: [0xf0c75e, 0xd63f26, 0x8a4a2c], omelet: [0xf3d2ae, 0xe23c33, 0xffd866], noodles: [0xff8b2b, 0xf8ebc0, 0x58b05a] }[dish]; scrapMesh.forEach((m, i) => { m.visible = true; m.material.color.set(c[i % 3]); m.userData = { a: i * 2.4, r: .25 + .75 * Math.sqrt(i / 18), gone: 0 }; m.scale.set(rnd(.7, 1.3), rnd(.5, .9), rnd(.7, 1.3)) }) },
    say: () => s.t > 5 ? 'All clean!' : s.t ? 'Grrrrrrind!' : 'Press the red button', todo: () => s.t ? null : [V(SINK - 2.5, .35, .6), .55],
    tap(e) { if (s.t || !(near(e, V(SINK - 2.5, .3, .6), .9))) return; s.t = .001; switchK = 1; play('knob', 5); play('grind', true); ui() },
    tick(dt) { if (!s.t || over) return; const was = s.t; s.t += dt; scrapMesh.forEach((m, i) => { const at = .8 + i * .2; if (was < at && s.t >= at) play('chunk') }); if (s.t > 5) { play('grind', false); play('ready'); ui(); finish(1.1) } } },
  // ----- Eggs -----
  crack: { view: 'prep', at: PREP,
    enter() { put('Bowl', BOWL); put('Carton', BOARD, 1.2); put(inBowl, BOWL); whites.material.color.set(0xfff6d8); s.eggs = Array.from({ length: 12 }, (_, i) => { const m = add(T.Egg.clone(), BOARD.clone().add(V((-.7 + (i % 4) * .47) * 1.2, .5, (.44 - Math.floor(i / 4) * .44) * 1.2)), 1); m.visible = true; return m }) },
    say: () => recipe ? `${math('crack').each} ${D().thing[+(math('crack').each > 1)]} for each dog` : 'Crack some eggs', sum: () => { const q = math('crack'); return `<span>${q.dogs}</span> × <span class="o">${q.each}</span> = <span class="q">${s.n === q.count ? q.count : '?'}</span><small class="now">now ${s.n}</small>` },
    tools: () => recipe || s.n ? [['less', '−1', !s.n], ['done', 'Done', !s.n]] : [], todo: () => s.n ? null : [BOARD.clone().setY(.5), 1.1],
    tap(e) { if (over || s.n >= 12 || !(near(e, BOARD, 1.6) || near(e, BOWL, 1.3))) return; const m = s.eggs[s.n++], no = s.n; ui(); carry(m, BOWL.clone().add(V(.75, 1.05, .1)), { dur: .38, arc: .7, then() { m.visible = false; play('crack'); const y = rawEgg(), a = no * 2.4, r = .52 * Math.sqrt((no - .5) / 12) + (no > 1 ? .08 : 0); y.position.set(.7, .9, .1); y.scale.set(.6, 1, .6); inBowl.add(y); s.y = [...(s.y || []), y]; carry(y, V(Math.cos(a) * r, .16 + .02 * no, Math.sin(a) * r), { dur: .3, arc: .1, size: 1, then() { play('plop', no); play('count', no - 1) } })
        for (const k of [-1, 1]) { const h = add(T.Shell.clone(), BOWL.clone().add(V(.75 + k * .12, 1.05, .1))); h.visible = true; h.rotation.z = k * 1.2; carry(h, BOWL.clone().add(V(-2.6, .2, .4 + k * .5)), { wait: .12, dur: .6, arc: .9, tip: k * 4, then: () => { h.visible = false } }) } } }) },
    do(k) { if (moving.length) return; if (k === 'done') return check('crack'); s.n--; play('take'); const y = s.y.pop(); inBowl.remove(y); const m = s.eggs[s.n]; m.position.copy(BOWL).setY(1); carry(m, BOARD.clone().add(V((-.7 + (s.n % 4) * .47) * 1.2, .5, (.44 - Math.floor(s.n / 4) * .44) * 1.2))); ui() }, tick() { eggsIn = s.n } },
  whisk: { view: 'prep', at: PREP,
    enter() { for (const o of loose) if (o.name === 'Egg') o.visible = false; away(T.Carton, 12); put('Whisk', BOWL.clone().add(V(4, 1.5, 0))); carry(T.Whisk, BOWL.clone().add(V(.2, .25, 0)), { dur: .6 }); s.k = 0 },
    say: () => over ? 'Nice and yellow!' : 'Mix, mix, mix! Go round and round', todo: () => hold || s.k > .1 ? null : [BOWL.clone().setY(.7), 1],
    down(e) { if (over || !near(e, BOWL, 1.9)) return false; hold = { what: 'whisk' }; s.k += .035; this.move(e); return true },
    move(e) { if (over) return; const p = planeAt(e, .4); if (!p) return; const x = p.x - BOWL.x, z = p.z - BOWL.z, r = Math.hypot(x, z) || 1, m = Math.min(r, .52); const to = V(x / r * m, 0, z / r * m), d = hold.p ? hold.p.distanceTo(to) : 0; hold.p = to; s.k = Math.min(1, s.k + d / 21); s.spin = Math.min(1, (s.spin || 0) + d); if (d && clock > bumps) { bumps = clock + .085; play('whisk') } if (s.k >= 1) { play('ready'); hold = null; finish(1.1); away(T.Whisk, -9, .5) } },
    tick(dt) { s.spin = (s.spin || 0) * Math.exp(-dt * 2); inBowl.rotation.y += s.spin * dt * 5; mixed = s.k; if (hold?.p && !over) T.Whisk.position.lerp(BOWL.clone().add(hold.p).setY(.22), Math.min(1, dt * 20)); T.Whisk.rotation.z = hold?.p ? -hold.p.x * .5 : 0; T.Whisk.rotation.x = hold?.p ? hold.p.z * .5 : 0 } },
  // ----- The knife -----
  chop: { view: 'prep', at: PREP,
    enter() { put('Board', BOARD.clone().add(V(8, 0, 0))); carry(T.Board, BOARD, { dur: .7, arc: .3 }); s.want = recipe ? math('chop').count : 7; s.veg = vegetable(D().veg, s.want); s.g = add(new THREE.Group(), BOARD.clone().add(V(8, .46, 0))); s.g.add(...s.veg.list, s.veg.top); carry(s.g, BOARD.clone().setY(.46), { dur: .7, arc: .3 }); put('Knife', BOARD.clone().add(V(8, .9, 0))); T.Knife.rotation.y = -Math.PI / 2; carry(T.Knife, this.spot(0).setY(1), { wait: .3, dur: .6 }); s.n = 1; s.gap = s.veg.list.map(() => 0) },
    spot(c) { return V(BOARD.x + 1.4 - 2.8 / (recipe ? math('chop').count : 7) * (c + 1) + .02, .14, 1.0) },
    say: () => over ? `${s.want} pieces!` : recipe ? `Cut it into ${s.want} pieces` : 'Chop, chop, chop!', sum: () => `<span class="q">${s.n}</span> ${s.n === 1 ? 'piece' : 'pieces'}`, todo: () => s.n > 1 || moving.length ? null : [BOARD.clone().setY(.5), 1.1],
    tap(e) { if (over || moving.some(m => m.o === s.g) || !near(e, BOARD, 2.1)) return; const c = s.n - 1; if (c >= s.want - 1) return; s.n++; play('chop'); s.cut = 1; s.cutAt = this.spot(c); s.gap[s.want - 1 - c] = 1; play('count', c); ui(); if (s.n === s.want) { if (recipe) level.chop++; later(.7, () => this.collect()); over = 2.6; if (D().photo.chop) snap = { at: 2.2, text: D().photo.chop }; ui() } },
    collect() { away(T.Knife, 12); s.g.remove(s.veg.top); put('Dish', BOARD.clone().add(V(.2, 0, 1.35))); s.veg.list.forEach((g, i) => { scene.attach(g); loose.push(g); const a = i * 2.4, r = .3 * Math.sqrt(i / s.want); carry(g, T.Dish.position.clone().add(V(Math.cos(a) * r, .2 + .03 * i, Math.sin(a) * r)), { wait: i * .07, dur: .4, size: .7, tip: 1.4, then() { T.Dish.attach(g); g.userData.bit = true; play('plop', i) } }) }) },
    tick(dt) { s.cut = Math.max(0, (s.cut || 0) - dt * 6); if (!moving.some(m => m.o === T.Knife)) { const c = Math.min(s.n - 1, s.want - 2), t = s.cut > .35 ? s.cutAt : this.spot(c); T.Knife.position.set(THREE.MathUtils.lerp(T.Knife.position.x, t.x, Math.min(1, dt * 26)), s.cut > .35 ? .16 : .85 + (calm ? 0 : .04 * Math.sin(clock * 4)), t.z) } let push = 0; for (let i = s.want - 1; i >= 0; i--) push += 0; s.veg.list.forEach((g, i) => { if (g.parent !== s.g) return; let k = 0; for (let j = 0; j <= i; j++) k += s.gap[j]; g.userData.off = (g.userData.off || 0) + (k * .075 - (g.userData.off || 0)) * Math.min(1, dt * 14); g.position.x = g.userData.x + g.userData.off - .12 }); s.veg.top.position.x = 1.28 + (s.veg.list.at(-1).userData.off || 0) } },
  // ----- Fold the omelet -----
  fold: { view: 'stove', at: STOVE - 1.55,
    enter() { s.k = 0 }, say: () => over ? 'Perfect!' : 'Fold it over. Swipe to the left', todo: () => hold || s.go ? null : [FIRE.clone().add(V(.65, .4, 0)), .55],
    down(e) { if (over || s.go || !near(e, FIRE, 1.7)) return false; hold = { what: 'fold', x: e.clientX, k: s.k, moved: 0 }; return true },
    move(e) { const w = onScreen(FIRE.clone().add(V(1.5, 0, 0))).x - onScreen(FIRE).x, d = (hold.x - e.clientX) / w; hold.moved = Math.max(hold.moved, Math.abs(d)); s.k = clamp(hold.k + d, 0, 1) },
    up() { if (s.k > .35 || hold.moved < .08) { s.go = true; play('flip') } },
    tick(dt) { if (s.go && !over) { s.k = Math.min(1, s.k + dt * 1.7); if (s.k >= 1) { play('slop'); play('ready'); steam.puff(FIRE.x, .6, .1); finish(1) } } else if (!s.go && !hold) s.k *= Math.exp(-dt * 6) } },
}
const bitsOf = () => T.Dish.children.filter(c => c.userData.bit)
const bring = (o, to, size = 1) => { o.visible = true; o.position.set(to.x + 7, 0, to.z); carry(o, to, { dur: .8, arc: .3, size }) }
function knobTo(v) { if (v === heat) return; const was = heat; heat = v; play('knob', v); if (!was && v) play('light'); ui() }
function dialTo(v) { if (v === value) return; play('click', Math.abs(v - value), v, v > value); const good = recipe && v === math('timer').count; value = v; if (good) play('count', 4); ui() }
function stir(e) { const p = planeAt(e, 1); if (!p) return; const at = V(clamp(p.x - FIRE.x, -.62, .62), 0, clamp(p.z - FIRE.z, -.62, .62)); if (hold.p) { const d = hold.p.distanceTo(at); whirl = clamp(whirl + (hold.p.x * at.z - hold.p.z * at.x > 0 ? -1 : 1) * d * 2.4, -5, 5); if (d > .02 && clock > bumps) { bumps = clock + .16; play(pan() ? 'shake' : 'stir') } } hold.p = at }

function say(t) { if ($('say').textContent !== t) $('say').textContent = t }
function ui() {                                             // rebuilt only when something changed, so buttons never move under a finger
  const S1 = S[step]; if (!S1) { $('sum').innerHTML = $('tools').innerHTML = $('help').innerHTML = ''; $('sum').dataset.html = $('tools').dataset.html = $('help').dataset.html = ''; return say(step === 'won' ? 'Yum, yum, yum!' : '') }
  $('board').classList.toggle('side', step === 'timer' && !!recipe && s.mode === 'set')
  const set = (id, html) => { const o = $(id); if (o.dataset.html !== html) { o.innerHTML = html; o.dataset.html = html } }
  set('sum', S1.sum && (recipe || S1.count?.()) ? S1.sum() : ''); set('help', s.help && S1.help && !S1.count?.() ? S1.help() : ''); set('tools', over ? '' : (S1.tools?.() || []).map(([k, t, off]) => `<button data-do="${k}" ${off ? 'disabled' : ''}>${t}</button>`).join('')); say(S1.say())
}
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !over) S[step]?.do?.(b.dataset.do) })

// ---------- Finger ----------
let hold = null, touchId = null
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), level0 = new THREE.Plane(V(0, 1, 0), 0), spot = V(0, 0, 0)
const onScreen = p => { const q = p.clone().project(camera); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight } }
/** Is the finger within r (world units) of a point? Never less than a fingertip on screen */
const near = (e, p, r) => { const a = onScreen(p), b = onScreen(p.clone().add(V(r, 0, 0))); return Math.hypot(e.clientX - a.x, e.clientY - a.y) < Math.max(32, Math.abs(b.x - a.x)) }
const angleAt = (e, p) => { const c = onScreen(p); return Math.atan2(e.clientX - c.x, c.y - e.clientY) }
/** Where the finger points on a level surface at height y */
const planeAt = (e, y) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); level0.constant = -y; return ray.ray.intersectPlane(level0, spot) ? spot.clone() : null }
canvas.addEventListener('pointerdown', e => {
  if (touchId !== null && e.pointerType !== 'mouse') return; touchId = e.pointerId; try { canvas.setPointerCapture(e.pointerId) } catch {} wake(); hold = null; const S1 = S[step]
  if (S1?.down?.(e)) return
  if (S1?.tap && !over) { const n = JSON.stringify([s.n, s.busy, s.run, s.on, s.t]), m = moving.length; S1.tap(e); if (n !== JSON.stringify([s.n, s.busy, s.run, s.on === undefined ? s.on : s.on, s.t]) || m !== moving.length) return }
  const d = dogs.find(d => near(e, d.root.position.clone().add(V(0, 1.6, 0)), .8)); if (d && !d.eat) { d.moves.trick(['Bark', 'Tilt', 'Wiggle', 'Shake'][Math.floor(Math.random() * 4)]); play('bark', d.voice) }
})
canvas.addEventListener('pointermove', e => { if (e.pointerId !== touchId || !hold) return; for (const p of ['sprinkle', 'whisk'].includes(hold.what) && e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) if (hold) S[step]?.move?.(p) })
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => { if (e.pointerId !== touchId) return; touchId = null; if (hold && S[step]?.up) S[step].up(e); hold = null; if (step) ui() })
for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault())

// ---------- Every frame ----------
function tick(dt) {
  clock += dt; carryAll(dt); if (!step) return
  if (step === 'won') { if (clock - wonAt > 4.2) { story(); menu('Yum!', photos.length ? 'What did we do?' : 'What shall we cook?') } return }
  S[step].tick?.(dt); if (snap && over && over <= snap.at) { snap.now = true }
  if (over && (over -= dt) <= 0) { over = 0; next() }
}
const shotOf = text => { const c = document.createElement('canvas'), W = canvas.width, H = canvas.height, k = Math.min(W, H) * .8, dpr = renderer.getPixelRatio(), free = views[S[step].view].free, x = clamp((free[0] + free[1]) / 2 * dpr - k / 2, 0, W - k), y = clamp((free[2] + free[3]) / 2 * dpr - k / 2, 0, H - k); c.width = c.height = 300; c.getContext('2d').drawImage(canvas, x, y, k, k, 0, 0, 300, 300); photos.push({ canvas: c, text }) }
function draw(dt) {
  const f = k => Math.min(1, dt * k), cooking = step === 'timer' && s.mode === 'cook' && !paused && !over
  // pot, water, noodles
  waterY += (waterWant - waterY) * f(5); const hot = heat && vessel && dish && Math.abs(vessel().position.x - FIRE.x) < .1; boil += ((hot && !pan() && waterY > .3 ? .25 + .75 * heat / 9 : 0) - boil) * f(1.2); whirl *= Math.exp(-dt * .9)
  const pot = T.Pot; water.group.visible = pot.visible && waterY > .04 && !pan(); water.group.position.copy(pot.position); water.group.position.y += .1 + waterY * pot.scale.x * .92; water.top.scale.setScalar(.92 + .08 * waterY); water.draw(dt, boil); if (Math.abs(pot.rotation.z) > .3) water.group.visible = false
  if (wet) { water.top.material.color.lerp(new THREE.Color(dish === 'noodles' ? COLOR.soup : 0xe9dca6), f(cooked * .6)); if (dish === 'noodles') water.top.material.opacity = .62 + .1 * cooked }
  if (wet === 'dry') { const k = clamp(cooked * 1.7, 0, 1); if (!moving.some(m => m.o === dry)) { dry.position.copy(pot.position).add(V(-.1 * (1 - k), .15 - k * .1, 0)); dry.scale.set(1 + k * .9, Math.max(.04, 1 - k * .75), 1 + k * .9); dry.rotation.z = -.13 * (1 - k); dry.rotation.y += whirl * dt; dry.visible = k < .97 } potNest.visible = k > .25; potNest.material = noodle.spaghetti; potNest.scale.setScalar(.95 * clamp((k - .2) * 1.4, .01, 1)) }
  else if (wet === 'nest') { potNest.visible = noodleLeft > .02; potNest.material = noodle.noodles; potNest.scale.setScalar((.68 + .24 * cooked) * Math.sqrt(noodleLeft)) } else potNest.visible = false
  if (potNest.visible) { potNest.position.copy(pot.position).add(V(0, .1 + waterY * .92 - .34 + (calm ? 0 : .02 * boil * Math.sin(clock * 7)), 0)); potNest.rotation.y += (whirl + .2 * boil) * dt }
  floatMesh.forEach((m, i) => { const p = floaters[i]; m.visible = !!p && wet === 'nest' && pot.visible; if (m.visible) { p.a += (whirl * .8 + .15 * boil) * dt; m.position.set(pot.position.x + Math.cos(p.a) * p.r, pot.position.y + .15 + waterY * .92 + .015 * Math.sin(clock * 8 + i), pot.position.z + Math.sin(p.a) * p.r) } })
  if (step === 'timer' && hold?.what === 'stir' && hold.p) { if (!pan()) { T.Ladle.visible = true; T.Ladle.position.copy(FIRE).add(hold.p).setY(FIRE.y + .75); T.Ladle.rotation.z = -.15 } else T.Pan.position.x = FIRE.x + hold.p.x * .35 } else if (step === 'timer') { T.Ladle.visible = false; if (pan() && !moving.length) T.Pan.position.x += (FIRE.x - T.Pan.position.x) * f(12) }
  // taps and streams
  const jet = step === 'fill' && s.jet, scooping = step === 'fill' && s.pour > 0, fall = step === 'drain' && s.fall; stream.visible = !!(jet || scooping || fall)
  if (stream.visible) { const y1 = fall ? -.6 : BASIN.y + .1 + waterY, y0 = jet ? 1.68 : 1.75, x = jet ? SINK : fall ? SINK + .2 : SINK + .35; stream.material.color.set(fall ? 0xf1e7bd : 0xa9def7); stream.scale.set(fall ? 3.2 : 1 + .12 * Math.sin(clock * 31), y0 - y1, fall ? 2.6 : 1); stream.position.set(x, (y0 + y1) / 2, .12) }
  tapTurn += ((jet ? 1 : 0) - tapTurn) * f(9); T.Tap.rotation.y = -tapTurn * 1.2
  // fire, steam, sizzle
  flame.draw(clock, step && step !== 'won' ? heat / 9 : 0); T.Knob.rotation.z += ((135 - heat * 30) * Math.PI / 180 - T.Knob.rotation.z) * f(30)
  sizzle += ((hot && pan() && omelet.group.visible ? .35 + .5 * heat / 9 : 0) - sizzle) * f(3); if (dt && Math.random() < dt * (boil * 7 + sizzle * 3) && !calm) steam.puff(FIRE.x, pan() ? .5 : 1.5, .1, .5 + boil * .5)
  if (dish === 'noodles' && ['pour', 'deal', 'sprinkle', 'eat'].includes(step) && Math.random() < dt * 2.4) { const p = plates[Math.floor(Math.random() * 3)]; if (p.userData.sauced && p.userData.food.visible) steam.puff(p.position.x, .5, p.position.z, .35) } steam.draw(dt)
  if (soundOn && sounds) { const lv = (n, k) => sounds.level(n, k); lv('tap', jet || step === 'grind' && s.t && !over ? 1 : 0); lv('boil', step === 'heat' || step === 'add' || step === 'timer' || step === 'chop' ? boil * (paused ? .5 : 1) * (step === 'chop' ? .35 : 1) : 0); lv('sizzle', sizzle); lv('flame', step && step !== 'won' && heat ? .3 + heat / 18 : 0); lv('pour', fall ? 1 : 0) }
  // eggs and omelet
  if (inBowl.visible) { inBowl.position.copy(T.Bowl.position); inBowl.scale.setScalar(T.Bowl.scale.x); const n = eggsIn; whites.visible = n > 0; whites.position.y = .13 + .022 * n + .03 * mixed; const r = Math.min(.9, .5 + .035 * n); whites.scale.x += (r - whites.scale.x) * f(6); whites.scale.y = whites.scale.x; whites.material.color.lerpColors(new THREE.Color(0xfff6d8), new THREE.Color(0xffcf3d), mixed); whites.material.opacity = .72 + .28 * mixed; for (const y of inBowl.children) if (y !== whites) { const k = Math.max(.001, 1 - mixed * 1.25); if (step === 'whisk') { y.scale.set(1 + mixed * .8, k, 1 + mixed * .8); y.visible = k > .02 } } if (step !== 'crack' && step !== 'whisk' && step !== 'chop' && step !== 'heat' && step !== 'add') inBowl.visible = false }
  if (omelet.group.visible) { const k = Math.max(.001, spread); omelet.group.position.copy(T.Pan.position).add(V(0, .06, 0)); omelet.group.scale.set(1.02 * Math.sqrt(k), .35 + .65 * Math.min(1, k + cooked), 1.02 * Math.sqrt(k)); omelet.set(step === 'fold' ? ease(s.k) * 2.95 : ['serve', 'sprinkle', 'eat', 'grind', 'won'].includes(step) ? 2.95 : 0, Math.max(cooked, ['fold', 'serve'].includes(step) ? 1 : 0)); if (step === 'serve') omelet.group.position.x += .4 * Math.sqrt(k); omelet.group.visible = !(step === 'serve' && spread <= .01) && T.Pan.visible }
  // plates
  for (const p of plates) { const m = p.userData.sauce; if (m?.userData.grow) m.scale.lerp(m.userData.grow, f(6)); if (m?.userData.rise) { m.position.y += (m.userData.rise - m.position.y) * f(5); m.scale.setScalar(m.scale.x + (.98 - m.scale.x) * f(5)) } }
  dabMesh.count = dabs.length; dabs.forEach((d, i) => { d.fall = Math.max(0, d.fall - dt * 4); const p = plates[d.i], k = p.userData.food.visible ? p.userData.food.scale.x : 0, z = d.t === 'ketchup' ? [.055, .035, .055] : d.t === 'cheese' ? [.022, .022, .1] : [.045, .03, .045]; tmp.position.set(p.position.x + d.x * k, p.position.y + d.y * k + d.fall * d.fall * .7 + .02, p.position.z + d.z * k); tmp.rotation.set(d.t === 'cheese' ? .3 : 0, d.a, 0); tmp.scale.set(...z.map(q => Math.max(.0001, q * k))); tmp.updateMatrix(); dabMesh.setMatrixAt(i, tmp.matrix); if (!d.tinted) { d.tinted = true; dabMesh.setColorAt(i, new THREE.Color(COLOR[d.t])); dabMesh.instanceColor.needsUpdate = true } }); if (dabs.length) dabMesh.instanceMatrix.needsUpdate = true
  // scraps
  if (step === 'grind') scrapMesh.forEach((m, i) => { const u = m.userData, on = s.t || 0; if (on) { u.a += dt * (2 + on * 1.6); if (on > .5 + i * .2) u.r = Math.max(0, u.r - dt * 1.6) } const shakeK = on && !over ? .03 : 0; m.position.set(SINK + Math.cos(u.a) * u.r * 1.25 + rnd(-shakeK, shakeK), -1.08 - (u.r < .15 ? .15 : 0), .15 + Math.sin(u.a) * u.r * .85); m.rotation.y = u.a * 2; m.visible = u.r > .06 })
  switchK += ((step === 'grind' && s.t && !over ? 1 : 0) - switchK) * f(14); T.Switch.position.y = -.09 * switchK
  // timer
  shownDial += (value * 6 - shownDial) * f(38); T.TimerDial.rotation.z = -shownDial * Math.PI / 180; startK += (0 - startK) * f(7); T.TimerStart.position.z = .26 - .05 * startK; drawScreen(value, step === 'timer' && s.mode === 'cook' ? over ? '#7ff0b8' : '#ffb27a' : '#8ff5e4', !(step === 'timer' && (paused || over)) || clock % .6 < .36)
  // what to touch next
  const todo = !over && S[step]?.todo?.() || null; halo.visible = !!todo; if (todo) { halo.position.copy(todo[0]); halo.rotation.x = -(cam?.tilt || .6); halo.scale.setScalar(todo[1] * (1 + (calm ? 0 : .05 * Math.sin(clock * 4)))); halo.material.opacity = .6 + (calm ? 0 : .35 * Math.sin(clock * 4)) }
  // the dogs follow the cooking along the other side of the counter
  dogs.forEach((d, i) => {
    const place = step === 'won' ? TABLE : S[step]?.at ?? STOVE - 1.55, want = place + (i - 1) * 2.05, p = d.root.position, gapX = want - p.x, sp = Math.abs(gapX) < .06 ? 0 : Math.min(6.4 - i * .5, Math.abs(gapX) * 3 + .5); p.x += Math.sign(gapX) * Math.min(Math.abs(gapX), sp * dt); d.lean += ((d.eat || 0 ? 1 : 0) - d.lean) * f(6); const chew = d.lean * (calm ? 0 : Math.abs(Math.sin(clock * 9 + i)))
    p.z = -3.3 + .75 * d.lean; p.y = d.y + .05 * chew; d.root.rotation.x = .1 * d.lean + .09 * chew; const run = sp > 1; d.root.rotation.y += ((run ? Math.sign(gapX) * 1.35 : 0) - d.root.rotation.y) * f(run ? 10 : 6); const look = hold?.at || (S[step]?.view === 'sink' ? V(SINK, 0, 0) : V(place, 0, .5)), to = Math.atan2(look.x - p.x, 3.5) - d.root.rotation.y
    d.moves.update(dt, { state: step === 'won' ? 'won' : step ? 'play' : 'menu', speed: run ? sp : 0, watch: run || !step ? 0 : to, pose: d.eat ? 'Idle' : '' }); clearTable(d, dt, { top: d.lean > .02 ? dish === 'noodles' ? .7 : .22 : .02, edge: -1.95 })
    const u = plates[i].userData, m = lines[i], sl = d.eat && !pan() && u.eaten < 1 ? (u.eaten * 4.2) % 1 : 0; m.visible = sl > .05 && sl < .9; if (m.visible) { m.material = noodle[dish]; d.head.getWorldPosition(spot); spot.z += .55 * d.size; spot.y -= .12; m.position.copy(spot); m.lookAt(PLATES[i].x, .25, -1.05); m.scale.set(1, 1, spot.distanceTo(V(PLATES[i].x, .3, -1.05)) * (1 - sl)); m.rotation.z += Math.sin(clock * 20) * .3 }
  })
  if (bits.visible) { bitData.forEach((b, i) => { b.y = Math.max(.03, b.y - b.s * dt * 2); b.r += dt * 2.4; tmp.position.set(b.x + Math.sin(b.r) * .3, b.y, b.z); tmp.rotation.set(b.y > .05 ? b.r : Math.PI / 2, b.r * .7, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); bits.setMatrixAt(i, tmp.matrix) }); bits.instanceMatrix.needsUpdate = true }
  if (snap?.now) halo.visible = false
  moveCamera(dt); renderer.render(scene, camera); if (snap?.now) { shotOf(snap.text); snap = null; play('photo'); $('flash').animate([{ opacity: .45 }, { opacity: 0 }], 260) }
}
const floatMesh = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .06, 18), lam(0xff9a3d)); m.visible = false; m.castShadow = true; scene.add(m); return m })

// ---------- Camera: slides along the counter; each view fills the space the words and buttons leave free ----------
const inset = side => parseFloat(getComputedStyle($('safe'))[`padding${side}`]) || 0; let views = {}, cam = null
function fit(points, free, tilt) {
  const back = V(0, Math.sin(tilt), Math.cos(tilt)), mid = points.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(points.length); camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
  for (let d = 5; d < 90; d += .25) { camera.position.copy(mid).addScaledVector(back, d); camera.rotation.set(-tilt, 0, 0); camera.updateMatrixWorld(); const p = points.map(onScreen), xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    if (points.some(q => q.clone().sub(camera.position).dot(back) > -1.5) || x1 - x0 > free[1] - free[0] || y1 - y0 > free[3] - free[2]) continue; return { p: camera.position.clone(), x: (x0 + x1 - free[0] - free[1]) / 2, y: (y0 + y1 - free[2] - free[3]) / 2, tilt, free } }
}
function moveCamera(dt) {
  const want = views[step === 'won' ? 'table' : S[step]?.view || 'menu']; if (!want) return; if (!cam || !dt) cam = { ...want, p: want.p.clone() }
  const f = 1 - Math.exp(-dt * 3.4); cam.p.lerp(want.p, f); for (const k of ['x', 'y', 'tilt']) cam[k] += (want[k] - cam[k]) * f; const rumble = step === 'grind' && s.t && !over && !calm ? .018 : 0
  camera.position.copy(cam.p); camera.position.x += Math.sin(clock * 61) * rumble; camera.position.y += Math.sin(clock * 53) * rumble; camera.rotation.set(-cam.tilt, 0, 0); camera.setViewOffset(innerWidth, innerHeight, cam.x, cam.y, innerWidth, innerHeight); camera.updateMatrixWorld(); sun.position.x = cam.p.x - 5; sun.target.position.x = cam.p.x
}
function size() {
  const W = innerWidth, H = innerHeight, short = H <= 500, slim = W <= 700 && !short; renderer.setSize(W, H, false)
  const l = inset('Left') + 8, r = W - inset('Right') - 8, t = short ? 8 : (slim ? 168 : 126) + inset('Top'), b = H - inset('Bottom') - (short ? 8 : 100), free = short ? [l + W * .27, r - 112, t, b] : [l, r, t, b]
  const box = (x, a, c, top) => [V(x + a, 0, 2.2), V(x + c, 0, 2.2), V(x + a, 0, -1.9), V(x + c, 0, -1.9), V(x, top, -3)]
  views = { sink: fit([...box(SINK, -3.1, 3.7, 1.7), V(SINK, 2.4, -1)], free, .66), prep: fit(box(PREP, -3, 3, 1.7), free, .62), stove: fit([...box(STOVE, -2.6, 2.9, 1.7), V(STOVE + 1.7, 2.5, -1.4), V(STOVE - 1, -1.75, 2.1)], free, .5), table: fit(box(TABLE, -3.1, 3.1, 1.8), free, .56), menu: fit(W > H ? [V(STOVE - 5, -1, 2.2), V(STOVE + 5, -1, 2.2), V(STOVE, 2, -3)] : [V(STOVE - 3, -1.4, 2.2), V(STOVE + 3, -1.4, 2.2), V(STOVE, 2, -3)], [l, r, short ? 70 : H * .36, H - (short ? 10 : 20)], .3) }; cam = null
}
addEventListener('resize', size)

let last = 0; const frame = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick(dt); draw(dt || .001) }, load = n => new Promise((ok, no) => new GLTFLoader().load(n === 'kitchen' ? './kitchen.glb' : `../robot/${n}.glb`, ok, undefined, no))
Promise.all(['kitchen', 'khaan', 'alii', 'pisa'].map(load)).then(([g, ...d]) => {
  g.scene.traverse(o => { if (o.isMesh) { o.material = paint; o.castShadow = o.receiveShadow = true } }); for (const o of [...g.scene.children]) { T[o.name] = o; scene.add(o) } T.Room.castShadow = false; T.Counter.castShadow = false
  T.Knob.position.copy(KNOB); T.Knob.rotation.z = Math.PI * .75; T.Tap.position.set(SINK + .6, .05, -1.35); const sw = new THREE.Group(); sw.position.set(SINK - 2.5, 0, .6); sw.add(T.SwitchBase, T.Switch); scene.add(sw); T.TimerDial.position.set(0, .98, .24); T.TimerStart.position.set(.62, 2.16, .26); clockGroup.add(T.Timer, T.TimerDial, T.TimerStart); scene.add(potNest, dry, water.group, omelet.group, inBowl)
  const clips = d[0].animations; dogs = [['Alii', d[1], .86, 1.25], ['Khaan', d[0], .95, 1], ['Pisa', d[2], .95, .72]].map(([name, gl, k, voice], i) => { const root = gl.scene; root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); scene.add(root); root.scale.setScalar(k); root.position.set(STOVE - 1.55 + (i - 1) * 2.05, -.75, -3.1); return { name, root, size: k, y: -.75, voice, lean: 0, eat: 0, head: root.getObjectByName('Head'), moves: makeMoves(root, clips, calm), muzzle: makeMuzzle(root), lift: 0 } })
  clearAll(); size(); document.body.classList.remove('loading'); renderer.setAnimationLoop(frame)
}).catch(e => { console.error(e); $('line').textContent = 'Could not load. Please reload the page.' })

// For tests: read the state, skip ahead, or ask where things are on screen
window.kitchen = { get playing() { return !!step }, get step() { return step }, get s() { return s }, get over() { return over }, get dish() { return dish }, get recipe() { return recipe }, get value() { return value }, get heat() { return heat }, get left() { return left }, set left(v) { left = v }, get busy() { return moving.length }, get photos() { return photos.length }, get dogs() { return dogs }, get dabs() { return dabs.length }, get todo() { const t = !over && S[step]?.todo?.(); return t ? onScreen(t[0]) : null }, heard, level, info: renderer.info,
  where: { knob: () => ({ ...onScreen(KNOB), r: onScreen(KNOB.clone().add(V(.35, 0, 0))).x - onScreen(KNOB).x }), dial: () => { const c = onClock(0, .98, .45); return { ...onScreen(c), r: onScreen(c.clone().add(V(.5, 0, 0))).x - onScreen(c).x } }, start: () => onScreen(onClock(.62, 2.16, .35)), pan: () => onScreen(FIRE), at: (x, y, z) => onScreen(V(x, y, z)) } }
