// Things that move by themselves: carried over an arc, turned, resized, and what happens after.
import { ease, V } from './stage.js'
export function makeMotion() {
  let list = []
  const m = {
    /** Carry something to a place. dur: seconds. arc: how high. wait: start later. size, tip: grow and turn on the way. then: what happens after */
    carry(o, to, { dur = .55, arc = .8, wait = 0, size, tip, then } = {}) { list = list.filter(m => m.o !== o || m.wait > 0 && wait > 0); o.visible = true; list.push({ o, to: to.clone(), dur, arc, wait, size, tip, then, t: 0 }) },
    /** Slide something out of sight and put it away */
    away(o, dx = 9, wait = 0) { m.carry(o, V(o.position.x + dx, o.position.y, o.position.z), { wait, dur: .8, arc: .3, then: () => { o.visible = false } }) },
    later(wait, then) { list.push({ wait, then, dur: 0, t: 0 }) },
    run(dt) {
      for (const m of [...list]) {
        if ((m.wait -= dt) > 0 || !list.includes(m)) continue
        if (m.o) { if (!m.from) { m.from = m.o.position.clone(); m.size0 = m.o.scale.x; m.tip0 = m.o.rotation.z } m.t = Math.min(1, m.t + dt / m.dur); const w = ease(m.t); m.o.position.lerpVectors(m.from, m.to, w); m.o.position.y += Math.sin(w * Math.PI) * m.arc; if (m.size !== undefined) m.o.scale.setScalar(m.size0 + (m.size - m.size0) * w); if (m.tip !== undefined) m.o.rotation.z = m.tip0 + (m.tip - m.tip0) * w; if (m.t < 1) continue }
        list.splice(list.indexOf(m), 1); m.then?.()
      }
    },
    /** How many things are moving; is this one? */
    get busy() { return list.length }, has: (...o) => list.some(m => o.includes(m.o)), drop(o) { list = list.filter(m => m.o !== o) }, clear() { list = [] },
  }
  return m
}
