// Clothes as real cloth, with no graphics. Each garment hangs on a loose net of points; the drum drags the points along, they fold, fall and pile up,
// and the garment's own mesh is then bent to follow its net. Coordinates are the drum's: x and y across it, z toward the player.
import { R } from './wash.js'
const CELL = .15, WALL = R - .03, THICK = .165, REST = 3
export const SCALE = 1                                      // size of the clothes inside a drum

/** The net for one garment, from its flat mesh (x across, y up, z = thickness) */
export function makeNet(pos) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const count = pos.length / 3
  for (let v = 0; v < count; v++) { const x = pos[v * 3], y = pos[v * 3 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const nx = Math.max(3, Math.round((x1 - x0) / CELL)), ny = Math.max(3, Math.round((y1 - y0) / CELL)), W = nx + 1, id = new Int16Array(W * (ny + 1)).fill(-1), cx = (x1 - x0) / nx, cy = (y1 - y0) / ny
  const corner = new Int16Array(count * 4), part = new Float32Array(count * 2), used = []
  const get = (i, j) => { const k = j * W + i; if (id[k] < 0) { id[k] = used.length; used.push([i, j]) } return id[k] }
  for (let v = 0; v < count; v++) {                           // only squares that hold cloth get points, so trouser legs hang apart
    const u = (pos[v * 3] - x0) / cx, w = (pos[v * 3 + 1] - y0) / cy, i = Math.min(nx - 1, Math.floor(u)), j = Math.min(ny - 1, Math.floor(w))
    part[v * 2] = u - i; part[v * 2 + 1] = w - j; corner.set([get(i, j), get(i + 1, j), get(i, j + 1), get(i + 1, j + 1)], v * 4)
  }
  const n = used.length, flat = new Float32Array(n * 3), links = [], side = new Int16Array(n * 4), has = (i, j) => i < 0 || j < 0 || i > nx || j > ny ? -1 : id[j * W + i]
  used.forEach(([i, j], a) => {
    flat[a * 3] = x0 + i * cx; flat[a * 3 + 1] = y0 + j * cy
    for (const [di, dj, s] of [[1, 0, 1], [0, 1, 1], [1, 1, .55], [-1, 1, .55], [2, 0, .3], [0, 2, .3]]) { const b = has(i + di, j + dj); if (b >= 0 && (di < 2 && dj < 2 || has(i + di / 2, j + dj / 2) >= 0)) links.push(a, b, Math.hypot(di * cx, dj * cy) * SCALE, s) }
    const l = has(i - 1, j), r = has(i + 1, j), d = has(i, j - 1), u = has(i, j + 1); side.set([l < 0 ? a : l, r < 0 ? a : r, d < 0 ? a : d, u < 0 ? a : u], a * 4)
  })
  return { n, flat, corner, part, side, count, links: Float32Array.from(links), p: new Float32Array(n * 3), q: new Float32Array(n * 3), wall: new Uint8Array(n), tu: new Float32Array(n * 3), tv: new Float32Array(n * 3) }
}
/** Drop a garment into the drum: shape = its points around their middle, at scale 1 */
export function place(net, shape, x, y, z, vy = -1.5) {
  for (let i = 0; i < net.n; i++) { const k = i * 3; net.p[k] = x + shape[k] * SCALE; net.p[k + 1] = y + shape[k + 1] * SCALE; net.p[k + 2] = z + shape[k + 2] * SCALE + ((i * .37) % 1 - .5) * .02
    for (let j = 0; j < 3; j++) net.q[k + j] = 0; net.q[k + 1] = vy }                                      // q is speed
  net.asleep = 0
}
/** The drum has stood still for a while: the pile is left as it lies, and costs nothing */
export const resting = net => net.asleep > REST
export function middle(net) { let x = 0, y = 0, z = 0; for (let i = 0; i < net.n; i++) { x += net.p[i * 3]; y += net.p[i * 3 + 1]; z += net.p[i * 3 + 2] } return [x / net.n, y / net.n, z / net.n] }

const GRID = 18, DEEP = 11, STEP = .17, heads = new Int32Array(GRID * GRID * DEEP), cellOf = v => Math.max(0, Math.min(GRID - 1, Math.floor((v + 1.44) / STEP)))
let old = new Float32Array(0), next = new Int32Array(0), who = [], px = new Float32Array(0)
/** Move every garment in one drum. turn: the drum's angle, for the three fins that lift the clothes. balls: hard round things { x, y, z, r } that push the cloth.
    Returns the hardest landing (for sound). */
export function tumbleCloth(nets, dt, { omega, water = 0, turn = 0, back = -.86, front = -.06, balls = [] }) {
  if (!nets.length) return 0
  const calm = Math.abs(omega) < .02; if (calm && nets.every(resting)) return 0
  const steps = Math.max(1, Math.ceil(dt / .0052)), h = dt / steps, top = -R + water * R * .95, N = nets.reduce((s, n) => s + n.n, 0); let thump = 0
  if (old.length < N * 3) { old = new Float32Array(N * 3); px = new Float32Array(N * 3); next = new Int32Array(N) }
  for (const n of nets) n.hit = 0
  for (let s = 0; s < steps; s++) {
    turn += omega * h; let o = 0
    for (const net of nets) {                                 // fall, and slow down in air or water
      const { p, q } = net
      for (let i = 0; i < net.n; i++) { const k = i * 3, wet = Math.max(0, Math.min(1, (top - p[k + 1]) * 4 + .5)), drag = Math.exp(-h * (.5 + 2.6 * wet)); q[k + 1] -= 14 * (1 - .8 * wet) * h
        for (let j = 0; j < 3; j++) { old[o + k + j] = p[k + j]; p[k + j] += (q[k + j] *= drag) * h } }
      o += net.n * 3
    }
    for (let it = 0; it < 4; it++) for (const { p, links } of nets) for (let l = 0; l < links.length; l += 4) {            // cloth hardly stretches, but squashes and folds easily
      const a = links[l] * 3, b = links[l + 1] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, off = d - links[l + 2], f = off / d * .5 * links[l + 3] * (off < 0 ? .45 : 1)
      p[a] += x * f; p[a + 1] += y * f; p[a + 2] += z * f; p[b] -= x * f; p[b + 1] -= y * f; p[b + 2] -= z * f
    }
    if (s % 2 === 0) apart(nets, N)
    for (const net of nets) {
      const { p, wall } = net
      for (let i = 0; i < net.n; i++) {
        const k = i * 3
        for (const b of balls) { const x = p[k] - b.x, y = p[k + 1] - b.y, z = p[k + 2] - b.z, d = Math.sqrt(x * x + y * y + z * z) || 1e-6, r = b.r + .05; if (d < r) { const f = (r - d) / d * .5; p[k] += x * f; p[k + 1] += y * f; p[k + 2] += z * f } }
        const d = Math.hypot(p[k], p[k + 1]); wall[i] &= 1
        if (d > WALL) { p[k] *= WALL / d; p[k + 1] *= WALL / d; wall[i] |= 2 }
        else if (d > R - .32) { const a = ((Math.atan2(p[k + 1], p[k]) - turn - Math.PI / 2) % 2.0944 + 3.1416) % 2.0944 - 1.0472; if (Math.abs(a) * d < .13) wall[i] |= 4 }        // caught by a fin
        if (p[k + 2] < back) p[k + 2] = back; else if (p[k + 2] > front) p[k + 2] = front
      }
    }
    o = 0
    for (const net of nets) {                                 // new speeds; the wall and the fins drag the cloth along
      const { p, q, wall } = net; let land = 0
      for (let i = 0; i < net.n; i++) {
        const k = i * 3, d = Math.hypot(p[k], p[k + 1]) || 1e-6, ox = p[k] / d, oy = p[k + 1] / d, before = q[k] * ox + q[k + 1] * oy
        for (let j = 0; j < 3; j++) q[k + j] = Math.max(-30, Math.min(30, (p[k + j] - old[o + k + j]) / h))
        const touch = wall[i] & 6; if (touch) {
          if (touch & 2 && !(wall[i] & 1) && before > .6) land += before
          const grip = 1 - Math.exp(-h * (touch & 4 ? 60 : 13)), out = q[k] * ox + q[k + 1] * oy, along = -q[k] * oy + q[k + 1] * ox, change = (omega * d - along) * grip, stop = touch & 2 ? Math.max(0, out) : 0
          q[k] += -oy * change - ox * stop; q[k + 1] += ox * change - oy * stop; q[k + 2] *= 1 - grip * .5
        }
        wall[i] = touch & 2 ? 1 : 0
      }
      net.hit += land / net.n; net.asleep = calm ? (net.asleep || 0) + h : 0; if (calm) { const slow = 1 - h * (2 + net.asleep * 7); for (let i = 0; i < q.length; i++) q[i] *= slow }
      o += net.n * 3
    }
  }
  for (const n of nets) thump = Math.max(thump, n.hit * 5)
  return thump
}
function apart(nets, N) {                                     // cloth lies on cloth: points of different clothes, or far-apart points of one, keep their distance
  heads.fill(-1); who = []; let g = 0; for (const net of nets) for (let i = 0; i < net.n; i++) { who.push(net); px[g * 3] = net.p[i * 3]; px[g * 3 + 1] = net.p[i * 3 + 1]; px[g * 3 + 2] = net.p[i * 3 + 2]; g++ }
  const layer = z => Math.max(0, Math.min(DEEP - 1, Math.floor((z + .95) / STEP)))
  for (let a = 0; a < N; a++) {
    const k = a * 3, x = px[k], y = px[k + 1], z = px[k + 2], i = cellOf(x), j = cellOf(y), l = layer(z)
    for (let c = Math.max(0, l - 1); c <= Math.min(DEEP - 1, l + 1); c++) for (let b = Math.max(0, j - 1); b <= Math.min(GRID - 1, j + 1); b++) for (let e = Math.max(0, i - 1); e <= Math.min(GRID - 1, i + 1); e++) {
      for (let o = heads[(c * GRID + b) * GRID + e]; o >= 0; o = next[o]) {
        const m = o * 3, dx = x - px[m], dy = y - px[m + 1], dz = z - px[m + 2], d2 = dx * dx + dy * dy + dz * dz, near = who[a] === who[o] ? .11 : THICK; if (d2 > near * near || d2 < 1e-9) continue
        const d = Math.sqrt(d2), f = (near - d) / d * .3; px[k] += dx * f; px[k + 1] += dy * f; px[k + 2] += dz * f; px[m] -= dx * f; px[m + 1] -= dy * f; px[m + 2] -= dz * f
      }
    }
    const h = (l * GRID + j) * GRID + i; next[a] = heads[h]; heads[h] = a
  }
  g = 0; for (const net of nets) for (let i = 0; i < net.n * 3; i++) net.p[i] = px[g++]
}
/** Bend the garment's mesh to a shape of its net (points around their middle). thin: how much of its puffiness it keeps */
export function skin(net, shape, pos0, nor0, pos, nor, thin = 1) {
  const { tu, tv, side, corner, part, n, count } = net
  for (let i = 0; i < n; i++) for (const [t, a, b] of [[tu, side[i * 4] * 3, side[i * 4 + 1] * 3], [tv, side[i * 4 + 2] * 3, side[i * 4 + 3] * 3]]) { const x = shape[b] - shape[a], y = shape[b + 1] - shape[a + 1], z = shape[b + 2] - shape[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1; t[i * 3] = x / d; t[i * 3 + 1] = y / d; t[i * 3 + 2] = z / d }
  for (let v = 0; v < count; v++) {
    const c = v * 4, a0 = corner[c] * 3, a1 = corner[c + 1] * 3, a2 = corner[c + 2] * 3, a3 = corner[c + 3] * 3, u = part[v * 2], w = part[v * 2 + 1], w0 = (1 - u) * (1 - w), w1 = u * (1 - w), w2 = (1 - u) * w, w3 = u * w, k = v * 3
    const mix = (s, j) => s[a0 + j] * w0 + s[a1 + j] * w1 + s[a2 + j] * w2 + s[a3 + j] * w3
    const ux = mix(tu, 0), uy = mix(tu, 1), uz = mix(tu, 2), vx = mix(tv, 0), vy = mix(tv, 1), vz = mix(tv, 2); let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const d = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= d; ny /= d; nz /= d
    const puff = pos0[k + 2] * thin; pos[k] = mix(shape, 0) + nx * puff; pos[k + 1] = mix(shape, 1) + ny * puff; pos[k + 2] = mix(shape, 2) + nz * puff
    const a = nor0[k], b = nor0[k + 1], e = nor0[k + 2], rx = ux * a + vx * b + nx * e, ry = uy * a + vy * b + ny * e, rz = uz * a + vz * b + nz * e, q = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1; nor[k] = rx / q; nor[k + 1] = ry / q; nor[k + 2] = rz / q
  }
}
