// The math and the vacuuming, with no graphics, so they can be tested on their own.
// Everything on the floor is a crumb (1) or a dust bunny (10). z runs from the back wall (negative) to the player.
// Two room layouts: mats in front of the rug on tall screens, beside it on wide ones. area is where the robot can drive;
// view is what the camera must show.
// Where the dogs sleep, for each room layout ('upright' is the tall layout on a narrow screen)
export const BEDS = {
  wide: { Khaan: [-7.2, 2.3], Alii: [-7.2, .15], Pisa: [5.2, -4.5] },
  tall: { Khaan: [7.15, -1.1], Alii: [-7.2, .4], Pisa: [5.2, -4.5] },
  upright: { Khaan: [3.6, 7.5], Alii: [-3.6, 7.5], Pisa: [5.2, -4.5] },
}
export const bedsFor = name => Object.entries(BEDS[name]).map(([name, [x, z]]) => ({ name, x, z }))
export const DOCK = { x: .95, z: -4.3 }                     // where the robot parks
export const LAYOUTS = {
  tall: { area: { x0: -6.1, x1: 6.1, near: 5.9, far: -4.9 }, view: { x0: -5.4, x1: 5.4, near: 5.5, far: -4.3 }, mats: [{ x: -3.5, z: 4.5 }, { x: 0, z: 4.5 }, { x: 3.5, z: 4.5 }] },
  wide: { area: { x0: -6.1, x1: 7.6, near: 2.9, far: -4.9 }, view: { x0: -5.4, x1: 7.6, near: 2.9, far: -4.3 }, mats: [{ x: 6.9, z: -2.75 }, { x: 6.9, z: -.35 }, { x: 6.9, z: 2.05 }] },
}
export const FLOOR = { x: 4.9, near: 2.5, far: -3.5 }       // where dust can be
// Furniture the robot bumps into. The dog beds are added by the game (g.beds), because they move with the layout.
const SOLIDS = [{ name: 'Sofa', x0: -4.8, x1: 0, z0: -7, z1: -4.98 }, { name: 'Shelf', x0: 2.3, x1: 4.9, z0: -7, z1: -5.5 }, { name: 'ToyBox', x0: -8.1, x1: -6.65, z0: -2.75, z1: -1.65 },
  { name: 'Lamp', x0: -6.6, x1: -6.6, z0: -5.9, z1: -5.9, r: .6 }, { name: 'Plant', x0: 6.7, x1: 6.7, z0: -5.7, z1: -5.7, r: .6 }]
const BODY = .72, SPEED = 5, HOLD = .6
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const LEVELS = [[11, 18], [21, 39], [31, 59], [51, 95]]
export const TOP = LEVELS.length - 1

/** kind 'add' or 'sub'. Most problems need regrouping. Returns { kind, a, b, answer, choices }. */
export function makeProblem(kind, level, random = Math.random) {
  const int = (a, b) => a + Math.floor(random() * (b - a + 1)), [lo, hi] = LEVELS[clamp(level, 0, TOP)]
  const regroup = level === 0 || random() < .8
  for (;;) {
    let a, b, answer
    if (kind === 'sub') {
      a = int(lo, hi); b = level === 0 ? int(2, 9) : int(4, a - 3); answer = a - b
      if ((b % 10 > a % 10) !== regroup) continue
    } else {
      answer = int(lo, hi); b = level === 0 ? int(2, 9) : int(4, answer >> 1); a = answer - b
      if (a < b || (level === 0 && a > 9) || (a % 10 + b % 10 >= 10) !== regroup) continue
    }
    // Wrong mats are the answers you get from the usual slips, not random numbers
    const slip = kind === 'sub' ? Math.abs(Math.floor(a / 10) - Math.floor(b / 10)) * 10 + Math.abs(a % 10 - b % 10) : answer - 10
    const near = [answer + 1, answer - 1, answer + 2, answer - 2, answer + 10].sort(() => random() - .5)
    const wrong = [...new Set([slip, ...near])].filter(n => n > 0 && n < 100 && n !== answer).slice(0, 2)
    return { kind, a, b, answer, choices: [answer, ...wrong].sort((p, q) => p - q) }
  }
}

function scatter(items, n, random, x0, x1, color) {
  const all = [...Array(Math.floor(n / 10)).fill(10), ...Array(n % 10).fill(1)]
  for (const v of all) {
    let best, room = -1
    for (let k = 0; k < 40; k++) {                          // the roomiest of 40 random spots
      const p = { x: x0 + random() * (x1 - x0), z: FLOOR.far + random() * (FLOOR.near - FLOOR.far) }
      const d = Math.min(9, ...items.map(q => Math.hypot(p.x - q.x, p.z - q.z) - (q.v + v > 10 ? .4 : 0)))
      if (d > room) { room = d; best = p }
    }
    items.push({ ...best, v, color, wait: 0 })
  }
}

