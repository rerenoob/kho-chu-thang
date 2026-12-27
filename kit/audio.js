// The sound button, waking the sound on an iPad, and playing sounds by name.
import { $ } from './stage.js'
import { onTap, unlock } from './unlock.js'
/** key: what the on/off choice is saved under. makeSounds(ctx): the game's sounds. playing(): is a game going on? */
export function makeAudio(key, makeSounds, playing) {
  let ctx, sounds, on = true; try { on = localStorage.getItem(key) !== 'off' } catch {}
  const show = () => $('sound').setAttribute('aria-pressed', on), heard = {}; show()
  function wake() { try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sounds = makeSounds(ctx) } if (ctx.state !== 'running') ctx.resume(); unlock(on) } catch {} }
  /** heard counts how often each sound was asked for, for the tests */
  function play(name, ...a) { heard[name] = (heard[name] || 0) + 1; if (on && sounds) sounds[name](...a) }
  onTap(() => { if (on && (playing() || ctx)) wake() })
  $('sound').onclick = () => { on = !on; show(); try { localStorage.setItem(key, on ? 'on' : 'off') } catch {} if (on) { wake(); play('click', 1, 5) } else { sounds?.hush(); unlock(false) } }
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume() })
  return { play, wake, heard, get on() { return on }, get ready() { return on && !!sounds }, hush() { sounds?.hush() },
    /** Sounds that go on: how loud each should be now, 0 to 1. Call every frame */
    levels(all) { if (on && sounds) for (const n in all) sounds.level(n, all[n]) }, get sounds() { return sounds } }
}
