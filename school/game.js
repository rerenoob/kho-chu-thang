import * as THREE from 'three'
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js'
import { DAY, FOOD, makeOrders, makeStory, makeSum, MAX, WHEN } from './lessons.js'
import { clearTable, makeMoves, makeMuzzle } from './moves.js'
import { makeSounds } from './sound.js'
import { onTap, unlock } from './unlock.js'

const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils, rnd = (a, b) => a + Math.random() * (b - a)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
const PLAY = -13, LEARN = 0, LUNCH = 13, RECESS = 36, STOP = 58, HOME = 96   // the places, along x, as in blender/school.py. The floor is y = 0
const LAWN = .125, SPINNER = V(RECESS - 3.4, LAWN - .1, -.6), SLIDE = V(RECESS + 1.6, .1, -1.8), CLOCK = V(RECESS + 9.7, LAWN, -1), LEAN = -.2, BUSZ = -2, SEAT = 1.43

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
const canvas = renderer.domElement; document.body.prepend(canvas)
const SKY = new THREE.Color(0xbfe6fa), SUNSET = new THREE.Color(0xffc79a), scene = new THREE.Scene(); scene.background = SKY.clone()
const camera = new THREE.PerspectiveCamera(26, 1, 1, 260), hemi = new THREE.HemisphereLight(0xffffff, 0xf0dccb, 2.55); scene.add(hemi)
const sun = new THREE.DirectionalLight(0xfff3e0, 1.75); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 44 }); scene.add(sun, sun.target)
const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), lam = c => new THREE.MeshLambertMaterial({ color: c })
let T = {}, dogs = [], desks = [], blockGeo = null                                         // T: every model by name
const clockGroup = new THREE.Group(); clockGroup.position.copy(CLOCK); clockGroup.rotation.x = LEAN; scene.add(clockGroup); const onClock = (x, y, z) => clockGroup.localToWorld(V(x, y, z))
const halo = new THREE.Mesh(new THREE.RingGeometry(.88, 1.06, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthTest: false })); halo.renderOrder = 20; scene.add(halo)
const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .25), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 70), tmp = new THREE.Object3D(); bits.frustumCulled = false; bits.visible = false; scene.add(bits)
const bitData = Array.from({ length: 70 }, (_, i) => (bits.setColorAt(i, new THREE.Color([0xf2b441, 0xff7a59, 0x2fb39f, 0xffffff, 0x8a78e0][i % 5])), {}))
const party = x => { bits.visible = !calm; for (const b of bitData) Object.assign(b, { x: x + rnd(-6, 6), y: rnd(6, 11), z: rnd(-2, 4), s: rnd(.9, 1.7), r: rnd(0, 6) }) }

/** A picture drawn with text, on a flat card or floating */
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif'
function sheet(w, h, W, H, float) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = float ? new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false })) : new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, transparent: true })); if (float) { mesh.scale.set(W, H, 1); mesh.renderOrder = 15 }
  let was = ''; scene.add(mesh); return { mesh, draw(key, fn) { if (key === was) return; was = key; const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; fn(x, w, h); map.needsUpdate = true } }
}
const fitText = (x, t, size, wide, weight = 800) => { do x.font = `${weight} ${size}px ${FONT}`; while (x.measureText(t).width > wide && (size -= 3) > 12) }
const round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill() }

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
let audio, sounds, soundOn = true; try { soundOn = localStorage.getItem('school-sound') !== 'off' } catch {}
const showSound = () => $('sound').setAttribute('aria-pressed', soundOn); showSound()
function wake() { try { if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sounds = makeSounds(audio) } if (audio.state !== 'running') audio.resume(); unlock(soundOn) } catch {} }
onTap(() => { if (soundOn && (part || audio)) wake() })
const heard = {}, play = (name, ...a) => { heard[name] = (heard[name] || 0) + 1; if (soundOn && sounds) sounds[name](...a) }
$('sound').onclick = () => { soundOn = !soundOn; showSound(); try { localStorage.setItem('school-sound', soundOn ? 'on' : 'off') } catch {} if (soundOn) { wake(); play('click', 1, 5) } else { sounds?.hush(); unlock(false) } }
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


// ---------- The dogs ----------
const SPEED = { Alii: 5.4, Khaan: 6.4, Pisa: 4.3 }
/** Walk or run through some places, then look one way (0 is toward the player) */
function go(d, path, face = 0, then) { d.path = (Array.isArray(path) ? path : [path]).map(p => p.clone()); d.face = face; d.then = then; d.free = true }
/** Send all three to their places; from far away they come running in from one side */
function gather(spots, from = -7) { dogs.forEach((d, i) => { if (d.root.parent !== scene) { scene.attach(d.root); d.root.scale.setScalar(d.size) } d.root.visible = true; d.root.rotation.set(0, d.root.rotation.y, 0); d.eat = 0; d.root.position.y -= d.lift; d.lift = 0; moving = moving.filter(m => m.o !== d.root); const p = d.root.position; if (Math.abs(p.x - spots[i].x) > 15) p.set(spots[i].x + from - i * .8, spots[i].y, spots[i].z); go(d, spots[i]) }) }
const trick = (d, n) => { d.moves.trick(n || ['Bark', 'Tilt', 'Wiggle', 'Shake', 'Jump'][Math.floor(Math.random() * 5)]) }
function moveDog(d, dt, i) {
  const p = d.root.position, to = d.free && d.path?.[0]; let speed = 0; if (d.free) p.y -= d.lift; else d.lift = 0
  if (to) {
    const x = to.x - p.x, z = to.z - p.z, far = Math.hypot(x, z), last = d.path.length < 2; speed = last ? Math.min(SPEED[d.name], far * 3.5 + .6) : SPEED[d.name]
    if (far < Math.max(.05, speed * dt)) { if (last) { p.x = to.x; p.z = to.z } d.path.shift(); if (!d.path.length) { d.path = null; const f = d.then; d.then = null; f?.() } } else { p.x += x / far * speed * dt; p.z += z / far * speed * dt; if (d.free) p.y += (to.y - p.y) * Math.min(1, dt * 8); d.aim = Math.atan2(x, z) }
  }
  const run = speed > .7, aim = run ? d.aim : d.face || 0; if (d.free) d.root.rotation.y += Math.atan2(Math.sin(aim - d.root.rotation.y), Math.cos(aim - d.root.rotation.y)) * Math.min(1, dt * (run ? 11 : 6))
  d.lean += ((d.eat ? 1 : 0) - d.lean) * Math.min(1, dt * 7); if (d.free) d.root.rotation.x = (.1 + (calm ? 0 : .1 * Math.abs(Math.sin(clock * 9 + i)))) * d.lean
  const look = d.look || hold?.at, watch = look && !run && d.free ? Math.atan2(look.x - p.x, look.z - p.z) - d.root.rotation.y : 0
  d.moves.update(dt, { state: d.yay ? 'won' : part ? 'play' : 'menu', speed: run ? speed : 0, watch: Math.atan2(Math.sin(watch), Math.cos(watch)), pose: d.eat ? 'Idle' : '' })
  if (d.free) clearTable(d, dt, part === 'lunch' ? { top: 1.12, edge: -.95 } : part === 'learn' ? { top: 1, edge: -.3 } : null)
}
const dogAt = e => dogs.find(d => { const p = d.root.getWorldPosition(V(0, 0, 0)); return d.root.visible && (near(e, p.clone().add(V(0, 1.5 * d.size, 0)), .85) || near(e, p.clone().add(V(0, .7 * d.size, 0)), .8)) })