export function newRound(problem, random = Math.random, layout = 'tall') {
  const items = [], { kind, a, b } = problem
  if (kind === 'sub') scatter(items, a, random, -FLOOR.x, FLOOR.x, 0)
  else { scatter(items, a, random, -FLOOR.x, -.5, 0); scatter(items, b, random, .5, FLOOR.x, 1) }
  return { problem, items, need: kind === 'sub' ? b : a + b, bin: 0, phase: 'clean', going: false, docked: false, misses: 0, mats: [], robot: { x: 0, z: layout === 'wide' ? 2 : 4.6, face: Math.PI, speed: 0 }, beds: [], touching: new Set(), layout, random }
}
/** The screen was turned: move the mats, and the robot if it is now outside. Nothing else changes. */
export function setLayout(g, layout) {
  g.layout = layout; const { area, mats } = LAYOUTS[layout]
  g.mats.forEach((m, i) => Object.assign(m, mats[i], { hold: 0, armed: false }))
  g.robot.x = clamp(g.robot.x, area.x0, area.x1); g.robot.z = clamp(g.robot.z, area.far, area.near)
}

/** Ten loose crumbs roll together into a bunny, so what is left always reads as tens and ones. */
function rollUp(g, events) {
  for (let ones = g.items.filter(p => p.v === 1); ones.length >= 10; ones = g.items.filter(p => p.v === 1)) {
    const c = ones[0], ten = ones.sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z)).slice(0, 10)
    const bunny = { x: ten.reduce((s, p) => s + p.x, 0) / 10, z: ten.reduce((s, p) => s + p.z, 0) / 10, v: 10, color: 0, wait: 0 }
    g.items = g.items.filter(p => !ten.includes(p)); g.items.push(bunny)
    events.push({ type: 'roll', items: ten, bunny })
  }
}

/** Help after a miss: everything lines up in tens and ones, easy to count. When adding, the bin empties back onto the floor. */
function lineUp(g) {
  if (g.problem.kind === 'add' && !g.items.length) for (let n = g.problem.answer; n > 0;) { const v = n >= 10 ? 10 : 1; g.items.push({ x: g.robot.x, z: g.robot.z, v, color: 0, wait: 0 }); n -= v }
  const tens = g.items.filter(p => p.v === 10), ones = g.items.filter(p => p.v === 1), wide = Math.min(1.15, 9.4 / Math.max(1, tens.length))
  tens.forEach((p, i) => { p.gx = (i - (tens.length - 1) / 2) * wide; p.gz = -2.1 })
  ones.forEach((p, i) => { p.gx = (i % 5 - (Math.min(5, ones.length) - 1) / 2) * .75; p.gz = -.1 + Math.floor(i / 5) * .8 })
}

/** Send the robot back to base by itself. Touching the floor takes over again. */
export function goHome(g) { if (g.phase !== 'done' && !g.docked) g.going = true }

