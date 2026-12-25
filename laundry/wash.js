// The washing machine's rules, with no graphics: stages of a wash, time puzzles, and how clothes tumble. One minute on the timer is one second.
export const MAX = 60, R = 1.2, SIZE = .33
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pick = (a, r) => a[Math.floor(r() * a.length)], sum = a => a.reduce((x, y) => x + y, 0)

/** Stages in order. given = { wash, rinse, spin } from a puzzle; filling up is the first part of its wash. */
export function plan(total, given) {
  if (given) { const fill = Math.min(4, given.wash / 3); return [['Fill', fill], ['Wash', given.wash - fill], ['Rinse', given.rinse], ['Spin', given.spin]].map(([name, len]) => ({ name, len })) }
  const fill = Math.min(5, total * .16), rinse = total * .24, spin = Math.min(15, total * .26)
  return [['Fill', fill], ['Wash', total - fill - rinse - spin], ['Rinse', rinse], ['Spin', spin]].map(([name, len]) => ({ name, len }))
}
/** Which stage it is with this many minutes left, and how far through that stage (0 to 1) */
export function stageAt(stages, left) {
  let end = sum(stages.map(s => s.len))
  for (const [i, s] of stages.entries()) { end -= s.len; if (left > end || i === stages.length - 1) return { i, name: s.name, k: clamp(1 - (left - end) / s.len, 0, 1) } }
}
const smooth = (k, a, b) => { const t = clamp((k - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** What the machine is doing: water and suds from 0 to 1, how fast the drum wants to turn (radians a second), whether water runs in or out */
export function machine({ name, k }) {
  if (name === 'Fill') return { water: smooth(k, 0, 1), suds: .25 * smooth(k, .5, 1), turn: 1.3, flow: k < .95 ? 1 : 0, dirt: 0 }
  if (name === 'Wash') return { water: 1, suds: .25 + .75 * smooth(k, 0, .7), turn: 2.8, flow: 0, dirt: .85 * smooth(k, .05, .95) }
  if (name === 'Rinse') {                                  // dirty water out, clean water in, and out again
    const out = 1 - smooth(k, 0, .28), back = smooth(k, .3, .55) * (1 - smooth(k, .82, 1))
    return { water: Math.max(out, back), suds: 1 - .8 * smooth(k, 0, .3) - .2 * smooth(k, .5, .9), turn: 2.6, flow: k < .28 || k > .82 ? -1 : k > .3 && k < .55 ? 1 : 0, dirt: .85 + .15 * smooth(k, .3, .8) }
  }
  return { water: 0, suds: 0, turn: 2.6 + 17.4 * smooth(k, .05, .45) * (1 - smooth(k, .86, 1)), flow: k < .6 ? -.4 : 0, dirt: 1 }
}

/** The dryer: three stages, then what it is doing. wet: how damp the clothes still are, 1 to 0 */
export function dryPlan(total) { const warm = Math.min(6, total * .2), cool = Math.min(8, total * .2); return [['Warm', warm], ['Dry', total - warm - cool], ['Cool', cool]].map(([name, len]) => ({ name, len })) }
export function dryer({ name, k }) {
  if (name === 'Warm') return { heat: smooth(k, 0, 1), wet: 1 - .15 * k, turn: 2.9 }
  if (name === 'Dry') return { heat: 1, wet: .85 * (1 - smooth(k, 0, .96)), turn: 2.9 }
  return { heat: 1 - smooth(k, 0, .8), wet: 0, turn: 2.9 - .9 * smooth(k, .7, 1) }
}
/** Minutes since twelve, as a clock says it */
export const clockTime = m => { m = ((Math.round(m) % 720) + 720) % 720; return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')}` }

/** Puzzles. until: it is 3:10, the clothes must be dry at 3:45, how many minutes?
    build: add buttons together to make the total. plan: three stages, how long is it altogether? */
export function makePuzzle(kind, level, r = Math.random) {
  if (kind === 'until') {                                   // first within the hour in fives, then past the hour, then any minute, then both
    const five = level < 2 ? 5 : 1, over = level === 1 || level > 2
    for (;;) { const hour = 1 + Math.floor(r() * 11), from = five * Math.floor(r() * (level < 1 ? 5 : 60 / five)), total = five * Math.ceil(r() * 55 / five), end = from + total
      if (total >= 10 && (over ? end > 60 : end < 60) && !(five === 1 && total % 5 === 0)) return { kind, start: hour * 60 + from, end: hour * 60 + end, total } }
  }
  if (kind === 'plan') {
    const n = level < 1 ? () => 5 * (1 + Math.floor(r() * 3)) : level < 2 ? () => 3 + Math.floor(r() * 12) : () => 6 + Math.floor(r() * 13)
    for (;;) { const wash = n() + (level < 1 ? 5 : 4), rinse = n(), spin = n(), total = wash + rinse + spin; if (total <= MAX && total >= 15 && !(level && total % 10 === 0)) return { kind, given: { wash, rinse, spin }, total } }
  }
  const chips = level < 1 ? [5, 10, 15] : level < 2 ? [5, 10, 20] : pick([[3, 7, 10], [4, 6, 15], [8, 9, 10], [6, 7, 20]], r)
  const count = level < 1 ? 2 + Math.floor(r() * 2) : 3 + Math.floor(r() * 2)
  for (;;) { const total = sum(Array.from({ length: count }, () => pick(chips, r))); if (total >= 15 && total <= MAX && !chips.includes(total)) return { kind, chips, total } }
}
/** How far the dial is from the answer, said kindly */
export const gap = (now, total) => now === total ? '' : now < total ? `${total - now} more` : `${now - total} too many`

/** Clothes in the drum are soft balls in a circle. The drum's wall drags them up, they fall back down, and a fast spin holds them to the wall.
    Returns the hardest landing of this step (for sound). */
export function tumble(items, dt, { omega, water = 0 }) {
  const steps = 4, h = dt / steps, top = -R + water * R * .95, w = R - SIZE; let thump = 0
  for (let n = 0; n < steps; n++) {
    for (const c of items) {
      const wet = clamp((top - c.y) / SIZE * .5 + .5, 0, 1)
      c.vy -= 14 * (1 - .72 * wet) * h; const drag = Math.exp(-h * (.25 + 2.2 * wet)); c.vx *= drag; c.vy *= drag
      c.x += c.vx * h; c.y += c.vy * h
      const d = Math.hypot(c.x, c.y)
      if (d > w - .02) {
        const nx = c.x / (d || 1), ny = c.y / (d || 1), out = c.vx * nx + c.vy * ny
        if (d > w) { c.x = nx * w; c.y = ny * w; if (out > 0) { thump = Math.max(thump, out); c.vx -= nx * out * 1.12; c.vy -= ny * out * 1.12 } }
        const along = -c.vx * ny + c.vy * nx, grip = 1 - Math.exp(-h * 16), change = (omega * w - along) * grip
        c.vx -= ny * change; c.vy += nx * change; c.spin += (omega - c.spin) * grip
      } else c.spin *= Math.exp(-h * .6)
      c.turn += c.spin * h
    }
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {     // clothes squash into each other a little
      const a = items[i], b = items[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .001, over = SIZE * 1.75 - d
      if (over <= 0) continue
      const nx = dx / d, ny = dy / d, push = over * .12, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push
      if (v < 0) { const j2 = -v * .4; a.vx -= nx * j2; a.vy -= ny * j2; b.vx += nx * j2; b.vy += ny * j2 }
    }
    for (const c of items) { const d = Math.hypot(c.x, c.y); if (d > w) { c.x *= w / d; c.y *= w / d } }
  }
  return thump
}
