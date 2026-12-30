// Dog Vet: pick a dog, drive to the vet, do each step of the visit, and drive home. The kit does the stage, dogs, sounds and photos.
// A visit is a row of steps (visit.js); each has an entry in PARTS: view, enter, say, and maybe sum, help, tools, todo, down, move, up, tap, do, tick.
import { makeAudio } from '../kit/audio.js'
import { clearTable, DOG_FILES, makeDogs, SPEED } from '../kit/dogs.js'
import { makeMotion } from '../kit/motion.js'
import { fitText, round, sheets } from '../kit/sheet.js'
import { readAloud } from '../kit/speak.js'
import { $, calm, clamp, lam, makeStage, rnd, say, show, story as tellStory, THREE, V } from '../kit/stage.js'
import { progress } from '../kit/progress.js'
import { turns } from '../kit/turns.js'
import { makeSounds } from './sound.js'
import { gap, makeVisit, MAX, SPOTS, STEPS } from './visit.js'

const SCALE = -10, TABLE = 0, PILLS = 10, HOUSE = 50, VET = 92, TOP = 1.12, ROAD = -1.6, PARK = { home: HOUSE + 1.6, vet: VET - 4.4 }       // the places, along x, as in blender/vet.py. The floor is y = 0
const DIAL = V(SCALE, 3.85, -.96), JAR = V(PILLS - 1.7, 1, .15), BOTTLE = V(PILLS + 1.25, 1, .15), MENU = [V(HOUSE - 3.1, 0, 1.3), V(HOUSE - .5, 0, 1.7), V(HOUSE + 2.1, 0, 1.3)], WAIT = [V(HOUSE - 4.2, 0, -4.3), V(HOUSE - 2.5, 0, -4.5)]
const BEAT = { Alii: .62, Khaan: .76, Pisa: .95 }, BEATS = 10, SIDE = 1.2        // a small dog's heart is quicker

// ---------- Scene ----------
const stage = makeStage({ bright: 2.5, sunny: 1.7, reach: 11, sunFrom: [-6, 16, 11], tops: [168, 126] }), { scene, onScreen, near, planeAt, wallAt } = stage, motion = makeMotion(), sheet = sheets(scene), { carry, later } = motion
const audio = makeAudio('vet-sound', makeSounds, () => part), { play, wake, heard } = audio
let T = {}, dogs = [], wheels = []
const face = sheet(560, 560, 2.3, 2.3), chart = sheet(420, 330, 2.2, 1.73), trace = sheet(440, 224, 2.14, 1.08), label = sheet(320, 200, .86, .54), heartPic = sheet(200, 200, 1, 1, true)
face.mesh.position.copy(DIAL); chart.mesh.position.set(TABLE - 1.5, 3.62, -3.25); trace.mesh.position.set(TABLE + 1.35, 3.74, -2.97); label.mesh.position.set(BOTTLE.x, 1.62, BOTTLE.z + .57)
const bottle = new THREE.Mesh(new THREE.CylinderGeometry(.54, .54, 1.3, 40, 1, true), new THREE.MeshPhongMaterial({ color: 0xffa24a, transparent: true, opacity: .42, shininess: 90, side: THREE.DoubleSide, depthWrite: false })); bottle.position.copy(BOTTLE).setY(1.66); scene.add(bottle)
const jarGlass = new THREE.Mesh(new THREE.CylinderGeometry(.8, .74, .7, 40, 1, true), new THREE.MeshPhongMaterial({ color: 0xd8f0f7, transparent: true, opacity: .45, shininess: 90, side: THREE.DoubleSide, depthWrite: false })); jarGlass.position.copy(JAR).setY(1.37); scene.add(jarGlass)
const base = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .05, 40), lam(0xffa24a)), heap = new THREE.Group(); base.position.copy(BOTTLE).setY(1.03); scene.add(base, heap)
const tubeMat = lam(0x2b3a55), tube = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat); tube.visible = false; tube.frustumCulled = false; scene.add(tube)
const plaster = new THREE.Mesh(new THREE.CircleGeometry(.13, 24), new THREE.MeshBasicMaterial({ color: 0xffd257, side: THREE.DoubleSide }))
face.draw('dial', (x, w) => {                                  // the dial: 0 to 40 pounds, once around with a gap at the bottom
  const c = w / 2; x.fillStyle = '#fffdf7'; x.beginPath(); x.arc(c, c, c - 4, 0, 7); x.fill()
  for (let i = 0; i <= MAX; i++) { const a = turnOf(i), big = i % 10 === 0, five = i % 5 === 0, s = Math.sin(a), k = -Math.cos(a), r = c - 16, l = big ? 40 : five ? 30 : 18; x.strokeStyle = five ? '#22304a' : '#7f8da0'; x.lineWidth = big ? 9 : five ? 6 : 4; x.beginPath(); x.moveTo(c + s * r, c + k * r); x.lineTo(c + s * (r - l), c + k * (r - l)); x.stroke(); if (five) { x.fillStyle = '#22304a'; x.font = `800 ${big ? 54 : 36}px ui-rounded, system-ui, sans-serif`; x.fillText(i, c + s * (r - 74), c + k * (r - 74) + 3) } }
  x.fillStyle = '#7f8da0'; x.font = '800 34px ui-rounded, system-ui, sans-serif'; x.fillText('pounds', c, c + 150)
})
function turnOf(pounds) { return (pounds / MAX - .5) * Math.PI * 1.62 }

