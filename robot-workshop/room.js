// The room where the finished robots drive: they roam, bump, find crumbs, and the dogs ride on them.
import { calm, clamp, rnd, THREE, V } from '../kit/stage.js'
import { box, cyl, mesh, TOP } from './robot.js'
export const FAR = 40, SIZE = .43, BODY = .67                              // the room is far to the right of the bench; robots are smaller there
const COLORS = [0xff8a3d, 0xf4c430, 0xe5533d, 0x6fbf4a, 0xfff1d0], MOST = 140, wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
export function makeRoom(stage, { play, boards, dogs }) {
  const g = new THREE.Group(), std = (color, roughness = .8) => new THREE.MeshStandardMaterial({ color, roughness }), stuff = new THREE.Group(); g.position.x = FAR; g.visible = false; stage.scene.add(g); g.add(stuff)
  let W = 5.6, D = 3.5, solid = [], robots = [], crumbs = [], pups = [], n = 0
  const bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .8, flatShading: true }), MOST), o = new THREE.Object3D(), tint = new THREE.Color(); bits.frustumCulled = false; for (let i = 0; i < MOST; i++) bits.setColorAt(i, tint.setHex(COLORS[i % 5])); bits.count = 0; g.add(bits)
  /** Furniture for a wide or a tall screen. solid: boxes [x0, z0, x1, z1] that robots bump into */
  function furnish(tall) {
    [W, D] = tall ? [3.7, 5.1] : [5.7, 3.6]; stuff.clear(); const floor = mesh(new THREE.BoxGeometry(W * 2, .2, D * 2), boards, 0, -.1, 0), rug = cyl(1.55, .03, std(0x8fc7e8, .95), 0, .0, .3, 56), rug2 = cyl(1.2, .032, std(0xf6efe0, .95), 0, .003, .3, 56), wall = std(0xf3ede2); floor.castShadow = rug.castShadow = rug2.castShadow = false
    stuff.add(floor, rug, rug2, box(W * 2 + .4, 1.5, .2, wall, 0, .65, -D - .1), box(.2, 1.1, D * 2, wall, -W - .1, .45, 0), box(.2, 1.1, D * 2, wall, W + .1, .45, 0), box(W * 2 + .4, .3, .2, wall, 0, .05, D + .1))
    const sx = tall ? -1.5 : -2.6, sz = -D + .55, c = std(0x4aa99a), k = std(0x5cc0b0), px = W - .55, pz = -D + .55, tx = tall ? 1.9 : 3.3, tz = tall ? -2.2 : .4; stuff.add(box(2.9, .42, 1.0, c, sx, .27, sz), box(2.9, .95, .28, c, sx, .5, sz - .36), box(.3, .66, 1.0, c, sx - 1.45, .36, sz), box(.3, .66, 1.0, c, sx + 1.45, .36, sz), box(1.2, .16, .66, k, sx - .64, .54, sz + .12), box(1.2, .16, .66, k, sx + .64, .54, sz + .12))
    stuff.add(cyl(.26, .5, std(0xd9825b), px, .25, pz, 28, .34)); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = mesh(new THREE.SphereGeometry(.24, 12, 8), std(i % 2 ? 0x4f9b58 : 0x65b36c), px + Math.cos(a) * .26, .8 + i * .07, pz + Math.sin(a) * .26); l.scale.set(1, .42, 1); stuff.add(l) }
    stuff.add(cyl(.66, .12, std(0xb9804f, .5), tx, .52, tz, 44), cyl(.14, .46, std(0x8b5a33), tx, .23, tz), cyl(.4, .06, std(0x8b5a33), tx, .03, tz)); solid = [[sx - 1.62, sz - .6, sx + 1.62, sz + .52], [px - .36, pz - .36, px + .36, pz + .36], [tx - .4, tz - .4, tx + .4, tz + .4]]
  }
  const dist = (x, z, [a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)), wall = (x, z, r) => Math.abs(x) > W - r || Math.abs(z) > D - r || solid.some(q => dist(x, z, q) < r)
  const other = (r, x, z) => robots.find(q => q !== r && !q.up && Math.hypot(q.x - x, q.z - z) < BODY * 2.02 && Math.hypot(q.x - x, q.z - z) < Math.hypot(q.x - r.x, q.z - r.z)) || pups.find(p => !p.on && p.leap >= 1 && Math.hypot(p.x - x, p.z - z) < BODY + .42 && Math.hypot(p.x - x, p.z - z) < Math.hypot(p.x - r.x, p.z - r.z))
  const free = (x, z, r, me) => !wall(x, z, r) && !robots.some(q => q !== me && !q.up && Math.hypot(q.x - x, q.z - z) < BODY + r + .05) && !pups.some(p => p !== me && !p.on && Math.hypot(p.x - x, p.z - z) < r + .45)
  /** The free spot nearest to x, z */
  function spot(x, z, r, me) { for (let d = 0; d < 9; d += .15) for (let k = 0; k < Math.max(1, d * 16); k++) { const a = k / Math.max(1, d * 16) * 6.283, p = x + Math.cos(a) * d, q = z + Math.sin(a) * d; if (free(p, q, r, me)) return [p, q] } return [0, 0] }
  const R3 = {
    group: g, get size() { return [W, D] }, get robots() { return robots }, get crumbs() { return crumbs }, get pups() { return pups }, get eaten() { return n }, wall,
    enter(L, tall) { this.leave(); furnish(tall); g.visible = true; robots = []; crumbs = []; pups = dogs().map((d, i) => ({ d, x: 0, z: 0, a: 0, h: 0, on: null, leap: 1, from: null })); L.forEach((b, i) => { const r = { b, x: 0, z: 0, a: rnd(-3, 3), v: 0, turn: 0, back: 0, blind: 0, on: false, riders: [], jolt: 0 };[r.x, r.z] = spot(i ? (i % 3 - 1) * 2 : 0, i ? 1.8 - Math.floor(i / 3) * 1.6 : .3, BODY, r); robots.push(r); g.add(b.root); b.root.scale.setScalar(SIZE); b.root.rotation.set(0, r.a, 0) }); pups.forEach((p, i) => { [p.x, p.z] = spot((i - 1) * W * .72, D - .7, .45, p); p.a = Math.atan2(-p.x, .3 - p.z) }); if (robots[0]) { robots[0].a = 0; this.toggle(robots[0], true) } },
    leave() { for (const r of robots) g.remove(r.b.root); robots = []; pups = []; g.visible = false },
    refit(tall) { if (!g.visible || tall === W < D) return; furnish(tall); for (const c of [...robots, ...pups]) if (!c.on) [c.x, c.z] = spot(clamp(c.x, -W, W), clamp(c.z, -D, D), c.b ? BODY : .45, c); crumbs = [] },
    toggle(r, on = !r.on) { r.on = r.b.on = on; r.blind = 0; play(on ? 'voice' : 'sleepy', r.b.design.voice || 0) },
    at: (x, z, h = 0) => V(FAR + x, h, z), dogSpot: p => p.on ? V(FAR + p.on.x, .75, p.on.z) : V(FAR + p.x, .35, p.z),
    sprinkle(x, z) { let k = 0; for (let i = 0; i < 5; i++) { const p = x + rnd(-.25, .25), q = z + rnd(-.25, .25); if (wall(p, q, .12)) continue; if (crumbs.length >= MOST) crumbs.shift(); crumbs.push({ x: p, z: q, h: calm ? 0 : rnd(.5, .9), v: 0, s: rnd(.05, .085), t: rnd(0, 6), c: COLORS[Math.floor(rnd(0, 5))], by: null, k: 1 }); k++ } return k > 0 },
    lift(r) { r.up = true; r.v = 0 }, drop(r, x, z) { [r.x, r.z] = spot(clamp(x, -W, W), clamp(z, -D, D), BODY, r); r.up = false; r.back = r.turn = 0 },
    /** A tapped dog leaps on the nearest robot, or down again */
    hop(p) { if (p.leap < 1) return; p.from = [p.d.root.position.clone(), p.h]; p.leap = 0; if (p.on) { const r = p.on; r.riders.splice(r.riders.indexOf(p), 1); p.on = null;[p.x, p.z] = spot(r.x - Math.sin(r.a) * 1.3, r.z - Math.cos(r.a) * 1.3, .45, p) } else { const r = robots.filter(r => !r.up).sort((a, b) => a.riders.length - b.riders.length || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!r) { p.leap = 1; return } p.on = r; r.riders.push(p); if (!r.on) this.toggle(r, true) } },
    tick(dt) {
      for (const r of robots) {
        r.jolt = Math.max(0, r.jolt - dt * 3); if (r.up || !r.on) { r.v = Math.max(0, r.v - dt * 4); continue } r.blind -= dt
        if (r.back > 0) { r.back -= dt; const x = r.x - Math.sin(r.a) * dt * .7, z = r.z - Math.cos(r.a) * dt * .7; if (!wall(x, z, BODY) && !other(r, x, z)) { r.x = x; r.z = z } r.v = .4; continue }
        if (Math.abs(r.turn) > .02) { const s = Math.sign(r.turn) * Math.min(Math.abs(r.turn), dt * 2.6); r.a = wrap(r.a + s); r.turn -= s; r.v = .5; continue }
        let goal = null, far = 3.6; if (r.blind <= 0) for (const c of crumbs) if (!c.by && !c.h) { const d = Math.hypot(c.x - r.x, c.z - r.z); if (d < far) { far = d; goal = c } } if (goal) { const w = wrap(Math.atan2(goal.x - r.x, goal.z - r.z) - r.a); if (Math.abs(w) > .9) { r.turn = w; continue } r.a = wrap(r.a + clamp(w, -dt * 2.4, dt * 2.4)) }
        r.v = Math.min(1, r.v + dt * 2); const s = dt * 1.55 * r.v, x = r.x + Math.sin(r.a) * s, z = r.z + Math.cos(r.a) * s, hit = wall(x, z, BODY) || other(r, x, z)
        if (hit) { r.back = .28; r.turn = (Math.random() < .5 ? -1 : 1) * rnd(.9, 2.6); r.blind = goal ? 1.6 : 0; r.v = 0; r.jolt = 1; play(hit === true ? 'bump' : 'clack') } else { r.x = x; r.z = z }
        for (const c of crumbs) if (!c.by && c.h < .06 && Math.hypot(c.x - r.x, c.z - r.z) < BODY + .06) { c.by = r; n++; play('crumb') }
      }
      for (const c of crumbs) { if (c.h > 0) { c.v += 7 * dt; c.h = Math.max(0, c.h - c.v * dt) } if (c.by) c.k -= dt * 5 } if (crumbs.some(c => c.k <= 0)) crumbs = crumbs.filter(c => c.k > 0)
      for (const p of pups) p.leap = Math.min(1, p.leap + dt / .55)
    },
    /** held: { r, x, z } a robot in his hand */
    draw(dt, held) {
      for (const r of robots) { const m = r.b.root, up = held?.r === r; r.high = (r.high || 0) + ((up ? .9 : 0) - (r.high || 0)) * Math.min(1, dt * 12); m.position.set(up ? held.x : r.x, r.high, up ? held.z : r.z); m.rotation.set(calm ? 0 : -r.jolt * .05, r.a, up && !calm ? Math.sin(performance.now() / 160) * .06 : 0); r.b.draw(dt, r.on ? r.v : 0) }
      for (const p of pups) { const q = p.d.root.position, r = p.on; let to; if (r) { const m = r.b.root; to = V(FAR + m.position.x, m.position.y + TOP * SIZE + r.riders.indexOf(p) * .52, m.position.z); p.a += wrap(r.a - p.a) * Math.min(1, dt * 8) } else to = V(FAR + p.x, 0, p.z); if (p.leap < 1 && p.from) { q.lerpVectors(p.from[0], to, p.leap); q.y += Math.sin(p.leap * Math.PI) * .8 } else q.copy(to); p.h = q.y; p.d.root.rotation.set(0, p.a, 0) }
      bits.count = crumbs.length; crumbs.forEach((c, i) => { const k = c.by ? Math.max(0, c.k) : 1; o.position.set(c.by ? c.by.x + (c.x - c.by.x) * k : c.x, c.h + c.s * .6 + .02, c.by ? c.by.z + (c.z - c.by.z) * k : c.z); o.rotation.set(c.t, c.t * 2, 0); o.scale.setScalar(c.s * (.3 + .7 * k)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); bits.setColorAt(i, tint.setHex(c.c)) }); bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true
    },
  }
  return R3
}