// ---------- The day ----------
let part = null, S1 = null, s = {}, clock = 0, over = 0, hold = null, value = 0, raw = 0, left = 0, shownDial = 0, startK = 0, bumps = 0, snap = null, dusk = 0, duskWant = 0, bell = 0, stamping = null
let done = new Set(), photos = {}; const level = { sum: 0, story: 0, lunch: 0 }      // harder after each good lesson; forgotten when the page closes
let loose = []; const add = (o, at, size = 1) => { scene.add(o); loose.push(o); o.position.copy(at); o.scale.setScalar(size); o.visible = true; return o }
const NEXT = () => DAY.find(p => !done.has(p.id))
function say(t) { if ($('say').textContent !== t) $('say').textContent = t }
function ui() {
  const set = (id, html) => { const o = $(id); if (o.dataset.html !== html) { o.innerHTML = html; o.dataset.html = html } }; if (!S1) { set('sum', ''); set('tools', ''); return }
  set('sum', S1.sum?.() || ''); set('tools', over ? '' : (S1.tools?.() || []).map(([k, t]) => `<button data-do="${k}">${t}</button>`).join('')); say(S1.say())
}
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !over) S1?.do?.(b.dataset.do) })
function begin(id) {
  part = id; S1 = PARTS[id]; s = { n: 0 }; over = 0; hold = null; moving = []; value = raw = left = 0; for (const d of dogs) { d.yay = d.eat = false; d.look = null } bits.visible = false; duskWant = 0; $('story').hidden = true; document.body.classList.add('play'); cam = null; S1.enter(); ui()
}
/** This part of the day is over */
function finish(wait = 1) { if (over) return; over = wait; ui() }
const keep = () => { snap = { id: part } }                    // a photo of this very moment
function leave() { for (const o of loose) o.parent?.remove(o); loose = []; moving = []; for (const d of dogs) { d.eat = d.yay = false; d.look = null } for (const b of bubbles) b.mesh.visible = false; for (const c of cards) c.mesh.visible = false; sounds?.hush(); part = null; S1 = null; hold = null; snap = null; for (const n of ['Vacuum', 'Bus', 'BusDoor', 'WheelA', 'WheelB', 'Ball']) if (T[n]) T[n].visible = false; crumbMesh.count = 0; document.body.classList.remove('play'); ui() }
function schedule(title, line) {
  $('title').textContent = title; $('line').textContent = line; const n = NEXT()
  $('day').replaceChildren(...DAY.map(p => { const b = document.createElement('button'), h = p.at[0] % 12 * 30 + p.at[1] / 2; b.dataset.id = p.id; b.className = done.has(p.id) ? 'done' : stamping === p.id ? 'stamp' : !stamping && n === p ? 'next' : ''
    b.innerHTML = `<svg class="clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path class="h" d="M12 12V7" transform="rotate(${h} 12 12)"/><path d="M12 12V4.500" transform="rotate(${p.at[1] * 6} 12 12)"/></svg><small>${p.at[0]}:${String(p.at[1]).padStart(2, '0')}</small>${ICON[p.id]}<b>${p.name}</b><i class="ok"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="15.500" rx="5" ry="4.200"/><circle cx="5.500" cy="10" r="2"/><circle cx="9.700" cy="6.500" r="2.100"/><circle cx="14.300" cy="6.500" r="2.100"/><circle cx="18.500" cy="10" r="2"/></svg></i>`; b.onclick = () => tile(p, b); return b }))
}
function tile(p, b) {
  if (bell) return
  if (stamping) { if (p.id !== stamping) return; stamping = null; done.add(p.id); wake(); play('stamp'); b.className = 'done now'; navigator.vibrate?.(30); if (!NEXT()) { bell = 1.5; bellFor = 'end' } else { bell = 1.1; bellFor = null } return }
  wake(); play('bell'); b.classList.add('ring'); bell = 1.6; bellFor = p.id
}
let bellFor = null
function afterBell() {
  if (bellFor === 'end') { play('won'); party(STOP); $('title').textContent = 'What a day!'; $('line').textContent = 'What did we do today?'; $('day').replaceChildren(); $('again').hidden = false; story() }
  else if (bellFor) begin(bellFor); else schedule('Good job!', `Ring the bell for ${NEXT().name.toLowerCase().replace('go home', 'going home')}`)
}
function story() { const list = DAY.filter(p => photos[p.id]); $('story').replaceChildren(...list.map((p, i) => { const f = document.createElement('figure'), c = document.createElement('figcaption'), b = document.createElement('b'); b.textContent = WHEN[i]; c.append(b, p.photo + '.'); f.append(photos[p.id], c); return f })); $('story').hidden = !list.length }
$('again').onclick = () => { done = new Set(); photos = {}; duskWant = 0; bits.visible = false; $('again').hidden = true; $('story').hidden = true; play('ready'); gather(MENU()); schedule('Dog School Club', 'Ring the bell for playtime') }
$('stop').onclick = () => { play('off'); leave(); duskWant = 0; gather(MENU()); const n = NEXT(); schedule('Dog School Club', `Ring the bell for ${n.name.toLowerCase().replace('go home', 'going home')}`) }
const ICON = { play: '<svg viewBox="0 0 24 24"><rect x="3" y="13" width="8" height="8" rx="1.500"/><rect x="13" y="13" width="8" height="8" rx="1.500"/><rect x="8" y="3.500" width="8" height="8" rx="1.500"/></svg>', learn: '<svg viewBox="0 0 24 24"><rect x="2.500" y="4" width="19" height="13" rx="1.500"/><path d="M6 20h12M7 12l2.500-5 2.500 5M8 10.500h3M15 8v4M13 10h4"/></svg>', lunch: '<svg viewBox="0 0 24 24"><path d="M12 7.500c-2.500-2-7.500-1-7.500 4.500 0 5 3.500 9 5.500 9 1 0 1.300-.5 2-.5s1 .5 2 .5c2 0 5.500-4 5.500-9 0-5.500-5-6.500-7.500-4.500zM12 7.500c0-2.500 1-4 3-4.500"/></svg>', recess: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12c5-3 13-3 18 0M12 3c-3.500 5-3.500 13 0 18"/></svg>', home: '<svg viewBox="0 0 24 24"><path d="M3 6.500C3 5.500 3.700 5 4.500 5H16l4.500 5.500V17H3zM3 11h17M8 5v6M13 5v6"/><circle cx="7.500" cy="17.500" r="2"/><circle cx="16.500" cy="17.500" r="2"/></svg>' }
const MENU = () => [V(STOP - 2.6, 0, .9), V(STOP, 0, 1.2), V(STOP + 2.6, 0, .9)]

const COLORS = [0xe5484d, 0xf2b441, 0x4aa8e0, 0x66b77a, 0xff7a59, 0x8a78e0, 0x2fb39f, 0xe8859f, 0xf2b441, 0x4aa8e0], PACK = { Alii: 0xf08aa0, Khaan: 0x3fb0a6, Pisa: 0xf0b63e }, B = .74 * .8, HALF = B / 2
const floorAt = p => Math.hypot(p.x - PLAY, p.z - .6) < 3.5 ? .06 : 0      // the rug is a little higher than the floor
/** How far a block reaches below its middle, however it is turned */
const reach = m => { const e = tmp.matrix.makeRotationFromEuler(m.rotation).elements; return HALF * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) }
const rest = m => { m.position.y = floorAt(m.position) + HALF }
const bubbles = [0, 1, 2].map(() => sheet(340, 230, 2.5, 1.69, true)), cards = [0, 1, 2].map(() => sheet(360, 200, 1.62, .9)), board = sheet(1360, 520, 6.6, 2.52); board.mesh.position.set(LEARN, 4.35, -4.4)
const crumbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), lam(0xffffff), 70); crumbMesh.frustumCulled = false; crumbMesh.count = 0; scene.add(crumbMesh); let crumbs = []
for (let i = 0; i < 70; i++) crumbMesh.setColorAt(i, new THREE.Color([0xd9975a, 0xe8be8a, 0xe5484d, 0x66b77a][i % 4]))
const busAt = () => T.Bus.position.x, seat = i => V(busAt() - 2.75 + i * SEAT, 1.12, BUSZ + .15)
const chalk = (x, t, a, b, size, wide, color = '#fdfdf6') => { fitText(x, t, size, wide, 700); x.fillStyle = color; x.fillText(t, a, b) }