// ---------- The visit ----------
let part = null, P1 = null, s = {}, si = -1, clock = 0, over = 0, hold = null, pet = null, visit = null, math = false, snap = null, photos = [], loose = [], lastSpot = null, bumps = 0
let needle = 0, spin = 0, weigh = 0, rolled = 0, carWas = 0, speed = 0, drip = null, bit = null
let mode = 'just'; try { mode = localStorage.getItem('vet-mode') === 'math' ? 'math' : 'just' } catch {}
const level = { weight: 0, note: 0, pills: 0 }, track = progress('vet', level), seen = new Set()        // harder after each one solved; kept for this sitting (kit/progress.js)
const add = (o, at, size = 1) => { scene.add(o); loose.push(o); o.position.copy(at); o.scale.setScalar(size); o.visible = true; return o }, copy = (n, at, size) => add(T[n].clone(), at, size)
const TOOLS = ['Listen', 'Syringe', 'Plunger', 'Tweezers', 'Roll', 'Brush', 'Drops', 'Dish', 'Lid'], hide = (...n) => { for (const k of n) T[k].visible = false }
const fetchTool = (n, to, dx = 6) => { const o = T[n]; o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.set(to.x + dx, to.y + 1, to.z); carry(o, to, { dur: .7, arc: .4 }) }
const putAway = (...n) => { for (const k of n) motion.away(T[k], 7) }
const trick = (d, n) => d.moves.trick(n || ['Bark', 'Tilt', 'Wiggle', 'Shake'][Math.floor(Math.random() * 4)])
/** A place on the dog, from its own measures: x to its left, y up, z forward */
const on = (x, y, z) => { pet.root.updateMatrixWorld(true); return pet.root.localToWorld(V(x, y, z)) }, bone = n => { pet.root.updateMatrixWorld(true); return pet.root.getObjectByName(n).getWorldPosition(V(0, 0, 0)) }
const PLACE = { ear: () => bone('EarR').lerp(bone('TipR'), .45).add(V(0, 0, .16)), front: () => bone('PawFR').add(V(0, .1, .16)), back: () => bone('PawBR').add(V(0, .1, .16)), tail: () => bone('Tail').add(V(-.02, .06, .14)) }
const chest = () => on(-.5, .78, .42), shoulder = () => on(-.47, .98, .44)

// ---------- The dogs ----------
function go(d, path, look = 0, then) { d.path = (Array.isArray(path) ? path : [path]).map(p => p.clone()); d.face = look; d.then = then; d.free = true }
/** Put a dog somewhere at once */
function stand(d, at, look = 0) { motion.drop(d.root); if (d.root.parent !== scene) scene.attach(d.root); d.root.scale.setScalar(d.size); d.root.position.copy(at); d.root.rotation.set(0, look, 0); d.path = d.then = null; d.face = look; d.lift = d.lean = 0; d.free = true; d.root.visible = true; d.eat = d.yay = false; d.pose = '' }
function hop(d, at, look, then) { d.free = false; d.path = null; d.face = look; carry(d.root, at, { dur: .55, arc: .8, then: () => { d.free = true; play('put'); then?.() } }) }
function moveDog(d, dt, i) {
  const p = d.root.position, to = d.free && d.path?.[0]; let v = 0; if (d.free) p.y -= d.lift; else d.lift = 0
  if (to) { const x = to.x - p.x, z = to.z - p.z, far = Math.hypot(x, z), last = d.path.length < 2; v = last ? Math.min(SPEED[d.name], far * 3.5 + .6) : SPEED[d.name]; if (far < Math.max(.05, v * dt)) { if (last) { p.x = to.x; p.z = to.z } d.path.shift(); if (!d.path.length) { d.path = null; const f = d.then; d.then = null; f?.() } } else { p.x += x / far * v * dt; p.z += z / far * v * dt; p.y += (to.y - p.y) * Math.min(1, dt * 8); d.aim = Math.atan2(x, z) } }
  const run = v > .7, aim = run ? d.aim : d.face || 0; if (d.root.parent === scene) d.root.rotation.y += Math.atan2(Math.sin(aim - d.root.rotation.y), Math.cos(aim - d.root.rotation.y)) * Math.min(1, dt * (run ? 11 : 6))
  d.lean += ((d.eat ? 1 : 0) - d.lean) * Math.min(1, dt * 7); if (d.free) d.root.rotation.x = d.lean * .1
  const look = d.look, watch = look && !run ? Math.atan2(look.x - p.x, look.z - p.z) - d.root.rotation.y : 0
  d.moves.update(dt, { state: d.yay ? 'won' : part ? 'play' : 'menu', speed: run ? v : 0, watch: Math.atan2(Math.sin(watch), Math.cos(watch)), pose: d.eat ? 'Idle' : d.pose })
  if (d.free) clearTable(d, dt, part === 'pills' && d === pet ? { top: 1.05, edge: -.95 } : null)
}
const others = () => dogs.filter(d => d !== pet), petAt = e => { const p = pet.root.getWorldPosition(V(0, 0, 0)); return near(e, p.clone().add(V(0, 1.5 * pet.size, 0)), .9) || near(e, p.add(V(0, .7 * pet.size, 0)), 1) }       // two dogs may overlap on screen
const dogAt = e => dogs.find(d => { const p = d.root.getWorldPosition(V(0, 0, 0)); return d.root.visible && (near(e, p.clone().add(V(0, 1.5 * d.size, 0)), .85) || near(e, p.clone().add(V(0, .7 * d.size, 0)), .8)) })
/** The dog waits on the exam table, side on, holding still */
function onTable(then) { const d = pet; if (d.root.position.distanceTo(V(TABLE - .1, TOP, -.05)) < .1) { d.pose = 'Idle'; d.face = SIDE; return then() } stand(d, V(TABLE - 6, 0, .9), Math.PI / 2); go(d, V(TABLE - 2.9, 0, .5), Math.PI / 2, () => hop(d, V(TABLE - .1, TOP, -.05), SIDE, () => { d.pose = 'Idle'; later(.45, then) })) }

// ---------- The car ----------
const setWheels = () => { for (const [i, w] of wheels.entries()) w.position.set(i % 2 ? 1.75 : -1.7, .52, i < 2 ? .98 : -.98) }
function parkCar(x, back) { T.Car.visible = true; T.Car.position.set(x, 0, ROAD); T.Car.rotation.y = back ? Math.PI : 0; speed = 0; carWas = x }
/** Into the seat, buckled up */
function inCar(d, then) { d.free = false; const back = T.Car.rotation.y > 1; const p = T.Car.localToWorld(V(-.35, 1.02, 0)); d.face = back ? -1.05 : 1.05; carry(d.root, p, { dur: .65, arc: 1.3, then: () => { seat(d); play('put'); later(.35, () => { play('buckle'); then?.() }) } }) }
function seat(d) { d.free = false; d.path = null; const back = T.Car.rotation.y > 1; d.root.visible = true; d.root.rotation.set(0, back ? -1.05 : 1.05, 0); d.root.scale.setScalar(d.size * .92); T.Car.updateMatrixWorld(true); d.root.position.copy(T.Car.localToWorld(V(-.35, 1.02, 0))); T.Car.attach(d.root); d.pose = 'Sit' }
/** Eases from one place to another; k is 0 to 1 */
const ride = k => k < .2 ? k * k / .32 : k > .8 ? 1 - (1 - k) ** 2 / .32 : (k - .1) / .8
const drive = { tools: () => s.mode === 'go' ? [['horn', 'Beep!']] : [], horn() { play('horn'); play('bark', pet.voice) },
  tick(dt, from, to, then) { if (s.mode !== 'go') return; const was = s.t; s.t = Math.min(1, s.t + dt / 9); T.Car.position.x = from + (to - from) * clamp(ride(s.t), 0, 1); if (was < .5 && s.t >= .5) keep(); if (s.t >= 1) { s.mode = 'there'; play('ready'); then?.(); ui() } } }

