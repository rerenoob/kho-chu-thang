// Written by game-kit/publish.py; don't edit in the site repo. Keeps the games on the device so they play offline.
const FILES = {
 "dumplings/game.js": "a1cc84c13f0253416991e7f37f8df79fdf85820c3e9651f4866202bab5bea44e",
 "dumplings/herd.js": "4c46c55e01a4aaf29847f1ac61d71a91369d997cffa4bb435e0f7cb5ae181997",
 "dumplings/": "bfc89e62e069d575c9e5672e7bdd6e7822aa6742fe7f9dbcd221bdd5da5fec2b",
 "dumplings.jpg": "30d501b024c2750639a055b36154384dab6922d2352a43240128db2cea448291",
 "icon.png": "6e71694baecf8990fbea8181808ba5c66a26290997f662183cd30e7d7d82e8c0",
 "": "31c95058dadc284753d9a6d4214199546628a57795d5cee0d9adcb40ad340880",
 "kit/audio.js": "056b4233004f186ce41131a8fc53c563f719d70002430a10078606b0fd998545",
 "kit/dogs/alii.glb": "58c2645841fc3899f988d36b1bbc7b8fcd8502b93dbcbe924f76d91303837369",
 "kit/dogs/khaan.glb": "129a0d6eae5793edfbdca7b6d4f8d515c20d46c9fdcdb17dc72345c3ad70afeb",
 "kit/dogs/pisa.glb": "83883d68bd9a3af6d3bee99bd6fe88dea66a2ea1c332087bd8354ef161d08aca",
 "kit/dogs.js": "d8eb63717120ab95559ce770289cfe29f2d7d9c4a2be6ab97f87935a00645ee5",
 "kit/kit.css": "39180162e8cf0ddfea1f08d2b20703dc5ee06aa5c23d23e6c2a931784ebf5953",
 "kit/motion.js": "21ce96a33555c016c852f52ed693bb05df67a3b7e0e2dd9dc619ca6d8d44f0c9",
 "kit/moves.js": "6c8064eb8a8bb01e1e8dc80aed4055422e433e51f0dcb3a1f0cbcc9d3e808ac2",
 "kit/stage.js": "7ce4949b77cff5a00e978d4b08c694a9f2e5e75e1b22207a578ee77a15f8f87f",
 "kit/three/loaders/GLTFLoader.js": "717f702725ebd3b22b5af22f89695b6389b4e0d9c8b5c30ac2a1031f1ed4a671",
 "kit/three/three.core.js": "d1b39908842386771ba74ea324af1e0e9778f9c3667a95fb2e4bef07038519a7",
 "kit/three/three.module.js": "39285d39d35cc2200d6f702a4ecdd72289ee905fdc47efee823b3b254221e25d",
 "kit/three/utils/BufferGeometryUtils.js": "fd5a27dce7880979e264b79395d35f123a86835a9ef5b90dc5b4db697abc40c6",
 "kit/three/utils/SkeletonUtils.js": "b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f",
 "kit/timer.glb": "8e2da0f1f6682e16cfdecceed17984183d03537368f60f25353323fdf97691fb",
 "kit/timer.js": "0a8176e8eb64dff9b2977c3193e4538f6dc8108534c18e511508d024f5c3ead1",
 "kit/tones.js": "91d40d6ce54b9b8f9741561019c457c7006286e0b4d1d7d53aebad4ad2e92011",
 "kit/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "kitchen/cook.js": "4afb8b815dca69532c85a6847e5961f79a5467114db9d1d5a5eb6c4c643a6378",
 "kitchen/food.js": "91e011a74dfd7213c08157c9d1d20840d3f81b8fd62e15ebd2b62a0658acab19",
 "kitchen/game.js": "79d8a87e13850df938d68e66e11f0e2a501c0681919f7be8b1d51b57a78db9a0",
 "kitchen/": "3e2d0f50e45c21d5c7dc113ae1c8319a92b0d75c25eca0b072f842f598874299",
 "kitchen/kitchen.glb": "ada4eacfc081ca2f1e43bebcd6cf7afc04a27318e8c1e84f69164f06849dd591",
 "kitchen/sound.js": "c5a63ba966b5e5922abaa0861f9af441eba12dcb3223d9af74b06553de0594e8",
 "kitchen.jpg": "239951bb4fb0a0d7c93a85ee01bc156c661171f46b00ff0503ca0c4be4ca4dcd",
 "laundry/cloth.js": "9316274e8e88e47151daa3a7b15ad79705c684edf0f09249370d283466468a66",
 "laundry/fluff.js": "f28f8f7fe79393cac4c66a4bcb5eb7f6b8211219dbf6e5938e9e7816cdf6b178",
 "laundry/game.js": "ed24ee1e376cbf8d9dad8a9eb7f894a21050f455a9f3e9f8f949b65171eee986",
 "laundry/": "9c05840d911903b6df684ebbb39e7d4de3faa4b9972fbe22db52914b403348cb",
 "laundry/laundry.glb": "fedb8355d2125b10ea854481e1a6ea0fabb816f8422ab467426964f3bba5a82e",
 "laundry/sound.js": "9ceb65149529ca4760474f0cd0996628a9dca71ed4b5990120e77c3bbf713ca8",
 "laundry/suds.js": "5966e4043dab605c56452dec991394a5822b7143a32b87cf5a2c3057e6c15805",
 "laundry/wash.js": "047a94acddfa56e6124cff80d817e42e2349145d836c9ccf79ccfed2925c904d",
 "laundry.jpg": "5f749cacf01585a2e5cb950a1b664facfce0d19e5211bdb368feda2da367d23f",
 "manifest.json": "707f1049815b88cedc71b34e256eb2e3de8d7ae7dc3879c0c937b52aba49f6d5",
 "offline.js": "bed25ca44d43d1448195b40ba6cb64c5ab737be701f3d4c448b9eb5d371ecb6c",
 "robot/clean.js": "fa1876b1e2a2d123ad795cefeb778b2d78a8ab36cc226939e45533eb1308189c",
 "robot/fun.js": "51d5c591d1c2fab1bceca5623556ce25c98a2600aa9ba35f4b46ee00492eddda",
 "robot/game.js": "3d990d0f0ae8d3a80a35efc17876950eaeaf49b38943b68f87b815195b36e015",
 "robot/": "04bf94f0d1d0f062799d4ddfaeabb3ff84810e3ab133599304cb0407bc0b95e9",
 "robot/room.glb": "29a4a843b1381c58b339df56a35330712b55c365f2b414de046a89160c1dc87f",
 "robot/sound.js": "203e0a1fd170a401715f5b92d97b3ba7c6fbc6307dfb6c1461cf99f064d29f9c",
 "robot.jpg": "274fcf15e480df539412049c1dd0470585ac88293de6e0bf0a56d26a0d5fcf11",
 "school/game.js": "3b62f9b30de817052692877a372205415b2e7299f7b28303a32e81fb755d28d4",
 "school/": "3345271e90aa635f155ab3b291e5a85cb31e57bc5778351b8ffee5a42b4763df",
 "school/lessons.js": "68db3863bfeef01782fda5ab4b3229caad225a6dcdd1420f9e9a61bc4b3cbfd6",
 "school/school.glb": "4cb6539b71e2ec0d79a6ed4b47d7b4d5cadd63abeccc48aa7a46640d63fbd745",
 "school/sound.js": "f7d9e5c75d92395d8352cec4c0f10f264d2d3052b03151976eacd526fdc94fea",
 "school.jpg": "eb1c56fba311c195c042484d887010bc998ba6f78b671a3a11e9f9a2e60cb0f8"
} // path: sha256 of its contents
const CACHE = 'games-3710fb30036f'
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
