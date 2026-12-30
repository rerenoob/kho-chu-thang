// What he built in the workshop, kept on the device: the robots, their bases, and which belongs to which. Read by the workshop, and by the house.
import { fine } from './base.js'
import { newId, sound } from './robot.js'
import { HUM } from './voices.js'
const KEEP = 'robot-workshop-robots', BASES = 'robot-workshop-bases'
export const MOST = 6
const list = (key, ok) => { try { const L = JSON.parse(localStorage.getItem(key)); return Array.isArray(L) ? L.filter(ok) : [] } catch { return [] } }, write = (key, L) => { try { localStorage.setItem(key, JSON.stringify(L)) } catch {} }
export const saved = () => list(KEEP, sound).slice(-MOST).map(d => HUM[d.voice] ? d : { ...d, voice: 0 }), keep = L => write(KEEP, L.slice(-MOST)), savedBases = () => list(BASES, fine).slice(0, 3), keepBases = L => write(BASES, L.slice(0, 3))
/** The robots, each with its own id */
export function crew() { const L = saved(); let had = true; for (const d of L) if (!d.id || L.some(o => o !== d && o.id === d.id)) { d.id = newId(); had = false } if (!had) keep(L); return L }
/** One robot for each base, one base for each robot. The newest base wins; a base left over goes to the newest robot without one, or waits for the next robot */
export function pairs(L) {
  const B = savedBases(), was = JSON.stringify(B), ids = L.map(d => d.id), used = new Set(); for (const b of B) { if (!ids.includes(b.for) || used.has(b.for)) delete b.for; else used.add(b.for) }
  for (const b of B) if (!b.for) { const id = [...ids].reverse().find(id => !used.has(id)); if (id) { b.for = id; used.add(id) } } if (JSON.stringify(B) !== was) keepBases(B); return B
}
