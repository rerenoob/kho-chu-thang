// The voices of the robots he builds, and the sounds of caring for a base: for the workshop, and for the house where they come to live.
export const HUM = [147, 98, 131, 165, 196, 116]          // each voice's motor
export function makeVoices({ note, whoosh, bell, sharp, clicks, shared }) {
  const any = a => a[Math.floor(Math.random() * a.length)]
  // Six voices: happy, deep, dog, bell, whistle, duck
  const VOICES = [() => [523, 659, 784].forEach((f, i) => note(f, i > 1 ? .26 : .12, .07, i * .11, 1, 'triangle')), () => [110, 147, 110].forEach((f, i) => { note(f, .2, .06, i * .2, 1.05, 'square'); note(f * 2, .2, .03, i * .2, 1.05, 'sawtooth') }), () => shared.bark(1.1), () => [784, 988, 1319].forEach((f, i) => bell(f, i * .14, .07, .6)), () => { note(700, .26, .08, 0, 2.1); note(1500, .32, .07, .28, .5) }, () => { for (const t of [0, .2]) { note(300, .13, .05, t, .8, 'sawtooth'); note(620, .13, .06, t, .78, 'square'); whoosh(1300, 900, .12, .16, t) } }]
  return { voice(i) { (VOICES[i] || VOICES[0])() }, sleepy(i) { const f = HUM[i] || HUM[0]; note(f * 4, .16, .06, 0, .8, 'triangle'); note(f * 3, .3, .06, .15, .6, 'triangle') },
    binOut() { whoosh(1200, 300, .6, .35); for (let i = 0; i < 10; i++) sharp(any(clicks[0]), .3, i * .045, .8 + Math.random() * .7); sharp(any(clicks[1]), .8, .6, .8) }, pour() { whoosh(1500, 380, 1.2, .45); for (let i = 0; i < 7; i++) note(300 - i * 18 + Math.random() * 60, .11, .06, i * .15, .6) }, refill() { for (let i = 0; i < 9; i++) note(280 + i * 45, .1, .06, i * .11, 1.35); whoosh(700, 1700, 1.1, .3) },
    snap() { sharp(any(clicks[1]), .95); sharp(any(clicks[0]), .6, .05, 1.3); note(240, .1, .12, 0, .6, 'triangle') } }
}
