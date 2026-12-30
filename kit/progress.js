// What was done in this sitting, across all the games. It stays on this device, is sent nowhere, and is forgotten after three hours without play.
// He only sees a star on each finished game. The numbers are for a grown-up, on the front page.
const KEY = 'sitting', REST = 3 * 3600e3
export const SKILLS = { minus: 'Minus', borrow: 'Minus with borrowing', plus: 'Plus', times: 'Times', parts: 'Fractions (cups)', clock: 'Clock time', read: 'Reading for details' }
let memory = null                                              // for when the browser will not remember
/** The sitting so far, or a new one: { start, at, done: { game: times }, skills: { name: [solved, first try] }, levels: { game: {...} } } */
export function sitting(now = Date.now()) {
  let s = memory; try { s = JSON.parse(localStorage.getItem(KEY)) || memory } catch {}
  const whole = o => o && typeof o === 'object' && !Array.isArray(o); return s?.at && [s.done, s.skills, s.levels].every(whole) && now - s.at < REST && now >= s.at - 60e3 ? s : { start: now, at: now, done: {}, skills: {}, levels: {} }
}
function change(fn) { const s = sitting(), now = Date.now(); if (!Object.keys(s.done).length && !Object.keys(s.skills).length) s.start = now; fn(s); s.at = now; memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {} }
/** For one game. level: its difficulty numbers; they go on from where this sitting left them */
export function progress(game, level = {}) {
  const had = sitting().levels[game] || {}; for (const k in level) if (had[k] > level[k]) level[k] = had[k]
  return {
    /** One problem solved. skill: a name in SKILLS. first: right on the first try */
    solved(skill, first) { queueMicrotask(() => change(s => { const n = s.skills[skill] ||= [0, 0]; n[0]++; if (first) n[1]++; s.levels[game] = { ...level } })) },       // after the game has raised its level
    /** Played to the end */
    finished() { change(s => { s.done[game] = (s.done[game] || 0) + 1; s.levels[game] = { ...level } }) },
  }
}
