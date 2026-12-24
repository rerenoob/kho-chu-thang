// iPhones and iPads mute web sound in silent mode, and only let sound start after a finger lifts. This handles both.
let silent
export function unlock(on) {
  if (navigator.audioSession) { try { navigator.audioSession.type = on ? 'playback' : 'auto' } catch {} return }
  if (!('ontouchend' in window)) return
  if (!silent) {                                            // older iOS: a silent looping clip does the same job
    const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), s = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0) })
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true)
    silent = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); silent.loop = true
  }
  on ? silent.play().catch(() => {}) : silent.pause()
}
/** Call fn at every moment a browser allows sound to start. */
export function onTap(fn) { for (const e of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(e, fn, { capture: true, passive: true }) }
