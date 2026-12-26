// Every sound of the washing machine, made here (no recordings).
// The dial's click skips the limiter, so its sharp edge stays sharp. Everything else goes through one volume and a limiter.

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

export function makeSounds(ctx, out = ctx.destination) {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), dry = ctx.createGain()
  Object.assign(limit.threshold, { value: -10 }); limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .15
  master.gain.value = 3.2; master.connect(limit).connect(out); dry.gain.value = .85; dry.connect(out)
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = hiss.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const clicks = [false, true].map(big => [1, 2, 3, 4].map(seed => { const w = clickWave(ctx.sampleRate, big, seed), b = ctx.createBuffer(1, w.length, ctx.sampleRate); b.getChannelData(0).set(w); return b }))

  const make = (kind, set) => { const n = ctx['create' + kind](); for (const [k, v] of Object.entries(set)) n[k] instanceof AudioParam ? n[k].value = v : n[k] = v; return n }
  function note(f, len = .16, vol = .07, delay = 0, slide = 1, type = 'sine') {
    const t = ctx.currentTime + delay, o = make('Oscillator', { type }), g = ctx.createGain()
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.015, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len)
    o.connect(g).connect(master); o.start(t); o.stop(t + len + .02)
  }
  function whoosh(from, to, len, vol, delay = 0, Q = 1.6) {
    const t = ctx.currentTime + delay, s = make('BufferSource', { buffer: hiss, loop: true }), f = make('BiquadFilter', { type: 'bandpass', Q }), g = ctx.createGain()
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .3); g.gain.exponentialRampToValueAtTime(.0001, t + len)
    s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + len + .02)
  }
  const bell = (f, delay, vol = .06, len = .55) => { note(f, len, vol, delay, 1, 'triangle'); note(f * 2, len * .6, vol * .35, delay); note(f * 3.01, len * .25, vol * .15, delay) }

  // The machine itself: motor hum, spin whine, and running water. Mostly above 200 Hz, because small speakers hardly play anything lower
  let m = null
  function startMachine() {
    const gain = make('Gain', { gain: 0 }), soft = make('BiquadFilter', { type: 'lowpass', frequency: 1500, Q: .4 })
    const hum = make('Oscillator', { type: 'triangle', frequency: 120 }), humG = make('Gain', { gain: .05 }), whine = make('Oscillator', { type: 'sawtooth', frequency: 160 }), whineG = make('Gain', { gain: .004 })
    const air = make('BufferSource', { buffer: hiss, loop: true }), airF = make('BiquadFilter', { type: 'bandpass', frequency: 400, Q: .7 }), airG = make('Gain', { gain: 0 })
    const water = make('BufferSource', { buffer: hiss, loop: true }), waterF = make('BiquadFilter', { type: 'bandpass', frequency: 1100, Q: .8 }), waterG = make('Gain', { gain: 0 }), wob = make('Oscillator', { frequency: 5.3 }), wobG = make('Gain', { gain: 260 })
    const swing = make('Oscillator', { frequency: 1 }), swingG = make('Gain', { gain: .012 })
    hum.connect(humG).connect(soft); whine.connect(whineG).connect(soft); air.connect(airF).connect(airG).connect(soft); water.connect(waterF).connect(waterG).connect(gain)
    wob.connect(wobG).connect(waterF.frequency); swing.connect(swingG).connect(humG.gain); soft.connect(gain).connect(master)
    const parts = [hum, whine, air, water, wob, swing]; for (const p of parts) p.start()
    m = { gain, hum, humG, whine, whineG, airF, airG, waterF, waterG, wob, swing, parts }
  }
  return {
    /** n clicks for a dial that moved n minutes; to = the minute it reached; quicker turns pack the clicks closer, but never blur them */
    click(n = 1, to = 1, up = true, vol = 1) {
      const count = Math.min(n, 6), t = ctx.currentTime + .001
      for (let i = 0; i < count; i++) {
        const minute = up ? to - (count - 1 - i) : to + (count - 1 - i), big = minute % 5 === 0
        const s = make('BufferSource', { buffer: clicks[+big][Math.floor(Math.random() * 4)] }), g = make('Gain', { gain: vol }); s.connect(g).connect(dry); s.start(t + i * .016)
      }
    },
    /** null when the machine is off. turn: drum speed in radians a second; flow: 1 water in, -1 out */
    machine(state) {
      const t = ctx.currentTime
      if (!state) { if (!m) return; const o = m; m = null; o.gain.gain.setTargetAtTime(0, t, .2); o.hum.frequency.setTargetAtTime(60, t, .3); for (const p of o.parts) p.stop(t + 1.5); return }
      if (!m) startMachine()
      const v = Math.min(1, Math.abs(state.turn) / 20), set = (p, x, s = .12) => p.setTargetAtTime(x, t, s)
      set(m.gain.gain, 1); set(m.hum.frequency, 118 + 170 * v); set(m.humG.gain, state.turn ? .045 + .02 * v : .006); set(m.whine.frequency, 150 + 560 * v); set(m.whineG.gain, .004 + .03 * v)
      set(m.airF.frequency, 380 + 900 * v); set(m.airG.gain, .02 + .34 * v * v + .13 * (state.warm || 0)); set(m.swing.frequency, Math.max(.3, Math.abs(state.turn) / 2.1))
      set(m.waterG.gain, state.flow > 0 ? .3 : state.flow < 0 ? .22 * -state.flow : 0, .2); set(m.waterF.frequency, state.flow < 0 ? 420 : 1250, .2); set(m.wob.frequency, state.flow < 0 ? 9 : 5.3)
    },
    flop(k, wet) { whoosh(wet ? 750 : 420, wet ? 300 : 190, .16, .1 + .16 * k); note(140, .1, .05 * k, 0, .6); if (wet) note(500 + Math.random() * 300, .07, .025 * k, .03, 1.6) },
    pick() { whoosh(1500, 2600, .12, .12) }, drop() { whoosh(1100, 380, .2, .22); note(210, .1, .05, .08, .6) },
    doorShut() { note(170, .12, .13, 0, .5, 'triangle'); whoosh(900, 300, .08, .4); this.latch(.13) },
    latch(delay = 0) { for (const [i, w] of [[0, 1], [.05, .7]]) { const s = make('BufferSource', { buffer: clicks[1][i ? 1 : 0] }); s.playbackRate.value = .55; const g = make('Gain', { gain: w * .9 }); s.connect(g).connect(dry); s.start(ctx.currentTime + delay + i) } note(230, .07, .07, delay, .6, 'triangle') },
    doorOpen() { this.latch(); whoosh(300, 800, .3, .14, .1) },
    drawer(open) { whoosh(open ? 500 : 900, open ? 1100 : 400, .22, .2); note(180, .06, .06, .2, .7, 'triangle') },
    glug() { for (let i = 0; i < 6; i++) note(260 + (i % 3) * 45, .13, .08, .1 + i * .2, 1.7) },
    chip(i) { note([523, 587, 659, 784, 880][i % 5], .16, .05, 0, 1, 'triangle') }, unchip() { note(520, .14, .05, 0, .7, 'triangle') },
    ready() { bell(784, .05, .045, .3); bell(1047, .17, .045, .4) },
    notYet() { note(300, .2, .04); note(300, .2, .03, .22) },
    start() { note(880, .08, .06, 0, 1, 'triangle'); note(1319, .16, .06, .09, 1, 'triangle') },
    stage(i) { bell([523, 659, 784, 988][i], 0, .05, .4) },
    beep() { note(1319, .12, .06, 0, 1, 'triangle') },
    /** The timer reaches zero: ding, then the machine's own little tune */
    finished() { bell(2093, 0, .09, 1.1); const tune = [[784, 0], [988, .18], [1175, .36], [1568, .54], [1319, .9], [1568, 1.08], [1175, 1.26], [988, 1.62], [1175, 1.8], [784, 1.98]]; for (const [f, t] of tune) bell(f, .75 + t, .055, .45) },
    /** The dryer is finished: two soft dings and a tune that goes down, so it is not mistaken for the washer */
    dried() { bell(1568, 0, .09, .9); bell(1568, .4, .09, .9); for (const [f, t] of [[1319, 0], [1175, .18], [1047, .36], [1319, .72], [1047, .9], [880, 1.08], [784, 1.44], [1047, 1.62]]) bell(f, 1 + t, .055, .45) },
    /** A dryer ball hits the drum */
    thud(k) { note(185, .13, .16 * k + .05, 0, .55, 'triangle'); note(410, .05, .06 * k, 0, .6); whoosh(700, 250, .07, .2 * k) },
    slide(up) { whoosh(up ? 500 : 1700, up ? 1900 : 450, .34, .3); this.latch(.3) },
    rub() { whoosh(900 + Math.random() * 500, 1900, .14, .3, 0, .8) },
    poof() { whoosh(600, 180, .3, .5, 0, .7); note(150, .16, .1, .05, .6) },
    fold(i) { whoosh(1300, 500, .16, .26); bell([523, 587, 659, 784, 880, 1047][i % 6], .05, .055, .4) },
    pause(on) { note(on ? 660 : 494, .1, .05, 0, 1, 'triangle'); note(on ? 494 : 660, .14, .05, .1, 1, 'triangle') },
    speed(i) { note([440, 587, 784][i], .16, .055, 0, 1.12, 'triangle') },
    bubbles() { for (let i = 0; i < 9; i++) note(420 + Math.random() * 700, .09, .035, i * .06, 1.9) },
    pop() { note(900 + Math.random() * 500, .05, .07, 0, 2.2); whoosh(3000, 5000, .03, .14) },
    peg(i) { bell([523, 587, 659, 784, 880, 1047][i % 6], 0, .055, .4) },
    knock() { note(240, .09, .08, 0, .7, 'triangle'); note(480, .05, .03) },
    bark(k = 1) { for (const at of [0, .17 / k]) { note(430 * k, .1 / k, .075, at, .45, 'triangle'); note(215 * k, .11 / k, .05, at, .5, 'sawtooth'); whoosh(900, 420, .09, .12, at) } },
    allClean() { [784, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .16, .05, i === 4 ? .7 : .25)) },
    off() { [784, 587, 392].forEach((f, i) => note(f, .18, .045, i * .13, 1, 'triangle')) },
  }
}
