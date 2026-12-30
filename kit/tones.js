// What every game's sounds are made of (no recordings), and the sounds they all share.
// Sharp sounds (clicks, knocks) go around the limiter, so their edge stays sharp. Everything else goes through one volume and a limiter.

/** One dial click: a hard snap, a bright ring that is gone in a few thousandths of a second, and a tiny second "tk" as the catch drops in.
    big = every fifth minute, with more body. */
export function clickWave(rate, big, seed = 1) {
  const d = new Float32Array(Math.ceil(rate * .06)); let s = seed * 7919, last = 0
  const noise = () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1
  const hit = (at, vol, k) => { for (let i = Math.floor(at * rate), n = 0; i < d.length; i++, n++) { const t = n / rate, w = noise(), snap = (w - last) * .5; last = w
    d[i] += vol * (snap * 1.5 * Math.exp(-t / .0007) + .75 * Math.sin(2 * Math.PI * 3300 * k * t) * Math.exp(-t / .0028) + .45 * Math.sin(2 * Math.PI * 5200 * k * t) * Math.exp(-t / .0014)
      + (big ? .8 : .28) * Math.sin(2 * Math.PI * (big ? 1050 : 1500) * k * t) * Math.exp(-t / (big ? .009 : .0045))) } }
  hit(0, 1, 1 + (seed % 5 - 2) * .012); hit(.0055, .32, 1.18)
  const top = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0), end = d.length * .8
  for (let i = 0; i < d.length; i++) d[i] *= (big ? .95 : .72) / top * (i > end ? (d.length - i) / (d.length - end) : 1)
  return d
}

/** One bark. The voice jumps up and falls, the mouth opens and closes (the strong overtones move with it), and it is raspy, with a hard start.
    k: the dog's voice, higher for a small dog */
export function barkWave(rate, k = 1, seed = 1) {
  const long = .19 / Math.sqrt(k), d = new Float32Array(Math.ceil(rate * long)); let s = seed * 7919, last = 0, slow = 0, phase = 0; const noise = () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1
  const peak = (f, at, wide, vol) => vol / (1 + ((f - at) / wide) ** 2), size = k ** .5
  for (let i = 0; i < d.length; i++) {
    const t = i / d.length, up = Math.min(1, t / .22), open = Math.sin(Math.PI * Math.min(1, t * 1.15 + .08)) ** .6, w = noise(); slow += (w - slow) * .02
    const f0 = 520 * k * (seed % 2 ? 1 : .93) * (.72 + .5 * up * (1 - Math.max(0, t - .22) * .85)) * (1 + slow * .35); phase += f0 / rate
    let v = 0; for (let h = 1; h * f0 < Math.min(9000, rate * .45); h++) { const f = h * f0; v += Math.sin(2 * Math.PI * h * phase + h * h * .7) * (peak(f, (520 + 480 * open) * size, 400, 1.7) + peak(f, (1500 + 700 * open) * size, 420, .8) + peak(f, 3300 * size, 750, .42) + .06) / h ** .35 }
    v *= 1 + .35 * Math.sin(Math.PI * phase)                                            // every other beat is stronger: the growl in it
    const air = (w - last) * .5; last = w; d[i] = (v * .5 + air * (.55 * Math.exp(-t * 5) + .1)) * Math.min(1, i / (rate * .004)) * Math.exp(-Math.max(0, t - .3) * 3.6) * Math.min(1, (1 - t) * 8)
  }
  const top = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / top * 1.6) / Math.tanh(1.6); return d
}

/** KIND: sounds that go on, as { name: [filter, frequency, Q, loudness] }.
    Gives the tools note, whoosh, bell, sharp, make, buf, and shared: sounds for any game. A game returns { ...shared, its own } */
