// Every sound of the school, made here (no recordings). Clicks, blocks and stamps skip the limiter so they stay sharp.
import { makeTones } from '../kit/tones.js'
const KIND = { vacuum: ['bandpass', 1300, .5, .3], motor: ['bandpass', 210, 1.6, .9], spin: ['bandpass', 700, .8, .16] }       // sounds that go on: filter, frequency, Q, loudness
export function makeSounds(ctx, dest = ctx.destination) {
  const { out, make, buf, hiss, clicks, note, whoosh, bell, sharp, level, master, shared } = makeTones(ctx, dest, KIND)
  const knockB = [0, 1, 2].map(k => { let last = 0; return buf(.09, t => { const n = Math.random() * 2 - 1, e = n - last; last = n; return .4 * e * Math.exp(-t / .0011) + .7 * Math.sin(6.283 * (880 + k * 90) * t) * Math.exp(-t / .009) + .4 * Math.sin(6.283 * (2100 + k * 150) * t) * Math.exp(-t / .004) }) })      // wood on wood
  let hum = null
  return {
    /** engine: 0 off, up to 1 at full speed */
    engine(k) { const t = ctx.currentTime; if (k <= 0) { if (hum) { const h = hum; hum = null; h.g.gain.setTargetAtTime(0, t, .15); h.a.stop(t + 1); h.b.stop(t + 1) } return }
      if (!hum) { const a = make('Oscillator', { type: 'sawtooth', frequency: 60 }), b = make('Oscillator', { type: 'square', frequency: 91 }), f = make('BiquadFilter', { type: 'lowpass', frequency: 700 }), g = make('Gain', { gain: 0 }); a.connect(f); b.connect(f); f.connect(g).connect(master); a.start(); b.start(); hum = { a, b, g } }
      hum.g.gain.setTargetAtTime(.02 + .025 * k, t, .1); hum.a.frequency.setTargetAtTime(62 + 70 * k, t, .2); hum.b.frequency.setTargetAtTime(93 + 104 * k, t, .2) },
    ...shared, hush() { shared.hush(); this.engine(0) },
    /** The school bell: a hammer on a metal bowl, 18 times a second */
    bell(len = 1.5) { const n = Math.round(len * 18); for (let i = 0; i < n; i++) { const d = i / 18; note(1480, .16, .16, d, 1, 'triangle'); note(2230, .12, .12, d); note(3710, .07, .07, d); sharp(clicks[0][i % 4], .34, d, 1.5) } bell(1480, len, .06, 1) },
    stamp() { sharp(knockB[0], .72, 0, .5); note(120, .16, .2, 0, .5); whoosh(500, 180, .1, .5); sharp(clicks[1][1], .7, .07, .7) },
    clack(i = 0) { sharp(knockB[i % 3], .85, 0, .85 + (i % 5) * .05) }, crash() { for (let i = 0; i < 15; i++) sharp(knockB[i % 3], .55 - i * .024, i * i * .0042 + Math.random() * .03, .6 + Math.random() * .7); whoosh(700, 200, .6, .7); note(95, .4, .22, 0, .5) },
    chalk() { for (let i = 0; i < 3; i++) whoosh(3200 + Math.random() * 1200, 2600, .07, .4, i * .1, 3) },
    suck() { whoosh(900, 3200, .07, .5, 0, 2); sharp(clicks[0][Math.floor(Math.random() * 4)], .22, .03, 1.7) },
    slide() { whoosh(500, 1700, .9, .4, 0, 1.2); note(520, .8, .06, 0, 1.9, 'triangle') }, step(i) { sharp(knockB[i % 3], .4, 0, 1.2 + i * .06) }, boing(k = 1) { note(190, .28, .12 * k, 0, 2.1, 'triangle'); whoosh(400, 250, .07, .3 * k) },
    air() { whoosh(5200, 2400, .55, .2, 0, .6); note(140, .12, .1, .4, .7) }, horn() { for (const f of [311, 392]) { note(f, .5, .09, 0, 1, 'sawtooth'); note(f, .5, .05, 0, 1, 'square') } },
  }
}