const PARTS = {
  // ----- Drive to the vet -----
  ride: { get view() { return s.mode === 'go' ? 'ride' : s.mode === 'there' ? 'vet' : 'house' }, photo: () => `${pet.name} rode to the vet`,
    enter() { s.mode = 'hop'; parkCar(PARK.home); dogs.forEach((d, i) => { if (d === pet) { if (d.root.position.distanceTo(MENU[i]) > 6) stand(d, MENU[i]); go(d, V(HOUSE + .2, 0, 1), 0) } else { const w = WAIT[others().indexOf(d)]; if (d.root.position.distanceTo(w) > 14) stand(d, w); go(d, [V(HOUSE - 4.4, 0, .4), w], .4) } }) },
    say: () => s.mode === 'hop' ? `Time to go! Tap ${pet.name}` : s.mode === 'in' ? 'Buckle up!' : s.mode === 'ready' ? 'Click! Now drive to the vet' : s.mode === 'go' ? 'On the way to the vet' : s.out ? 'Here we are!' : `We are here! Tap ${pet.name}`,
    tools: () => s.mode === 'ready' ? [['drive', 'Drive']] : drive.tools(), todo: () => s.mode === 'hop' && !pet.path ? [pet.root.position.clone().add(V(0, 1.1, 0)), .85] : s.mode === 'there' && !s.out ? [T.Car.position.clone().add(V(-.1, 2, .4)), .85] : null,
    tap(e) { const d = pet; if (!petAt(e)) return; if (s.mode === 'hop') { s.mode = 'in'; play('bark', d.voice); go(d, V(HOUSE + 1.2, 0, .2), 1.05, () => inCar(d, () => { s.mode = 'ready'; ui() })) } else if (s.mode === 'there' && !s.out) { s.out = true; play('buckle'); play('bark', d.voice); scene.attach(d.root); d.root.scale.setScalar(d.size); d.pose = ''; hop(d, V(PARK.vet + 3.4, 0, ROAD), Math.PI / 2, () => go(d, [V(VET, 0, -3), V(VET, 0, -5.4)], Math.PI, () => { play('door'); d.root.visible = false; finish(.7) })) } ui() },
    do(k) { if (k === 'drive') { s.mode = 'go'; s.t = 0; play('start'); for (const d of dogs) if (d !== pet) trick(d, 'Bark') } else drive.horn(); ui() }, tick(dt) { drive.tick(dt, PARK.home, PARK.vet) } },
  // ----- On the scale -----
  scale: { view: 'scale',
    enter() { stand(pet, V(SCALE - 7, 0, .7), Math.PI / 2); s.mode = 'come'; go(pet, V(SCALE - 2.7, 0, .7), .6, () => { s.mode = 'hop'; ui() }) },
    say() { const q = visit.weight; return s.mode === 'come' ? 'First, the scale' : s.mode === 'hop' ? `How big is ${pet.name}? Tap ${pet.name}` : s.mode === 'wait' ? 'Hold still...' : s.mode === 'ask' ? `As a puppy, ${q.was} pounds. How many more now?` : over && math ? `Yes! ${pet.name} grew ${q.count} pounds` : `${pet.name} is ${q.now} pounds!` },
    sum() { const q = visit.weight; return s.mode === 'ask' || s.mode === 'done' && math ? `<span>${q.now}</span> − <span class="o">${q.was}</span> = <span class="q">${s.n || '?'}</span>` : s.mode === 'done' ? `<span class="q">${q.now}</span>` : '' },
    help: () => s.help && s.mode === 'ask' ? dots(visit.weight.now, visit.weight.count) : '', tools: () => s.mode === 'ask' ? [['-1', '−1', !s.n], ['1', '+1', s.n > 39], ['10', '+10', s.n > 30], ['done', 'Done', !s.n]] : s.mode === 'done' ? [['next', 'All set']] : [],
    todo: () => s.mode === 'hop' ? [pet.root.position.clone().add(V(0, 1.1, 0)), .85] : null,
    tap(e) { const d = pet; if (!petAt(e)) return; if (s.mode === 'hop') { s.mode = 'wait'; play('bark', d.voice); hop(d, V(SCALE - .15, .27, 0), SIDE, () => { d.pose = 'Idle'; weigh = visit.weight.now; spin = 14; play('spring') }) } else if (s.mode === 'done' || s.mode === 'ask') { spin += 9; play('spring', .7); trick(d, 'Wiggle') } ui() },
    do(k) { const q = visit.weight; if (k === 'next') { play('ready'); finish(.5); this.off(); return } if (k === 'done') { if (s.n !== q.count) { s.help = true; play('notYet'); ui(); return say(gap(s.n, q.count)) } level.weight++; track.solved(q.was % 10 > q.now % 10 ? 'borrow' : 'minus', !s.help); s.mode = 'done'; play('ready'); trick(pet, 'Wiggle'); over = 2.2; later(1.7, () => this.off()); return ui() } s.n = clamp(s.n + +k, 0, 40); play('click', 1, s.n); ui() },
    off() { weigh = 0 }, tick() { if (s.mode === 'wait' && weigh && Math.abs(needle - weigh) < .35 && Math.abs(spin) < .7) { needle = weigh; spin = 0; s.mode = math ? 'ask' : 'done'; play('ready'); ui() } } },
  // ----- What hurts? Find it and make it better -----
  sore: { view: 'table', photo: () => ({ ear: 'We put drops in the ear', front: 'We fixed the front paw', back: 'We fixed the back paw', tail: 'We fixed the tail' })[visit.note.spot],
    enter() { s.mode = 'come'; onTable(() => { s.mode = 'find'; ui() }) },
    say() { const spot = SPOTS[visit.note.spot].say; return s.mode === 'come' ? 'Up on the table' : s.mode === 'find' ? s.fine ? `The ${s.fine} is fine. Read it again` : math ? `What needs help? Tap it on ${pet.name}` : `The ${spot} hurts. Tap it` : s.mode === 'pull' ? 'Pull it out, nice and slow' : s.mode === 'drops' ? `Three ear drops. Tap the ear` : s.mode === 'wrap' ? 'Now wrap it up. Rub around the paw' : s.mode === 'brush' ? 'Now brush the tail' : over ? 'All better!' : 'Here come the tools' },
    help: () => math && ['come', 'find'].includes(s.mode) ? visit.note.lines.map(l => `<p>${l}</p>`).join('') : '', sum: () => ['drops', 'wrap', 'brush'].includes(s.mode) && s.n ? `<span class="q">${s.n}</span>` : '', tools: () => math && s.mode === 'find' && window.speechSynthesis && audio.on ? [['read', 'Read to me']] : [],
    todo: () => motion.busy || hold ? null : s.mode === 'find' ? math && !s.show ? null : [PLACE[visit.note.spot](), .5] : ['pull', 'drops', 'wrap', 'brush'].includes(s.mode) ? [PLACE[visit.note.spot](), .5] : null,
    do() { readAloud(visit.note.lines.join(' ')) },
    tap(e) {
      const spot = visit.note.spot, at = PLACE[spot]()
      if (s.mode === 'find') { const k = Object.keys(SPOTS).map(k => [k, PLACE[k]()]).map(([k, p]) => { const q = onScreen(p); return [k, Math.hypot(q.x - e.clientX, q.y - e.clientY), near(e, p, .52)] }).filter(k => k[2]).sort((a, b) => a[1] - b[1])[0]?.[0]; if (!k) return
        if (k !== spot) { s.miss = (s.miss || 0) + 1; s.show = s.miss > 1; play('notYet'); trick(pet, 'Tilt'); s.fine = SPOTS[k].say; return ui() }
        readAloud(); if (math) { if (!s.miss) level.note++; track.solved('read', !s.miss) } play('ready'); s.mode = 'tool'; T.Dish.visible = spot !== 'ear'; T.Dish.position.set(TABLE + 1.7, TOP + .02, .5); T.Dish.scale.setScalar(.55)
        if (spot === 'ear') { fetchTool('Drops', at.clone().add(V(0, .75, .1))); later(.8, () => { s.mode = 'drops'; ui() }) } else { bit = copy(spot === 'tail' ? 'Burr' : 'Thorn', at, spot === 'tail' ? 1 : .85); bit.rotation.z = spot === 'tail' ? 0 : -.5; fetchTool('Tweezers', at.clone().add(V(.04, .24, .12))); later(.8, () => { s.mode = 'pull'; s.at = at; ui() }) } }
      else if (s.mode === 'drops' && near(e, at, .7) && !drip) { drip = { t: 0, m: add(new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), new THREE.MeshPhongMaterial({ color: 0x5fc3ee, shininess: 100 })), T.Drops.position) } } ui() },
    down(e) { if (!['pull', 'wrap', 'brush'].includes(s.mode) || motion.has(T.Tweezers, T.Roll, T.Brush) || !near(e, PLACE[visit.note.spot](), 1)) return false; hold = { what: s.mode, x: e.clientX, y: e.clientY, far: 0, moved: 0 }; return true },
    move(e) { const by = Math.hypot(e.clientX - hold.x, e.clientY - hold.y); if (hold.what === 'pull') { hold.moved = by; const unit = onScreen(s.at.clone().add(V(1, 0, 0))).x - onScreen(s.at).x; hold.off = V((e.clientX - hold.x) / unit, (hold.y - e.clientY) / unit, 0).clampLength(0, .5); if (by > Math.max(44, unit * .42)) this.out() } else { hold.far += by; hold.moved += by; hold.x = e.clientX; hold.y = e.clientY; if (hold.far > 70) { hold.far = 0; this.rub() } } },
    up() { if (hold.moved < 10) { if (hold.what === 'pull') { s.tugs = (s.tugs || 0) + 1; play('spring', .5); if (s.tugs > 2) this.out() } else this.rub() } },
    out() { if (s.mode !== 'pull') return; s.mode = 'tool'; hold = null; play('pop'); play('bark', pet.voice); const dish = T.Dish.position.clone().add(V(0, .12, 0)); carry(T.Tweezers, dish.clone().add(V(0, .25, .1)), { dur: .7, arc: .5 }); carry(bit, dish, { dur: .7, arc: .5, then: () => { play('clink'); putAway('Tweezers') } }); const paw = visit.note.spot !== 'tail', n = paw ? 'Roll' : 'Brush'; later(1.1, () => { fetchTool(n, PLACE[visit.note.spot]().add(paw ? V(.45, .1, .3) : V(-.5, .1, .2)), paw ? 6 : -6); later(.8, () => { s.mode = paw ? 'wrap' : 'brush'; ui() }) }); ui() },
    rub() { if (s.n > 4) return; const i = s.n++, spot = visit.note.spot, at = PLACE[spot]()
      if (s.mode === 'wrap') { play('wrap', i); const b = new THREE.Mesh(bandGeo, bandMat[i % 2]), paw = pet.root.getObjectByName(spot === 'front' ? 'PawFR' : 'PawBR'); at.copy(pet.root.worldToLocal(bone(spot === 'front' ? 'fpaw_r' : 'hpaw_r'))); add(b, on(at.x, .2 + i * .075, at.z), pet.size); b.rotation.y = pet.root.rotation.y; paw.attach(b); s.spin = 1 } else { play('brush'); s.spin = 1 }
      play('count', i); if (s.n > 4) { hold = null; keep(); play('ready'); later(.5, () => { putAway(s.mode === 'wrap' ? 'Roll' : 'Brush'); trick(pet, visit.note.spot === 'tail' ? 'Wiggle' : 'Bark'); play('bark', pet.voice) }); finish(1.7) } ui() },
    tick(dt) { const spot = visit.note.spot; if (s.mode === 'pull') { const p = PLACE[spot]().add(hold?.off || V(0, 0, 0)); bit.position.lerp(p, Math.min(1, dt * 18)); if (!motion.has(T.Tweezers)) T.Tweezers.position.copy(bit.position).add(V(.04, .24, .12)) }
      if (drip) { drip.t += dt * 2.4; const at = PLACE.ear(); drip.m.position.lerpVectors(T.Drops.position, at, Math.min(1, drip.t * drip.t)); if (drip.t >= 1) { drip.m.visible = false; drip = null; play('drip', s.n); play('count', s.n); s.n++; if (s.n > 2) { keep(); play('ready'); s.mode = 'tool'; later(.6, () => { putAway('Drops'); trick(pet, 'Shake') }); finish(2.2) } ui() } }
      s.spin = Math.max(0, (s.spin || 0) - dt * 3); if (s.mode === 'wrap' && !motion.has(T.Roll)) { const a = s.n * 1.3 + (1 - s.spin) * 1.3; T.Roll.position.lerp(PLACE[spot]().add(V(Math.cos(a) * .42, .12, .3 + Math.sin(a) * .12)), Math.min(1, dt * 10)) } if (s.mode === 'brush' && !motion.has(T.Brush)) T.Brush.position.lerp(PLACE.tail().add(V(-.35 + Math.sin(s.spin * 6) * .25, .06, .2)), Math.min(1, dt * 12)) } },
  // ----- The heart -----
  heart: { view: 'table', photo: () => `We heard a strong heart`,
    enter() { s.mode = 'come'; hide('Dish'); if (bit) bit.visible = false; s.next = 0; onTable(() => { fetchTool('Listen', V(TABLE + 1.7, TOP + .45, .9)); later(.8, () => { s.mode = 'listen'; ui() }) }) },
    say: () => over ? `${pet.name} has a good, strong heart!` : s.on ? 'Thump-thump, thump-thump' : 'Listen to the heart. Slide it to the chest', sum: () => s.n ? `<span class="q">${s.n}</span>` : '', todo: () => s.mode === 'listen' && !s.on ? hold ? [chest(), .55] : [T.Listen.position.clone(), .5] : null,
    down(e) { if (s.mode !== 'listen' || over || !(near(e, T.Listen.position, .8) || near(e, chest(), .7))) return false; hold = { what: 'listen' }; this.move(e); return true },
    move(e) { const p = wallAt(e, chest().z + .15); if (p) hold.at = V(clamp(p.x, TABLE - 2.1, TABLE + 2.3), clamp(p.y, TOP + .2, 3.4), p.z) }, up() {},
    tick(dt) { if (s.mode !== 'listen') return; const c = chest().add(V(0, 0, .15)), l = T.Listen.position; if (hold?.at) l.lerp(hold.at, Math.min(1, dt * 18)); const d = Math.hypot(l.x - c.x, l.y - c.y), was = s.on; s.on = d < .42; if (s.on) l.lerp(c, Math.min(1, dt * 9)); if (s.on !== was) { s.next = clock + .25; ui() }
      if (s.on && clock > s.next && !over) { s.next = clock + BEAT[pet.name]; s.pulse = 1; s.beatAt = clock; play('heart'); navigator.vibrate?.(20); s.n++; if (s.n === 5) keep(); if (s.n >= BEATS) { hold = null; later(.7, () => { play('ready'); trick(pet, 'Wiggle') }); later(1.1, () => putAway('Listen')); finish(2.4) } ui() } } },
  // ----- A little pinch, and a treat -----
  shot: { view: 'table',
    enter() { s.mode = 'come'; onTable(() => { fetchTool('Syringe', shoulder().add(V(.55, .5, .35)), 5); s.push = 0; later(.8, () => { s.mode = 'count'; ui() }) }) },
    say: () => s.mode === 'come' ? 'One little shot, to stay healthy' : s.mode === 'count' ? s.n ? `${[1, 2, 3].slice(0, s.n).join(', ')}...` : 'A little pinch. Tap to count 1, 2, 3' : s.mode === 'pinch' ? 'Pinch! All done' : s.mode === 'treat' ? `So brave! Give ${pet.name} a treat` : 'Good dog!',
    sum: () => s.mode === 'count' && s.n ? `<span class="q">${s.n}</span>` : '', todo: () => motion.busy ? null : s.mode === 'count' ? [shoulder(), .55] : s.mode === 'treat' ? [s.bone.position.clone().add(V(0, .1, 0)), .5] : null,
    tap(e) { if (s.mode === 'count') { if (!near(e, shoulder(), 1) && !near(e, T.Syringe.position, .8)) return; if (s.n > 2) return; play('three', s.n++); if (s.n > 2) later(.75, () => this.pinch()) } else if (s.mode === 'treat' && (near(e, s.bone.position, .7) || petAt(e))) { s.mode = 'eat'; play('whoosh'); const m = bone('Jaw').add(V(.12, 0, .1)); carry(s.bone, m, { dur: .5, arc: .5, then: () => { for (let i = 0; i < 4; i++) later(i * .24, () => { play('munch'); s.bone.scale.setScalar(Math.max(.001, .9 - i * .28)) }); later(1.05, () => { s.bone.visible = false; play('yum'); trick(pet, 'Wiggle') }) } }); finish(2.6) } ui() },
    pinch() { s.mode = 'pinch'; ui(); const at = shoulder(); carry(T.Syringe, at.clone().add(V(.05, .03, .02)), { dur: .35, arc: 0, then: () => { play('pinch'); s.pushing = true; later(.45, () => { carry(T.Syringe, at.clone().add(V(.7, .7, .4)), { dur: .3, arc: 0, then: () => { putAway('Syringe', 'Plunger') } }); const p = add(plaster, at.clone().add(V(0, 0, .03)), 1); p.rotation.y = 0; pet.root.getObjectByName('Chest').attach(p); play('put'); trick(pet, 'Bark'); play('bark', pet.voice) }); later(1.5, () => { s.bone = copy('Treat', V(TABLE + 1.55, TOP + .05, .45), .9); play('plop'); s.mode = 'treat'; ui() }) } }) },
    tick(dt) { if (s.pushing) s.push = Math.min(1, s.push + dt * 3) } },
  // ----- Medicine to take home -----
  pills: { view: 'pills',
    enter() { s.in = []; hide('Syringe', 'Plunger', 'Listen'); T.Lid.visible = true; T.Lid.position.set(PILLS + 2.65, 1.02, .4); T.Lid.rotation.set(0, 0, 0); stand(pet, V(PILLS - 6, 0, -1.95), Math.PI / 2); go(pet, V(PILLS, 0, -1.8)) },
    say: () => over ? 'Click! Ready to go home' : math ? `${visit.pills.each} each day, for ${visit.pills.days} days` : s.n ? 'More, or tap Done' : 'Medicine to feel better. Tap the pills', sum() { const q = visit.pills; return math ? `<span>${q.days}</span> × <span class="o">${q.each}</span> = <span class="q">${s.n || '?'}</span>` : s.n ? `<span class="q">${s.n}</span>` : '' },
    help() { const q = visit.pills; return s.help && !over ? Array.from({ length: q.days }, () => `<div>${'<i></i>'.repeat(q.each)}</div>`).join('') : '' }, tools: () => [['less', 'Take one out', !s.n], ['done', 'Done', !s.n]], todo: () => s.n || over ? null : [JAR.clone().add(V(0, .5, .3)), .8],
    spot: i => BOTTLE.clone().add(V(i % 5 ? Math.cos(i * 1.57 + Math.floor(i / 5) * .8) * .3 : 0, .13 + Math.floor(i / 5) * .2, i % 5 ? Math.sin(i * 1.57 + Math.floor(i / 5) * .8) * .3 : 0)),
    tap(e) { if (!near(e, JAR.clone().add(V(0, .35, 0)), 1.05)) return; if (s.n > 23) return say('The bottle is full'); const i = s.n++, m = copy('Pill', JAR.clone().add(V(rnd(-.3, .3), .7, rnd(-.2, .2)))); m.rotation.y = i * 1.9; s.in.push(m); play('take'); carry(m, BOTTLE.clone().add(V(0, 1.5, 0)), { dur: .3, arc: .5, then: () => carry(m, this.spot(i), { dur: .2, arc: 0, then: () => { play('pill', i); play('count', i) } }) }); s.help = false; ui() },
    do(k) { if (k === 'less') { const m = s.in.pop(); if (!m) return; s.n--; play('take'); carry(m, BOTTLE.clone().add(V(0, 1.6, 0)), { dur: .22, arc: 0, then: () => carry(m, JAR.clone().add(V(0, .5, 0)), { dur: .3, arc: .4, then: () => { m.visible = false; play('pill', 1) } }) }); return ui() }
      if (math && s.n !== visit.pills.count) { s.help = s.missed = true; play('notYet'); ui(); return say(gap(s.n, visit.pills.count)) } if (math) { level.pills++; track.solved('times', !s.missed) } carry(T.Lid, BOTTLE.clone().add(V(0, 1.24, 0)), { dur: .6, arc: .7, then: () => { play('lid'); play('bark', pet.voice); trick(pet, 'Wiggle') } }); later(1.1, () => play('ready')); finish(2.3) } },
  // ----- Home again -----
  home: { get view() { return s.mode === 'go' ? 'ride' : s.mode === 'there' ? 'house' : 'vet' }, photo: () => 'We drove home, all better',
    enter() { s.mode = 'ready'; parkCar(PARK.vet, true); stand(pet, V(PARK.vet, 0, 0)); seat(pet); others().forEach((d, i) => stand(d, WAIT[i], .4)); later(.4, () => play('buckle')) },
    say: () => s.mode === 'ready' ? `All done! Drive ${pet.name} home` : s.mode === 'go' ? 'On the way home' : over ? `Welcome home, ${pet.name}!` : `Home! Tap ${pet.name}`, tools: () => s.mode === 'ready' ? [['drive', 'Drive']] : drive.tools(), todo: () => s.mode === 'there' && !s.out ? [T.Car.position.clone().add(V(.1, 2, .4)), .85] : null,
    do(k) { if (k === 'drive') { s.mode = 'go'; s.t = 0; play('start') } else drive.horn(); ui() }, tick(dt) { drive.tick(dt, PARK.vet, PARK.home, () => { for (const d of dogs) if (d !== pet) { play('bark', d.voice); trick(d, 'Bark') } }) },
    tap(e) { const d = pet; if (s.mode !== 'there' || s.out || !petAt(e) && !near(e, T.Car.position.clone().add(V(0, 1.5, .5)), 1.4)) return; s.out = true; play('buckle'); play('bark', d.voice); scene.attach(d.root); d.root.scale.setScalar(d.size); d.pose = ''; hop(d, V(HOUSE - .2, 0, 1.3), 0, () => { go(d, MENU[1]); others().forEach((q, i) => go(q, [V(HOUSE - 4.2, 0, 1.4), MENU[i * 2]].slice(i ? 0 : 1), 0)); later(1.7, () => { for (const q of dogs) { q.yay = true; play('bark', q.voice) } play('won'); stage.party(HOUSE); finish(3.6) }) }); ui() } },
}
const bandGeo = new THREE.CylinderGeometry(.21, .22, .085, 28, 1), bandMat = [lam(0xffffff), lam(0xf7a6b5)]
/** all dots in rows of ten; the ones past keep are crossed out */
const dots = (all, keep) => Array.from({ length: Math.ceil(all / 10) }, (_, r) => `<div>${Array.from({ length: Math.min(10, all - r * 10) }, (_, c) => `<i class="${r * 10 + c >= keep ? 'x' : ''}"></i>`).join('')}</div>`).join('')

