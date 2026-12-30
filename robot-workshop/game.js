// Robot Workshop: he builds a robot vacuum himself: body, parts underneath, screws, paint, eyes and stickers, a voice. Then it drives, with the robots he built before. Nothing to win and nothing to lose.
import { makeAudio } from '../kit/audio.js'
import { DOG_FILES, makeDogs } from '../kit/dogs.js'
import { makeMotion } from '../kit/motion.js'
import { progress } from '../kit/progress.js'
import { $, calm, clamp, ease, makeStage, say, show, story, THREE, V } from '../kit/stage.js'
import { BUTTON, EXTRAS, inside, LOW, makeExtra, makeRobot, makeScrew, makeUnder, mesh, SCREWS, SHAPES, TOP, UNDER } from './robot.js'
import { FAR, makeRoom } from './room.js'
import { makeSounds } from './sound.js'

const stage = makeStage({ sky: 0xcfe3ee, ground: 0xe8dccb, bright: 1.15, sunny: 1.9, reach: 8 }), { scene, near } = stage, motion = makeMotion(), audio = makeAudio('robot-workshop-sound', makeSounds, () => part), { play, wake, heard } = audio, track = progress('robot-workshop')
let part = null, clock = 0, bot = null, items = [], hold = null, color = 0, voice = 0, snap = null, photos = [], flip = { k: 0, to: 0 }, wait = 0, dogs = [], room, tall = false, tray = { cols: 6, gap: 1.35, z: 2.75 }, spray = 0, power = 0, note = null
const KEEP = 'robot-workshop-robots', MOST = 6, COLORS = ['#f0554a', '#ff9838', '#ffd23f', '#52b96a', '#3f8fe0', '#8a5cd0', '#ff8fb8', '#30343c'], TURNS = 2.5, MAXEXTRAS = 14
const saved = () => { try { const L = JSON.parse(localStorage.getItem(KEEP)); return Array.isArray(L) ? L.filter(d => SHAPES.includes(d?.shape)).slice(-MOST) : [] } catch { return [] } }, keep = L => { try { localStorage.setItem(KEEP, JSON.stringify(L.slice(-MOST))) } catch {} }
{ // Soft light from all around, so paint and metal shine
  const s = new THREE.Scene(), wall = (c, k, w, h, d, x, y, z, side) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side })); b.position.set(x, y, z); s.add(b) }; wall(0xdfe6ec, .8, 20, 12, 20, 0, 0, 0, THREE.BackSide); wall(0xffffff, 3, 6, .2, 6, 0, 5.8, 0); for (const x of [-5, 0, 5]) wall(0xf4faff, 4, 3, 5, .2, x, 1.5, 9.7); const p = new THREE.PMREMGenerator(stage.renderer); scene.environment = p.fromScene(s, .04).texture; scene.environmentIntensity = .42; p.dispose() }
