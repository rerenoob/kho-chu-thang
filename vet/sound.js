// The vet's own sounds, made here (only the bark is a recording); the rest come from the kit.
import { makeTones } from '../kit/tones.js'
export function makeSounds(ctx, dest = ctx.destination) {
  const { buf, clicks, note, whoosh, bell, sharp, shared } = makeTones(ctx, dest, {})
  const tick = [0, 1, 2].map(k => { let last = 0; return buf(.05, t => { const n = Math.random() * 2 - 1, e = n - last; last = n; return .5 * e * Math.exp(-t / .0008) + .6 * Math.sin(6.283 * (2500 + k * 310) * t) * Math.exp(-t / .004) + .3 * Math.sin(6.283 * (4300 + k * 200) * t) * Math.exp(-t / .002) }) })      // a pill on plastic
  return { ...shared,
    /** One heartbeat: lub-dub */
    heart() { note(74, .16, .34, 0, .62); note(148, .1, .12, 0, .6); note(92, .13, .24, .21, .66); note(184, .08, .09, .21, .6) },
    pill(i = 0) { sharp(tick[i % 3], .8, 0, .9 + (i % 4) * .06); sharp(tick[(i + 1) % 3], .4, .07, 1.1); sharp(tick[(i + 2) % 3], .2, .12, 1.2) },
    lid() { for (let i = 0; i < 6; i++) sharp(clicks[0][i % 4], .6, i * .055, .9); sharp(clicks[1][0], 1, .36, .8) },
    buckle() { sharp(clicks[0][1], .8, 0, .8); sharp(clicks[1][2], 1, .09, 1) }, door() { note(120, .14, .2, 0, .6); sharp(clicks[1][3], .5, 0, .5) },
    pop() { note(420, .1, .16, 0, 2.4); sharp(clicks[0][2], .5, .02, .7) }, clink() { note(2350, .35, .07, 0, 1, 'triangle'); note(3520, .22, .04, .01) },
    wrap(i = 0) { whoosh(1500 + i * 150, 2600 + i * 150, .2, .3, 0, 1) }, drip(i = 0) { note(900 + i * 90, .09, .12, 0, 1.9) }, brush() { whoosh(2300, 3600, .13, .32, 0, .8) },
    three(i) { bell([523, 659, 784][i], 0, .07, .5) }, pinch() { note(1200, .07, .05, 0, 1.3); whoosh(2600, 1500, .16, .12) }, spring(k = 1) { note(260, .2, .06 * k, 0, 1.5, 'triangle') },
  }
}