/** Phases: clean (vacuum), base (bin has enough, go back), count (pick a mat), done. */
export function step(g, dt, target) {
  const events = [], r = g.robot, { area, mats } = LAYOUTS[g.layout]
  let want = 0
  if (g.phase === 'done') { target = null; if (!g.emptied && !g.docked && (g.cheer -= dt) < 0) g.going = true }      // a little dance, then home by itself
  if (target) g.going = false
  else if (g.going) target = Math.abs(r.x - DOCK.x) > .3 && r.z < -3.5 ? { x: r.x, z: -3 } : r.z > -3.2 && Math.abs(r.x - DOCK.x) > .3 ? { x: DOCK.x, z: -3.1 } : DOCK
  if (target) {
    const tx = clamp(target.x, area.x0, area.x1) - r.x, tz = clamp(target.z, area.far, area.near) - r.z, dist = Math.hypot(tx, tz)
    if (dist > .12) {
      const at = Math.atan2(tx, tz) - r.face, turn = Math.atan2(Math.sin(at), Math.cos(at))
      r.face += clamp(turn, -8 * dt, 8 * dt)
      want = SPEED * Math.min(1, dist / .9) * Math.max(0, Math.cos(turn)) ** 2
    }
  }
  r.speed += (want - r.speed) * Math.min(1, dt * 10)
  r.x = clamp(r.x + Math.sin(r.face) * r.speed * dt, area.x0, area.x1); r.z = clamp(r.z + Math.cos(r.face) * r.speed * dt, area.far, area.near)

  for (const s of [...SOLIDS, ...g.beds.map(b => ({ name: b.name, x0: b.x, x1: b.x, z0: b.z, z1: b.z, r: .95 }))]) {
    const x = r.x - clamp(r.x, s.x0, s.x1), z = r.z - clamp(r.z, s.z0, s.z1), d = Math.hypot(x, z) || .001, gap = BODY + (s.r || 0)
    if (d > gap + .2) g.touching.delete(s.name)
    if (d >= gap) continue
    r.x = clamp(r.x + x / d * (gap - d), area.x0, area.x1); r.z = clamp(r.z + z / d * (gap - d), area.far, area.near)
    if (!g.touching.has(s.name)) { if (r.speed > .25) events.push({ type: 'bump', name: s.name }); g.touching.add(s.name) }   // once per bump, not while leaning on it
    r.speed = Math.min(r.speed, 1.5)
  }

  for (const p of [...g.items]) {
    p.wait = Math.max(0, p.wait - dt)
    if (g.phase !== 'clean' || p.wait || !g.need || Math.hypot(p.x - r.x, p.z - r.z) > (p.v === 10 ? .95 : .8)) continue
    g.items.splice(g.items.indexOf(p), 1)
    if (p.v <= g.need) { g.need -= p.v; g.bin += p.v; events.push({ type: 'suck', item: p }) } else {
      const crumbs = Array.from({ length: 10 }, (_, i) => { const a = i * .628 + .3, d = i % 2 ? .95 : 1.35
        return { x: clamp(p.x + Math.sin(a) * d, -FLOOR.x, FLOOR.x), z: clamp(p.z + Math.cos(a) * d, FLOOR.far, FLOOR.near), v: 1, color: p.color, wait: .7, fx: p.x, fz: p.z } })
      g.items.push(...crumbs); events.push({ type: 'pop', item: p, crumbs })
    }
  }
  for (const p of g.items) {                                // keep a little space around everything, so it can be counted
    if (p.gx !== undefined) { p.x += (p.gx - p.x) * Math.min(1, dt * 5); p.z += (p.gz - p.z) * Math.min(1, dt * 5); continue }
    for (const q of g.items) if (q !== p) {
      const x = p.x - q.x, z = p.z - q.z, d = Math.hypot(x, z) || .01, gap = p.v + q.v === 2 ? .52 : p.v + q.v === 11 ? .85 : 1.15
      if (d < gap) { p.x += (x / d + (g.random() - .5) * .2) * (gap - d) * dt * 5; p.z += (z / d + (g.random() - .5) * .2) * (gap - d) * dt * 5 }
    }
    p.x = clamp(p.x, -FLOOR.x, FLOOR.x); p.z = clamp(p.z, FLOOR.far, FLOOR.near)
  }

  if (g.phase === 'clean' && !g.need) {
    g.phase = 'base'; g.docked = false; rollUp(g, events)
    events.push({ type: 'cleaned' })
  }
  const parked = Math.hypot(r.x - DOCK.x, r.z - DOCK.z) < .3
  if (parked && !g.docked) {
    g.docked = true; g.going = false; events.push({ type: 'docked' })
  } else if (!parked && Math.hypot(r.x - DOCK.x, r.z - DOCK.z) > .7) g.docked = false
  if (g.docked && g.phase === 'done' && !g.emptied) { g.emptied = true; events.push({ type: 'empty', amount: g.bin }); g.bin = 0 }   // back at base after a right answer: the bin empties
  if (g.docked && g.phase === 'base') {
    g.phase = 'count'
    g.mats = mats.map((m, i) => ({ ...m, n: g.problem.choices[i], hold: 0, out: false, armed: false }))
    events.push({ type: 'asks' })
  } else if (g.phase === 'count') for (const m of g.mats) {
    const on = Math.hypot(m.x - r.x, m.z - r.z) < .95
    if (!on) { m.armed = true; m.hold = 0; continue }       // a mat only counts after driving onto it
    if (m.out || !m.armed) continue
    if ((m.hold += dt) < HOLD) continue
    const right = m.n === g.problem.answer
    if (right) { g.phase = 'done'; g.cheer = 1.25 } else { m.out = true; m.hold = 0; g.misses++; lineUp(g) }
    events.push({ type: right ? 'right' : 'notyet', mat: m })
    break
  }
  return events
}
export const onFloor = g => g.items.reduce((s, p) => s + p.v, 0)
