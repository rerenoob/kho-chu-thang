// The big timer: a dial that clicks once a minute, a screen with old-style digits, and a green button. Its models come from blender/timer.py.
import { clamp, THREE, V } from './stage.js'
export const MAX = 60
/** T: the models Timer, TimerDial and TimerStart. at: where it stands. lean: how far it leans back (a small minus number) */
export function makeTimer(stage, T, at, lean) {
  const group = new THREE.Group(); group.position.copy(at); group.rotation.x = lean; stage.scene.add(group); T.TimerDial.position.set(0, .98, .24); T.TimerStart.position.set(.62, 2.16, .26); group.add(T.Timer, T.TimerDial, T.TimerStart); group.updateMatrixWorld()
  const place = (x, y, z) => group.localToWorld(V(x, y, z)), dial = () => place(0, .98, .45), button = () => place(.62, 2.16, .35); let shown = 0, push = 0
  const screen = document.createElement('canvas'); screen.width = 384; screen.height = 200; const screenTex = new THREE.CanvasTexture(screen); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(.96, .5), new THREE.MeshBasicMaterial({ map: screenTex })); screenMesh.position.set(-.32, 2.16, .262); group.add(screenMesh)
  const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']; let shows = ''
  function digits(n, color, on = true) {
    const key = [n, color, on].join(); if (key === shows) return; shows = key; const x = screen.getContext('2d'); x.fillStyle = '#0d1526'; x.fillRect(0, 0, 384, 200)
    const digit = (d, ox) => { const w = 88, h = 144, t = 20, y = 28, bar = (bx, by, len, flat) => { x.beginPath(); const e = t / 2, g = 3; if (flat) { x.moveTo(bx + g, by); x.lineTo(bx + e + g, by - e); x.lineTo(bx + len - e - g, by - e); x.lineTo(bx + len - g, by); x.lineTo(bx + len - e - g, by + e); x.lineTo(bx + e + g, by + e) } else { x.moveTo(bx, by + g); x.lineTo(bx + e, by + e + g); x.lineTo(bx + e, by + len - e - g); x.lineTo(bx, by + len - g); x.lineTo(bx - e, by + len - e - g); x.lineTo(bx - e, by + e + g) } x.fill() }
      for (const [s, a] of Object.entries({ a: [ox, y, w, 1], b: [ox + w, y, h / 2], c: [ox + w, y + h / 2, h / 2], d: [ox, y + h, w, 1], e: [ox, y + h / 2, h / 2], f: [ox, y, h / 2], g: [ox, y + h / 2, w, 1] })) { x.fillStyle = d !== null && SEG[d].includes(s) && on ? color : '#1b2740'; bar(...a) } }
    digit(n > 9 ? Math.floor(n / 10) : null, 78); digit(n % 10, 218); screenTex.needsUpdate = true
  }
  return {
    dial, button,
    /** What the finger went down on: 'start', 'dial' or nothing. For the dial, keep the hold it gives and pass it to turn */
    grab(e, value) { if (stage.near(e, button(), .36)) { push = 1; return { what: 'start' } } if (stage.near(e, dial(), .73)) return { what: 'dial', a: stage.angleAt(e, dial()), raw: value } },
    /** Turn it with the finger; returns the minute it is at now. It sticks a little at each minute, like a real dial */
    turn(e, hold, value) { const a = stage.angleAt(e, dial()), by = Math.atan2(Math.sin(a - hold.a), Math.cos(a - hold.a)); hold.a = a; hold.raw = clamp(hold.raw + by / Math.PI * 30, 0, MAX); return Math.abs(hold.raw - value) > .56 ? Math.round(hold.raw) : value },
    /** The ring for what to touch next: the dial, or the green button */
    todo: which => which === 'start' ? [place(.62, 2.16, .4), .34] : [place(0, .98, .5), .66],
    draw(dt, value, color = '#8ff5e4', on = true) { const f = k => Math.min(1, dt * k); shown += (value * 6 - shown) * f(38); T.TimerDial.rotation.z = -shown * Math.PI / 180; push += (0 - push) * f(7); T.TimerStart.position.z = .26 - .05 * push; digits(value, color, on) },
    /** For tests: where the dial and the button are on screen */
    where: { dial: () => ({ ...stage.onScreen(dial()), r: stage.onScreen(dial().add(V(.5, 0, 0))).x - stage.onScreen(dial()).x }), start: () => stage.onScreen(button()) },
  }
}
