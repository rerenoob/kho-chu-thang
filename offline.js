// Written by game-kit/publish.py. Saves the games for offline play and brings in new versions without interrupting a game.
(() => {
  const sw = navigator.serviceWorker; if (!sw) return
  const playing = () => document.body.classList.contains('play') || window.robotGame?.playing || window.corgi?.playing      // every game made with the kit marks its page
  let old = sw.controller
  // A new version has taken over: show it now, or if a game is being played, the next time a page opens
  sw.addEventListener('controllerchange', () => { if (old && !playing()) location.reload(); old = sw.controller })
  sw.register(new URL('sw.js', document.currentScript.src)).then(reg => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}) }) // a home-screen app can stay open for days
  }).catch(() => {})
  sw.ready.then(() => { const note = document.getElementById('offline'); if (note) note.textContent = '✓ Ready to play offline' })
  navigator.storage?.persist?.().catch(() => {})
})()
