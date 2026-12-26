// Every sound of the kitchen, made here (no recordings). Sharp ones (dial, knob, knife, egg) skip the limiter so they stay sharp.
import { clickWave } from './clicks.js'
export function makeSounds(ctx, out = ctx.destination) {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), dry = ctx.createGain(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .15
  master.gain.value = 3.2; master.connect(limit).connect(out); dry.gain.value = .85; dry.connect(out)
  const buf = (len, fn) => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / ctx.sampleRate); return b }
  const hiss = buf(2, () => Math.random() * 2 - 1), clicks = [false, true].map(big => [1, 2, 3, 4].map(s => { const w = clickWave(ctx.sampleRate, big, s), b = ctx.createBuffer(1, w.length, ctx.sampleRate); b.getChannelData(0).set(w); return b }))
  let last = 0
  const chopB = [0, 1, 2].map(k => buf(.12, t => { const n = Math.random() * 2 - 1, e = n - last; last = n; return .5 * e * Math.exp(-t / .0016) + .75 * Math.sin(6.283 * (310 + k * 25) * t) * Math.exp(-t / .016) + .4 * Math.sin(6.283 * 1250 * t) * Math.exp(-t / .004) })) // the knife goes through and knocks on the wood
  const crackB = [0, 1, 2].map(k => { const at = [0, .011, .019 + k * .004, .034, .047]; return buf(.14, t => { let v = 0; for (const [i, a] of at.entries()) if (t >= a) v += (Math.random() * 2 - 1) * Math.exp(-(t - a) / .0024) * (i ? .5 : 1); return .8 * v }) })
  const make = (kind, set) => { const n = ctx['create' + kind](); for (const [k, v] of Object.entries(set)) n[k] instanceof AudioParam ? n[k].value = v : n[k] = v; return n }
  function note(f, len = .16, vol = .07, delay = 0, slide = 1, type = 'sine') { const t = ctx.currentTime + delay, o = make('Oscillator', { type }), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.015, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .02) }
  function whoosh(from, to, len, vol, delay = 0, Q = 1.6) { const t = ctx.currentTime + delay, s = make('BufferSource', { buffer: hiss, loop: true }), f = make('BiquadFilter', { type: 'bandpass', Q }), g = ctx.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .3); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + len + .02) }
  const bell = (f, delay, vol = .06, len = .55) => { note(f, len, vol, delay, 1, 'triangle'); note(f * 2, len * .6, vol * .35, delay); note(f * 3.01, len * .25, vol * .15, delay) }
  const sharp = (b, vol = 1, delay = 0, rate = 1) => { const s = make('BufferSource', { buffer: b }), g = make('Gain', { gain: vol }); s.playbackRate.value = rate; s.connect(g).connect(dry); s.start(ctx.currentTime + delay) }

  // Sounds that go on while something happens. level(name, 0 to 1) every frame; they start and stop by themselves
  const KIND = { tap: ['bandpass', 1500, .7, .19], boil: ['bandpass', 380, 1.1, .5], sizzle: ['highpass', 4200, .6, .075], flame: ['lowpass', 260, .7, .3], pour: ['bandpass', 900, 1.3, .24] }, on = {}
  function level(name, k) {
    const t = ctx.currentTime; let l = on[name]
    if (!l) { if (k < .01) return; const [type, f, Q, vol] = KIND[name], s = make('BufferSource', { buffer: hiss, loop: true }), flt = make('BiquadFilter', { type, frequency: f, Q }), g = make('Gain', { gain: 0 }), w = make('Oscillator', { frequency: name === 'boil' ? 7.3 : 4.1 }), wg = make('Gain', { gain: f * .22 }); w.connect(wg).connect(flt.frequency); s.connect(flt).connect(g).connect(master); s.start(t, Math.random()); w.start(); l = on[name] = { s, w, g, vol } }
    l.g.gain.setTargetAtTime(l.vol * k, t, .12); if (k < .01) { l.s.stop(t + .8); l.w.stop(t + .8); delete on[name] }
  }
  // The food grinder in the sink: a deep electric growl with chunks rattling in it. Loud on purpose, with its own soft clipping
  let mill = null
  return {
    level, hush() { for (const n in on) level(n, 0); this.grind(false) },
    click(n = 1, to = 1, up = true, vol = 1) { const count = Math.min(n, 6); for (let i = 0; i < count; i++) { const minute = up ? to - (count - 1 - i) : to + (count - 1 - i); sharp(clicks[+(minute % 5 === 0)][Math.floor(Math.random() * 4)], vol, i * .016) } },
    knob(v) { sharp(clicks[1][v % 4], .95, 0, .8) },
    light() { for (let i = 0; i < 4; i++) sharp(clicks[0][i], .8, .05 + i * .11, 1.25); whoosh(180, 520, .5, .6, .46, .7) },
    chop() { sharp(chopB[Math.floor(Math.random() * 3)], .74) },
    crack() { sharp(crackB[Math.floor(Math.random() * 3)], .95); note(150, .16, .09, .16, .55); whoosh(500, 250, .14, .14, .15) },
    whisk() { note(1900 + Math.random() * 900, .06, .05, 0, 1, 'triangle'); whoosh(1400, 2300, .08, .4) },
    grate() { whoosh(2500 + Math.random() * 900, 3600, .075, .8, 0, 1.8) }, squirt() { whoosh(520, 380, .13, 1, 0, 2) }, shake() { whoosh(5200, 6500, .06, .4) },
    plop(i = 0) { note(240 + i * 12, .13, .12, 0, 1.8); whoosh(700, 300, .1, .15) }, put(i = 0) { note(300 + (i % 5) * 40, .1, .09, 0, .7, 'triangle') }, take() { note(420, .14, .05, 0, .7, 'triangle') },
    glug() { for (let i = 0; i < 4; i++) note(300 + (i % 3) * 50, .11, .08, i * .1, 1.7) }, drop() { whoosh(900, 300, .35, .3); note(150, .2, .09, .1, .6) },
    whoosh() { whoosh(700, 1400, .3, .16) }, hiss() { whoosh(5200, 2600, 1.6, .17, 0, .5) }, slop() { whoosh(420, 240, .22, .35, 0, 2.2); note(190, .14, .07, .04, .7) },
    stir() { whoosh(500, 900, .18, .14); }, count(i) { note([523, 587, 659, 784, 880][i % 5] * (i > 4 ? 1.5 : 1), .14, .045, .05, 1, 'triangle') },
    start() { note(880, .08, .06, 0, 1, 'triangle'); note(1319, .16, .06, .09, 1, 'triangle') }, beep() { note(1319, .12, .06, 0, 1, 'triangle') },
    /** The kitchen timer rings: a real little bell hammer, then it stops by itself */
    ring() { for (let i = 0; i < 16; i++) { note(2093, .12, .06, i * .055, 1, 'triangle'); note(3150, .08, .025, i * .055) } bell(1568, 1, .07, .9) },
    ready() { bell(784, .05, .045, .3); bell(1047, .17, .045, .4) }, notYet() { note(300, .2, .04); note(300, .2, .03, .22) },
    slurp() { whoosh(500, 2600, .55, .34, 0, 5); note(330, .5, .035, 0, 2.6) }, munch() { whoosh(1100, 500, .1, .75, 0, 1.2); note(170, .07, .05, 0, .7) }, yum() { bell(880, 0, .045, .3); bell(1175, .12, .05, .45) },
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
    bark(k = 1) { for (const at of [0, .17 / k]) { note(430 * k, .1 / k, .075, at, .45, 'triangle'); note(215 * k, .11 / k, .05, at, .5, 'sawtooth'); whoosh(900, 420, .09, .12, at) } },
    won() { [784, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .16, .05, i === 4 ? .7 : .25)) }, off() { [784, 587, 392].forEach((f, i) => note(f, .18, .045, i * .13, 1, 'triangle')) }, photo() { sharp(clicks[1][0], .5, 0, 1.3); sharp(clicks[0][1], .5, .07, 1.1) },
  }
}