function ui() {
  if (!P1) { for (const id of ['sum', 'help', 'tools']) show(id, ''); return }
  const help = P1.help?.() || ''; $('board').classList.toggle('side', !!help); show('sum', P1.sum?.() || ''); show('help', help); show('tools', over ? '' : (P1.tools?.() || []).map(([k, t, off]) => `<button data-do="${k}" ${off ? 'disabled' : ''}>${t}</button>`).join('')); say(P1.say())
}
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !over) P1?.do?.(b.dataset.do) })
const keep = () => { snap = { text: P1.photo() } }
function finish(wait = 1) { if (over) return; over = wait; ui() }
function next() { si++; if (si === 1 && !math) turns.useFree(); if (si >= STEPS.length) return won(); part = STEPS[si]; P1 = PARTS[part]; s = { n: 0 }; over = 0; hold = null; pet.look = null; pet.pose = ''; if (si) stage.cut(); P1.enter(); ui() }
function begin(name) { showMode(); wake(); play('start'); math = mode === 'math'; clear(); pet = dogs.find(d => d.name === name); visit = makeVisit(name, level, Math.random, lastSpot); lastSpot = visit.note.spot; photos = []; tellStory([]); document.body.classList.add('play'); si = -1; next() }
/** Everything back in its place */
function clear() { for (const o of loose) o.parent?.remove(o); loose = []; motion.clear(); drip = bit = null; hide(...TOOLS); tube.visible = false; heartPic.mesh.visible = false; weigh = needle = spin = 0; for (const d of dogs) { if (d.root.parent !== scene) { scene.attach(d.root); d.root.position.y = 0; d.root.scale.setScalar(d.size) } d.free = true; d.yay = d.eat = false; d.pose = ''; d.path = d.then = null; d.root.visible = true } stage.tidy(); audio.hush(); readAloud(); snap = null }
function menu(title, line) { part = null; P1 = null; hold = null; over = 0; clear(); parkCar(PARK.home); dogs.forEach((d, i) => { if (d.root.position.distanceTo(MENU[i]) > 8 || d.root.position.y > .1) stand(d, MENU[i]); go(d, MENU[i]) }); document.body.classList.remove('play'); $('title').textContent = title; $('line').textContent = line; for (const b of document.querySelectorAll('#pick button')) b.classList.toggle('seen', seen.has(b.dataset.dog)); showMode(); ui() }
function won() { track.finished(); if (math) turns.didMath(); seen.add(pet.name); tellStory(photos.map((p, i) => ({ ...p, when: ['First', 'Then', 'Next', 'Last'][i], text: p.text + '.' }))); menu('All better!', 'What did we do?') }
$('stop').onclick = () => { play('off'); photos = []; tellStory([]); menu('Dog Vet', 'Who needs the vet?') }
for (const b of document.querySelectorAll('#pick button')) b.onclick = () => begin(b.dataset.dog)
/** Just visit rests after one free visit, until some math is finished here or in another game */
function showMode() { if (!turns.free) mode = 'math'; for (const b of document.querySelectorAll('#mode button')) { b.setAttribute('aria-pressed', b.dataset.mode === mode); b.setAttribute('aria-disabled', b.dataset.mode === 'just' && !turns.free) } } turns.watch(showMode)
for (const b of document.querySelectorAll('#mode button')) b.onclick = () => { if (b.dataset.mode === 'just' && !turns.free) { wake(); play('notYet'); $('line').textContent = 'First vet math, then just visit'; return } mode = b.dataset.mode; showMode(); try { localStorage.setItem('vet-mode', mode) } catch {} wake(); play('click', 1, 5) }

