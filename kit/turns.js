// One free turn, then math, then free again, across all the games. A device remembers only one thing: whether the free turn is used.
const KEY = 'free-turn-used'
let used = false                                               // for when the browser will not remember
const read = () => { try { return localStorage.getItem(KEY) === 'yes' } catch { return used } }
const write = v => { used = v; try { v ? localStorage.setItem(KEY, 'yes') : localStorage.removeItem(KEY) } catch {} }
export const turns = {
  /** May he play the free version now? */
  get free() { return !read() },
  /** Free play has really begun (its first step is done, so a wrong tap and Stop costs nothing) */
  useFree() { write(true) },
  /** Some math was finished, all the way to the end */
  didMath() { write(false) },
  /** Calls show now, and whenever another game or tab may have changed it */
  watch(show) { show(); addEventListener('storage', show); addEventListener('pageshow', show) },
}