export function makeTones(ctx, out = ctx.destination, KIND = {}) {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), dry = ctx.createGain(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .15
  master.gain.value = 3.2; master.connect(limit).connect(out); dry.gain.value = .85; dry.connect(out)
  const buf = (len, fn) => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / ctx.sampleRate); return b }
  const hiss = buf(2, () => Math.random() * 2 - 1), clicks = [false, true].map(big => [1, 2, 3, 4].map(s => { const w = clickWave(ctx.sampleRate, big, s), b = ctx.createBuffer(1, w.length, ctx.sampleRate); b.getChannelData(0).set(w); return b }))
  const make = (kind, set) => { const n = ctx['create' + kind](); for (const [k, v] of Object.entries(set)) n[k] instanceof AudioParam ? n[k].value = v : n[k] = v; return n }
  function note(f, len = .16, vol = .07, delay = 0, slide = 1, type = 'sine') { const t = ctx.currentTime + delay, o = make('Oscillator', { type }), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.015, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .02) }
  function whoosh(from, to, len, vol, delay = 0, Q = 1.6) { const t = ctx.currentTime + delay, s = make('BufferSource', { buffer: hiss, loop: true }), f = make('BiquadFilter', { type: 'bandpass', Q }), g = ctx.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .3); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + len + .02) }
  const bell = (f, delay, vol = .06, len = .55) => { note(f, len, vol, delay, 1, 'triangle'); note(f * 2, len * .6, vol * .35, delay); note(f * 3.01, len * .25, vol * .15, delay) }
  const sharp = (b, vol = 1, delay = 0, rate = 1) => { const s = make('BufferSource', { buffer: b }), g = make('Gain', { gain: vol }); s.playbackRate.value = rate; s.connect(g).connect(dry); s.start(ctx.currentTime + delay) }

  // Sounds that go on while something happens. level(name, 0 to 1) every frame; they start and stop by themselves
  const on = {}
  function level(name, k) {
    const t = ctx.currentTime; let l = on[name]
    if (!l) { if (k < .01) return; const [type, f, Q, vol] = KIND[name], s = make('BufferSource', { buffer: hiss, loop: true }), flt = make('BiquadFilter', { type, frequency: f, Q }), g = make('Gain', { gain: 0 }), w = make('Oscillator', { frequency: name === 'boil' ? 7.3 : 4.1 }), wg = make('Gain', { gain: f * .22 }); w.connect(wg).connect(flt.frequency); s.connect(flt).connect(g).connect(master); s.start(t, Math.random()); w.start(); l = on[name] = { s, w, g, vol } }
    l.g.gain.setTargetAtTime(l.vol * k, t, .12); if (k < .01) { l.s.stop(t + .8); l.w.stop(t + .8); delete on[name] }
  }
  const barks = {}, BARK = .36
  let hum = null
  /** A car or a bus. k: 0 off, up to 1 at full speed */
  function engine(k) { const t = ctx.currentTime; if (k <= 0) { if (hum) { const h = hum; hum = null; h.g.gain.setTargetAtTime(0, t, .15); h.a.stop(t + 1); h.b.stop(t + 1) } return }
      if (!hum) { const a = make('Oscillator', { type: 'sawtooth', frequency: 60 }), b = make('Oscillator', { type: 'square', frequency: 91 }), f = make('BiquadFilter', { type: 'lowpass', frequency: 700 }), g = make('Gain', { gain: 0 }); a.connect(f); b.connect(f); f.connect(g).connect(master); a.start(); b.start(); hum = { a, b, g } }
      hum.g.gain.setTargetAtTime(.02 + .025 * k, t, .1); hum.a.frequency.setTargetAtTime(62 + 70 * k, t, .2); hum.b.frequency.setTargetAtTime(93 + 104 * k, t, .2) }
  const shared = {
    engine, horn() { for (const f of [311, 392]) { note(f, .5, .09, 0, 1, 'sawtooth'); note(f, .5, .05, 0, 1, 'square') } },
    level, hush() { for (const n in on) level(n, 0); engine(0) },
    /** n clicks for a dial that moved n minutes and is now at to; every fifth minute is deeper */
    click(n = 1, to = 1, up = true, vol = 1) { const count = Math.min(n, 6); for (let i = 0; i < count; i++) { const minute = up ? to - (count - 1 - i) : to + (count - 1 - i); sharp(clicks[+(minute % 5 === 0)][Math.floor(Math.random() * 4)], vol, i * .016) } },
    ready() { bell(784, .05, .045, .3); bell(1047, .17, .045, .4) }, notYet() { note(300, .2, .04); note(300, .2, .03, .22) }, count(i) { note([523, 587, 659, 784, 880][i % 5] * (i > 4 ? 1.5 : 1), .14, .045, .05, 1, 'triangle') },
    start() { note(880, .08, .06, 0, 1, 'triangle'); note(1319, .16, .06, .09, 1, 'triangle') }, beep() { note(1319, .12, .06, 0, 1, 'triangle') }, whoosh() { whoosh(700, 1400, .3, .18) },
    put(i = 0) { note(300 + (i % 5) * 40, .1, .09, 0, .7, 'triangle') }, take() { note(420, .14, .05, 0, .7, 'triangle') }, plop(i = 0) { note(240 + i * 12, .13, .12, 0, 1.8); whoosh(700, 300, .1, .15) },
    munch() { whoosh(1100, 500, .1, .75, 0, 1.2); note(170, .07, .05, 0, .7) }, yum() { bell(880, 0, .045, .3); bell(1175, .12, .05, .45) },
    /** k: the dog's voice, higher for a small dog */
    bark(k = 1) { const L = barks[k] ||= [1, 2].map(s => { const w = barkWave(ctx.sampleRate, k, s), b = ctx.createBuffer(1, w.length, ctx.sampleRate); b.getChannelData(0).set(w); return b }); L.forEach((b, i) => sharp(b, BARK * (i ? .85 : 1), i * .23 / Math.sqrt(k), .98 + Math.random() * .05)) },
    won() { [784, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .16, .05, i === 4 ? .7 : .25)) }, off() { [784, 587, 392].forEach((f, i) => note(f, .18, .045, i * .13, 1, 'triangle')) }, photo() { sharp(clicks[1][0], .5, 0, 1.3); sharp(clicks[0][1], .5, .07, 1.1) },
  }
  return { ctx, out, master, dry, hiss, clicks, make, buf, note, whoosh, bell, sharp, level, shared }
}
