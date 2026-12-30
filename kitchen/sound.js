// Every sound of the kitchen, made here (only the bark is a recording). Sharp ones (dial, knob, knife, egg) skip the limiter so they stay sharp.
import { makeTones } from '../kit/tones.js'
const KIND = { tap: ['bandpass', 1500, .7, .19], boil: ['bandpass', 380, 1.1, .5], sizzle: ['highpass', 4200, .6, .075], flame: ['lowpass', 260, .7, .3], pour: ['bandpass', 900, 1.3, .24] }       // sounds that go on: filter, frequency, Q, loudness
export function makeSounds(ctx, dest = ctx.destination) {
  const { out, make, buf, hiss, clicks, note, whoosh, bell, sharp, level, master, shared } = makeTones(ctx, dest, KIND)
  let last = 0
  const chopB = [0, 1, 2].map(k => buf(.12, t => { const n = Math.random() * 2 - 1, e = n - last; last = n; return .5 * e * Math.exp(-t / .0016) + .75 * Math.sin(6.283 * (310 + k * 25) * t) * Math.exp(-t / .016) + .4 * Math.sin(6.283 * 1250 * t) * Math.exp(-t / .004) })) // the knife goes through and knocks on the wood
  const crackB = [0, 1, 2].map(k => { const at = [0, .011, .019 + k * .004, .034, .047]; return buf(.14, t => { let v = 0; for (const [i, a] of at.entries()) if (t >= a) v += (Math.random() * 2 - 1) * Math.exp(-(t - a) / .0024) * (i ? .5 : 1); return .8 * v }) })
  // The food grinder in the sink: a deep electric growl with chunks rattling in it. Loud on purpose, with its own soft clipping
  let mill = null
  return {
    ...shared, hush() { shared.hush(); this.grind(false) },
    knob(v) { sharp(clicks[1][v % 4], .95, 0, .8) },
    light() { for (let i = 0; i < 4; i++) sharp(clicks[0][i], .8, .05 + i * .11, 1.25); whoosh(180, 520, .5, .6, .46, .7) },
    chop() { sharp(chopB[Math.floor(Math.random() * 3)], .74) },
    crack() { sharp(crackB[Math.floor(Math.random() * 3)], .95); note(150, .16, .09, .16, .55); whoosh(500, 250, .14, .14, .15) },
    whisk() { note(1900 + Math.random() * 900, .06, .05, 0, 1, 'triangle'); whoosh(1400, 2300, .08, .4) },
    grate() { whoosh(2500 + Math.random() * 900, 3600, .075, .8, 0, 1.8) }, squirt() { whoosh(520, 380, .13, 1, 0, 2) }, shake() { whoosh(5200, 6500, .06, .4) },
    glug() { for (let i = 0; i < 4; i++) note(300 + (i % 3) * 50, .11, .08, i * .1, 1.7) }, drop() { whoosh(900, 300, .35, .3); note(150, .2, .09, .1, .6) },
    hiss() { whoosh(5200, 2600, 1.6, .17, 0, .5) }, slop() { whoosh(420, 240, .22, .35, 0, 2.2); note(190, .14, .07, .04, .7) },
    stir() { whoosh(500, 900, .18, .14); },
    /** The kitchen timer rings: a real little bell hammer, then it stops by itself */
    ring() { for (let i = 0; i < 16; i++) { note(2093, .12, .06, i * .055, 1, 'triangle'); note(3150, .08, .025, i * .055) } bell(1568, 1, .07, .9) },
    slurp() { whoosh(500, 2600, .55, .34, 0, 5); note(330, .5, .035, 0, 2.6) },
    flip() { whoosh(400, 1300, .35, .3); this.slopLater?.() },
    grind(run) {
      const t = ctx.currentTime
      if (!run) { if (!mill) return; const m = mill; mill = null; m.g.gain.setTargetAtTime(0, t, .16); m.f.setTargetAtTime(40, t, .3); for (const p of m.parts) p.stop(t + 1.2); return }
      if (mill) return
      const g = make('Gain', { gain: 0 }), sh = ctx.createWaveShaper(), curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) curve[i] = Math.tanh((i / 512 - 1) * 2.4); sh.curve = curve
      const a = make('Oscillator', { type: 'sawtooth', frequency: 60 }), b = make('Oscillator', { type: 'sawtooth', frequency: 90 }), n = make('BufferSource', { buffer: hiss, loop: true }), nf = make('BiquadFilter', { type: 'bandpass', frequency: 1400, Q: .6 }), ag = make('Gain', { gain: .3 }), bg = make('Gain', { gain: .22 }), ng = make('Gain', { gain: .55 }), rat = make('Oscillator', { type: 'square', frequency: 23 }), rg = make('Gain', { gain: .22 })
      a.connect(ag).connect(sh); b.connect(bg).connect(sh); n.connect(nf).connect(ng).connect(sh); rat.connect(rg).connect(ng.gain); sh.connect(g).connect(out); g.gain.setTargetAtTime(.88, t, .12); for (const [o, f] of [[a, 172], [b, 259]]) o.frequency.setTargetAtTime(f, t, .22)
      const parts = [a, b, n, rat]; for (const p of parts) p.start(); mill = { g, f: a.frequency, parts }
    },
    chunk() { whoosh(900 + Math.random() * 1200, 400, .08, .7, 0, 1.4); sharp(chopB[Math.floor(Math.random() * 3)], .5, 0, .7) },
  }
}