stage.touch({
  down(e) { wake(); hold = null; const d = dogAt(e); if (!part) { if (d) { trick(d); play('bark', d.voice) } return } if (over) return; if (P1.down?.(e)) return; const was = JSON.stringify([s.mode, s.n, s.miss, s.out, motion.busy, !!drip]); P1.tap?.(e); if (d && was === JSON.stringify([s.mode, s.n, s.miss, s.out, motion.busy, !!drip]) && d.free && !d.path && !['sore', 'heart', 'shot'].includes(part)) { trick(d); play('bark', d.voice) } },
  move(e) { if (hold) P1?.move?.(e) }, up(e) { if (hold) P1?.up?.(e); hold = null; if (part) ui() },
})

// ---------- Every frame ----------
function tick(dt) { clock += dt; motion.run(dt); if (!P1) return; P1.tick?.(dt); if (over && (over -= dt) <= 0) { over = 0; next() } }
function draw(dt) {
  const f = k => Math.min(1, dt * k), view = P1?.view || 'menu', inside = ['scale', 'table', 'pills'].includes(view)
  dogs.forEach((d, i) => { if (d === pet || !inside) moveDog(d, dt, i) }); for (const d of dogs) if (d !== pet) d.root.visible = !inside
  T.Room.visible = T.Clinic.visible = inside; T.Ground.visible = T.Outside.visible = !inside; T.Car.visible = !inside
  // the car
  const x = T.Car.position.x, by = x - carWas; carWas = x; speed = Math.abs(by) / Math.max(dt, .001); rolled += Math.abs(by); for (const w of wheels) w.rotation.z = -rolled / .52; T.Car.position.y = !calm && speed > .5 ? Math.abs(Math.sin(clock * 8)) * .03 : 0
  if (audio.ready) audio.sounds.engine(!inside && part && s.mode === 'go' ? .15 + clamp(speed / 6, 0, 1) * .85 : 0)
  // the scale: a needle on a spring, with a click for each pound it passes
  const was = Math.round(needle); spin += ((weigh - needle) * 46 - spin * 3.4) * dt; needle += spin * dt; if (needle < 0) { needle = 0; spin *= -.3 } if (needle > MAX) { needle = MAX; spin *= -.3 } const now = Math.round(needle); if (now !== was && part === 'scale' && clock > bumps) { bumps = clock + .014; play('click', 1, now) } T.Needle.rotation.z = -turnOf(needle)
  // the table: the chart, the monitor and the stethoscope
  if (inside) {
    if (pet) chart.draw(pet.name + visit.weight.now, (c, w, h) => { c.fillStyle = '#c98f56'; round(c, 4, 4, w - 8, h - 8, 30); c.fillStyle = '#fff'; round(c, 20, 30, w - 40, h - 50, 18); c.fillStyle = '#aeb9c4'; round(c, w / 2 - 60, 2, 120, 44, 14); c.fillStyle = '#22304a'; fitText(c, pet.name, 92, w - 90); c.fillText(pet.name, w / 2, 130); c.fillStyle = '#0f7d70'; fitText(c, `${visit.weight.now} pounds`, 62, w - 90); c.fillText(`${visit.weight.now} pounds`, w / 2, 236) })
    const live = part === 'heart' && s.on; trace.draw(live ? clock : 'flat', (c, w, h) => { c.strokeStyle = '#1f3352'; c.lineWidth = 2; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8, h); c.stroke() } for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke() } c.strokeStyle = '#5ff0b0'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); const gapT = pet ? BEAT[pet.name] : 1; for (let i = 0; i <= w; i += 4) { const ago = (w - i) / w * 2.6, u = live && s.beatAt ? ((clock - ago - s.beatAt) % gapT + gapT) % gapT : 9, first = clock - ago > (s.beatAt || 0) - (s.n - 1) * gapT, bump = (m, k, a) => a * Math.exp(-(((u - m) / k) ** 2)); const y = live && first ? bump(.05, .018, 82) - bump(.085, .016, 34) + bump(.24, .045, 22) : 0; i ? c.lineTo(i, h * .62 - y) : c.moveTo(i, h * .62 - y) } c.stroke() })
    s.pulse = Math.max(0, (s.pulse || 0) - dt * 3.2); heartPic.mesh.visible = part === 'heart' && !!s.on; if (heartPic.mesh.visible) { heartPic.draw('heart', c => { c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(100, 176); c.bezierCurveTo(-30, 90, 40, 0, 100, 60); c.bezierCurveTo(160, 0, 230, 90, 100, 176); c.fill() }); heartPic.mesh.position.copy(chest()).add(V(.1, .62, .6)); heartPic.mesh.scale.setScalar(.5 + (calm ? .06 : .22) * s.pulse) }
    tube.visible = T.Listen.visible && part === 'heart'; if (tube.visible) { const l = T.Listen.position; tube.geometry.dispose(); tube.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([l.clone().add(V(0, 0, -.06)), l.clone().add(V(.35, .12, .1)), V((l.x + TABLE + 3) / 2, Math.min(l.y, TOP) - .15, l.z + .5), V(TABLE + 2.9, TOP - .5, 1.7), V(TABLE + 4.4, TOP + 1, 1.6)]), 40, .055, 8) }
    if (T.Syringe.visible) { T.Syringe.rotation.set(.25, 0, -.75); T.Plunger.visible = true; T.Plunger.rotation.copy(T.Syringe.rotation); T.Plunger.position.copy(T.Syringe.position).add(V(0, 1.18 - .42 * (s.push || 0), 0).applyEuler(T.Syringe.rotation)) } else T.Plunger.visible = false
    label.draw(pet?.name || '', (c, w, h) => { c.fillStyle = '#fff'; round(c, 0, 0, w, h, 20); c.fillStyle = '#2f9c95'; c.fillRect(0, 26, w, 14); c.fillStyle = '#22304a'; fitText(c, pet?.name || '', 92, w - 40); c.fillText(pet?.name || '', w / 2, h * .62) })
  }
  stage.hint(!over && !snap && P1?.todo?.() || null, clock); stage.look(view, dt, { clock, slide: view === 'ride' ? x : 0 }); stage.render(); if (snap) { photos.push({ canvas: stage.photo(view), text: snap.text }); snap = null; play('photo') }
}