const std = (c, more) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...more })
function planks(base, dark, across) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 512); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < across; i++) { const y = i * 512 / across, h = 512 / across; g.fillStyle = dark; g.globalAlpha = .04 + r() * .12; g.fillRect(0, y, 512, h); for (let k = 0; k < 26; k++) { g.globalAlpha = .05 + r() * .06; g.fillRect(0, y + r() * h, 512, 1 + r() * 2) } g.globalAlpha = .35; g.fillRect(0, y, 512, 2) } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t }
const wood = planks('#dcb483', '#7a4e26', 4); wood.repeat.set(3, 3); const boards = std(0xffffff, { map: planks('#c79a68', '#5f3a1c', 8), roughness: .5 }); boards.map.repeat.set(2, 1.5)
const bench = mesh(new THREE.BoxGeometry(26, .5, 16), std(0xffffff, { map: wood, roughness: .55 }), 0, -.25, 1.2), mat = mesh(new THREE.CylinderGeometry(2.05, 2.05, .03, 72), std(0x3e7f86, { roughness: .9 }), 0, .012, 0); scene.add(bench, mat)
// The voice box: a knob with six stops
const KNOB = V(0, .34, 2.75), STOP = i => (-125 + i * 50) * Math.PI / 180, radio = new THREE.Group(), knob = new THREE.Group(), dots = Array.from({ length: 6 }, (_, i) => mesh(new THREE.SphereGeometry(.12, 18, 12), std([0xffd23f, 0x8a5cd0, 0xc98a4b, 0x3f8fe0, 0x52b96a, 0xff9838][i], { emissive: 0xffffff, emissiveIntensity: 0 }), Math.sin(STOP(i)) * 1.0, .34, -Math.cos(STOP(i)) * 1.0))
{ const lid = mesh(new THREE.CylinderGeometry(1.32, 1.38, .3, 64), std(0xf6efe0), 0, .15, 0), top = mesh(new THREE.CylinderGeometry(.62, .68, .26, 48), std(0x2b2f36, { roughness: .35 }), 0, .13, 0), mark = mesh(new THREE.BoxGeometry(.09, .03, .42), std(0xffffff), 0, .275, -.36); knob.add(top, mark); knob.position.y = .3; radio.add(lid, knob, ...dots); radio.position.set(KNOB.x, 0, KNOB.z); radio.visible = false; scene.add(radio) }

// ----- What lies on the bench in front of the robot -----
const trayAt = (i, n) => { const c = Math.min(tray.cols, n), rows = Math.ceil(n / c), row = Math.floor(i / c), many = row === rows - 1 ? n - row * c : c; return V((i % c - (many - 1) / 2) * tray.gap, 0, tray.z + row * tray.gap * .95) }
function lay(L) { for (const i of items) scene.remove(i.m); items = L.map((o, i) => ({ ...o, i, n: L.length, size: (o.size || 1) * tray.size })); for (const o of items) { o.home = trayAt(o.i, o.n); o.home.y = o.y || 0; o.m.position.copy(o.home); o.m.scale.setScalar(o.size); scene.add(o.m) } }
function layout() { for (const o of items) { const s = (o.size0 || 1); o.home = trayAt(o.i, o.n); o.home.y = o.y || 0; if (!o.done && hold?.item !== o) { o.m.position.copy(o.home); o.size = s * tray.size; o.m.scale.setScalar(o.size) } } }
const things = L => lay(L.map(o => ({ ...o, size0: o.size || 1 }))), under = (x, z) => V(-x, TOP - LOW, z)      // the robot lies on its back: left and right change places
function under0(o, m) { m.rotation.z = Math.PI; return m }

