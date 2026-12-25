// All of Bíp's sounds, made here (no recordings). Everything goes through one volume and a limiter, so nothing can get loud.
export function makeSounds(ctx, out = ctx.destination) {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor()
  Object.assign(limit.threshold, { value: -10 }); limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .15
  master.gain.value = 3.2                                    // clear on a phone speaker; the limiter keeps the loudest moments in check
  master.connect(limit).connect(out)
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = hiss.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  const make = (kind, set) => { const n = ctx['create' + kind](); for (const [k, v] of Object.entries(set)) n[k] instanceof AudioParam ? n[k].value = v : n[k] = v; return n }
  function note(f, len = .16, vol = .07, delay = 0, slide = 1, type = 'sine', to = master) {
    const t = ctx.currentTime + delay, o = make('Oscillator', { type }), g = ctx.createGain()
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len)
    o.connect(g).connect(to); o.start(t); o.stop(t + len + .02)
  }
  function whoosh(from, to, len, vol, delay = 0) {          // air rushing in
    const t = ctx.currentTime + delay, s = make('BufferSource', { buffer: hiss }), f = make('BiquadFilter', { type: 'bandpass', Q: 1.6 }), g = ctx.createGain()
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .35); g.gain.exponentialRampToValueAtTime(.0001, t + len)
    s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + len + .02)
  }

  // The motor: a low hum, a whirr and soft air, all following how fast Bíp drives. Mostly above 250 Hz, because an iPad's
  // small speakers hardly play anything lower
  let motor = null, jet = null
  function startMotor() {
    const gain = make('Gain', { gain: 0 }), soft = make('BiquadFilter', { type: 'lowpass', frequency: 1300, Q: .4 })
    const hum = make('Oscillator', { type: 'triangle', frequency: 147 }), humGain = make('Gain', { gain: .3 }), whirr = make('Oscillator', { type: 'sawtooth', frequency: 295 }), whirrGain = make('Gain', { gain: .17 })
    const air = make('BufferSource', { buffer: hiss, loop: true }), airFilter = make('BiquadFilter', { type: 'bandpass', frequency: 620, Q: .7 }), airGain = make('Gain', { gain: 1.1 })
    const brush = make('Oscillator', { frequency: 7 }), flutter = make('Gain', { gain: .22 })
    hum.connect(humGain).connect(gain); whirr.connect(whirrGain).connect(gain); air.connect(airFilter).connect(airGain).connect(gain); brush.connect(flutter).connect(airGain.gain)
    gain.connect(soft).connect(master)
    const parts = [hum, whirr, air, brush]; for (const p of parts) p.start()
    motor = { gain, hum, whirr, airFilter, brush, parts, last: -1 }
  }
  return {
    note,
    /** speed 0 to 1 while Bíp is switched on, or null when it is off */
    motor(speed) {
      const t = ctx.currentTime
      if (speed === null) {                                 // winds down, then lets go
        if (!motor) return
        const m = motor; motor = null
        m.gain.gain.setTargetAtTime(0, t, .18); m.hum.frequency.setTargetAtTime(70, t, .3); m.whirr.frequency.setTargetAtTime(140, t, .3)
        for (const p of m.parts) p.stop(t + 1.4)
        return
      }
      if (!motor) startMotor()
      if (Math.abs(speed - motor.last) < .03) return
      motor.last = speed
      motor.gain.gain.setTargetAtTime(.03 + .04 * speed, t, .12)
      motor.hum.frequency.setTargetAtTime(147 + 34 * speed, t, .12); motor.whirr.frequency.setTargetAtTime(295 + 72 * speed, t, .12)
      motor.airFilter.frequency.setTargetAtTime(620 + 330 * speed, t, .12); motor.brush.frequency.setTargetAtTime(7 + 8 * speed, t, .12)
    },
    crumb(n) {                                              // climbs one step for each crumb up to ten
      whoosh(600, 2200, .16, .2); note(1500 + Math.random() * 500, .03, .02, .1, .7, 'triangle')
      note(440 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][n - 1] / 12), .16, .075, .07, 1.04)
    },
    bunny() { whoosh(320, 1500, .38, .3); note(330, .3, .08, .12, 1.6) },
    puff() { whoosh(1500, 450, .3, .2); note(520, .16, .05, 0, 1.6); note(780, .14, .04, .08, 1.3) },
    toBase() { note(784, .12, .055, 0, 1, 'triangle'); note(587, .2, .055, .13, 1, 'triangle') },
    docked() { note(440, .1, .06, 0, 1, 'triangle'); note(659, .1, .06, .1, 1, 'triangle'); note(880, .3, .06, .2, 1, 'triangle') },
    /** Parked after a right answer: the base sucks the bin empty like a jet engine. About 5 seconds: spools up, roars, winds down, clunk.
        Loud on purpose, so it has its own way out, rounded off softly at the top instead of being turned down by the limiter. */
    empty() {
      this.hush(); const t = ctx.currentTime + .05, up = 1.4, hold = 3.7, end = 5.1, bus = make('Gain', { gain: 1 }), curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) curve[i] = Math.tanh((i / 512 - 1) * 2.2) * .92
      const shape = make('WaveShaper', { curve }), parts = []; bus.connect(shape).connect(out)
      const sweep = (p, a, b, c) => { p.setValueAtTime(a, t); p.exponentialRampToValueAtTime(b, t + up); p.linearRampToValueAtTime(b * 1.06, t + hold); p.exponentialRampToValueAtTime(c, t + end) }
      const swell = (vol, late = 0) => { const g = make('Gain', { gain: 0 }); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * .12, t + .12); g.gain.exponentialRampToValueAtTime(vol, t + up + late); g.gain.setValueAtTime(vol, t + hold); g.gain.exponentialRampToValueAtTime(.0001, t + end); g.connect(bus); return g }
      const air = (type, Q, a, b, c, vol) => { const n = make('BufferSource', { buffer: hiss, loop: true }), f = make('BiquadFilter', { type, Q }); sweep(f.frequency, a, b, c); n.connect(f).connect(swell(vol)); n.start(t, Math.random()); n.stop(t + end + .05); parts.push(n) }
      const tone = (type, a, b, c, vol) => { const o = make('Oscillator', { type }); sweep(o.frequency, a, b, c); o.connect(swell(vol, .1)); o.start(t); o.stop(t + end + .05); parts.push(o) }
      air('lowpass', .5, 250, 2600, 200, .5); air('bandpass', 1.1, 300, 1500, 220, .8); air('bandpass', 3, 700, 4200, 500, .4)                     // rushing air
      tone('sawtooth', 70, 205, 60, .07); tone('sawtooth', 72, 208, 61, .07); tone('sine', 380, 2350, 260, .11); tone('sine', 570, 3540, 390, .06); tone('triangle', 190, 1175, 130, .08)   // the turbine
      jet = { bus, parts }; bus.gain.setValueAtTime(1, t)
      for (let i = 0; i < 42; i++) note(1500 + Math.random() * 1800, .025, .05, .9 + i * .07 + Math.random() * .05, .7, 'triangle', bus)              // dust rattling up the pipe
      note(190, .14, .5, end + .05, .55, 'triangle', bus); note(1300, .03, .25, end + .05, .6, 'triangle', bus)                                      // the lid shuts
    },
    /** Cuts the jet off quickly, for Stop and the sound button */
    hush() { if (!jet) return; const { bus, parts } = jet, t = ctx.currentTime; jet = null; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .03); setTimeout(() => bus.disconnect(), 300); for (const p of parts) try { p.stop(t + .25) } catch {} },
    bark(k = 1) { for (const d of [0, .17 / k]) { note(430 * k, .1 / k, .075, d, .45, 'triangle'); note(215 * k, .11 / k, .05, d, .5, 'sawtooth'); whoosh(900, 420, .09, .12, d) } },
    boing() { note(200, .26, .08, 0, 1.9, 'triangle'); note(330, .18, .03, .05, 1.5) },
    rustle() { whoosh(2600, 1500, .16, .12); whoosh(1900, 2900, .2, .1, .13) },
    click(on) { note(on ? 1200 : 900, .04, .05, 0, .8, 'triangle'); if (on) note(660, .4, .03, .06) },
    chime(i) { note([523, 587, 659, 784, 880, 1047][i % 6], .5, .06, 0, 1, 'triangle') },
    roll() { note(494, .2, .05, .1, 1.3) },
    turnOn() { [523, 659, 784].forEach((f, i) => note(f, .16, .05, i * .11, 1, 'triangle')); note(1047, .32, .055, .36, 1, 'triangle') },
    asks() { note(659, .14, .055, .1, 1, 'triangle'); note(880, .24, .055, .25, 1.02, 'triangle') },
    notYet() { note(300, .22, .035) },                      // quiet and plain, never a buzzer
    right() { [523, 659, 784, 1047].forEach((f, i) => note(f, .3, .06, i * .12)) },
    allClean() { [784, 659, 784, 1047, 1319].forEach((f, i) => note(f, i === 4 ? .6 : .2, .055, i * .16, 1, 'triangle')) },
    turnOff() { [784, 587, 392].forEach((f, i) => note(f, .18, .045, i * .13, 1, 'triangle')) },
  }
}