const plan = ({ H, short, wide, l, r, free }) => {
  const { fit } = stage, box = (x, a, c, y0, y1, z0, z1) => [V(x + a, y0, z0), V(x + c, y0, z0), V(x + a, y1, z1), V(x + c, y1, z1)]
  return { scale: fit(box(SCALE, wide ? -4 : -3.2, wide ? 3.2 : 2, 0, 5.2, 1.4, -1), free, .13), table: fit(box(TABLE, -2.5, 2.5, .7, 4.5, 1, -3), free, .15), pills: fit(box(PILLS, -3, 3.35, .2, 3.1, 1.2, -1.8), free, .3),
    house: fit(box(HOUSE, wide ? -6 : -4.4, wide ? 6.4 : 4.6, 0, 4.4, 2.6, -4), free, .2), vet: fit(box(VET, wide ? -8.6 : -7.4, wide ? 5 : 3.3, 0, 6.2, .8, -6.4), free, .15), ride: fit(box(0, wide ? -7 : -4.2, wide ? 7 : 4.2, 0, 4.6, .8, -2), free, .16), menu: fit(box(HOUSE - .4, -4.6, 4.6, 0, 6, 2.6, -6), [l, r, short ? 60 : H * .16, H - (short ? 150 : wide ? 250 : 380)], .14) }
}
stage.load('./vet.glb', ...DOG_FILES).then(([g, ...d]) => {
  T = stage.unpack(g); T.Room.castShadow = T.Ground.castShadow = false; hide(...TOOLS, 'Thorn', 'Burr', 'Treat', 'Pill', 'Wheel')
  T.Exam.position.set(TABLE, 0, 0); T.Counter.position.set(PILLS, 0, 0); T.Scale.position.set(SCALE, 0, 0); T.Needle.position.copy(DIAL).add(V(0, 0, .06)); T.Monitor.position.set(TABLE + 1.35, 3.62, -3.2)
  wheels = [0, 1, 2, 3].map(() => { const w = T.Wheel.clone(); w.visible = true; T.Car.add(w); return w }); setWheels()
  for (let i = 0; i < 34; i++) { const m = T.Pill.clone(), a = i * 2.4, r = .62 * Math.sqrt((i % 17 + .5) / 17); m.visible = true; m.position.set(JAR.x + Math.cos(a) * r, 1.12 + Math.floor(i / 17) * .17, JAR.z + Math.sin(a) * r); m.rotation.set(rnd(-.3, .3), a, rnd(-.4, .4)); heap.add(m) }
  dogs = makeDogs(stage, d, { Alii: .8, Khaan: .88, Pisa: .92 }, MENU); for (const o of dogs) Object.assign(o, { free: true, face: 0, pose: '' })
  stage.plan(plan); menu('Dog Vet', 'Who needs the vet?'); stage.run(tick, draw)
}).catch(stage.failed)

// For tests: read the state, or ask where things are on screen
window.vet = { get playing() { return !!part }, get part() { return part }, get s() { return s }, get over() { return over }, get visit() { return visit }, get math() { return math }, get pet() { return pet }, get dogs() { return dogs }, get busy() { return motion.busy }, get needle() { return needle }, get photos() { return photos.length }, get T() { return T }, heard, level, begin, V, camera: stage.camera, info: stage.renderer.info,
  at: (x, y, z) => onScreen(V(x, y, z)), spot: k => onScreen(PLACE[k]()), where: { dog: () => onScreen(pet.root.getWorldPosition(V(0, 0, 0)).add(V(0, 1.2, 0))), tool: n => onScreen(T[n].position), chest: () => onScreen(chest()), shoulder: () => onScreen(shoulder()), bone: () => onScreen(s.bone.position), jar: () => onScreen(JAR.clone().add(V(0, .35, 0))) } }
