// A base for the robots, made of: a rectangle, a big rectangle, the dustbin, the clean water and the dirty water. It stands on y = 0; the robot drives onto the rectangle from +z.
import { calm, THREE } from './stage.js'
import { box, cyl, group, mesh, SIZE } from './robot.js'
export const DEEP = 1, BACK = -1.35, LEAST = { w: 2.3, d: 2.5, h: 2.6 }, MOST = { w: 3.4, d: 3, h: 3.8 }, HOLD = ['dust', 'clean', 'dirty'], CAVE = 1.02
export const NAMES = { dust: 'Put the dustbin in', clean: 'Now the clean water', dirty: 'Now the dirty water' }
const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .45, ...more }), dark = std(0x2b2f36), gap = std(0x1d2025, { roughness: 1 }), steel = std(0xb9c1c9, { roughness: .3, metalness: .4 }), glass = c => std(c, { transparent: true, opacity: .32, roughness: .1, depthWrite: false })
/** Where each part goes, for a base this big: middle x, y, z and its width and height */
export function slot(id, { w, h }) { const free = h - CAVE - .1, bin = free * .42, tank = free - bin - .08, half = w / 2 - .12; return id === 'dust' ? { x: 0, y: CAVE + bin / 2, z: BACK - .3, w: w - .3, h: bin - .06 } : { x: (id === 'clean' ? -1 : 1) * half / 2, y: CAVE + bin + .04 + tank / 2, z: BACK - .3, w: half - .08, h: tank - .04 } }
const picture = {}; function badge(id) {       // a drop, a muddy drop, or crumbs
  if (!picture[id]) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = { clean: '#2f9cf0', dirty: '#8a6a45', dust: '#6b7480' }[id]; g.beginPath(); if (id === 'dust') for (const [x, y, r] of [[44, 50, 11], [76, 42, 8], [84, 72, 13], [54, 82, 9], [62, 60, 6]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7) } else { g.moveTo(64, 20); g.bezierCurveTo(74, 44, 98, 60, 98, 78); g.bezierCurveTo(98, 98, 82, 108, 64, 108); g.bezierCurveTo(46, 108, 30, 98, 30, 78); g.bezierCurveTo(30, 60, 54, 44, 64, 20) } g.fill(); if (id === 'dirty') { g.fillStyle = '#5c4326'; for (const [x, y] of [[54, 76], [74, 86], [66, 62]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill() } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; picture[id] = new THREE.MeshBasicMaterial({ map: t, transparent: true }) } const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42), picture[id]); m.renderOrder = 3; return m
}
/** One part, made to fit; its middle is at 0. level(k): how full, 0 to 1 */
export function makePart(id, size) {
  const { w, h } = slot(id, size), d = .72, g = new THREE.Group(), sign = badge(id), c = { dust: 0x4b525c, clean: 0x7cc7ff, dirty: 0xb39a78 }[id]; sign.position.set(0, id === 'dust' ? 0 : -h * .18, d / 2 + .02); let fill
  if (id === 'dust') { const pane = box(w * .3, h * .7, .02, glass(0xdfe7ee), -w * .3, 0, d / 2 + .005), grip = box(w * .24, .07, .07, steel, w * .3, 0, d / 2 + .04); pane.castShadow = false; fill = box(w * .28, 1, .02, std(0xc99a5b, { roughness: 1 }), -w * .3, 0, d / 2 - .002); g.add(box(w, h, d, std(c), 0, 0, 0), fill, pane, grip) }
  else { const shell = box(w, h, d, glass(c), 0, 0, 0); shell.castShadow = false; shell.renderOrder = 2; fill = box(w * .94, 1, d * .92, std(id === 'clean' ? 0x3aa5f5 : 0x7d6140, { transparent: true, opacity: .85, roughness: .15 }), 0, 0, 0); g.add(fill, shell, box(w * 1.02, .09, d * 1.04, std(id === 'clean' ? 0x2f8fe0 : 0x6f5637), 0, h / 2, 0), box(w * .4, .07, .1, dark, 0, h / 2 + .09, 0)) }
  g.add(sign); const inner = id === 'dust' ? h * .66 : h * .94; g.userData.level = k => { fill.visible = k > .01; fill.scale.y = Math.max(.01, k * inner); fill.position.y = -inner / 2 + k * inner / 2 }; g.userData.level(0); g.userData.sign = sign; g.userData.high = h; return g
}
/** size: { w, d, h, color }. h 0: only the rectangle on the floor. whole: with its parts, and working */
export function makeBase(size, whole) {
  const root = new THREE.Group(), body = new THREE.Group(), paint = std(size.color || 0xf4f3ee, { roughness: .32 }), lamp = std(0x8b939c, { emissive: 0x2ee07a, emissiveIntensity: 0, roughness: .3 }), parts = {}; root.add(body); let clock = 0
  const B = {
    root, size, parts, on: false, power: 0, dust: 0, clean: 0, dirty: 0, busy: null,
    /** Made again after each pull */
    shape() {
      for (const m of [...body.children]) { body.remove(m); m.traverse(o => o.geometry?.dispose()) } const { w, d, h } = size, L = [box(w, .12, d, paint, 0, .06, BACK + d / 2), box(w * .8, .02, Math.max(.1, d - .5), dark, 0, .125, BACK + d / 2 + .1)]
      if (d > 1.2) for (const k of [-1, 1]) L.push(box(.12, .03, .34, steel, k * w * .16, .14, BACK + .5))
      if (h > .1) { const z = BACK - DEEP / 2; L.push(box(w, h, .14, paint, 0, h / 2, BACK - DEEP + .07), box(.12, h, DEEP, paint, -w / 2 + .06, h / 2, z), box(.12, h, DEEP, paint, w / 2 - .06, h / 2, z), box(w - .2, Math.max(.05, h - .1), .1, gap, 0, h / 2, BACK - DEEP + .2), box(w, .1, DEEP, paint, 0, h - .05, z)); if (h > CAVE + .3) L.push(box(w, .1, DEEP, paint, 0, CAVE - .05, z)); if (h >= LEAST.h) { const s = slot('dust', size); L.push(box(w - .2, .08, DEEP - .1, paint, 0, s.y + s.h / 2 + .07, z), box(.08, h - s.y - s.h / 2 - .1, DEEP - .1, paint, 0, (h + s.y + s.h / 2) / 2, z)); const k = w / 2 - .38; L.push(cyl(.24, .07, lamp, k, h + .03, z), mesh(new THREE.TorusGeometry(.26, .03, 10, 36).rotateX(Math.PI / 2), steel, k, h + .02, z)) } }
      body.add(...L)
    },
    color(c) { size.color = c; paint.color.set(c) },
    place(id, m) { const s = slot(id, size); root.add(m); m.position.set(s.x, s.y, s.z); m.rotation.set(0, 0, 0); m.scale.setScalar(1); parts[id] = m; m.userData.level(B[id]) },
    /** Its robot, small, stands on top: this is whose base it is */
    sign: null, setSign(m) { if (B.sign) root.remove(B.sign); B.sign = m; if (!m) return; root.add(m); const s = B.signSpot(); m.position.set(s.x, s.y, s.z); m.rotation.set(s.tilt, 0, 0); m.scale.setScalar(s.size) },
    signSpot: () => ({ x: -.34, y: size.h + .5, z: BACK - .75, tilt: 1, size: .38 }), lampSpot: () => ({ x: size.w / 2 - .38, y: size.h + .1, z: BACK - DEEP / 2 }),
    /** What needs him: the full dustbin, the empty or the dirty tank */
    needs: () => [B.dust > .97 && 'dust', B.clean < .03 && 'clean', B.dirty > .97 && 'dirty'].filter(Boolean),
    save: () => ({ w: +size.w.toFixed(2), d: +size.d.toFixed(2), h: +size.h.toFixed(2), color: size.color || '#f4f3ee', dust: +B.dust.toFixed(2), clean: +B.clean.toFixed(2), dirty: +B.dirty.toFixed(2), for: size.for }),
    draw(dt) { clock += dt; if (B.sign) B.sign.position.y = B.signSpot().y + (B.busy && !calm ? .14 * Math.abs(Math.sin(clock * 5)) : 0); B.power += (B.on - B.power) * Math.min(1, dt * 5); lamp.emissiveIntensity = B.power * (B.busy?.home?.step === 'clean' && !calm ? .8 + .6 * Math.sin(clock * 10) : 1.2); const L = B.on ? B.needs() : []; for (const id in parts) { const m = parts[id], u = m.userData; u.now = (u.now ?? B[id]) + (B[id] - (u.now ?? B[id])) * Math.min(1, dt * 4); u.level(u.now); u.sign.scale.setScalar(L.includes(id) ? 1.25 + (calm ? 0 : .25 * Math.sin(clock * 6)) : 1) } },
  }
  B.shape(); if (whole) { B.on = true; for (const id of HOLD) { B[id] = Number.isFinite(size[id]) ? Math.min(1, Math.max(0, size[id])) : id === 'clean' ? 1 : 0; B.place(id, makePart(id, size)) } } return B
}
/** A saved base that can be used */
export const fine = b => ['w', 'd', 'h'].every(k => b?.[k] >= LEAST[k] - .01 && b[k] <= MOST[k] + .01)
export { SIZE }