const PARTS = {
  body: { view: 'body', say: () => 'Pick a body', enter() { mat.visible = false; bot = null; const g = tall ? 2.5 : 3.6; items = SHAPES.map((shape, i) => { const b = makeRobot({ shape, extras: [] }), m = b.root; m.position.set((i - 1) * g, 0, .4); m.scale.setScalar(tall ? .68 : .95); scene.add(m); return { b, m, shape, home: m.position.clone() } }) },
    tap(e) { const o = items.find(o => near(e, o.m.position.clone().setY(.4), tall ? 1.1 : 1.6)); if (!o) return; play('snap'); bot = o.b; for (const q of items) if (q !== o) motion.carry(q.m, V(q.home.x * 3 + (q.home.x > o.home.x ? 6 : -6), 0, .4), { dur: .6, arc: .2, then: () => scene.remove(q.m) }); motion.carry(o.m, V(0, 0, 0), { dur: .7, arc: .6, size: 1, then: () => { flip.k = 0; flip.to = 1; play('flip'); motion.later(.75, () => go('under')) } }); items = []; wait = 1.6 } },
  under: { view: 'under', say: () => items.find(o => !o.done)?.say || 'Good!', enter() { mat.visible = true; things(UNDER.map(u => ({ id: u.id, say: u.say, u, y: .34, m: under0(u, makeUnder(u.id)), size: u.id === 'roller' ? .8 : 1 }))) },
    todo() { if (hold?.item) return [under(hold.item.u.x, hold.item.u.z).setY(TOP + .3), .5]; const o = items.find(o => !o.done && !motion.has(o.m)); return o && !hold ? [o.home.clone().setY(.5), .6] : null },
    down(e) { const o = grab(e, o => !o.done); if (!o) { const w = UNDER.find(u => bot.parts[u.id] && near(e, under(u.x, u.z), .35)); if (w) { bot.parts[w.id].userData.test = 1; play('spin') } } return !!o },
    /** Any wheel goes in either wheel place, and a part finds its own place once it is over the robot */
    drop(o, p) { let u = o.u; if (Math.hypot(p.x, p.z) > 2.1) return false; if (u.id.startsWith('wheel ')) { const w = UNDER.filter(q => q.id.startsWith('wheel ') && !bot.parts[q.id]).sort((a, b) => Math.abs(-a.x - p.x) - Math.abs(-b.x - p.x))[0]; if (w) u = w } o.done = true; motion.carry(o.m, under(u.x, u.z).setY(TOP - o.m.userData.y), { dur: .22, arc: .1, size: 1, then: () => { scene.remove(o.m); bot.place(u.id, o.m); o.m.userData.test = u.id === 'battery' ? 0 : .8; play('snap'); if (u.id !== 'battery') play('spin'); if (items.every(o => o.done && !motion.has(o.m)) && UNDER.every(u => bot.parts[u.id])) motion.later(.9, () => go('screws')) } }); return true } },
  screws: { view: 'under', say: () => 'Turn the screws', enter() { items = []; bot.screws = SCREWS.map(([x, z]) => { const m = makeScrew(); m.position.set(x, LOW - .24, z); bot.root.add(m); return { m, x, z, turn: 0, want: 0, done: false } }) },
    todo() { const s = bot.screws.find(s => !s.done); return s && !hold ? [under(s.x, s.z).setY(TOP + .3), .42] : null },
    down(e) { const s = bot.screws.filter(s => !s.done).map(s => [s, dist(e, under(s.x, s.z).setY(TOP + .1))]).sort((a, b) => a[1] - b[1])[0]; if (!s || s[1] > 85) return false; hold = { screw: s[0], a: turnAt(e, s[0]), sum: 0 }; return true },
    move(e) { const { screw: s } = hold, a = turnAt(e, s), d = Math.atan2(Math.sin(a - hold.a), Math.cos(a - hold.a)); hold.a = a; if (dist(e, under(s.x, s.z)) < 9) return; hold.sum += Math.abs(d); s.want = clamp(s.want + Math.abs(d) / 6.283, 0, TURNS) },
    up() { if (hold.sum < .35) hold.screw.want = Math.min(TURNS, hold.screw.want + .5) },
    tick(dt) { for (const s of bot.screws) { const was = Math.floor(s.turn * 10); s.turn += clamp(s.want - s.turn, 0, dt * 2.6); if (Math.floor(s.turn * 10) > was) play('ratchet', s.turn / TURNS); s.m.rotation.y = -s.turn * 6.283; s.m.position.y = LOW - .24 + .22 * s.turn / TURNS; if (!s.done && s.turn > TURNS - .01) { s.done = true; if (hold?.screw === s) hold = null; play('tight'); if (bot.screws.every(s => s.done)) { snap = { when: 'First,', text: 'I put the parts together.' }; motion.later(.8, () => { flip.to = 0; play('flip') }); motion.later(1.6, () => go('paint')) } } } } },
  paint: { view: 'paint', say: () => 'Paint it with your finger', enter() { mat.visible = true; things(COLORS.map((c, i) => ({ id: 'pot ' + i, c, m: pot(c), size: 1 }))) }, tools: () => [['all', 'Paint it all'], ['next', 'Next']],
    down(e) { const o = items.find(o => near(e, o.m.position.clone().setY(.4), .55 * tray.size)); if (o) { color = o.i; play('plop', o.i); hold = { pot: true }; return true } const p = onTop(e); if (p) { hold = { rub: p }; bot.rub(p, p, COLORS[color]); spray = .3; return true } return false },
    move(e) { if (!hold.rub) return; const p = onTop(e, true); if (!p) return; bot.rub(hold.rub, p, COLORS[color]); if (Math.hypot(p[0] - hold.rub[0], p[1] - hold.rub[1]) > .02) spray = .2; hold.rub = p },
    do(k) { if (k === 'all') { bot.fill(COLORS[color]); play('splat'); return } snap = { when: 'Next,', text: 'I painted it.' }; play('ready'); go('top') } },
  top: { view: 'top', say: () => hold?.item || hold?.extra ? 'Put it on the robot' : 'Drag things onto the robot', enter() { things(EXTRAS.map(kind => ({ id: kind, kind, m: makeExtra(kind), size: DRAWN.includes(kind) ? 1.1 : 1 }))) }, tools: () => [['next', 'Next']], todo: () => bot.extras.length || hold ? null : [items[0].home.clone().setY(.3), .6],
    down(e) { const x = bot.extras.map(x => [x, dist(e, V(x.x, TOP + .12, x.z))]).sort((a, b) => a[1] - b[1])[0]; if (x && x[1] < 46) { hold = { extra: x[0], e }; play('take'); return true } return !!grab(e, o => true) },
    drop(o, p) { if (!inside(bot.design.shape, p.x, p.z)) return false; if (bot.extras.length >= MAXEXTRAS) { play('notYet'); return false } const [x, z] = fitIn(p.x, p.z); bot.add(o.kind, x, z); play('stick'); o.m.position.copy(o.home); o.m.scale.setScalar(.01); motion.carry(o.m, o.home, { dur: .4, arc: 0, size: o.size }); return true },
    do() { snap = { when: 'Then,', text: 'I put things on top.' }; play('ready'); go('voice') } },
  voice: { view: 'voice', say: () => 'Turn the knob for a voice', enter() { lay([]); radio.visible = true; voice = 0; knob.rotation.y = -STOP(0); bot.design.voice = 0; play('voice', 0) }, tools: () => [['next', 'Next']],
    down(e) { const i = dots.findIndex((d, i) => near(e, KNOB.clone().add(V(d.position.x, 0, d.position.z)), .26)); if (i >= 0) { tune(i); hold = { dot: true }; return true } if (!near(e, KNOB, .95)) return false; hold = { knob: stage.angleAt(e, KNOB), a0: STOP(voice), sum: 0, moved: 0 }; return true },
    move(e) { if (hold.knob === undefined) return; const a = stage.angleAt(e, KNOB), d = Math.atan2(Math.sin(a - hold.knob), Math.cos(a - hold.knob)); hold.knob = a; hold.sum += d; hold.moved += Math.abs(d); tune(clamp(Math.round((hold.a0 + hold.sum - STOP(0)) / (STOP(1) - STOP(0))), 0, 5)) },
    up() { if (hold.knob !== undefined && hold.moved < .2) tune((voice + 1) % 6) }, tick(dt) { const want = -STOP(voice); knob.rotation.y += (want - knob.rotation.y) * Math.min(1, dt * 18) },
    do() { play('ready'); go('power') } },
  power: { view: 'power', say: () => power ? 'It works!' : 'Press the green button', enter() { radio.visible = false; power = 0 }, todo: () => power ? null : [V(BUTTON[0], TOP + .15, BUTTON[1]), .42],
    tap(e) { if (power || !near(e, V(0, .5, .5), 1.5)) return; power = 2.6; bot.on = true; play('start'); motion.later(.35, () => { play('voice', bot.design.voice); stage.party(0) }); motion.later(.9, () => { for (const d of dogs) { d.moves.trick('Wiggle') } play('bark', dogs[0].voice) }); keep([...saved(), bot.save()]); track.finished() },
    tick(dt) { if (power && (power -= dt) <= 0) { power = 0; const mine = bot; bot = null; scene.remove(mine.root); enterRoom(mine) } } },
  room: { view: 'room', say: () => note?.text || (hold?.up ? 'Put it down' : room.robots.some(r => r.on) ? clock % 24 < 12 ? 'Touch the floor to drop crumbs' : 'Tap a dog for a ride' : 'Tap a robot to turn it on'), enter() {}, tools: () => [['all', room.robots.every(r => r.on) ? 'Turn all off' : 'Turn all on'], ['new', 'Build another']],
    down(e) { const q = room.pups.map(p => [p, dist(e, room.dogSpot(p))]).sort((a, b) => a[1] - b[1])[0], r = room.robots.map(r => [r, dist(e, room.at(r.x, r.z, .2))]).sort((a, b) => a[1] - b[1])[0], far = Math.max(36, scale(room.at(0, 0)) * .7); if (q && q[1] < far && (!r || q[1] < r[1] * (q[0].on ? .9 : 1.1))) hold = { dog: q[0], e }; else if (r && r[1] < far) hold = { robot: r[0], e }; else { hold = { crumbs: true }; drip(e) } return true },
    move(e) { if (hold.crumbs) return drip(e); if (hold.dog?.on && moved(e)) hold = { robot: hold.dog.on, e: hold.e }; if (!hold.robot) return; if (!hold.up && moved(e)) { hold.up = true; room.lift(hold.robot); play('take') } if (hold.up) { const p = stage.planeAt(e, .7), [W, D] = room.size; if (p) { hold.x = clamp(p.x - FAR, -W + .5, W - .5); hold.z = clamp(p.z, -D + .5, D - .5) } } },
    up(e) { if (hold.dog) { room.hop(hold.dog); play('bark', hold.dog.d.voice) } else if (hold.robot && !hold.up) room.toggle(hold.robot); else if (hold.up) { room.drop(hold.robot, hold.x, hold.z); play('put') } },
    do(k) { if (k === 'all') { const on = !room.robots.every(r => r.on); room.robots.forEach((r, i) => r.on !== on && motion.later(i * .25, () => room.robots.includes(r) && room.toggle(r, on))) } else { snap = snap || (photos.length === 3 ? { when: 'Last,', text: 'it cleaned the room.' } : null); again = true } },
    tick(dt) { room.tick(dt) } },
}
let again = false; const DRAWN = ['star', 'heart', 'paw', 'bolt', 'flower']
const dist = (e, p) => { const q = stage.onScreen(p); return Math.hypot(e.clientX - q.x, e.clientY - q.y) }, scale = p => { const a = stage.onScreen(p), b = stage.onScreen(p.clone().add(V(1, 0, 0))); return Math.hypot(a.x - b.x, a.y - b.y) }, moved = e => Math.hypot(e.clientX - hold.e.clientX, e.clientY - hold.e.clientY) > 14
const turnAt = (e, s) => stage.angleAt(e, under(s.x, s.z).setY(TOP + .1))
function pot(c) { const g = new THREE.Group(), can = mesh(new THREE.CylinderGeometry(.42, .38, .5, 36), std(0xe6eaee, { roughness: .35 }), 0, .25, 0), ink = mesh(new THREE.CylinderGeometry(.37, .37, .03, 36), std(c, { roughness: .2 }), 0, .5, 0), band = mesh(new THREE.CylinderGeometry(.425, .405, .2, 36), std(c), 0, .22, 0); g.add(can, ink, band); return g }
/** Where on the robot's top the finger is; anywhere: also beside it, for a stroke that runs over the edge */
function onTop(e, anywhere) { const p = stage.planeAt(e, TOP); return p && (anywhere || inside(bot.design.shape, p.x, p.z, -.25)) ? [clamp(p.x, -1.7, 1.7), clamp(p.z, -1.7, 1.7)] : null }
/** A thing that hangs over the edge moves in a little */
function fitIn(x, z) { for (let k = 1; k > .2; k -= .04) if (inside(bot.design.shape, x * k, z * k, .24)) return [x * k, z * k]; return [0, 0] }
function grab(e, ok) { const L = items.filter(o => ok(o) && !motion.has(o.m)).map(o => [o, dist(e, o.m.position.clone().setY(.3))]).sort((a, b) => a[1] - b[1]), o = L[0]; if (!o || o[1] > Math.max(34, scale(o[0].home) * .75 * tray.size)) return null; hold = { item: o[0], e }; play('take'); return o[0] }
/** Something in his hand follows a little above the finger, so that he can see it */
function carry(e) { const p = stage.planeAt(e, TOP + .5); if (!p) return; hold.p = V(clamp(p.x, -7, 7), TOP + .35, p.z - .25); hold.up = true }
function drip(e) { const p = stage.planeAt(e, 0); if (!p) return; const l = hold.last, x = p.x - FAR; if (l && Math.hypot(l[0] - x, l[1] - p.z) < .35) return; hold.last = [x, p.z]; if (room.sprinkle(x, p.z)) play('sprinkle') }
function tune(i) { if (i === voice) return; voice = i; bot.design.voice = i; play('click', 1, 5); play('voice', i) }