const PARTS = {
  // ----- Blocks: build it up, then a dog knocks it down -----
  play: { view: 'play',
    enter() { gather([V(PLAY - 3.3, 0, -.3), V(PLAY - .3, 0, -2.3), V(PLAY + 3.3, 0, -.3)]); s.crashed = 0; s.blocks = COLORS.map((c, i) => { const m = add(T.Block.clone(), V(PLAY + (i % 5 - 2) * 1.12, 0, 3.05 + Math.floor(i / 5) * 1), .74); m.geometry = blockGeo; rest(m); m.material = paint.clone(); m.material.color.set(c); m.rotation.y = rnd(-.25, .25); return { m, on: false } }); s.tower = [] },
    say: () => s.falling ? 'CRASH!' : s.crashed && !s.n ? 'Build it again, or tap Done' : s.n > 9 ? 'So tall! Who will knock it down?' : s.n > 2 ? 'Keep going, or tap a dog to knock it down' : 'Build a tower. Tap the blocks', sum: () => s.n ? `<span class="q">${s.n}</span>` : '', tools: () => [...(s.n > 2 && !s.falling ? [['crash', 'Crash!']] : []), ...(s.crashed && !s.falling ? [['done', 'Done']] : [])],
    todo: () => { const b = !s.n && !s.crashed && s.blocks.find(b => !b.on); return b ? [b.m.position.clone(), .62] : null },
    tap(e) { if (s.falling || s.run) return; const d = dogAt(e); if (d && s.n > 2) return this.crash(d); const free = s.blocks.filter(b => !b.on), b = free.find(b => near(e, b.m.position, .55)); if (b) { b.on = true; const i = s.n++; s.tower.push(b); play('whoosh'); carry(b.m, V(PLAY + rnd(-.05, .05), .06 + HALF + i * B, .6 + rnd(-.05, .05)), { dur: .45, arc: 1.2 + i * .25, tip: 0, then() { b.m.rotation.set(0, rnd(-.12, .12), 0); b.landed = true; play('clack', i); play('count', i); ui() } }); if (s.n === 10) for (const d of dogs) trick(d, 'Wiggle'); return ui() } if (d) { trick(d); play('bark', d.voice) } else if (s.n > 2 && near(e, V(PLAY, s.n * B / 2, .6), .9)) this.crash(dogs[1]) },
    crash(d) { if (s.run || s.falling) return; s.run = d; play('bark', d.voice); keep(); ui(); const from = d.root.position.clone(), side = from.x < PLAY - 1 ? 1 : from.x > PLAY + 1 ? -1 : 0; go(d, [V(PLAY - side * .9, 0, side ? .6 : -.5), V(PLAY + side * 2.6, 0, side ? .8 : 2.1)], 0, () => { go(d, from) }) },
    do(k) { if (k === 'crash') this.crash(dogs[Math.floor(Math.random() * 3)]); else { play('ready'); finish(.8) } },
    tick(dt) { if (s.run && !s.falling && Math.hypot(s.run.root.position.x - PLAY, s.run.root.position.z - .6) < 1.25) { s.falling = 2.4; play('crash'); shake = 1; const way = s.run.aim || 0; s.tower.forEach((b, i) => { moving = moving.filter(m => m.o !== b.m); b.v = V(Math.sin(way) * rnd(1, 3.4) + rnd(-2, 2), rnd(.5, 3), Math.cos(way) * rnd(1, 3) + rnd(-1.2, 2.4)); b.w = V(rnd(-7, 7), rnd(-5, 5), rnd(-7, 7)) }); ui() }
      if (s.falling) { for (const b of s.tower) { const p = b.m.position; b.v.y -= 15 * dt; p.addScaledVector(b.v, dt); b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt; const low = floorAt(p) + reach(b.m); if (p.y < low) { p.y = low; if (b.v.y < -3) play('clack', Math.floor(rnd(0, 9))); b.v.y *= -.32; b.v.x *= .7; b.v.z *= .7; b.w.multiplyScalar(.55) } p.x = clamp(p.x, PLAY - 3.9, PLAY + 3.9); p.z = clamp(p.z, -.6, 4.4) }
        s.falling -= dt; if (s.falling < 1) for (const b of s.tower) { const r = b.m.rotation, f = Math.min(1, dt * 9); r.x += (Math.round(r.x / Math.PI * 2) * Math.PI / 2 - r.x) * f; r.z += (Math.round(r.z / Math.PI * 2) * Math.PI / 2 - r.z) * f }
        if (s.falling <= 0) { for (const b of s.tower) { b.on = false; b.m.rotation.set(0, b.m.rotation.y, 0) } const all = s.blocks.map(b => b.m.position); for (let k = 0; k < 40; k++) for (const a of all) { if (Math.hypot(a.x - PLAY, a.z - .6) < 1.3) a.z += .2; for (const c of all) if (a !== c) { const x = a.x - c.x, z = a.z - c.z, d = Math.hypot(x, z) || .01; if (d < .95) { a.x = clamp(a.x + x / d * .06, PLAY - 3.9, PLAY + 3.9); a.z = clamp(a.z + z / d * .06, 1.9, 4.4) } } } s.blocks.forEach(b => { if (!b.on) rest(b.m) }); s.tower = []; s.n = 0; s.falling = 0; s.run = null; s.crashed++; for (const d of dogs) trick(d, 'Wiggle'); ui() } } } },
  // ----- The blackboard: each dog holds up an answer -----
  learn: { view: 'learn',
    enter() { gather([V(LEARN - 2.9, 0, -1.3), V(LEARN, 0, -1.3), V(LEARN + 2.9, 0, -1.3)]); s.i = -1; s.good = { sum: 0, story: 0 }; this.next() },
    next() { s.i++; if (s.i > 3) { for (const d of dogs) d.yay = true; play('won'); party(LEARN); return finish(2.4) } s.q = s.i % 2 ? makeStory(Math.min(2, level.story)) : makeSum(level.sum); s.off = [false, false, false]; s.ok = false; play('chalk'); this.show(); ui() },
    show() { const q = s.q; board.draw(JSON.stringify([q, s.ok, s.off]), (x, w, h) => { if (q.kind === 'sum') { const help = s.off.some(o => o) && q.op !== '×', y = help ? 150 : h / 2; chalk(x, `${q.text} = ${s.ok ? q.answer : '?'}`, w / 2, y, help ? 150 : 210, w - 100)
          if (help) { const total = q.op === '+' ? q.answer : q.a, rows = Math.ceil(total / 10), r = rows > 5 ? 10 : rows > 3 ? 13 : rows > 2 ? 18 : 24, gx = r * 3.1, cols = rows > 5 ? 2 : 1, wide = 10 * gx + 24; for (let i = 0; i < total; i++) { const t = Math.floor(i / 10), c = cols > 1 ? Math.floor(t / 5) : 0, a = w / 2 - (cols * wide + (cols - 1) * 60) / 2 + c * (wide + 60) + (i % 10) * gx + (i % 10 > 4 ? r * 1.4 : 0) + r, b = 262 + r + (t % 5) * r * 3.1; x.beginPath(); x.arc(a, b, r, 0, 7); const second = q.op === '+' ? i >= q.a : i >= q.answer; if (q.op === '−' && second) { x.strokeStyle = '#f7a6b5'; x.lineWidth = 4; x.stroke() } else { x.fillStyle = second ? '#ffe08a' : '#a8e6cf'; x.fill() } } } }
        else { q.lines.forEach((l, i) => chalk(x, l, w / 2, 70 + i * 92 + (q.lines.length < 3 ? 40 : 0), 74, w - 90)); chalk(x, q.ask, w / 2, h - 95, 88, w - 90, '#ffe08a') } })
      cards.forEach((c, i) => { c.mesh.visible = true; c.mesh.position.set(LEARN + (i - 1) * 2.9, .56, .87); c.mesh.rotation.x = -.12; const right = s.ok && i === q.right; c.draw([q.cards[i], s.off[i], right].join(), (x, w, h) => { x.fillStyle = right ? '#2fb39f' : s.off[i] ? '#d9dee4' : '#fff'; round(x, 4, 4, w - 8, h - 8, 34); x.fillStyle = right ? '#fff' : s.off[i] ? '#9aa5b1' : '#22304a'; fitText(x, q.cards[i], q.kind === 'sum' ? 128 : 84, w - 44); x.fillText(q.cards[i], w / 2, h / 2 + 6) }) }) },
    say: () => over ? 'Class is over. Good job!' : s.ok ? 'Yes!' : s.off.some(o => o) ? s.q.kind === 'sum' && s.q.op !== '×' ? 'Not that one. Count the dots' : 'Not that one. Look again' : s.q.kind === 'sum' ? 'Which dog has the answer?' : 'Read it. Which dog has the answer?', tools: () => window.speechSynthesis && soundOn && s.q?.kind === 'story' && !s.ok ? [['read', 'Read to me']] : [], todo: () => null,
    do() { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance([...s.q.lines, s.q.ask].join(' ').replace(/Alii/g, 'Ah-lee').replace(/Khaan/g, 'Khahn').replace(/Pisa/g, 'Peeza')); u.lang = 'en-US'; u.rate = .85; speechSynthesis.speak(u) } catch {} },
    tap(e) { if (s.ok || over) return; const i = [0, 1, 2].findIndex(i => near(e, cards[i].mesh.position, .95) || near(e, V(LEARN + (i - 1) * 2.9, 1.7, -1.1), .95)); if (i < 0 || s.off[i]) return; const d = dogs[i]
      if (i === s.q.right) { s.ok = true; const k = s.q.kind; if (!s.off.some(o => o)) level[k] += .5; play('ready'); play('chalk'); play('bark', d.voice); trick(d, 'Jump'); try { speechSynthesis.cancel() } catch {} later(.4, () => { if (s.i === 1) keep() }); later(1.9, () => this.next()) } else { s.off[i] = true; play('notYet'); trick(d, 'Tilt') } this.show(); ui() } },
  // ----- Lunch: fill the trays, eat, and vacuum the crumbs -----
  lunch: { view: 'lunch',
    enter() { gather([-2.4, 0, 2.4].map(x => V(LUNCH + x, 0, -1.75))); s.orders = makeOrders(level.lunch).map(o => ({ ...o, has: [0, 0, 0] })); s.d = 0; s.mode = 'serve'; s.food = [[], [], []]; s.trays = [0, 1, 2].map(i => add(T.Tray.clone(), V(LUNCH + (i - 1) * 2.4, .99, 0), 1.02)); FOOD.forEach((n, k) => { const at = V(LUNCH + (k - 1) * 2.25, 0, 2.7); add(T.Basket.clone(), at, 1.12); for (let i = 0; i < 5; i++) { const m = add(T[n].clone(), at.clone().add(V(Math.cos(i * 1.3) * .38 * (i > 0), .2 + (i ? .12 : .38), Math.sin(i * 1.3) * .34 * (i > 0))), 1.15); m.rotation.y = i * 2 } }); this.show() },
    show() { bubbles.forEach((b, i) => { const o = s.orders[i], on = s.mode === 'serve' && i === s.d; b.mesh.visible = on; b.mesh.position.set(LUNCH + (i - 1) * 2.4, 3.2, -1.7); if (!on) return; const rows = o.text.map((t, k) => [t, k]).filter(([, k]) => o.want[k]); b.draw(JSON.stringify([o, i]), (x, w, h) => { x.fillStyle = '#fff'; round(x, 6, 4, w - 12, h - 34, 40); x.beginPath(); x.moveTo(w / 2 - 20, h - 34); x.lineTo(w / 2 + 20, h - 34); x.lineTo(w / 2, h - 4); x.fill(); rows.forEach(([t, k], r) => { const y = 4 + (h - 38) / rows.length * (r + .5), ok = o.has[k] >= o.want[k]; x.fillStyle = ok ? '#2fb39f' : '#22304a'; fitText(x, t, 64, 150); x.fillText(t, w * .3, y + 4); this.pic(x, k, w * .66, y, 26); if (ok) { x.strokeStyle = '#2fb39f'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(w - 48, y); x.lineTo(w - 40, y + 9); x.lineTo(w - 24, y - 12); x.stroke() } }) }) }) },
    pic(x, k, a, b, r) { x.save(); x.translate(a, b); x.scale(1.3, 1.3); a = b = 0; this.drawn(x, k, a, b, r); x.restore() },
    drawn(x, k, a, b, r) { if (k === 0) { for (const [c, d, h] of [['#e0ad72', -14, 9], ['#5fb36f', -6, 6], ['#f2b441', 0, 5], ['#e8859f', 5, 6], ['#e0ad72', 11, 9]]) { x.fillStyle = c; x.beginPath(); x.roundRect(a - r, b + d, r * 2, h, 4); x.fill() } } else if (k === 1) { x.fillStyle = '#e5484d'; x.beginPath(); x.arc(a, b + 3, r * .8, 0, 7); x.fill(); x.fillStyle = '#66b77a'; x.beginPath(); x.ellipse(a + 8, b - 20, 9, 5, -.4, 0, 7); x.fill() } else { x.fillStyle = '#d9975a'; x.fillRect(a - 18, b - 7, 36, 14); for (const u of [-1, 1]) for (const v of [-1, 1]) { x.beginPath(); x.arc(a + u * 19, b + v * 7, 10, 0, 7); x.fill() } } },
    say: () => over ? 'All clean!' : s.mode === 'serve' ? s.full || `${dogs[s.d].name} is hungry. Fill the tray` : s.mode === 'eat' ? 'Time to eat! Tap a dog' : 'Vacuum up the crumbs', todo: () => s.mode === 'eat' && !moving.length ? (i => i < 0 ? null : [V(LUNCH + (i - 1) * 2.4, 1.7, -1.6), .8])(dogs.findIndex((d, i) => !s.ate[i])) : s.mode === 'vacuum' && !hold && crumbs.length > 40 ? [T.Vacuum.position.clone().add(V(0, .6, .3)), .75] : null,
    tap(e) { if (over) return
      if (s.mode === 'serve') { const k = [0, 1, 2].findIndex(k => near(e, V(LUNCH + (k - 1) * 2.25, .45, 2.7), 1.02)); if (k < 0 || s.wait) return; const o = s.orders[s.d], m = add(T[FOOD[k]].clone(), V(LUNCH + (k - 1) * 2.25, .6, 2.7), 1.1), i = s.d, tray = V(LUNCH + (i - 1) * 2.4, 1.1, 0)
        if (o.has[k] >= o.want[k]) { play('whoosh'); s.full = `${dogs[i].name} has enough ${['sandwiches', 'apples', 'cookies'][k]}`; if (!o.want[k]) s.full = `${dogs[i].name} wants no ${['sandwich', 'apple', 'cookie'][k]} today`; trick(dogs[i], 'Shake'); carry(m, tray.clone().add(V(0, .9, .2)), { dur: .4, arc: .5, then: () => { play('notYet'); carry(m, V(LUNCH + (k - 1) * 2.25, .4, 2.7), { dur: .45, arc: .5, then: () => { m.visible = false } }) } }); return ui() }
        s.full = ''; o.has[k]++; const n = s.food[i].length, a = [[-.55, -.2], [0, -.2], [.55, -.2], [-.55, .25], [0, .25], [.55, .25]][n]; s.food[i].push(m); m.rotation.y = rnd(-.3, .3); play('whoosh'); this.show(); carry(m, tray.clone().add(V(a[0], 0, a[1])), { arc: 1, size: 1.05, then: () => { play('put', n); play('count', n) } }); if (o.has.every((h, j) => h === o.want[j])) { s.wait = true; later(.7, () => { play('ready'); play('bark', dogs[i].voice); trick(dogs[i], 'Wiggle') }); later(1.5, () => { s.wait = false; s.d++; if (s.d > 2) { s.mode = 'eat'; s.ate = [0, 0, 0]; level.lunch++ } this.show(); ui() }) } return ui() }
      if (s.mode === 'eat') { const i = [0, 1, 2].findIndex(i => !s.ate[i] && (near(e, V(LUNCH + (i - 1) * 2.4, 1.7, -1.6), .95) || near(e, V(LUNCH + (i - 1) * 2.4, 1, 0), .95))); if (i < 0) return; s.ate[i] = .001; const d = dogs[i]; go(d, V(LUNCH + (i - 1) * 2.4, 0, -1.35)); d.eat = true; play('bark', d.voice); if (s.ate.filter(a => a).length === 2) later(.9, keep) } ui() },
    down(e) { if (s.mode !== 'vacuum' || over) return false; hold = { what: 'vacuum' }; this.move(e); return true }, move(e) { const p = planeAt(e, 1); if (p) hold.at = V(clamp(p.x, LUNCH - 3.7, LUNCH + 3.7), 1, clamp(p.z, -.8, .85)) }, up() {},
    tick(dt) { if (s.mode === 'eat') { s.ate.forEach((a, i) => { if (!a || a >= 1) return; const was = a, now = s.ate[i] = Math.min(1, a + dt / 2.8); for (const t of [.15, .3, .45, .6, .75, .9]) if (was < t && now >= t) play('munch'); const f = s.food[i]; f.forEach((m, k) => { m.scale.setScalar(Math.max(.001, 1.05 * clamp((f.length * (1 - now) - (f.length - 1 - k)) + .02, 0, 1))) }); if (now >= 1) { for (const m of f) m.visible = false; dogs[i].eat = false; play('yum'); go(dogs[i], V(LUNCH + (i - 1) * 2.4, 0, -1.85)) } }); if (s.ate.every(a => a >= 1)) { s.mode = 'vacuum'; for (const t of s.trays) carry(t, t.position.clone().add(V(0, 0, -14)), { dur: .9, arc: .6, then: () => { t.visible = false } }); crumbs = Array.from({ length: 64 }, (_, i) => ({ x: LUNCH + rnd(-3.5, 3.5), z: rnd(-.72, .75), r: rnd(.035, .075), k: 0 })); T.Vacuum.visible = true; T.Vacuum.position.set(LUNCH + 8, 1, .3); carry(T.Vacuum, V(LUNCH + 2.9, 1, .3), { dur: .8, arc: .2 }); ui() } }
      if (s.mode === 'vacuum') { const v = T.Vacuum.position; if (hold?.at) v.lerp(hold.at, Math.min(1, dt * 16)); const on = !!hold?.at && !over; for (const c of crumbs) { const x = v.x - c.x, z = v.z - c.z, d = Math.hypot(x, z); if (on && (d < .85 || crumbs.length < 5)) { c.x += x * dt * 11; c.z += z * dt * 11; if (d < .22) { c.gone = true; s.sucked = (s.sucked || 0) + 1; if (clock > bumps) { bumps = clock + .05; play('suck') } } } } crumbs = crumbs.filter(c => !c.gone); s.vac = on; if (!crumbs.length && !over && s.sucked) { play('ready'); s.vac = false; finish(1.4) } } } },
  // ----- Recess: set the timer, then play until the bell -----
  recess: { get view() { return s.mode === 'set' ? 'clock' : 'yard' },
    enter() { s.mode = 'set'; s.turn = 0; s.w = 0; s.riders = []; s.tick = 0; T.Ball.visible = true; T.Ball.position.set(RECESS + .3, LAWN + .36, 1.7); dogs.forEach((d, i) => { d.busy = null }); gather([V(CLOCK.x - 2.3, LAWN, .3), V(CLOCK.x - 4.1, LAWN, -.2), V(CLOCK.x - 5.9, LAWN, .3)]) },
    say: () => s.mode === 'set' ? value ? 'Press the green button' : 'How long is recess? Turn the timer' : over ? 'Ring! Recess is over' : 'Swipe to spin. Tap the slide, the ball or a dog', sum: () => s.mode === 'run' ? `<span class="q">${value}</span>` : '', tools: () => s.mode === 'run' ? [['line', 'Line up']] : [], todo: () => s.mode === 'set' ? value ? [onClock(.62, 2.16, .4), .34] : hold ? null : [onClock(0, .98, .5), .66] : null,
    down(e) { if (s.mode === 'set') { if (near(e, onClock(.62, 2.16, .35), .36)) { startK = 1; this.start(); return true } const c = onClock(0, .98, .45); if (near(e, c, .74)) { hold = { what: 'dial', a: angleAt(e, c) }; raw = value; return true } return false }
      if (over) return false; const d = dogAt(e); if (d && !s.riders.includes(d) && !d.busy) return false; const p = planeAt(e, .6); if (p && Math.hypot(p.x - SPINNER.x, p.z - SPINNER.z) < 2.7) { hold = { what: 'spin', a: Math.atan2(p.x - SPINNER.x, p.z - SPINNER.z), t: clock, moved: 0, dog: d }; return true } return false },
    move(e) { if (hold.what === 'dial') { const a = angleAt(e, onClock(0, .98, .45)), by = Math.atan2(Math.sin(a - hold.a), Math.cos(a - hold.a)); hold.a = a; raw = clamp(raw + by / Math.PI * 30, 0, MAX); const v = Math.round(raw); if (Math.abs(raw - value) > .56 && v !== value) { play('click', Math.abs(v - value), v, v > value); value = v; ui() } } else if (hold.what === 'spin') { const p = planeAt(e, .6); if (!p) return; const a = Math.atan2(p.x - SPINNER.x, p.z - SPINNER.z), by = Math.atan2(Math.sin(a - hold.a), Math.cos(a - hold.a)), gone = Math.max(.008, clock - hold.t); hold.a = a; hold.t = clock; hold.moved += Math.abs(by); s.turn += by; s.w = clamp(s.w * .5 + by / gone * .95, -12, 12) } },
    up() { if (hold.what === 'spin' && hold.moved < .08) { if (hold.dog) this.off(hold.dog); else s.w = clamp(s.w + (s.w < 0 ? -3 : 3), -11, 11) } ui() },
    start() { if (!value) { play('notYet'); return say('Turn the timer first') } s.mode = 'run'; left = s.total = value; play('start'); play('bell', .8); cam = null; const [a, k, p] = dogs; this.ride(a); go(k, V(RECESS - 1.1, LAWN, 3), .3); go(p, V(RECESS + 5.6, LAWN, .9), -.5); ui() },
    ride(d) { d.busy = 'ride'; const slot = [0, 1, 2].find(i => !s.riders.some(r => r.slot === i)); d.slot = slot; s.riders.push(d); go(d, V(SPINNER.x + .4, LAWN, SPINNER.z + 3), Math.PI, () => { d.free = false; d.hop = 0; d.from = d.root.position.clone() }) },
    off(d) { s.riders = s.riders.filter(r => r !== d); d.busy = 'hop'; d.on = false; const a = d.root.position.clone(), to = V(SPINNER.x + rnd(-1.4, 1.8), LAWN, SPINNER.z + 3.5); carry(d.root, to, { dur: .5, arc: .8, then: () => { d.free = true; d.busy = null; go(d, to) } }); play('bark', d.voice) },
    slide(d) { d.busy = 'slide'; const foot = SLIDE.clone().add(V(-2.4, .03, .1)); go(d, [SLIDE.clone().add(V(-2.7, .03, 1.6)), foot], Math.PI / 2, () => { d.free = false; d.root.rotation.set(-.6, Math.PI / 2, 0); for (let i = 0; i < 5; i++) later(.12 + i * .13, () => play('step', i)); carry(d.root, SLIDE.clone().add(V(-.15, 2.68, 0)), { dur: .85, arc: .25, then: () => { d.root.rotation.x = 0; d.go = -.35 } }) }) },
    fetch(d) { d.busy = 'fetch'; const x = clamp(s.ball.to.x, RECESS - 7, RECESS + 7.6); go(d, V(x - .3, LAWN, s.ball.to.z), 0, () => { s.ball = null; s.mouth = d; go(d, V(RECESS - .7, LAWN, 2.4), .3, () => { s.mouth = null; T.Ball.position.set(d.root.position.x + 1, LAWN + .36, d.root.position.z + .5); play('boing', .5); play('bark', d.voice); d.busy = null }) }) },
    tap(e) { if (s.mode !== 'run' || over) return; const pick = (x, ...not) => dogs.filter(d => !d.busy).sort((a, b) => Math.abs(a.root.position.x - x) - Math.abs(b.root.position.x - x))[0]
      if (near(e, T.Ball.position, .75) && !s.ball && !s.mouth) { const d = pick(RECESS); if (!d) return; const right = Math.random() < .6, to = V(right ? RECESS + rnd(4.5, 7) : RECESS - rnd(5.6, 6.8), LAWN + .36, rnd(2.2, 3.4)); s.ball = { t: 0, from: T.Ball.position.clone(), to }; play('boing'); return this.fetch(d) }
      const d = dogAt(e); if (d && !d.busy) { if (s.riders.length < 3) { play('bark', d.voice); this.ride(d) } return }
      if ([V(0, 2.6, 0), V(-1.2, 1.3, 0), V(1.8, 1.8, 0), V(3.4, .7, 0), V(0, 1.2, 0)].some(p => near(e, SLIDE.clone().add(p), 1))) { let d = pick(SLIDE.x - 2); if (!d) return play('put'); this.slide(d) } },
    do() { left = Math.min(left, .001) },
    tick(dt) { if (s.mode !== 'run') return; s.turn += (hold?.what === 'spin' ? 0 : s.w * dt); if (hold?.what === 'spin') s.w *= Math.exp(-dt * 6); s.w *= Math.exp(-dt * .42); if (Math.abs(s.w) < .05 && !hold) s.w = 0; const notch = Math.floor(s.turn / (Math.PI / 12)); if (notch !== s.tick) { if (clock > bumps) { bumps = clock + .012; play('click', 1, notch % 6 ? 1 : 5, true, .75) } s.tick = notch }
      T.Spinner.rotation.y = s.turn; for (const d of s.riders) if (!d.free) { const a = s.turn + d.slot * 2.094 + .52, seat = V(SPINNER.x + Math.sin(a) * 1.25, SPINNER.y + .55, SPINNER.z + Math.cos(a) * 1.25); d.hop = Math.min(1, d.hop + dt / .45); d.root.position.lerpVectors(d.from, seat, ease(d.hop)); d.root.position.y += Math.sin(d.hop * Math.PI) * .7; d.root.rotation.set(0, a + Math.PI / 2 * (s.w < 0 ? -1 : 1), clamp(s.w * .03, -.25, .25)) }
      for (const d of dogs) if (d.go !== undefined) { const was = d.go; d.go += dt * (d.go < 0 ? 1 : 1.15 + d.go * 1.5); if (was < 0 && d.go >= 0) play('slide'); if (d.go > 0) { const P = [[.1, 2.68], [.55, 2.64], [1.2, 2.32], [2.1, 1.54], [3, .84], [3.8, .48], [4.7, .42]], k = Math.min(.9999, d.go) * (P.length - 1), i = Math.floor(k), f = k - i, [x0, y0] = P[i], [x1, y1] = P[i + 1]; d.root.position.set(SLIDE.x + x0 + (x1 - x0) * f, SLIDE.y + y0 + (y1 - y0) * f, SLIDE.z); const tilt = Math.atan2(y0 - y1, x1 - x0); d.root.rotation.set(0, Math.PI / 2, 0); d.root.rotateX(tilt * .9) } if (d.go >= 1) { delete d.go; const to = SLIDE.clone().add(V(6, .03, .9)); d.root.rotation.set(0, Math.PI / 2, 0); carry(d.root, to, { dur: .4, arc: .4, then: () => { d.free = true; d.busy = null; play('bark', d.voice); go(d, V(RECESS + 5.6, LAWN, 1.2), -.5) } }) } }
      if (s.ball && s.ball.t < 1) { const b = s.ball, was = b.t; b.t = Math.min(1, b.t + dt / 1.15); const p = T.Ball.position; p.lerpVectors(b.from, b.to, b.t); const h = b.t < .55 ? Math.sin(b.t / .55 * Math.PI) * 3 : b.t < .82 ? Math.sin((b.t - .55) / .27 * Math.PI) * 1.1 : Math.sin((b.t - .82) / .18 * Math.PI) * .35; p.y = LAWN + .36 + h; T.Ball.rotation.z -= dt * 9; for (const t of [.55, .82]) if (was < t && b.t >= t) play('boing', .6) }
      if (s.mouth) { s.mouth.head.getWorldPosition(T.Ball.position); const r = s.mouth.root.rotation.y; T.Ball.position.add(V(Math.sin(r) * .75, -.15, Math.cos(r) * .75)) }
      if (!over) { left = Math.max(0, left - dt); const v = Math.ceil(left - 1e-6); if (v !== value) { value = v; if (v > 0 && v <= 3) play('beep'); ui() } if (!s.shot && left < s.total * .6) { s.shot = true; keep() } if (!left) { play('bell'); hold = null; finish(2.6); ui() } } } },
  // ----- Going home on the bus -----
  home: { get view() { return s.mode === 'drive' ? 'ride' : s.mode === 'there' ? 'home' : 'stop' },
    enter() { s.mode = 'packs'; s.packs = [...dogs].sort(() => Math.random() - .5); gather([V(STOP - 5, 0, .5), V(STOP - 2.6, 0, .5), V(STOP - .2, 0, .5)]); s.speed = 0; T.Bus.visible = T.BusDoor.visible = T.WheelA.visible = T.WheelB.visible = true; T.Bus.position.set(STOP - 34, 0, BUSZ); s.door = 0; s.open = 0; this.pack() },
    pack() { const d = s.packs[s.n]; if (!d) { s.mode = 'come'; s.wait = false; ui(); return } const m = add(T.Pack.clone(), V(STOP - 2.6, 0, 7), 1.05); m.material = paint.clone(); m.material.color.set(PACK[d.name]); const tag = sheet(256, 96, .74, .28); tag.draw(d.name, (x, w, h) => { x.fillStyle = '#fff'; round(x, 2, 2, w - 4, h - 4, 26); x.fillStyle = '#22304a'; fitText(x, d.name, 66, w - 30); x.fillText(d.name, w / 2, h / 2 + 4) }); tag.mesh.position.set(0, .72, .29); m.add(tag.mesh); s.pack = m; s.wait = true; carry(m, V(STOP - 2.6, 0, 2.9), { dur: .6, arc: .8, then: () => { play('put'); s.wait = false } }); ui() },
    say: () => over ? 'Home sweet home!' : s.mode === 'packs' ? "Whose backpack is this?" : s.mode === 'come' ? 'Here comes the bus!' : s.mode === 'board' ? s.n < 3 ? 'All aboard! Tap a dog' : 'Close the door' : s.mode === 'ready' ? 'Drive the bus home' : s.mode === 'drive' ? 'Beep, beep! On the way home' : s.n < 3 ? 'We are home! Tap the bus door' : 'Home sweet home!',
    tools: () => s.mode === 'board' && s.n > 2 && !s.wait ? [['close', 'Close the door']] : s.mode === 'ready' ? [['drive', 'Drive']] : s.mode === 'drive' ? [['horn', 'Beep!']] : [], todo: () => s.mode === 'board' && s.n < 3 && !s.wait ? (d => d ? [d.root.position.clone().add(V(0, 1.2, 0)), .8] : null)(dogs.find(d => !d.seated)) : s.mode === 'there' && s.n < 3 && !s.wait ? [V(busAt() + 2.75, 2, -.6), .95] : null,
    tap(e) { if (over || s.wait) return; const d = dogAt(e)
      if (s.mode === 'packs' && d) { if (d !== s.packs[s.n]) { play('notYet'); trick(d, 'Tilt'); return say(`That is ${d.name}. Read the name`) } s.wait = true; s.n++; play('ready'); const m = s.pack; d.pack = m; const p = d.root.position; carry(m, p.clone().add(V(0, 1.35 * d.size, -.45)), { dur: .5, arc: 1, size: .8, then: () => { d.root.attach(m); loose = loose.filter(o => o !== m); m.position.set(0, 1.12, -.42); m.rotation.set(-1.35, Math.PI, 0); m.scale.setScalar(.72 / d.size); play('plop'); play('bark', d.voice); trick(d, 'Wiggle'); later(.6, () => this.pack()) } }); return ui() }
      if (s.mode === 'board' && d && !d.seated) { s.wait = true; d.seated = true; const i = s.n++, step = V(busAt() + 2.75, 0, .5); play('bark', d.voice); go(d, step, Math.PI, () => { d.free = false; carry(d.root, V(busAt() + 2.75, .85, BUSZ + .7), { dur: .4, arc: .5, then: () => { play('step', i); d.root.visible = false; later(.35, () => { d.root.visible = true; T.Bus.attach(d.root); d.root.position.set(1.55 - i * SEAT, 1.5, .25); d.root.scale.setScalar(.8 * d.size); d.root.rotation.set(0, .55, 0); s.wait = false; play('put', i); if (d.pack) d.pack.visible = false; ui() }) } }) }); return ui() }
      if (s.mode === 'there' && s.n < 3 && (near(e, V(busAt() + 2.75, 2, -.6), 1.3) || near(e, V(busAt(), 2.4, -.6), 2.6))) { const i = s.n++, d = s.order[i], x = HOME + [-1.6, 2.6, 6.8][dogs.indexOf(d)]; scene.attach(d.root); d.root.scale.setScalar(d.size); d.root.rotation.set(0, 0, 0); if (d.pack) d.pack.visible = true; d.root.position.set(busAt() + 2.75, .85, BUSZ + .7); d.seated = false; play('bark', d.voice); s.wait = true; carry(d.root, V(busAt() + 2.75, 0, .5), { dur: .4, arc: .5, then: () => { d.free = true; s.wait = false; go(d, [V(busAt() + 6.6, 0, .4), V(x, 0, -5.1)], 0, () => { play('yum'); trick(d, 'Wiggle'); s.in = (s.in || 0) + 1; if (s.in > 2) { keep(); play('won'); for (const q of dogs) q.yay = true; finish(3.4) } }); ui() } }); ui() } },
    do(k) { if (k === 'close') { s.open = 0; play('air'); s.mode = 'ready' } if (k === 'drive') { s.mode = 'drive'; play('start'); s.t = 0; s.x0 = busAt() } if (k === 'horn') { play('horn'); for (const d of dogs) if (Math.random() < .5) play('bark', d.voice) } ui() },
    tick(dt) { const b = T.Bus.position, was = b.x; if (s.mode === 'come' && !s.here) { b.x += (STOP - 1 - b.x) * Math.min(1, dt * 1.5) + dt * .6; if (!s.beeped && b.x > STOP - 14) { s.beeped = true; play('horn') } if (b.x > STOP - 1.1) { b.x = STOP - 1; s.here = true; s.n = 0; play('air'); s.open = 1; later(.7, () => { s.mode = 'board'; ui() }) } }
      if (s.mode === 'drive') { s.t = Math.min(1, s.t + dt / 11); const t = s.t, k = t < .2 ? t * t / .32 : t > .8 ? 1 - (1 - t) ** 2 / .32 : (t - .1) / .8; b.x = s.x0 + (HOME - 9.5 - s.x0) * clamp(k, 0, 1); duskWant = t; if (t >= 1) { s.order = [...dogs].sort((a, b) => b.root.position.x - a.root.position.x); s.mode = 'there'; s.n = 0; s.open = 1; play('air'); ui() } }
      s.speed = (b.x - was) / Math.max(dt, .001); s.door += (s.open - s.door) * Math.min(1, dt * 6); if (!calm && s.speed > .5) b.y = Math.abs(Math.sin(clock * 9)) * .035; else b.y = 0 } },
}
let shake = 0

