// One robot vacuum, made of parts, for the bench and for the room. It stands on y = 0 and looks toward +z.
import { calm, THREE, V } from './stage.js'
export const SIZE = .43, R = 1.5, TOP = .74, LOW = .13, PIC = 3.4, SHAPES = ['round', 'flat', 'square']
export const UNDER = [{ id: 'wheel 1', x: -1.02, z: -.02, say: 'Put the wheels on' }, { id: 'wheel 2', x: 1.02, z: -.02, say: 'Put the wheels on' }, { id: 'little wheel', x: 0, z: 1.05, say: 'Now the little wheel' }, { id: 'roller', x: 0, z: .52, say: 'Now the long brush' }, { id: 'brush', x: .88, z: .92, say: 'Now the spinning brush' }, { id: 'battery', x: 0, z: -.62, say: 'Now the battery' }]
export const SCREWS = [[-.78, -.92], [.78, -.92], [-.8, .82]], EXTRAS = ['eyes', 'tower', 'antenna', 'lamp', 'hat', 'star', 'heart', 'paw', 'bolt', 'flower'], BUTTON = [0, 1.02]
const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .45, ...more }), M = { dark: std(0x2b2f36), plate: std(0x4a505a), rubber: std(0x23262b, { roughness: .85 }), hub: std(0xaeb6be), green: std(0x49b879), yellow: std(0xf4c22e), white: std(0xffffff, { roughness: .25 }), black: std(0x1b1d22, { roughness: .2 }), red: std(0xf0554a), blue: std(0x3f8fe0), steel: std(0xc3cad1, { roughness: .3, metalness: .5 }), gap: std(0x1d2025, { roughness: 1 }) }
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }, group = (...L) => { const g = new THREE.Group(); g.add(...L); return g }, cyl = (r, h, m, x, y, z, n = 36, r2 = r) => mesh(new THREE.CylinderGeometry(r2, r, h, n), m, x, y, z), box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z)
/** Is x, z on the robot, m inside its edge? */
export function inside(shape, x, z, m = 0) { const r = R - m; return shape === 'round' ? Math.hypot(x, z) < r : shape === 'flat' ? z < 0 ? Math.hypot(x, z) < r : Math.abs(x) < r && z < r - .12 : (Math.abs(x) ** 4 + Math.abs(z) ** 4) ** .25 < r - .06 }
function outline(shape, k = 1) {
  const s = new THREE.Shape(), r = R * k; if (shape === 'round') s.absarc(0, 0, r, 0, Math.PI * 2)
  else if (shape === 'flat') { const c = .28, f = -(r - .12); s.moveTo(r, 0); s.absarc(0, 0, r, 0, Math.PI, false); s.lineTo(-r, f + c); s.quadraticCurveTo(-r, f, -r + c, f); s.lineTo(r - c, f); s.quadraticCurveTo(r, f, r, f + c); s.lineTo(r, 0) }      // y here is -z in the room
  else for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, c = Math.cos(a), t = Math.sin(a), q = (r - .06) / (Math.abs(c) ** 4 + Math.abs(t) ** 4) ** .25; i ? s.lineTo(c * q, t * q) : s.moveTo(c * q, t * q) }
  return s
}
/** A slab in the robot's shape, from y0 to y1, with round edges */
function slab(shape, k, y0, y1, b) { const g = new THREE.ExtrudeGeometry(outline(shape, k - b / R), { depth: y1 - y0 - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 48 }); g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0); return g }
// ----- Under the robot -----
export function makeUnder(id) {
  if (id.startsWith('wheel')) { const w = mesh(new THREE.CylinderGeometry(.33, .33, .26, 32).rotateZ(Math.PI / 2), M.rubber), g = group(w, mesh(new THREE.CylinderGeometry(.17, .17, .28, 24).rotateZ(Math.PI / 2), M.yellow)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, t = box(.27, .05, .07, M.rubber, 0, Math.sin(a) * .335, Math.cos(a) * .335); t.rotation.x = -a; w.add(t) } for (const k of [-1, 1]) w.add(mesh(new THREE.CylinderGeometry(.345, .345, .035, 32).rotateZ(Math.PI / 2), M.yellow, k * .09, 0, 0)); g.userData.y = .33; return g }
  if (id === 'little wheel') { const g = group(cyl(.22, .07, M.hub, 0, .16, 0), mesh(new THREE.SphereGeometry(.16, 24, 16), M.white, 0, .05, 0)); g.userData.y = .11; return g }
  if (id === 'roller') { const g = group(mesh(new THREE.CylinderGeometry(.1, .1, 1.3, 20).rotateZ(Math.PI / 2), M.dark)); for (let i = 0; i < 6; i++) { const b = box(1.24, .035, .11, i % 2 ? M.green : M.yellow, 0, 0, .12), h = group(b); h.rotation.x = i / 6 * Math.PI * 2; g.add(h) } g.userData.y = .15; return g }
  if (id === 'brush') { const g = group(cyl(.1, .12, M.yellow, 0, .03, 0)); for (let i = 0; i < 3; i++) { const b = box(.07, .03, .5, M.green, 0, 0, .28), h = group(b); h.rotation.y = i / 3 * Math.PI * 2; g.add(h) } g.userData.y = .08; return g }
  const g = group(box(1.0, .2, .56, M.blue), box(.86, .02, .1, M.white, 0, -.105, .17)), s = new THREE.Shape(); [[.03, .2], [-.13, -.03], [-.01, -.03], [-.04, -.2], [.13, .05], [.01, .05]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const bolt = mesh(new THREE.ShapeGeometry(s).rotateX(Math.PI / 2), std(0xffe05a, { side: THREE.DoubleSide }), 0, -.108, -.06); bolt.rotation.y = Math.PI / 2; g.add(bolt); g.userData.y = .2; return g
}
export function makeScrew() { const g = group(cyl(.17, .09, M.steel, 0, -.02, 0, 28), box(.24, .02, .05, M.dark, 0, -.068, 0), box(.05, .02, .24, M.dark, 0, -.068, 0), cyl(.06, .3, M.steel, 0, .16, 0, 14)); return g }      // its head looks down, like everything under a robot
// ----- On top -----
const DRAW = {
  star(g) { g.fillStyle = '#ffc928'; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 22 : 52; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r) } g.closePath() }, heart(g) { g.fillStyle = '#ff5d73'; g.moveTo(0, 46); g.bezierCurveTo(-74, -6, -42, -62, 0, -26); g.bezierCurveTo(42, -62, 74, -6, 0, 46) }, bolt(g) { g.fillStyle = '#ffb02e'; for (const [x, y] of [[12, -56], [-34, 8], [-4, 8], [-14, 56], [34, -12], [4, -12]]) g.lineTo(x, y); g.closePath() },
  paw(g) { g.fillStyle = '#8a5cd0'; g.ellipse(0, 20, 28, 24, 0, 0, 7); for (const [x, y] of [[-36, -8], [-14, -34], [14, -34], [36, -8]]) { g.moveTo(x + 11, y); g.ellipse(x, y, 11, 15, 0, 0, 7) } }, flower(g) { g.fillStyle = '#4bb8f0'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.sin(a) * 28, y = Math.cos(a) * 28; g.moveTo(x + 20, y); g.arc(x, y, 20, 0, 7) } },
}, pics = {}
function sticker(kind) { if (!pics[kind]) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.beginPath(); DRAW[kind](g); g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#fff'; g.stroke(); g.fill(); if (kind === 'flower') { g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill() } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; pics[kind] = new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, roughness: .4 }) } const m = mesh(new THREE.PlaneGeometry(.68, .68).rotateX(-Math.PI / 2), pics[kind], 0, .012, 0); m.castShadow = false; return group(m) }
/** Everything for the top has its foot at y = 0 */
export function makeExtra(kind) {
  if (DRAW[kind]) return sticker(kind)
  if (kind === 'eyes') return group(...[-1, 1].flatMap(k => [mesh(new THREE.SphereGeometry(.2, 28, 20), M.white, k * .21, .13, 0), mesh(new THREE.SphereGeometry(.1, 20, 14), M.black, k * .2, .2, .125), mesh(new THREE.SphereGeometry(.03, 10, 8), M.white, k * .2 + .04, .265, .2)]))
  if (kind === 'tower') { const t = group(cyl(.3, .17, M.dark, 0, .1, 0), box(.1, .06, .02, M.red, 0, .1, .3), cyl(.26, .03, M.steel, 0, .2, 0)), g = group(cyl(.34, .05, M.plate, 0, .02, 0), t); g.userData.turns = t; return g }
  if (kind === 'antenna') { const t = group(cyl(.022, .62, M.steel, 0, .31, 0, 10), mesh(new THREE.SphereGeometry(.09, 18, 12), M.red, 0, .66, 0)), g = group(cyl(.09, .06, M.dark, 0, .03, 0), t); g.userData.bends = t; return g }
  if (kind === 'lamp') { const d = mesh(new THREE.SphereGeometry(.2, 28, 14, 0, 7, 0, Math.PI / 2), std(0xffa51f, { transparent: true, opacity: .9, roughness: .15, emissive: 0xff7a00, emissiveIntensity: 0 }), 0, .06, 0), g = group(cyl(.24, .07, M.dark, 0, .035, 0), d); g.userData.glows = d.material; return g }
  const L = [mesh(new THREE.ConeGeometry(.27, .56, 32), std(0x8a5cd0), 0, .28, 0), mesh(new THREE.SphereGeometry(.08, 16, 12), M.yellow, 0, .58, 0)]; for (const [y, r] of [[.07, .245], [.24, .165]]) L.push(mesh(new THREE.TorusGeometry(r, .03, 8, 32).rotateX(Math.PI / 2), M.yellow, 0, y, 0)); return group(...L)
}
/** Frees what a robot or a base took on the graphics card, when it is gone for good. The pictures and materials they all share stay */
export const dispose = root => root.traverse(o => { o.geometry?.dispose(); if (o.material?.map?.image?.width === 512) { o.material.map.dispose(); o.material.dispose() } })
/** Can this saved robot be built again? */
export const sound = d => SHAPES.includes(d?.shape) && (d.extras === undefined || Array.isArray(d.extras) && d.extras.every(e => Array.isArray(e) && typeof e[0] === 'string' && Number.isFinite(e[1]) && Number.isFinite(e[2])))
/** design: { shape, paint: a picture, extras: [[kind, x, z]], voice }. whole: with its parts on already */
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export function makeRobot(design, whole) {
  const root = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, 512, 512); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; if (design.paint) { const i = new Image(); i.onload = () => { g.drawImage(i, 0, 0, 512, 512); tex.needsUpdate = true }; i.src = design.paint }
  const geo = slab(design.shape, 1, LOW + .05, TOP, .09), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / PIC + .5, .5 - p.getZ(i) / PIC)
  const shell = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: .3 })), bumper = mesh(slab(design.shape, 1.025, LOW + .07, LOW + .28, .05), M.dark), plate = mesh(slab(design.shape, .97, LOW, LOW + .1, .03), M.plate); root.add(shell, bumper, plate)
  const slots = UNDER.map(u => { const s = u.id.startsWith('wheel') ? [.4, .76] : u.id === 'roller' ? [1.46, .38] : u.id === 'battery' ? [1.12, .68] : null, m = s ? box(s[0], .012, s[1], M.gap, u.x, LOW - .003, u.z) : cyl(u.id === 'brush' ? .16 : .26, .012, M.gap, u.x, LOW - .003, u.z); m.castShadow = false; root.add(m); return m })
  const glow = std(0x8b939c, { emissive: 0x2ee07a, emissiveIntensity: 0, roughness: .3 }), cap = cyl(.2, .06, glow, BUTTON[0], TOP + .02, BUTTON[1]), rim = mesh(new THREE.TorusGeometry(.225, .028, 10, 40).rotateX(Math.PI / 2), M.steel, BUTTON[0], TOP + .01, BUTTON[1]); root.add(cap, rim)
  const parts = {}, extras = []; let clock = Math.random() * 9
  const r = {
    root, design, parts, extras, slots, canvas: c, on: false, power: 0,
    place(id, m) { const u = UNDER.find(u => u.id === id); root.add(m); m.position.set(u.x, m.userData.y, u.z); m.rotation.set(0, 0, 0); m.scale.setScalar(1); parts[id] = m },
    /** Color with a finger, from one spot to the next */
    rub(a, b, color, wide = .42) { const P = v => (v / PIC + .5) * 512; g.strokeStyle = color; g.lineCap = 'round'; g.lineWidth = wide / PIC * 512; g.beginPath(); g.moveTo(P(a[0]), P(a[1])); g.lineTo(P(b[0]) + .01, P(b[1])); g.stroke(); tex.needsUpdate = true },
    fill(color) { g.fillStyle = color; g.fillRect(0, 0, 512, 512); tex.needsUpdate = true }, colorAt: (x, z) => [...g.getImageData(Math.round((x / PIC + .5) * 512), Math.round((z / PIC + .5) * 512), 1, 1).data].slice(0, 3),
    add(kind, x, z) { const m = makeExtra(kind); root.add(m); m.position.set(x, TOP, z); const e = { kind, m, x, z }; extras.push(e); return e }, remove(e) { root.remove(e.m); extras.splice(extras.indexOf(e), 1) },
    /** The picture is kept small, so that several robots fit on the device */
    save() { const k = document.createElement('canvas'); k.width = k.height = 160; k.getContext('2d').drawImage(c, 0, 0, 160, 160); return { id: design.id ||= newId(), shape: design.shape, voice: design.voice || 0, paint: k.toDataURL('image/png'), extras: extras.map(e => [e.kind, +e.x.toFixed(2), +e.z.toFixed(2)]) } },
    /** drive: how fast it goes, 0 to 1 */
    draw(dt, drive = 0) {
      clock += dt; r.power += (r.on - r.power) * Math.min(1, dt * 5); glow.emissiveIntensity = r.power * 1.3; const v = Math.max(drive, r.power * .15); for (const [id, m] of Object.entries(parts)) { const s = m.userData.test > 0 ? (m.userData.test -= dt, 1) : v; if (id.includes('wheel ') || id === 'roller') m.rotation.x += dt * s * 9; if (id === 'brush') m.rotation.y += dt * s * 12 }
      for (const { m } of extras) { const u = m.userData; if (u.turns) u.turns.rotation.y += dt * 7 * r.power; if (u.bends) u.bends.rotation.z = calm ? 0 : Math.sin(clock * 9) * .12 * (r.power * .5 + drive); if (u.glows) u.glows.emissiveIntensity = r.power * (calm ? .8 : .7 + .6 * Math.sin(clock * 6)) }
    },
  }
  if (whole) for (const u of UNDER) r.place(u.id, makeUnder(u.id)); for (const [k, x, z] of design.extras || []) r.add(k, x, z); return r
}
