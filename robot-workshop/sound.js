// This game's own sounds. The kit has the rest.
import { makeTones } from '../kit/tones.js'
import { HUM as PITCH, makeVoices } from '../kit/voices.js'
const KIND = { motor: ['bandpass', 720, .7, .13], spray: ['highpass', 2600, .5, .1], water: ['bandpass', 1150, .7, .26] }
export function makeSounds(ctx, out) {
  const { note, whoosh, bell, sharp, clicks, make, master, shared } = makeTones(ctx, out, KIND), any = a => a[Math.floor(Math.random() * a.length)]; let hum = null
  return { ...shared, ...makeVoices({ note, whoosh, bell, sharp, clicks, shared }),
    /** Pulling a rectangle bigger clicks, higher and higher */
    stretch(k) { sharp(any(clicks[1]), .95, 0, .75 + k * .7); note(220 + 330 * k, .06, .06, 0, 1.1, 'triangle') }, dockIn() { sharp(any(clicks[1]), .9, 0, .7); [440, 659, 880].forEach((f, i) => note(f, i === 2 ? .3 : .1, .06, i * .1, 1, 'triangle')) }, suck() { whoosh(260, 2600, 2.6, .6, .3); note(330, 2.5, .05, .3, 4); for (let i = 0; i < 20; i++) sharp(any(clicks[0]), .2, .6 + i * .09, 1 + Math.random() * .8) },
    ratchet(k = 0) { sharp(any(clicks[0]), .85, 0, 1 + k * .25) }, tight() { sharp(any(clicks[1]), 1, 0, .7); bell(1175, .03, .05, .4) }, spin() { note(150, .7, .05, 0, 2.2, 'sawtooth'); whoosh(500, 1500, .7, .2) },
    stick() { note(520, .09, .1, 0, 1.6, 'triangle'); sharp(any(clicks[0]), .4, .02, .8) }, splat() { whoosh(900, 300, .22, .35); note(200, .14, .1, .02, 1.6) }, flip() { whoosh(350, 1300, .55, .3) }, bump() { sharp(any(clicks[1]), .3, 0, .5); note(150, .1, .13, 0, .6, 'triangle') }, clack() { sharp(any(clicks[1]), .5, 0, .65); note(210, .1, .12, 0, .6, 'triangle') }, crumb() { sharp(any(clicks[0]), .28, 0, 1.2 + Math.random() * .7) }, sprinkle() { for (let i = 0; i < 4; i++) sharp(any(clicks[0]), .15, .1 + Math.random() * .15, 1.4) },
    /** The motors together; pitch comes from the voice of the newest one. k: 0 is off */
    motor(k, i = 0) { const t = ctx.currentTime; if (!k) { if (hum) { hum.g.gain.setTargetAtTime(0, t, .15); hum.a.stop(t + 1); hum.b.stop(t + 1); hum = null } return } if (!hum) { const a = make('Oscillator', { type: 'triangle', frequency: 90 }), b = make('Oscillator', { type: 'sawtooth', frequency: 180 }), f = make('BiquadFilter', { type: 'lowpass', frequency: 1200 }), g = make('Gain', { gain: 0 }); a.connect(f); b.connect(f); f.connect(g).connect(master); a.start(); b.start(); hum = { a, b, g } } hum.g.gain.setTargetAtTime(.012 * (.5 + .5 * k), t, .12); hum.a.frequency.setTargetAtTime(PITCH[i] * (.8 + .2 * k), t, .1); hum.b.frequency.setTargetAtTime(PITCH[i] * 2 * (.8 + .2 * k), t, .1) },
    hush() { shared.hush(); this.motor(0) } }
}
