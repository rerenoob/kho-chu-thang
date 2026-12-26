// Everything to eat, made here from simple shapes: noodles, omelet, vegetables, meatballs, and what cooking looks like (water, bubbles, steam, flames).
import * as THREE from 'three'
import { foldAt } from './cook.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o })

function merge(list) {
  const n = list.reduce((s, g) => s + g.attributes.position.count, 0), m = list.reduce((s, g) => s + g.index.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = new Uint32Array(m); let a = 0, b = 0
  for (const g of list) { pos.set(g.attributes.position.array, a * 3); nor.set(g.attributes.normal.array, a * 3); for (let i = 0; i < g.index.count; i++) idx[b++] = g.index.getX(i) + a; a += g.attributes.position.count; g.dispose() }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1)); return out
}
/** A twirled heap of noodles, radius 1 and about .6 high */
export function nest(strands = 44, thick = .055) {
  const list = []
  for (let s = 0; s < strands; s++) {
    const layer = (s * .618) % 1, a0 = s * 2.4, turns = 2.2 + (s % 5) * .5, pts = [], inner = .15 + layer * .3, wide = 1 - layer * .55
    for (let i = 0; i <= 12; i++) { const t = i / 12, a = a0 + t * turns * (s % 2 ? 1 : -1), r = inner + (wide - inner) * Math.abs(Math.sin(t * 5 + s)), y = .04 + .52 * Math.sqrt(Math.max(0, 1 - r * r)) * (.45 + .55 * layer) + .05 * Math.sin(t * 9 + s * 2); pts.push(V(Math.cos(a) * r, y, Math.sin(a) * r)) }
    list.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, thick, 5))
  }
  return merge(list)
}
/** Dry spaghetti: straight sticks in a loose bundle, standing on y = 0 */
export function bundle(len = 2.1, n = 46, wide = .3) { return merge(Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = Math.sqrt(i / n) * wide, g = new THREE.CylinderGeometry(.026, .026, len, 5); g.translate(Math.cos(a) * r, len / 2, Math.sin(a) * r); return g })) }
export function lumpy(r, rough, seed = 1, w = 20) {
  const g = new THREE.SphereGeometry(r, w, Math.round(w * .7)), p = g.attributes.position, v = V(0, 0, 0)
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = v.clone().multiplyScalar(5 / r); v.multiplyScalar(1 + rough * (Math.sin(q.x + seed) * Math.cos(q.y - seed) + .6 * Math.sin(q.z * 1.7 + q.x))); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); return g
}
export const COLOR = { spaghetti: 0xf0c75e, noodles: 0xf8ebc0, sauce: 0xd63f26, soup: 0xc9803a, cheese: 0xfff0b0, ketchup: 0xe5383b, onion: 0x58b05a }
const meat = lumpy(.19, .06), white = lam(0xfffdf6), yolk = lam(0xffb52e), brown = lam(0x8a4a2c)
/** Something to put on a plate by number: a meatball, or half a boiled egg */
export function piece(dish) {
  if (dish !== 'noodles') { const m = new THREE.Mesh(meat, brown); m.castShadow = true; return m }
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.SphereGeometry(.21, 24, 12, 0, 7, Math.PI / 2, Math.PI / 2), white), t = new THREE.Mesh(new THREE.CircleGeometry(.21, 24), white), y = new THREE.Mesh(new THREE.SphereGeometry(.115, 18, 10, 0, 7, 0, 1.6), yolk)
  a.scale.set(1, .8, 1.25); t.rotation.x = -Math.PI / 2; t.scale.set(1, 1.25, 1); y.scale.y = .45; for (const m of [a, t, y]) m.castShadow = true; g.add(a, t, y); return g
}
export const rawEgg = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 22, 14), yolk); m.scale.y = .62; return m }
/** A carrot or a red pepper lying along x, already in n pieces that touch */
export function vegetable(kind, n, len = 2.8) {
  const carrot = kind === 'carrot', skin = lam(carrot ? 0xff8b2b : 0xe23c33), flesh = lam(carrot ? 0xffb05e : 0xff8d7c), core = lam(carrot ? 0xffcf8a : 0xfff0c9), at = x => carrot ? .16 + .2 * x : .23 + .07 * Math.sqrt(x), w = len / n, list = []
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), r0 = at(i / n), r1 = at((i + 1) / n), side = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, w, 26, 1, true), skin); side.rotation.z = -Math.PI / 2; g.add(side)
    for (const s of [-1, 1]) { const r = s < 0 ? r0 : r1; for (const [k, m, o] of [[1, flesh, 0], [.42, core, .004]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(r * k, 26), m); c.rotation.y = s * Math.PI / 2; c.position.x = s * (w / 2 + o); g.add(c) } }
    for (const m of g.children) m.castShadow = true; g.userData = { x: (i + .5) * w - len / 2, r: Math.max(r0, r1), w }; g.position.x = g.userData.x; list.push(g)
  }
  const top = new THREE.Group(); for (let i = 0; i < (carrot ? 5 : 1); i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(carrot ? .06 : .09, carrot ? .7 : .35, 8), lam(0x4fa85a)); l.position.set(carrot ? .3 : .14, (i - 2) * .05 * carrot, Math.sin(i * 2) * .08); l.rotation.z = -Math.PI / 2 + (i - 2) * .22 * carrot; l.castShadow = true; top.add(l) }
  top.position.x = len / 2; return { list, top }
}
/** The omelet: a soft round sheet that can be folded over. Bits of pepper ride along with it */
export function makeOmelet() {
  const RING = 16, SEG = 56, flat = [], idx = []
  for (const side of [1, -1]) for (let i = 0; i <= RING; i++) for (let j = 0; j < SEG; j++) { const r = i / RING, a = j / SEG * Math.PI * 2, edge = 1 + .035 * Math.sin(a * 5) + .025 * Math.sin(a * 9 + 1); flat.push([Math.cos(a) * r * edge, side * .06 * Math.sqrt(1 - r ** 6) + (side > 0 ? .012 * Math.sin(r * 13 + a * 3) : 0) + .06, Math.sin(a) * r * edge, r, a, side]) }
  for (const s of [0, 1]) for (let i = 0; i < RING; i++) for (let j = 0; j < SEG; j++) { const o = s * (RING + 1) * SEG, a = o + i * SEG + j, b = o + i * SEG + (j + 1) % SEG, c = a + SEG, d = b + SEG; s ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c) }
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(flat.length * 3), col = new Float32Array(flat.length * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx)
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); mesh.castShadow = mesh.receiveShadow = true
  const group = new THREE.Group(); group.add(mesh); const bits = [], bitGeo = new THREE.BoxGeometry(.13, .06, .1), bitMat = lam(0xe23c33); let was = '', angle = 0
  const raw = new THREE.Color(0xffd23c), soft = new THREE.Color(0xffd866), gold = new THREE.Color(0xe59f3a), c = new THREE.Color()
  return {
    group, bits, get angle() { return angle },
    /** fold: 0 to about 3; done: 0 runny to 1 golden */
    set(fold, done) {
      const key = `${fold.toFixed(3)} ${done.toFixed(2)}`; if (key === was) return; was = key; angle = fold
      flat.forEach(([x, y, z, r, a, side], i) => { const [px, py] = foldAt(x, y - .06, fold); pos[i * 3] = px; pos[i * 3 + 1] = py + .06; pos[i * 3 + 2] = z
        const spot = Math.max(0, Math.sin(x * 9 + 2) * Math.cos(z * 8) - .1) * .8 + (r > .9 ? .5 : 0) + (side < 0 ? .45 : 0); c.copy(raw).lerp(soft, done).lerp(gold, Math.min(.85, spot * done)); col.set([c.r, c.g, c.b], i * 3) })
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere()
      for (const b of bits) { const [px, py] = foldAt(b.userData.x, .07, fold); b.position.set(px, py + .06, b.userData.z) ; b.rotation.z = b.userData.x > 0 ? fold * Math.min(1, b.userData.x / .34) : 0 }
    },
    add(x, z) { const b = new THREE.Mesh(bitGeo, bitMat); b.userData = { x, z }; b.rotation.y = x * 9; b.castShadow = true; bits.push(b); group.add(b); was = '' },
    /** a still copy, to put on a plate */
    copy() { const g = new THREE.Group(), m = new THREE.Mesh(geo.clone(), mesh.material); m.castShadow = true; g.add(m); for (const b of bits) { const q = b.clone(); q.rotation.copy(b.rotation); g.add(q) } return g },
    clear() { for (const b of bits) group.remove(b); bits.length = 0; was = '' },
  }
}

const softMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#ffffff80'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })()
export function makeSteam(scene) {
  const pool = Array.from({ length: 46 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softMap, transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 12; s.visible = false; scene.add(s); return { s, t: 9 } })
  return {
    puff(x, y, z, k = 1) { const p = pool.find(p => p.t > 1); if (p) Object.assign(p, { t: 0, x: x + (Math.random() - .5) * .9 * k, y, z: z + (Math.random() - .5) * .7 * k, k, w: Math.random() * 6 }) },
    draw(dt) { for (const p of pool) { p.t += dt / 1.9; p.s.visible = p.t < 1; if (p.t >= 1) continue; p.s.position.set(p.x + Math.sin(p.t * 4 + p.w) * .16, p.y + p.t * 1.9, p.z); p.s.scale.setScalar((.5 + p.t * 1.2) * (.7 + .3 * p.k)); p.s.material.opacity = .5 * Math.sin(Math.min(1, p.t * 1.05) * Math.PI) * Math.min(1, p.k) } },
  }
}
/** A round pool of water with bubbles; r is its radius */
export function makePool(r) {
  const group = new THREE.Group(), top = new THREE.Mesh(new THREE.CircleGeometry(r, 56), new THREE.MeshPhongMaterial({ color: 0x86cdf0, transparent: true, opacity: .62, shininess: 120, specular: 0xffffff, depthWrite: false })); top.rotation.x = -Math.PI / 2; top.renderOrder = 3; group.add(top)
  const N = 46, o = new THREE.Object3D(), foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: .7, shininess: 90 }), N); foam.frustumCulled = false; foam.renderOrder = 4; group.add(foam)
  const b = Array.from({ length: N }, (_, i) => ({ t: (i * .618) % 1, a: i * 2.4, r: Math.sqrt((i * .37) % 1) * .9 }))
  return { group, top, draw(dt, boil) { foam.visible = boil > .02; if (!foam.visible) return; b.forEach((p, i) => { p.t += dt * (1 + boil * 1.4); if (p.t > 1) { p.t = 0; p.a = Math.random() * 6.3; p.r = Math.sqrt(Math.random()) * .92 } const s = i < N * boil ? .13 * Math.sin(p.t * Math.PI) * (.6 + .4 * ((i * .7) % 1)) : 0; o.position.set(Math.cos(p.a) * p.r * r, .01, Math.sin(p.a) * p.r * r); o.scale.set(Math.max(.0001, s), Math.max(.0001, s * .7), Math.max(.0001, s)); o.updateMatrix(); foam.setMatrixAt(i, o.matrix) }); foam.instanceMatrix.needsUpdate = true } }
}
export function makeFlame() {
  const N = 22, o = new THREE.Object3D(), g = new THREE.ConeGeometry(.07, 1, 8); g.translate(0, .5, 0)
  const out = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x3f8cff, transparent: true, opacity: .85, depthWrite: false }), N), inn = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: .9, depthWrite: false }), N), group = new THREE.Group(); out.frustumCulled = inn.frustumCulled = false; group.add(out, inn)
  return { group, draw(clock, k) { group.visible = k > .01; if (!group.visible) return; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, h = (.34 + .5 * k) * (.85 + .2 * Math.sin(clock * 17 + i * 2.1)); for (const [m, s] of [[out, 1], [inn, .5]]) { o.position.set(Math.cos(a) * .4, .08, Math.sin(a) * .4); o.rotation.set(Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4); o.scale.set(s + .3, h * s, s + .3); o.updateMatrix(); m.setMatrixAt(i, o.matrix) } } out.instanceMatrix.needsUpdate = inn.instanceMatrix.needsUpdate = true } }
}