function ui() { const P = PARTS[part]; show('tools', !P?.tools || wait > 0 ? '' : P.tools().map(([k, t]) => `<button data-do="${k}">${t}</button>`).join('')); if (P) say(P.say()); $('board').classList.toggle('side', part !== 'room') }
function go(p) { part = p; hold = null; wait = 0; PARTS[p].enter(); ui() }
function clear() { motion.clear(); for (const o of items) scene.remove(o.m); items = []; if (bot) scene.remove(bot.root); bot = null; radio.visible = false; room.leave(); flip = { k: 0, to: 0 }; hold = null; power = 0; again = false; for (const [i, d] of dogs.entries()) { d.root.position.copy(WATCH()[i]); d.root.rotation.set(0, 0, 0) } }
const WATCH = () => [-1, 0, 1].map(i => V(i * (tall ? 1.5 : 2.3), 0, -2.75))
function enterRoom(mine) { const L = saved(), older = L.slice(0, mine ? -1 : undefined).reverse().map(d => makeRobot(d, true)); if (mine) for (const s of mine.screws || []) mine.root.remove(s.m); room.enter(mine ? [mine, ...older] : older, tall); go('room') }
/** What stands on the bench before he has built one */
const SAMPLE = { shape: 'round', voice: 0, extras: [['eyes', 0, .45], ['antenna', .7, -.5]] }
function build() { clear(); photos = []; story([]); stage.tidy(); go('body') }
function menu(line) { part = null; clear(); document.body.classList.remove('play'); $('line').textContent = line; $('mine').hidden = !saved().length; audio.hush(); ui(); mat.visible = true; bot = makeRobot(saved().at(-1) || SAMPLE, true); scene.add(bot.root) }
$('stop').onclick = () => { play('off'); if (part === 'room' && photos.length === 3) { snap = { when: 'Last,', text: 'it cleaned the room.', stop: true }; return } story(photos); menu(photos.length ? 'Tell the story!' : 'Build a robot!') }
$('build').onclick = () => { wake(); play('start'); document.body.classList.add('play'); build() }
$('mine').onclick = () => { wake(); play('start'); clear(); photos = []; story([]); stage.tidy(); document.body.classList.add('play'); enterRoom() }
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !(wait > 0)) { PARTS[part]?.do?.(b.dataset.do); ui() } })
stage.touch({
  down(e) { wake(); hold = null; if (!part || wait > 0) return; const P = PARTS[part]; if (P.down?.(e)) { ui(); return } P.tap?.(e); ui() },
  move(e) { if (!hold || !part) return; const P = PARTS[part]; if (hold.item || hold.extra) { if (hold.up || moved(e)) carry(e) } else P.move?.(e) },
  up(e) {
    if (!hold || !part) { hold = null; return } const h = hold, P = PARTS[part]; if (h.item || h.extra) { const o = h.item, p = h.p; hold = null
      if (h.extra) { const x = h.extra; if (p && inside(bot.design.shape, p.x, p.z)) { [x.x, x.z] = fitIn(p.x, p.z); play('stick') } else if (p) { bot.remove(x); play('plop') } else if (x.kind === 'tower' || x.kind === 'lamp') play('beep'); if (x.m.parent) x.m.position.set(x.x, TOP, x.z) }
      else if (!h.up && part === 'under') { P.drop(o, V(0, 0, 0)) }                       // a tap is enough: the part goes on by itself
      else if (!h.up && part === 'top') { const a = bot.extras.length * 2.4, r = bot.extras.length ? .75 : 0; P.drop(o, V(Math.sin(a) * r, 0, -Math.cos(a) * r * .9 - .1)) }
      else if (!P.drop(o, p)) { motion.carry(o.m, o.home, { dur: .35, arc: .2, size: o.size }); play('put') } } else P.up?.(e)
    hold = null; ui()
  },
})
function tick(dt) { clock += dt; if (note && (note.t -= dt) <= 0) note = null; motion.run(dt); if (wait > 0) wait -= dt; spray = Math.max(0, spray - dt); if (part) { PARTS[part].tick?.(dt); ui() } }
function draw(dt) {
  if (bot && part !== 'body' || bot && flip.k !== flip.to) { flip.k += clamp(flip.to - flip.k, -dt * 1.5, dt * 1.5); const k = ease(flip.k), m = bot.root; if (part !== 'body' || flip.k > 0) { m.rotation.z = Math.PI * k; m.position.set(0, TOP * k + Math.sin(k * Math.PI) * 1.5, 0) } } if (bot) bot.draw(dt); if (part === 'body') for (const o of items) o.b.draw(dt)
  if (hold?.up && (hold.item || hold.extra)) { const m = (hold.item || hold.extra).m, p = hold.p, k = Math.min(1, dt * 22); if (hold.item) { m.position.lerp(p, k); m.scale.setScalar(m.scale.x + (1 - m.scale.x) * k) } else m.position.lerp(p, k) }
  if (part === 'paint') for (const o of items) { const y = o.i === color ? .28 : 0; o.m.position.y += (y - o.m.position.y) * Math.min(1, dt * 12) } if (part === 'voice') dots.forEach((d, i) => { d.scale.setScalar(i === voice ? 1.45 : 1); d.material.emissiveIntensity = i === voice ? .25 : 0 })
  bench.visible = part !== 'room'; if (part === 'room') { mat.visible = false; room.draw(dt, hold?.up ? { r: hold.robot, x: hold.x ?? hold.robot.x, z: hold.z ?? hold.robot.z } : null); for (const p of room.pups) p.d.moves.update(dt, p.on ? { state: 'play', speed: 0, watch: 9, pose: p.d.name === 'Pisa' ? 'Lie' : 'Sit' } : { state: 'play', speed: p.leap < 1 ? 5 : 0, watch: 9 }) } else for (const d of dogs) d.moves.update(dt, { state: power ? 'won' : part ? 'play' : 'menu', speed: 0, watch: 0 })
  if (audio.ready) { const L = part === 'room' ? room.robots.filter(r => r.on && !r.up) : []; audio.sounds.motor(L.length ? L.reduce((n, r) => n + r.v, 0) / L.length || .1 : 0, L[0]?.b.design.voice || 0); audio.levels({ motor: L.length ? .35 + .1 * L.length : 0, spray: spray > 0 ? 1 : 0 }) }
  const view = part ? PARTS[part].view : 'menu'; stage.hint(wait > 0 ? null : part && PARTS[part].todo?.() || null, clock); stage.look(view, dt, { clock, speed: 4.2 }); stage.render()
  if (snap) { const s = snap; snap = null; photos.push({ canvas: stage.photo(view), when: s.when, text: s.text }); play('photo'); if (s.stop) { story(photos); menu('Tell the story!') } } if (again) build()
}
stage.load(...DOG_FILES).then(files => {
  dogs = makeDogs(stage, files, { Alii: .62, Khaan: .68, Pisa: .7 }, WATCH()); room = makeRoom(stage, { play, boards, dogs: () => dogs })
  stage.plan(({ W, H, free, slim, short }) => {
    tall = W < H; const small = slim || short; tray = tall ? { cols: 5, gap: slim ? 1.02 : 1.15, z: 2.75, size: slim ? .74 : .82 } : { cols: short ? 5 : 8, gap: short ? 1.05 : 1.2, z: 2.75, size: small ? .78 : .86 }; if (part) layout(); room?.refit(tall)
    const f = (n, tilt, more = []) => { const c = Math.min(tray.cols, n), x = Math.max(1.75, (c - 1) / 2 * tray.gap + .55), z = tray.z + (Math.ceil(n / c) - 1) * tray.gap * .95 + .5; return stage.fit([V(-x, 0, z), V(x, 0, z), V(-1.7, .7, -1.65), V(1.7, .7, -1.65), ...more], free, tilt) }, [rw, rd] = tall ? [3.7, 5.1] : [5.7, 3.6], bx = tall ? 3.6 : 5.2
    return { menu: stage.fit([V(-3, 0, 2), V(3, 0, 2), V(-3, 1.6, -3), V(3, 1.6, -3)], free, .5), body: stage.fit([V(-bx, 0, 2), V(bx, 0, 2), V(-bx, .7, -1.4), V(bx, .7, -1.4)], free, .8), under: f(6, .98), paint: f(8, 1.02), top: f(10, 1.0), voice: stage.fit([V(-1.8, 0, 4.1), V(1.8, 0, 4.1), V(-1.7, .9, -1.6), V(1.7, .9, -1.6)], free, .85), power: stage.fit([V(-2.6, 0, 1.9), V(2.6, 0, 1.9), V(-2.8, 1.5, -2.8), V(2.8, 1.5, -2.8)], free, .55), room: stage.fit([V(FAR - rw, 0, rd), V(FAR + rw, 0, rd), V(FAR - rw, 1.0, -rd), V(FAR + rw, 1.0, -rd)], free, tall ? 1.05 : .9) }
  })
  menu('Build a robot!'); stage.run(tick, draw)
}).catch(stage.failed)

// For tests
window.robotWorkshop = { get part() { return part }, get playing() { return !!part }, get bot() { return bot }, get items() { return items }, get room() { return room }, get voice() { return voice }, get photos() { return photos }, get wait() { return wait }, get busy() { return motion.busy }, heard, saved, run(s) { for (let i = 0; i < s * 30; i++) tick(1 / 30) }, on: (x, y, z) => stage.onScreen(V(x, y, z)), item: id => stage.onScreen(items.find(o => (o.id || o.shape) === id).m.position.clone().setY(.35)), place: id => { const u = UNDER.find(u => u.id === id); return stage.onScreen(under(u.x, u.z).setY(TOP + .2)) }, screw: i => { const s = bot.screws[i]; return stage.onScreen(under(s.x, s.z).setY(TOP + .1)) }, dot: i => stage.onScreen(KNOB.clone().add(V(dots[i].position.x, 0, dots[i].position.z))), knob: () => stage.onScreen(KNOB), scale: () => scale(KNOB), robot: i => stage.onScreen(room.at(room.robots[i].x, room.robots[i].z, .2)), dog: i => stage.onScreen(room.dogSpot(room.pups[i])), floor: (x, z) => stage.onScreen(room.at(x, z)) }
