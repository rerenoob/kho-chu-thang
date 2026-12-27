// Every sound of the school, made here (no recordings). Clicks, blocks and stamps skip the limiter so they stay sharp.
import { clickWave } from './clicks.js'
export function makeSounds(ctx, out = ctx.destination) {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), dry = ctx.createGain(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .15
  master.gain.value = 3.2; master.connect(limit).connect(out); dry.gain.value = .85; dry.connect(out)
  const buf = (len, fn) => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / ctx.sampleRate); return b }
  const hiss = buf(2, () => Math.random() * 2 - 1), clicks = [false, true].map(big => [1, 2, 3, 4].map(s => { const w = clickWave(ctx.sampleRate, big, s), b = ctx.createBuffer(1, w.length, ctx.sampleRate); b.getChannelData(0).set(w); return b }))
  const knockB = [0, 1, 2].map(k => { let last = 0; return buf(.09, t => { const n = Math.random() * 2 - 1, e = n - last; last = n; return .4 * e * Math.exp(-t / .0011) + .7 * Math.sin(6.283 * (880 + k * 90) * t) * Math.exp(-t / .009) + .4 * Math.sin(6.283 * (2100 + k * 150) * t) * Math.exp(-t / .004) }) })      // wood on wood
  const make = (kind, set) => { const n = ctx['create' + kind](); for (const [k, v] of Object.entries(set)) n[k] instanceof AudioParam ? n[k].value = v : n[k] = v; return n }
  function note(f, len = .16, vol = .07, delay = 0, slide = 1, type = 'sine') { const t = ctx.currentTime + delay, o = make('Oscillator', { type }), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.015, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .02) }
  function whoosh(from, to, len, vol, delay = 0, Q = 1.6) { const t = ctx.currentTime + delay, s = make('BufferSource', { buffer: hiss, loop: true }), f = make('BiquadFilter', { type: 'bandpass', Q }), g = ctx.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .3); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + len + .02) }
  const bell = (f, delay, vol = .06, len = .55) => { note(f, len, vol, delay, 1, 'triangle'); note(f * 2, len * .6, vol * .35, delay); note(f * 3.01, len * .25, vol * .15, delay) }
  const sharp = (b, vol = 1, delay = 0, rate = 1) => { const s = make('BufferSource', { buffer: b }), g = make('Gain', { gain: vol }); s.playbackRate.value = rate; s.connect(g).connect(dry); s.start(ctx.currentTime + delay) }

  // Sounds that go on while something happens: call every frame with 0 to 1; they start and stop by themselves
  const KIND = { vacuum: ['bandpass', 1300, .5, .3], motor: ['bandpass', 210, 1.6, .9], spin: ['bandpass', 700, .8, .16] }, on = {}
  function level(name, k) {
    const t = ctx.currentTime; let l = on[name]
    if (!l) { if (k < .01) return; const [type, f, Q, vol] = KIND[name], s = make('BufferSource', { buffer: hiss, loop: true }), flt = make('BiquadFilter', { type, frequency: f, Q }), g = make('Gain', { gain: 0 }), w = make('Oscillator', { frequency: name === 'boil' ? 7.3 : 4.1 }), wg = make('Gain', { gain: f * .22 }); w.connect(wg).connect(flt.frequency); s.connect(flt).connect(g).connect(master); s.start(t, Math.random()); w.start(); l = on[name] = { s, w, g, vol } }
    l.g.gain.setTargetAtTime(l.vol * k, t, .12); if (k < .01) { l.s.stop(t + .8); l.w.stop(t + .8); delete on[name] }
  }
  let hum = null
  return {
    /** engine: 0 off, up to 1 at full speed */
    engine(k) { const t = ctx.currentTime; if (k <= 0) { if (hum) { const h = hum; hum = null; h.g.gain.setTargetAtTime(0, t, .15); h.a.stop(t + 1); h.b.stop(t + 1) } return }
      if (!hum) { const a = make('Oscillator', { type: 'sawtooth', frequency: 60 }), b = make('Oscillator', { type: 'square', frequency: 91 }), f = make('BiquadFilter', { type: 'lowpass', frequency: 700 }), g = make('Gain', { gain: 0 }); a.connect(f); b.connect(f); f.connect(g).connect(master); a.start(); b.start(); hum = { a, b, g } }
      hum.g.gain.setTargetAtTime(.02 + .025 * k, t, .1); hum.a.frequency.setTargetAtTime(62 + 70 * k, t, .2); hum.b.frequency.setTargetAtTime(93 + 104 * k, t, .2) },
    level, hush() { for (const n in on) level(n, 0); this.engine(0) },
    click(n = 1, to = 1, up = true, vol = 1) { const count = Math.min(n, 6); for (let i = 0; i < count; i++) { const minute = up ? to - (count - 1 - i) : to + (count - 1 - i); sharp(clicks[+(minute % 5 === 0)][Math.floor(Math.random() * 4)], vol, i * .016) } },
    /** The school bell: a hammer on a metal bowl, 18 times a second */
    bell(len = 1.5) { const n = Math.round(len * 18); for (let i = 0; i < n; i++) { const d = i / 18; note(1480, .16, .16, d, 1, 'triangle'); note(2230, .12, .12, d); note(3710, .07, .07, d); sharp(clicks[0][i % 4], .34, d, 1.5) } bell(1480, len, .06, 1) },
    stamp() { sharp(knockB[0], .72, 0, .5); note(120, .16, .2, 0, .5); whoosh(500, 180, .1, .5); sharp(clicks[1][1], .7, .07, .7) },
    clack(i = 0) { sharp(knockB[i % 3], .85, 0, .85 + (i % 5) * .05) }, crash() { for (let i = 0; i < 15; i++) sharp(knockB[i % 3], .55 - i * .024, i * i * .0042 + Math.random() * .03, .6 + Math.random() * .7); whoosh(700, 200, .6, .7); note(95, .4, .22, 0, .5) },
    chalk() { for (let i = 0; i < 3; i++) whoosh(3200 + Math.random() * 1200, 2600, .07, .4, i * .1, 3) }, count(i) { note([523, 587, 659, 784, 880][i % 5] * (i > 4 ? 1.5 : 1), .14, .045, .05, 1, 'triangle') },
    ready() { bell(784, .05, .045, .3); bell(1047, .17, .045, .4) }, notYet() { note(300, .2, .04); note(300, .2, .03, .22) }, whoosh() { whoosh(700, 1400, .3, .2) }, put(i = 0) { note(300 + (i % 5) * 40, .1, .09, 0, .7, 'triangle') }, plop(i = 0) { note(240 + i * 12, .13, .12, 0, 1.8); whoosh(700, 300, .1, .15) },
    munch() { whoosh(1100, 500, .1, .75, 0, 1.2); note(170, .07, .05, 0, .7) }, yum() { bell(880, 0, .045, .3); bell(1175, .12, .05, .45) }, suck() { whoosh(900, 3200, .07, .5, 0, 2); sharp(clicks[0][Math.floor(Math.random() * 4)], .22, .03, 1.7) },
    slide() { whoosh(500, 1700, .9, .4, 0, 1.2); note(520, .8, .06, 0, 1.9, 'triangle') }, step(i) { sharp(knockB[i % 3], .4, 0, 1.2 + i * .06) }, boing(k = 1) { note(190, .28, .12 * k, 0, 2.1, 'triangle'); whoosh(400, 250, .07, .3 * k) },
    air() { whoosh(5200, 2400, .55, .2, 0, .6); note(140, .12, .1, .4, .7) }, horn() { for (const f of [311, 392]) { note(f, .5, .09, 0, 1, 'sawtooth'); note(f, .5, .05, 0, 1, 'square') } },
    start() { note(880, .08, .06, 0, 1, 'triangle'); note(1319, .16, .06, .09, 1, 'triangle') }, beep() { note(1319, .12, .06, 0, 1, 'triangle') },
    bark(k = 1) { for (const at of [0, .17 / k]) { note(430 * k, .1 / k, .075, at, .45, 'triangle'); note(215 * k, .11 / k, .05, at, .5, 'sawtooth'); whoosh(900, 420, .09, .12, at) } },
    won() { [784, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .16, .05, i === 4 ? .7 : .25)) }, off() { [784, 587, 392].forEach((f, i) => note(f, .18, .045, i * .13, 1, 'triangle')) }, photo() { sharp(clicks[1][0], .5, 0, 1.3); sharp(clicks[0][1], .5, .07, 1.1) },
  }
}