// ---------- Finger ----------
let touchId = null
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), level0 = new THREE.Plane(V(0, 1, 0), 0), spot = V(0, 0, 0)
const onScreen = p => { const q = p.clone().project(camera); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight } }
/** Is the finger within r (world units) of a point? Never less than a fingertip on screen */
const near = (e, p, r) => { const a = onScreen(p), b = onScreen(p.clone().add(V(r, 0, 0))); return Math.hypot(e.clientX - a.x, e.clientY - a.y) < Math.max(32, Math.abs(b.x - a.x)) }
const angleAt = (e, p) => { const c = onScreen(p); return Math.atan2(e.clientX - c.x, c.y - e.clientY) }
/** Where the finger points on a level surface at height y */
const planeAt = (e, y) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); level0.constant = -y; return ray.ray.intersectPlane(level0, spot) ? spot.clone() : null }
canvas.addEventListener('pointerdown', e => {
  if (touchId !== null && e.pointerType !== 'mouse') return; touchId = e.pointerId; try { canvas.setPointerCapture(e.pointerId) } catch {} wake(); hold = null; const d = dogAt(e)
  if (S1?.down?.(e)) return; const n = moving.length, was = heardAll(); if (!over) S1?.tap?.(e); if (d && n === moving.length && was === heardAll() && d.free && !d.path) { trick(d); play('bark', d.voice) }
})
const heardAll = () => Object.values(heard).reduce((a, b) => a + b, 0)
canvas.addEventListener('pointermove', e => { if (e.pointerId === touchId && hold) S1?.move?.(e) })
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => { if (e.pointerId !== touchId) return; touchId = null; if (hold) S1?.up?.(e); hold = null; if (part) ui() })
for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault())

