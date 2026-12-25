// The dryer's soft parts: warm glow, steam, specks in the drum, and the lint: fluff on the screen that rubs off into a ball and lands in the bin.
import * as THREE from 'three'

const N = 130, NX = 10, HOME = new THREE.Vector3(-.1, 7.05, .7), BIN = new THREE.Vector3(1.4, 7.1, 0)
function lump(w, rough) {                              // a sphere with a woolly surface
  const g = new THREE.SphereGeometry(1, w, Math.round(w * .65)), p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 7 + v.y * 3) * Math.cos(v.y * 8 - v.z * 5) + .6 * Math.sin(v.z * 13 + v.x * 11); v.multiplyScalar(1 + rough * n); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); return g
}
export function makeFluff(unit, screen) {
  const wool = new THREE.MeshLambertMaterial({ color: 0xffffff }), o = new THREE.Object3D(), v = new THREE.Vector3(), tint = new THREE.Color(), gray = new THREE.Color(0xb9b4c4)
  const patch = new THREE.InstancedMesh(lump(12, .09), wool, N); patch.frustumCulled = false; patch.castShadow = false; unit.add(patch)
  const puffs = Array.from({ length: N }, (_, i) => ({ x: ((i % NX) + .5 + (Math.floor(i / NX) % 2 ? .22 : -.22)) / NX * 1.02 - .51, y: -.1 - (Math.floor(i / NX) + .5) / (N / NX) * 1.3, r: .075 + ((i * .618) % 1) * .035, a: i * 2.4, on: false, k: 0 }))
  const ball = new THREE.Mesh(lump(48, .07), new THREE.MeshLambertMaterial({ color: gray })); ball.visible = false; ball.castShadow = true; unit.add(ball)
  let total = 0, got = 0, size = 0, cleanT = -1, thick = 1, clean = false, binned = false, justClean = false, justBinned = false

  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), grad = x.createRadialGradient(32, 32, 0, 32, 32, 32); grad.addColorStop(0, '#fff'); grad.addColorStop(.5, '#ffffff80'); grad.addColorStop(1, '#fff0'); x.fillStyle = grad; x.fillRect(0, 0, 64, 64)
  const soft = new THREE.CanvasTexture(c), steam = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 4; unit.add(s); return { s, t: i / 12, p: i * 1.9, k: 0 } })
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshBasicMaterial({ map: soft, color: 0xff8a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 3.05, -.45); unit.add(glow)
  const specks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.018, 1), new THREE.MeshBasicMaterial({ color: 0xfff6e8 }), 44); specks.frustumCulled = false; unit.add(specks); let whirl = 0, seen = 0

  return {
    get clean() { return clean }, get binned() { return binned }, get total() { return total }, get got() { return got },
    get justClean() { const j = justClean; justClean = false; return j }, get justBinned() { const j = justBinned; justBinned = false; return j },
    reset() { for (const p of puffs) { p.on = false; p.k = 0 } total = got = size = 0; cleanT = -1; clean = binned = justClean = justBinned = false; ball.visible = false },
    /** amount 0 to 1: longer drying leaves thicker fluff, tinted by the clothes it came from */
    fill(amount, colors) { this.reset(); thick = .8 + amount * .55; puffs.forEach((p, i) => { p.on = true; p.k = 0; patch.setColorAt(i, tint.copy(colors[Math.floor(i * .37) % colors.length]).lerp(gray, .8)) }); patch.instanceColor.needsUpdate = true; total = N },
    /** Rub at a point on the screen (its own coordinates); returns how many puffs came off */
    rub(px, py, r) { if (clean) return 0; let n = 0; for (const p of puffs) if (p.on && Math.hypot(p.x - px, p.y - py) < r) { p.on = false; p.k = 0; n++ } got += n; if (total && got > total * .86) { for (const p of puffs) if (p.on) { p.on = false; p.k = 0; got++ } clean = justClean = true; cleanT = 0 } return n },
    draw(dt, clock, { turn, heat, wet }) {
      puffs.forEach((p, i) => {
        const at = v.set(screen.position.x + p.x, screen.position.y + p.y, screen.position.z + .05); let s = total && screen.position.y > 6.32 ? 1 : 0
        if (!p.on) { p.k = Math.min(1, p.k + dt / .45); const w = p.k * p.k; at.lerp(HOME, w); at.z += Math.sin(w * Math.PI) * .35; s *= p.k < 1 ? 1 - .5 * w : 0 }
        o.position.copy(at); o.rotation.set(0, 0, p.a); o.scale.set(p.r * thick * s, p.r * thick * s * .85, p.r * .62 * s); if (!s) o.scale.setScalar(.0001); o.updateMatrix(); patch.setMatrixAt(i, o.matrix)
      }); patch.instanceMatrix.needsUpdate = true; patch.visible = screen.position.y > 6.32 && total > 0
      size += ((total ? Math.cbrt(got / total) * .36 * thick / 1.2 : 0) - size) * Math.min(1, dt * 6); ball.visible = size > .02; ball.scale.setScalar(size)
      if (cleanT >= 0) { cleanT += dt; if (cleanT > 1.3 && !binned) { binned = justBinned = true } }
      const w = Math.min(1, Math.max(0, (cleanT - .7) / .6)); ball.position.lerpVectors(HOME, BIN, w); ball.position.y += Math.sin(w * Math.PI) * .9 + (w ? 0 : Math.sin(clock * 3) * .03); ball.rotation.set(clock * (w && w < 1 ? 4 : 0), 0, got * .05 + w * 3)
      glow.material.opacity = heat * (.62 + .08 * Math.sin(clock * 2.3))
      for (const b of steam) { b.t += dt / 2.8; if (b.t > 1) { b.t -= 1; b.k = wet } b.s.position.set(1.75 + Math.sin(b.t * 5 + b.p) * .22, 6.2 + b.t * 1.9, -1.2); b.s.scale.setScalar(.35 + b.t * .95); b.s.material.opacity = b.k * .75 * Math.sin(b.t * Math.PI) }
      whirl += turn * dt * .55; seen += ((turn > 1 ? heat * (1 - wet * .7) : 0) - seen) * Math.min(1, dt * 2); specks.visible = seen > .02
      if (specks.visible) { for (let i = 0; i < 44; i++) { const r = .25 + ((i * .618) % 1) * .85 + .06 * Math.sin(clock * 2 + i), a = i * 2.4 + whirl * (1.3 - r * .5); o.position.set(Math.cos(a) * r, 3.05 + Math.sin(a) * r, .1 + ((i * .37) % 1) * 1.1); o.rotation.set(0, 0, 0); o.scale.setScalar(Math.max(.001, seen * (.6 + (i % 4) * .3))); o.updateMatrix(); specks.setMatrixAt(i, o.matrix) } specks.instanceMatrix.needsUpdate = true }
    },
  }
}
