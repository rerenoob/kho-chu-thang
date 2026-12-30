// The sound button, waking the sound on an iPad, and playing sounds by name.
import { $ } from './stage.js'
import { barked } from './face.js'
import { readAloud } from './speak.js'
import { onTap, unlock } from './unlock.js'
/** The last thing before the loudspeaker: a gate, shut while the sound is off, and a ceiling. Up to .8 nothing changes; many sounds at once are rounded off below 1 and never crackle or get louder than that */
export function makeGate(ctx) {
  const gate = ctx.createGain(), half = ctx.createGain(), top = ctx.createWaveShaper(), n = 4097, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); c[i] = Math.sign(x) * (a < .8 ? a : .8 + .15 * Math.tanh((a - .8) / .15)) }
  half.gain.value = .25; top.curve = c; gate.connect(half).connect(top).connect(ctx.destination); return gate
}
/** key: what the on/off choice is saved under. makeSounds(ctx, out): the game's sounds, which all go to out. playing(): is a game going on? */
export function makeAudio(key, makeSounds, playing) {
  let ctx, gate, sounds, on = true; try { on = localStorage.getItem(key) !== 'off' } catch {}
  const open = () => gate?.gain.setTargetAtTime(+on, ctx.currentTime, .02), show = () => $('sound').setAttribute('aria-pressed', on), heard = {}; show()
  function wake() { try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); gate = makeGate(ctx); gate.gain.value = +on; sounds = makeSounds(ctx, gate) } if (ctx.state !== 'running') ctx.resume(); unlock(on) } catch {} }
  /** heard counts how often each sound was asked for, for the tests */
  function play(name, ...a) { heard[name] = (heard[name] || 0) + 1; if (name === 'bark') barked(a[0]); if (on && sounds) sounds[name](...a) }
  onTap(() => { if (on && (playing() || ctx)) wake() })
  $('sound').onclick = () => { on = !on; show(); try { localStorage.setItem(key, on ? 'on' : 'off') } catch {} if (on) { wake(); open(); play('click', 1, 5) } else { open(); sounds?.hush(); readAloud(); unlock(false) } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) readAloud(); if (ctx) document.hidden ? ctx.suspend() : ctx.resume() })
  return { play, wake, heard, get on() { return on }, get ready() { return on && !!sounds }, hush() { sounds?.hush(); readAloud() },
    /** Sounds that go on: how loud each should be now, 0 to 1. Call every frame */
    levels(all) { if (on && sounds) for (const n in all) sounds.level(n, all[n]) }, get sounds() { return sounds } }
}
