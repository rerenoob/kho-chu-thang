// Written by robot-math/publish.py; don't edit in the site repo. Keeps both games on the device so they play offline.
const FILES = {
 "dumplings/game.js": "cf3a8777ddb6f57fa9580faa9a7e608c1568b47589547de3edff81693789657f",
 "dumplings/herd.js": "4c46c55e01a4aaf29847f1ac61d71a91369d997cffa4bb435e0f7cb5ae181997",
 "dumplings/": "aae64680245988ce9d807087d64aa0d092ed2a22443554badfbcd8753f96147d",
 "dumplings/khaan.glb": "129a0d6eae5793edfbdca7b6d4f8d515c20d46c9fdcdb17dc72345c3ad70afeb",
 "dumplings/moves.js": "3ef06f5a7fe21926dd688745742164ac6b36d2d5d76a530f54237f440c24cc9f",
 "dumplings/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "dumplings.jpg": "30d501b024c2750639a055b36154384dab6922d2352a43240128db2cea448291",
 "icon.png": "6e71694baecf8990fbea8181808ba5c66a26290997f662183cd30e7d7d82e8c0",
 "": "429cfb6412ab2995e31b27245fb79663f546090a8d482de1128943f3bb6446fc",
 "manifest.json": "707f1049815b88cedc71b34e256eb2e3de8d7ae7dc3879c0c937b52aba49f6d5",
 "offline.js": "33b474c71326fdb5972eeff43f7551457dc4938cb44113c10746a2d9da8b6915",
 "robot/alii.glb": "58c2645841fc3899f988d36b1bbc7b8fcd8502b93dbcbe924f76d91303837369",
 "robot/clean.js": "974f5d336329d96db01548cd303488f5857778fcfdb7bd6324c35fc4fe102109",
 "robot/fun.js": "51d5c591d1c2fab1bceca5623556ce25c98a2600aa9ba35f4b46ee00492eddda",
 "robot/game.js": "10c6d851a5e0f385b62ae346cbc6128414fb12723c23689970c8255d0290e8a6",
 "robot/": "020f44cd5ccc7ccb5090d5a91fc21530e745f8cb9f7aff7d62acbff829570d76",
 "robot/khaan.glb": "129a0d6eae5793edfbdca7b6d4f8d515c20d46c9fdcdb17dc72345c3ad70afeb",
 "robot/pisa.glb": "83883d68bd9a3af6d3bee99bd6fe88dea66a2ea1c332087bd8354ef161d08aca",
 "robot/room.glb": "29a4a843b1381c58b339df56a35330712b55c365f2b414de046a89160c1dc87f",
 "robot/sound.js": "4a5d6fe7281dbb76e9bfa90746f8a06c138ce3a76245b460524b98c9475a29ee",
 "robot/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "robot.jpg": "274fcf15e480df539412049c1dd0470585ac88293de6e0bf0a56d26a0d5fcf11",
 "vendor/loaders/GLTFLoader.js": "717f702725ebd3b22b5af22f89695b6389b4e0d9c8b5c30ac2a1031f1ed4a671",
 "vendor/three.core.js": "d1b39908842386771ba74ea324af1e0e9778f9c3667a95fb2e4bef07038519a7",
 "vendor/three.module.js": "39285d39d35cc2200d6f702a4ecdd72289ee905fdc47efee823b3b254221e25d",
 "vendor/utils/BufferGeometryUtils.js": "fd5a27dce7880979e264b79395d35f123a86835a9ef5b90dc5b4db697abc40c6",
 "vendor/utils/SkeletonUtils.js": "b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f"
} // path: sha256 of its contents
const CACHE = 'games-c021cbd607ec'
const at = path => new URL(path, registration.scope).href
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('')
const good = async (response, hash) => response?.ok && hex(await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())) === hash

// Every file must match its hash, so a half-updated CDN can never save a mix of two versions. A failed install is retried on a later visit.
async function save() {
  const cache = await caches.open(CACHE)
  await Promise.all(Object.entries(FILES).map(async ([path, hash]) => {
    const had = await caches.match(at(path))
    if (await good(had, hash)) return cache.put(at(path), had)
    const fresh = await fetch(`${at(path)}?v=${hash.slice(0, 12)}`, { cache: 'no-store' })
    if (!await good(fresh, hash)) throw Error(`not the expected version: ${path}`)
    await cache.put(at(path), fresh)
  }))
}
async function answer(request) {
  const cache = await caches.open(CACHE), url = new URL(request.url); url.search = ''; url.hash = ''
  const saved = await cache.match(url.href.replace(/index\.html$/, ''))
  if (saved) return saved
  if (request.mode === 'navigate' && await cache.match(url.href + '/')) return Response.redirect(url.href + '/')
  return fetch(request)
}
// A complete new version takes over at once. Pages reload themselves then, unless a game is being played (offline.js);
// a running game has loaded all its files already.
addEventListener('install', e => e.waitUntil(save().then(() => skipWaiting())))
addEventListener('activate', e => e.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())))
addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(answer(e.request)) })
