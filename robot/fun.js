// Things that answer when touched or bumped: the three corgis, the toy box, the lamp and the furniture. None of it touches the math.
import * as THREE from 'three'
const V = (x, y, z) => new THREE.Vector3(x, y, z), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const DAY = new THREE.Color(0xcfe6e0), DUSK = new THREE.Color(0x3c3f68), SKY = new THREE.Color(0xffffff), DUSKY = new THREE.Color(0xa9a8ec)

// Khaan bounces at everything. Alii is quiet and loves fetch. Pisa is the grandpa: naps, hears late, takes it slow.
export const DOGS = {
  Khaan: { fast: 7.8, tires: .5, slow: 3, stamina: 6, late: 0, bark: 1, lively: 1 },
  Alii: { fast: 6.9, tires: .45, slow: 3, stamina: 4.5, late: 0, bark: 1.25, lively: .7 },
  Pisa: { fast: 4.4, tires: .25, slow: 2.6, stamina: 2, late: 1, bark: .72, lively: .35 },
}
function picture(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }

export function makeFun({ scene, models, dock, toys, play, sky, sun }) {
  // Simple boxes to touch: bigger than the things themselves, for small fingers
  const boxes = [], hit = (name, size, parent, at) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size)); m.visible = false; m.position.copy(at); m.name = name; parent.add(m); boxes.push(m); return m }
  const by = Object.fromEntries(toys.map(t => [t.name, t]))
  hit('Sofa', [4.7, 1.8, 1.5], by.Sofa, V(0, .9, 0)); hit('Shelf', [2.7, 3, .9], by.Shelf, V(0, 1.5, 0)); hit('Lamp', [1.4, 3.4, 1.2], by.Lamp, V(0, 1.7, 0))
  hit('Plant', [1.9, 2.4, 1.5], by.Plant, V(0, 1.2, 0)); hit('ToyBox', [1.7, 1.4, 1.5], by.ToyBox, V(0, .7, 0)); hit('dock', [1.3, .7, .9], dock, V(0, .35, 0))

  const sprites = (map, n) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false })); s.visible = false; s.userData.t = 9; scene.add(s); return s })
  const hearts = sprites(picture(64, 64, x => { x.fillStyle = '#ef5f7f'; x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(-8, 28, 12, -2, 32, 18); x.bezierCurveTo(52, -2, 72, 28, 32, 56); x.fill() }), 9)
  const zs = sprites(picture(64, 64, x => { x.fillStyle = '#ffffff'; x.strokeStyle = '#6a78a8'; x.lineWidth = 7; x.font = '800 54px ui-rounded, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('z', 32, 32); x.fillText('z', 32, 32) }), 3)
  const rise = (pool, dog, n) => { for (const [i, h] of pool.filter(h => h.userData.t > 1).slice(0, n).entries()) Object.assign(h.userData, { t: -i * .16, x: (i - (n - 1) / 2) * .5, dog }) }
  const love = (dog, n) => rise(hearts, dog, n)

  const dogs = Object.entries(DOGS).map(([name, nature]) => {
    const { root, mixer, idle, trot, bed } = models[name]; idle.time = Math.random() * 3
    return { name, nature, root, mixer, idle, trot, bed, box: hit(name, [1.7, 1.6, 2], scene, V(0, 0, 0)), run: null, trotting: 0, hop: 1, from: V(0, 0, 0), size: .5, cheer: 9, wait: null, met: false }
  }), dogNamed = Object.fromEntries(dogs.map(d => [d.name, d]))
  const riders = []                                         // bottom to top: more than one makes a tower

  const ball = new THREE.Mesh(new THREE.SphereGeometry(.27, 24, 16), new THREE.MeshLambertMaterial({ color: 0xff5a4e, emissive: 0x401008 })); ball.castShadow = true; ball.visible = false; scene.add(ball)
  const night = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, map: picture(220, 160, x => {
    x.fillStyle = '#272a55'; x.fillRect(0, 0, 220, 160); x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(168, 42, 19, 0, 7); x.fill(); x.fillStyle = '#272a55'; x.beginPath(); x.arc(160, 37, 17, 0, 7); x.fill()
    x.fillStyle = '#fff'; for (const [a, b, c] of [[30, 30, 2], [62, 62, 1.6], [92, 24, 2.2], [126, 70, 1.6], [48, 104, 1.8], [190, 92, 2], [20, 76, 1.4]]) { x.beginPath(); x.arc(a, b, c, 0, 7); x.fill() } }) }))
  night.position.set(.9, 3.4, -6.52); scene.add(night)
  const bulb = new THREE.PointLight(0xffc877, 0, 17, 1.4); bulb.position.set(-6.3, 3, -4.9); scene.add(bulb)
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(.39, .63, .77, 32), new THREE.MeshBasicMaterial({ color: 0xffe59a, transparent: true, opacity: 0 })); glow.position.set(-6.6, 2.8, -5.9); scene.add(glow)

  let lampOn = false, dusk = 0, toss = null, notes = 0, since = 0, known = false, clock = 0, nap = 0
  const squish = new Map(), ray = new THREE.Raycaster(), seat = V(0, 0, 0), riding = d => riders.includes(d)
  function leap(d, on) {                                    // onto Bíp, or home to bed
    if (riding(d)) riders.splice(riders.indexOf(d), 1)
    if (on) riders.push(d)
    d.run = null; d.hop = 0; d.from.copy(d.root.position)
  }
  const flee = d => { d.run = { t: 0, calm: 0, x: d.root.position.x, z: d.root.position.z, vx: 0, vz: 0, air: 0, leap: 0 }; d.hop = 1; play('bark', d.nature.bark); love(d, 1) }
  const later = (d, fn) => { if (d.nature.late) { d.wait = { t: d.nature.late, fn }; rise(zs, d, 1) } else fn() }

  /** The chase: quick at first, then slowly tiring, so every dog is caught in the end. */
  function chase(d, dt, robot, near) {
    const c = d.run, ax = c.x - robot.position.x, az = c.z - robot.position.z, gap = Math.hypot(ax, az) || .01, close = gap < 3.6
    c.t += dt; c.air = Math.min(1, c.air + dt / .45); c.calm = close ? 0 : c.calm + dt
    let x = 0, z = 0, speed = 0
    if (c.leap > 0) { c.leap -= dt; x = c.lx; z = c.lz; speed = 6.5 }                                                    // in the air, over Bíp's back
    else if (close) {                                       // of 16 ways to run, take the one that ends farthest from Bíp with room to spare
      let best = -9
      for (let i = 0; i < 16; i++) {
        const u = Math.sin(i * .3927), w = Math.cos(i * .3927), px = c.x + u * 2.4, pz = c.z + w * 2.4, qx = clamp(px, -5.1, 5.1), qz = clamp(pz, -3.5, near)
        const mid = Math.hypot(c.x + u * 1.1 - robot.position.x, c.z + w * 1.1 - robot.position.z)
        const score = Math.hypot(qx - robot.position.x, qz - robot.position.z) + Math.min(mid, 2) - Math.hypot(px - qx, pz - qz) * 1.6 + (u * c.vx + w * c.vz) * .09
        if (score > best) { best = score; x = u; z = w }
      }
      speed = Math.max(d.nature.slow, d.nature.fast - c.t * d.nature.tires)
    } else if (c.calm > 4) { x = d.bed.position.x - c.x; z = d.bed.position.z - c.z; speed = 2.6; if (Math.hypot(x, z) < 2.4) return leap(d, false) }   // nobody is chasing: back to bed
    for (const o of dogs) if (o !== d && o.run) { const ox = c.x - o.run.x, oz = c.z - o.run.z, od = Math.hypot(ox, oz) || .01; if (od < 1.5) { x += ox / od; z += oz / od; speed = Math.max(speed, 1.5) } }
    const l = Math.hypot(x, z) || 1, f = Math.min(1, dt * 6); c.vx += (x / l * speed - c.vx) * f; c.vz += (z / l * speed - c.vz) * f
    c.x += c.vx * dt; c.z += c.vz * dt
    if (c.air >= 1 && c.calm < 4) { c.x = clamp(c.x, -5.3, 5.3); c.z = clamp(c.z, -3.7, near + .2) }
    if (gap < 1.3 && c.t > .8 && c.t < d.nature.stamina && !(c.leap > 0)) {                                             // cornered but not tired yet: jump over
      const l = gap || 1; c.leap = .45; c.air = 0; c.lx = -ax / l; c.lz = -az / l; play('bark', d.nature.bark * 1.1)
    } else if (c.t > d.nature.stamina && gap < 1.25) { play('bark', d.nature.bark); love(d, 4); leap(d, true) }                            // caught: hop on for a ride
  }

  return {
    get state() { return { lampOn, tossing: !!toss, riders: riders.map(d => d.name), running: dogs.filter(d => d.run).map(d => d.name), at: Object.fromEntries(dogs.map(d => [d.name, [d.root.position.x, d.root.position.z]])) } },
    at(finger, camera) { if (!finger) return null; ray.setFromCamera(finger, camera); return ray.intersectObjects(boxes, false)[0]?.object.name || null },
    home() { for (const d of dogs) { d.root.position.set(d.bed.position.x, .24, d.bed.position.z); d.from.copy(d.root.position) } },
    rest() { for (const d of dogs) { d.wait = null; if (riding(d) || d.run) leap(d, false) } },
    tap(name) {
      const d = dogNamed[name]
      if (d) {
        known = true; if (d.hop < 1 || d.wait) return
        love(d, 3); if (d.run) { d.cheer = 0; return play('bark', d.nature.bark) }
        if (riding(d)) { play('bark', d.nature.bark); return leap(d, false) }
        return later(d, () => { play('bark', d.nature.bark); leap(d, true) })
      }
      squish.set(name, 0)
      if (name === 'Lamp') { lampOn = !lampOn; play('click', lampOn) } else if (name === 'Shelf') play('chime', notes++); else if (name === 'Plant') play('rustle')
      else { play('boing'); if (name === 'ToyBox' && !toss) toss = { t: 0, caught: false } }
    },
    bump(name) {
      const d = dogNamed[name]; if (!d) return this.tap(name)
      if (!d.run && !riding(d) && d.hop >= 1 && !d.wait) { known = true; later(d, () => flee(d)) }
    },
    draw(dt, { robot, playing, joy, calm, near }) {
      clock += dt
      for (const [name, t] of squish) {
        const o = by[name], k = calm ? 0 : Math.exp(-t * 5) * Math.sin(t * 22) * (name === 'Sofa' || name === 'Shelf' ? .07 : .15), sway = name === 'Plant' || name === 'Lamp'
        o.scale.set(1 + k * .6, 1 - k, 1 + k * .6); o.rotation.z = sway ? k * .6 : 0
        t > 1.4 ? (squish.delete(name), o.scale.set(1, 1, 1), o.rotation.z = 0) : squish.set(name, t + dt)
      }
      const fetcher = dogNamed.Alii
      for (const d of dogs) {
        const p = d.root.position, step = riders.indexOf(d), up = step >= 0, { lively } = d.nature
        d.cheer += dt; d.hop = Math.min(1, d.hop + dt / .6); d.mixer.update(dt)
        if (d.wait && (d.wait.t -= dt) <= 0) { const { fn } = d.wait; d.wait = null; fn() }
        if (d.run) chase(d, dt, robot, near)
        up ? seat.set(robot.position.x, .4 * robot.scale.x + step * .52, robot.position.z) : seat.set(d.bed.position.x, .24, d.bed.position.z)
        if (d.run) p.set(d.run.x, (d.run.t > .8 ? 0 : .24 * (1 - d.run.air)) + Math.sin(d.run.air * Math.PI) * (d.run.t > .8 ? 1.5 : .7), d.run.z)
        else { p.lerpVectors(d.from, seat, d.hop); if (d.hop < 1) p.y += Math.sin(d.hop * Math.PI) * (1.5 + Math.max(0, step) * .5) }
        if (!calm && d.hop >= 1 && (joy || d.cheer < 1)) p.y += Math.abs(Math.sin((joy || d.cheer) * 9)) * .24 * lively * (up ? 0 : 1)
        const pace = d.run ? Math.hypot(d.run.vx, d.run.vz) : 0; d.trotting += (Math.min(1, pace / 2.5) - d.trotting) * Math.min(1, dt * 10)
        d.trot.setEffectiveWeight(d.trotting); d.idle.setEffectiveWeight(1 - d.trotting); d.trot.timeScale = .6 + pace / 6; d.idle.timeScale = .6 + lively * .5
        d.size += ((up ? .43 : .5) - d.size) * Math.min(1, dt * 7); d.root.scale.setScalar(d.size)
        const look = toss ? ball.position : robot.position, face = up ? robot.rotation.y : pace > .6 ? Math.atan2(d.run.vx, d.run.vz) : Math.atan2(look.x - p.x, look.z - p.z)
        d.root.rotation.y += turn(d.root.rotation.y, face) * Math.min(1, dt * (up ? 14 - step * 3 : d.run ? 10 : 1 + lively * 2))   // the top of the tower turns a little later
        d.box.position.set(p.x, p.y + (up ? .45 : .7), p.z); d.box.rotation.y = d.root.rotation.y; d.box.scale.set(1, up ? .5 : 1, 1).multiplyScalar(up ? .75 : 1); d.box.updateMatrixWorld()
        const beside = playing && !up && !d.run && d.name !== 'Pisa' && Math.hypot(robot.position.x - d.bed.position.x, robot.position.z - d.bed.position.z) < 2.7
        if (beside && !d.met) { d.cheer = .4; love(d, 1) } d.met = beside         // a small hello when Bíp drives up
        d.asleep = d.name === 'Pisa' && !up && !d.run && d.hop >= 1 && !d.wait && !joy
      }
      if ((nap += dt) > 2.6) { nap = 0; if (dogNamed.Pisa.asleep) rise(zs, dogNamed.Pisa, 1) }
      since = playing && !known ? since + dt : 0; if (since > 9) { since = 0; love(dogNamed.Khaan, 1); dogNamed.Khaan.cheer = .5 }   // a hint, until the first tap
      for (const h of [...hearts, ...zs]) {
        const u = h.userData; u.t += dt / (zs.includes(h) ? 2.2 : 1.3); h.visible = u.t > 0 && u.t < 1; if (!h.visible) continue
        const p = u.dog.root.position; h.position.set(p.x + u.x + Math.sin(u.t * 6 + u.x * 4) * .12, p.y + 1.4 + u.t * 1.3, p.z); h.scale.setScalar(.5 * Math.min(1, u.t * 6)); h.material.opacity = Math.min(1, (1 - u.t) * 2.5)
      }
      // The ball flies to Alii, who knocks it back into the toy box
      ball.visible = !!toss
      if (toss) {
        toss.t += dt / .95; const box = by.ToyBox.position, p = fetcher.root.position, back = toss.t >= 1, t = back ? toss.t - 1 : toss.t, a = V(box.x, .9, box.z), b = V(p.x, p.y + 1.15, p.z)
        if (back && !toss.caught) { toss.caught = true; fetcher.cheer = 0; play('boing'); love(fetcher, 2) }
        if (t >= 1) { toss = null; squish.set('ToyBox', 0); play('note', 330, .1, .06) } else { ball.position.lerpVectors(back ? b : a, back ? a : b, t); ball.position.y += Math.sin(t * Math.PI) * 2.6; ball.rotation.x += dt * 7 }
      }
      // Evening
      dusk += ((lampOn ? 1 : 0) - dusk) * Math.min(1, dt * 3)
      sky.intensity = 2 - .7 * dusk; sky.color.lerpColors(SKY, DUSKY, dusk); sun.intensity = 1.9 - 1.2 * dusk; scene.background.lerpColors(DAY, DUSK, dusk)
      bulb.intensity = 28 * dusk; glow.material.opacity = .95 * dusk; glow.visible = night.visible = dusk > .01; night.material.opacity = dusk
    },
  }
}
