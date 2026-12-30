// Plays a dog's moves: blends between them, picks what to do while waiting, and turns the head toward something to watch.
import * as THREE from 'three'
import { makeFace } from './face.js'
const ONCE = ['Tilt', 'Bark', 'Shake', 'Scratch', 'Belly', 'Stretch', 'Jump'], HEAD_FREE = ['Idle', 'Sit', 'Walk', 'Wiggle', 'Bow']
const UP = new THREE.Vector3(0, 1, 0), hold = new THREE.Quaternion(), aside = new THREE.Quaternion()
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pick = a => a[Math.floor(Math.random() * a.length)]

/** Where the muzzle is: a function giving the lowest height of the lower face, counting only what is past edge (toward the player); Infinity if nothing is */
export function makeMuzzle(root) {
  const spots = [], v = new THREE.Vector3()
  root.updateMatrixWorld(true); root.traverse(o => {
    if (!o.isSkinnedMesh) return; const { skinIndex: j, skinWeight: w, position } = o.geometry.attributes, face = []
    for (let i = 0; i < position.count; i++) { let best = 0; for (let k = 1; k < 4; k++) if (w.getComponent(i, k) > w.getComponent(i, best)) best = k; if (['Head', 'Jaw', 'Tongue', 'TongueMid', 'TongueTip'].includes(o.skeleton.bones[j.getComponent(i, best)].name)) { o.getVertexPosition(i, v); o.localToWorld(v); face.push([i, v.y]) } }
    if (!face.length) return; face.sort((a, b) => a[1] - b[1]); const low = face.slice(0, Math.ceil(face.length * .55)), step = Math.max(1, Math.floor(low.length / 110)); for (let k = 0; k < low.length; k += step) spots.push([o, low[k][0]])
  })
  return edge => { root.updateMatrixWorld(true); let y = Infinity; for (const [o, i] of spots) { o.getVertexPosition(i, v); o.localToWorld(v); if (v.z > edge && v.y < y) y = v.y } return y }
}
/** Keep a dog's face above a table { top, edge }: raises the dog just enough. Call it after the move, with the height set as if there were no table; returns the lift */
export function clearTable(d, dt, table) {
  const y = table ? d.muzzle(table.edge) : Infinity; d.lift = Math.max(table ? table.top - y : 0, (d.lift || 0) - dt * 1.5, 0); d.root.position.y += d.lift; return d.lift
}

export function makeMoves(root, clips, calm) {
  const face = makeFace(root), mixer = new THREE.AnimationMixer(root), moves = {}, bones = ['Neck', 'Head'].map(n => root.getObjectByName(n))
  for (const c of clips) { const a = moves[c.name] = mixer.clipAction(c); if (ONCE.includes(c.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true } a.setEffectiveWeight(0); a.play() }
  const turned = []
  let now = '', fade = .3, left = 0, waiting = 0, mood = 'Idle', change = 0, look = 0, cheers = 0
  function show(name, f = .3, force = false) {              // moves that play once finish first, unless forced
    if (now === name && !(force && left <= 0) || left > 0 && !force) return
    if (ONCE.includes(name)) { moves[name].reset(); left = moves[name].getClip().duration - f } else left = 0
    now = name; fade = f
  }
  return {
    get now() { return now }, face,
    /** a little trick right away, for a tap */
    trick(name) { waiting = 0; change = 5; mood = 'Sit'; show(name, .2, left <= 0) },
    /** state: 'menu', 'play' or 'won'. aside: the angle from Khaan's nose to what is worth watching. */
    update(dt, { state, speed, watch, pose }) {
      left -= dt; change -= dt
      if (state !== 'won') cheers = 0
      if (state === 'won') {                                // jumps for joy, then rolls over
        waiting = 0; if (calm) show('Sit'); else if (left <= 0) show(cheers++ < 2 ? 'Jump' : cheers === 3 ? 'Belly' : 'Wiggle', .2, now !== 'Wiggle')
      } else if (speed > .35) {
        waiting = 0; mood = 'Idle'; change = 2.2; const name = speed > 4.4 ? 'Run' : speed > 1.4 ? 'Trot' : 'Walk'; if (now !== name) show(name, .16, true)
      } else {
        waiting += dt; if (pose) { mood = pose; change = 1.5; waiting = 0; left = Math.min(left, 0) }       // pose: hold this one, for eating
        if (change < 0) {                                   // left alone: sits, and now and then does something
          change = 4 + Math.random() * 4; mood = pick(waiting < 4 ? ['Sit', 'Bow'] : ['Sit', 'Sit', 'Bow', 'Wiggle', 'Idle'])
          if (!calm && waiting > 5 && Math.random() < .65) show(pick(['Tilt', 'Scratch', 'Shake', 'Stretch']), .35)
        }
        if (['Run', 'Trot', 'Walk'].includes(now)) show('Idle', .22, true); show(mood, .4)
      }
      moves.Run.timeScale = clamp(speed / 4, .9, 1.7); moves.Trot.timeScale = clamp(speed / 2.4, .8, 1.6); moves.Walk.timeScale = 1.2
      for (const [n, a] of Object.entries(moves)) { const w = a.getEffectiveWeight(), k = dt / fade; if (n === now ? w < 1 : w > 0) a.setEffectiveWeight(n === now ? Math.min(1, w + k) : Math.max(0, w - k)) }
      for (const [b, q] of turned) b.quaternion.copy(q); turned.length = 0      // undo last frame's head turn: the mixer skips bones whose move holds still, so turns would pile up and spin the head
      face.before(); mixer.update(dt); face.after(dt, now)
      look += ((HEAD_FREE.includes(now) && Math.abs(watch) < 2 ? clamp(watch, -1, 1) : 0) - look) * Math.min(1, dt * 4)
      if (Math.abs(look) > .01) for (const b of bones) { turned.push([b, b.quaternion.clone()]); b.parent.getWorldQuaternion(hold); aside.setFromAxisAngle(UP, look / 2); b.quaternion.premultiply(hold).premultiply(aside).premultiply(hold.invert()) }
    },
  }
}
