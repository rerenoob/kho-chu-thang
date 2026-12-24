// The herding rules, with no graphics, so they can be tested on their own.
// Ground units: x is left/right, z runs from the basket (far, negative) to the start (near, positive).
export const ARENA = { x: 6.5, near: 9.5, far: -9.5 }
export const BASKET = { x: 0, z: -7.2, r: 1.5 }
const DOG_SPEED = 6.2, SCARE = 2.7, CATCH = BASKET.r + 1.1
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function newGame(count = 10, random = Math.random) {
  const dumplings = Array.from({ length: count }, (_, i) => ({
    x: ((i % 4) - 1.5) * 2.7 + (random() - .5) * 1.2,
    z: 4.5 - Math.floor(i / 4) * 3 + (random() - .5) * 1.4,
    vx: 0, vz: 0, face: random() * 6.28, home: false, wander: random() * 6.28, slot: -1,
  }))
  return { dog: { x: 0, z: 8, face: Math.PI, speed: 0 }, dumplings, home: 0, won: false, random }
}

/** Move everything on by dt seconds. target is where the finger points ({x, z}) or null. Returns what happened. */
export function step(g, dt, target) {
  const events = [], d = g.dog
  let want = 0, tx = 0, tz = 0
  if (target) {
    tx = clamp(target.x, -ARENA.x, ARENA.x) - d.x
    tz = clamp(target.z, ARENA.far, ARENA.near) - d.z
    const dist = Math.hypot(tx, tz)
    if (dist > .25) { want = DOG_SPEED * Math.min(1, dist / 1.4); tx /= dist; tz /= dist }
  }
  d.speed += (want - d.speed) * Math.min(1, dt * 9)
  if (want) {
    const turn = Math.atan2(Math.sin(Math.atan2(tx, tz) - d.face), Math.cos(Math.atan2(tx, tz) - d.face))
    d.face += turn * Math.min(1, dt * 11)
    d.x += tx * d.speed * dt; d.z += tz * d.speed * dt
  }
  const bx = d.x - BASKET.x, bz = d.z - BASKET.z, bd = Math.hypot(bx, bz) || 1, keep = BASKET.r + .8
  if (bd < keep) { d.x = BASKET.x + bx / bd * keep; d.z = BASKET.z + bz / bd * keep }
  d.x = clamp(d.x, -ARENA.x, ARENA.x); d.z = clamp(d.z, ARENA.far, ARENA.near)

  for (const p of g.dumplings) {
    if (p.home) continue
    const ax = p.x - d.x, az = p.z - d.z, near = Math.hypot(ax, az) || .01
    const hx = BASKET.x - p.x, hz = BASKET.z - p.z, far = Math.hypot(hx, hz) || .01
    let fx = 0, fz = 0
    if (near < SCARE) {
      // Run from the dog, leaning toward the basket: chasing from any side still makes progress
      fx = ax / near + hx / far * .9; fz = az / near + hz / far * .9
      const k = (2.6 + 3.6 * (1 - near / SCARE)) / (Math.hypot(fx, fz) || 1)
      fx *= k; fz *= k
      if (!p.scared) { p.scared = true; events.push({ type: 'squeak', p }) }
    } else {
      if (near > SCARE + .8) p.scared = false
      p.wander += (g.random() - .5) * dt * 5
      fx = Math.sin(p.wander) * .35; fz = Math.cos(p.wander) * .35
      p.alone = p.scared ? 0 : (p.alone || 0) + dt
      if (p.alone > 6) {                                    // forgotten ones slowly gather in front of the basket
        const gx = -p.x, gz = BASKET.z + 4.8 - p.z, gd = Math.max(1, Math.hypot(gx, gz))
        fx += gx / gd * .7; fz += gz / gd * .7              // stronger than the wandering above
      }
    }
    if (!p.scared && far < CATCH + 1.4) { fx = -hx / far * .8; fz = -hz / far * .8 }     // only the dog can send them home
    for (const q of g.dumplings) {
      if (q === p || q.home) continue
      const sx = p.x - q.x, sz = p.z - q.z, s = Math.hypot(sx, sz) || .01
      if (s < .95) { fx += sx / s * 2; fz += sz / s * 2 }
    }
    if (p.x > ARENA.x - .8) fx -= 2; if (p.x < .8 - ARENA.x) fx += 2      // never stuck against the edge
    if (p.z > ARENA.near - .8) fz -= 2; if (p.z < ARENA.far + .8) fz += 2
    p.vx += (fx - p.vx) * Math.min(1, dt * 7); p.vz += (fz - p.vz) * Math.min(1, dt * 7)
    p.x = clamp(p.x + p.vx * dt, -ARENA.x, ARENA.x); p.z = clamp(p.z + p.vz * dt, ARENA.far, ARENA.near)
    if (Math.hypot(p.vx, p.vz) > .15) p.face = Math.atan2(p.vx, p.vz)
    if (Math.hypot(p.x - BASKET.x, p.z - BASKET.z) < CATCH) {
      p.home = true; p.slot = g.home++
      events.push({ type: 'home', p })
    }
  }
  if (!g.won && g.home === g.dumplings.length) { g.won = true; events.push({ type: 'won' }) }
  return events
}