// ---------- Every frame ----------
function tick(dt) {
  clock += dt; carryAll(dt); if (bell && (bell -= dt) <= 0) { bell = 0; afterBell() } if (!S1) return
  S1.tick?.(dt); if (over && (over -= dt) <= 0) { over = 0; const id = part; if (id !== 'home') duskWant = 0; const at = dogs.map(d => d.root); leave(); for (const d of dogs) { if (d.pack) { d.root.remove(d.pack); d.pack = null } } stamping = done.has(id) ? null : id; gather(MENU()); cam = null; schedule('Good job!', stamping ? 'Stamp it!' : 'What next?'); if (!stamping && !NEXT()) { bell = .1; bellFor = 'end' } }
}
const shotOf = id => { const c = document.createElement('canvas'), W = canvas.width, H = canvas.height, k = Math.min(W, H) * .82, dpr = renderer.getPixelRatio(), free = views[S1.view].free, x = clamp((free[0] + free[1]) / 2 * dpr - k / 2, 0, W - k), y = clamp((free[2] + free[3]) / 2 * dpr - k / 2, 0, H - k); c.width = c.height = 300; c.getContext('2d').drawImage(canvas, x, y, k, k, 0, 0, 300, 300); photos[id] = c }
function draw(dt) {
  const f = k => Math.min(1, dt * k); dogs.forEach((d, i) => moveDog(d, dt, i))
  board.mesh.visible = part === 'learn'; { const inside = ['play', 'learn', 'lunch'].includes(part); T.Room.visible = T.Class.visible = T.Table.visible = inside; T.Ground.visible = T.Outside.visible = !inside; for (const o of desks) o.visible = inside }
  if (part === 'lunch') { crumbMesh.count = crumbs.length; crumbs.forEach((c, i) => { c.k = Math.min(1, c.k + dt * 3); tmp.position.set(c.x, 1.0 + c.r * .5, c.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(c.r * c.k); tmp.updateMatrix(); crumbMesh.setMatrixAt(i, tmp.matrix) }); crumbMesh.instanceMatrix.needsUpdate = true; const v = T.Vacuum; if (v.visible) { v.rotation.y += ((hold?.at ? .12 * Math.sin(clock * 5) : 0) - v.rotation.y) * f(8); v.rotation.x = s.vac && !calm ? .012 * Math.sin(clock * 70) : 0 } }
  if (T.Bus.visible) { const b = T.Bus.position; T.BusDoor.position.set(b.x + 2.05 - .62 * (s.door || 0), b.y, BUSZ + 1.27 + .1 * (s.door || 0)); for (const [w, x] of [[T.WheelA, -2.4], [T.WheelB, 4.2]]) { w.position.set(b.x + x, .62, BUSZ + 1.25); w.rotation.z = -b.x / .62 } T.BusDoor.scale.x = 1 - .55 * (s.door || 0) }
  if (soundOn && sounds) { sounds.level('vacuum', part === 'lunch' && s.vac ? 1 : 0); sounds.level('spin', part === 'recess' && s.mode === 'run' ? clamp(Math.abs(s.w) / 9, 0, 1) : 0); sounds.engine(part === 'home' && ['come', 'board', 'ready', 'drive', 'there'].includes(s.mode) ? .12 + clamp((s.speed || 0) / 6, 0, 1) * .88 : 0) }
  // timer
  const running = part === 'recess' && s.mode === 'run'; shownDial += (value * 6 - shownDial) * f(38); T.TimerDial.rotation.z = -shownDial * Math.PI / 180; startK += (0 - startK) * f(7); T.TimerStart.position.z = .26 - .05 * startK; drawScreen(value, running ? '#ffb27a' : '#8ff5e4')
  const todo = !over && S1?.todo?.() || null; halo.visible = !!todo && !snap; if (todo) { halo.position.copy(todo[0]); halo.rotation.x = -(cam?.tilt || .3); halo.scale.setScalar(todo[1] * (1 + (calm ? 0 : .05 * Math.sin(clock * 4)))); halo.material.opacity = .6 + (calm ? 0 : .35 * Math.sin(clock * 4)) }
  if (bits.visible) { bitData.forEach((b, i) => { b.y = Math.max(.06, b.y - b.s * dt * 2); b.r += dt * 2.4; tmp.position.set(b.x + Math.sin(b.r) * .3, b.y, b.z); tmp.rotation.set(b.y > .07 ? b.r : Math.PI / 2, b.r * .7, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); bits.setMatrixAt(i, tmp.matrix) }); bits.instanceMatrix.needsUpdate = true }
  dusk += (duskWant - dusk) * f(1); scene.background.lerpColors(SKY, SUNSET, dusk); sun.color.set(0xfff3e0).lerp(new THREE.Color(0xffb27a), dusk * .8); hemi.intensity = 2.55 - .5 * dusk; shake *= Math.exp(-dt * 5)
  moveCamera(dt); renderer.render(scene, camera); if (snap) { shotOf(snap.id); snap = null; play('photo'); $('flash').animate([{ opacity: .45 }, { opacity: 0 }], 260) }
}

// ---------- Camera: each place has a view that fills the space the words and buttons leave free ----------
const inset = side => parseFloat(getComputedStyle($('safe'))[`padding${side}`]) || 0; let views = {}, cam = null
function fit(points, free, tilt) {
  const back = V(0, Math.sin(tilt), Math.cos(tilt)), mid = points.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(points.length); camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
  for (let d = 5; d < 200; d += .25) { camera.position.copy(mid).addScaledVector(back, d); camera.rotation.set(-tilt, 0, 0); camera.updateMatrixWorld(); const p = points.map(onScreen), xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    if (points.some(q => q.clone().sub(camera.position).dot(back) > -1.5) || x1 - x0 > free[1] - free[0] || y1 - y0 > free[3] - free[2]) continue; return { p: camera.position.clone(), x: (x0 + x1 - free[0] - free[1]) / 2, y: (y0 + y1 - free[2] - free[3]) / 2, tilt, free } }
}
function moveCamera(dt) {
  const want = views[S1?.view || 'menu']; if (!want) return; const slide = S1?.view === 'ride' ? busAt() + 1 : 0; if (!cam || !dt) cam = { ...want, p: want.p.clone().add(V(slide, 0, 0)) }
  const f = 1 - Math.exp(-dt * 3.2); cam.p.lerp(want.p.clone().add(V(slide, 0, 0)), slide ? 1 - Math.exp(-dt * 5) : f); for (const k of ['x', 'y', 'tilt']) cam[k] += (want[k] - cam[k]) * f; const r = calm ? 0 : .09 * shake
  camera.position.copy(cam.p); camera.position.x += Math.sin(clock * 61) * r; camera.position.y += Math.sin(clock * 53) * r; camera.rotation.set(-cam.tilt, 0, 0); camera.setViewOffset(innerWidth, innerHeight, cam.x, cam.y, innerWidth, innerHeight); camera.updateMatrixWorld(); sun.position.set(cam.p.x - 7, 17, 11); sun.target.position.set(cam.p.x, 0, 0)
}
function size() {
  const W = innerWidth, H = innerHeight, short = H <= 500, slim = W <= 700 && !short, wide = W > H; renderer.setSize(W, H, false)
  const l = inset('Left') + 8, r = W - inset('Right') - 8, t = short ? 8 : (slim ? 160 : 122) + inset('Top'), b = H - inset('Bottom') - (short ? 8 : 100), free = short ? [l + W * .27, r - 112, t, b] : [l, r, t, b], box = (x, a, c, y0, y1, z0, z1) => [V(x + a, y0, z0), V(x + c, y0, z0), V(x + a, y1, z1), V(x + c, y1, z1)]
  views = { play: fit(box(PLAY, -4.2, 4.2, 0, 6.6, 4.4, .6), free, .3), learn: fit(box(LEARN, -4.1, 4.1, .05, 5.8, .9, -4.4), free, .16), lunch: fit(box(LUNCH, -3.9, 3.9, 0, 3.8, 3.5, -1.8), free, .42), clock: fit([V(CLOCK.x - 4.4, 0, 1), V(CLOCK.x + 1.5, 0, 1), V(CLOCK.x, 2.9, -1.6)], free, .2), yard: fit(box(RECESS, -6.4, 7.6, .1, 4.2, 3.6, -2.4), free, .34), stop: fit(box(STOP, wide ? -6.4 : -6, wide ? 5 : 4.6, 0, 4.4, 3.4, -2), free, .24), ride: fit(box(0, wide ? -8 : -5.6, wide ? 8 : 5.6, 0, 4.4, .6, -2), free, .16), home: fit(box(HOME, wide ? -12.6 : -8.8, wide ? 8.8 : 8.4, 0, 4.8, 1, -7), free, .26), menu: fit(box(STOP, -5, 5, 0, 7.6, 2.6, -7), [l, r, short ? 60 : H * .16, H - (short ? 150 : wide ? 290 : 420)], .14) }; cam = null
}
addEventListener('resize', size)

let last = 0; const frame = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick(dt); draw(dt || .001) }, load = n => new Promise((ok, no) => new GLTFLoader().load(n === 'school' ? './school.glb' : `../robot/${n}.glb`, ok, undefined, no))
Promise.all(['school', 'khaan', 'alii', 'pisa'].map(load)).then(([g, ...d]) => {
  g.scene.traverse(o => { if (o.isMesh) { o.material = paint; o.castShadow = o.receiveShadow = true } }); for (const o of [...g.scene.children]) { T[o.name] = o; scene.add(o) } T.Room.castShadow = T.Ground.castShadow = false
  for (const n of ['Desk', 'Tray', 'Basket', 'Sandwich', 'Apple', 'Cookie', 'Vacuum', 'Block', 'Pack', 'Ball', 'Bus', 'BusDoor', 'Wheel']) T[n].visible = false
  blockGeo = T.Block.geometry.clone().translate(0, -.4, 0)      // blocks turn around their middle
  for (let i = 0; i < 3; i++) { const o = T.Desk.clone(); o.visible = true; o.position.set(LEARN + (i - 1) * 2.9, 0, .25); scene.add(o); desks.push(o) } T.Table.position.set(LUNCH, 0, 0); T.Spinner.position.copy(SPINNER); T.SpinnerFoot.position.copy(SPINNER); T.Slide.position.copy(SLIDE); T.WheelA = T.Wheel.clone(); T.WheelB = T.Wheel.clone(); scene.add(T.WheelA, T.WheelB); T.TimerDial.position.set(0, .98, .24); T.TimerStart.position.set(.62, 2.16, .26); clockGroup.add(T.Timer, T.TimerDial, T.TimerStart)
  const clips = d[0].animations, spots = MENU(); dogs = [['Alii', d[1], .8, 1.25], ['Khaan', d[0], .88, 1], ['Pisa', d[2], .88, .72]].map(([name, gl, k, voice], i) => { const root = gl.scene; root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); scene.add(root); root.scale.setScalar(k); root.position.copy(spots[i]); return { name, root, size: k, voice, lean: 0, eat: false, free: true, face: 0, head: root.getObjectByName('Head'), moves: makeMoves(root, clips, calm), muzzle: makeMuzzle(root), lift: 0 } })
  leave(); size(); schedule('Dog School Club', 'Ring the bell for playtime'); document.body.classList.remove('loading'); renderer.setAnimationLoop(frame)
}).catch(e => { console.error(e); $('line').textContent = 'Could not load. Please reload the page.' })

// For tests: read the state, or ask where things are on screen
window.school = { get playing() { return !!part }, get part() { return part }, get s() { return s }, get over() { return over }, get value() { return value }, get left() { return left }, set left(v) { left = v }, get busy() { return moving.length }, get done() { return [...done] }, get photos() { return Object.keys(photos) }, get crumbs() { return crumbs.length }, get dogs() { return dogs }, V, heard, level, info: renderer.info,
  at: (x, y, z) => onScreen(V(x, y, z)), dog: i => onScreen(dogs[i].root.getWorldPosition(V(0, 0, 0)).add(V(0, 1.2, 0))), dial: () => { const c = onClock(0, .98, .45); return { ...onScreen(c), r: onScreen(c.clone().add(V(.5, 0, 0))).x - onScreen(c).x } }, startAt: () => onScreen(onClock(.62, 2.16, .35)) }
