// Written by robot-math/publish.py; don't edit in the site repo. Keeps the games on the device so they play offline.
const FILES = {
 "dumplings/game.js": "cf3a8777ddb6f57fa9580faa9a7e608c1568b47589547de3edff81693789657f",
 "dumplings/herd.js": "4c46c55e01a4aaf29847f1ac61d71a91369d997cffa4bb435e0f7cb5ae181997",
 "dumplings/": "aae64680245988ce9d807087d64aa0d092ed2a22443554badfbcd8753f96147d",
 "dumplings/khaan.glb": "129a0d6eae5793edfbdca7b6d4f8d515c20d46c9fdcdb17dc72345c3ad70afeb",
 "dumplings/moves.js": "c03d933b11fff738e2b1bd67e51b7a01d3816727f319eae3de5a549e54d36f92",
 "dumplings/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "dumplings.jpg": "30d501b024c2750639a055b36154384dab6922d2352a43240128db2cea448291",
 "icon.png": "6e71694baecf8990fbea8181808ba5c66a26290997f662183cd30e7d7d82e8c0",
 "": "31c95058dadc284753d9a6d4214199546628a57795d5cee0d9adcb40ad340880",
 "kitchen/clicks.js": "92d103f18df81df6c87817a572d8ed1cde87da346aaf7502d8ef089b947a0d12",
 "kitchen/cook.js": "4afb8b815dca69532c85a6847e5961f79a5467114db9d1d5a5eb6c4c643a6378",
 "kitchen/food.js": "91e011a74dfd7213c08157c9d1d20840d3f81b8fd62e15ebd2b62a0658acab19",
 "kitchen/game.js": "2f19a1efad750254bdb1a99277cff8b2c66fd2b1897a84c242153cf767c6a55e",
 "kitchen/": "a24f4f943169634fc1f82f611c26fe4026bb27d27a18d8b96ffe1df63fe81a1a",
 "kitchen/kitchen.glb": "ada4eacfc081ca2f1e43bebcd6cf7afc04a27318e8c1e84f69164f06849dd591",
 "kitchen/moves.js": "c03d933b11fff738e2b1bd67e51b7a01d3816727f319eae3de5a549e54d36f92",
 "kitchen/sound.js": "c62cd2836e5f58bed9638e647b9a90a3c8ca0a3ef83d9ae617e131bce10015c6",
 "kitchen/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "kitchen.jpg": "239951bb4fb0a0d7c93a85ee01bc156c661171f46b00ff0503ca0c4be4ca4dcd",
 "laundry/cloth.js": "9316274e8e88e47151daa3a7b15ad79705c684edf0f09249370d283466468a66",
 "laundry/fluff.js": "f28f8f7fe79393cac4c66a4bcb5eb7f6b8211219dbf6e5938e9e7816cdf6b178",
 "laundry/game.js": "9a474f2f7d8509190896d3abf74b9d23fb99aebee80e27f429d8d4d83447eb83",
 "laundry/": "89e54dbf947f70e55c6f24a8a36da836ddedb850e1bfb58b627b2a7808abd0a7",
 "laundry/laundry.glb": "fedb8355d2125b10ea854481e1a6ea0fabb816f8422ab467426964f3bba5a82e",
 "laundry/moves.js": "c03d933b11fff738e2b1bd67e51b7a01d3816727f319eae3de5a549e54d36f92",
 "laundry/sound.js": "92d103f18df81df6c87817a572d8ed1cde87da346aaf7502d8ef089b947a0d12",
 "laundry/suds.js": "5966e4043dab605c56452dec991394a5822b7143a32b87cf5a2c3057e6c15805",
 "laundry/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "laundry/wash.js": "047a94acddfa56e6124cff80d817e42e2349145d836c9ccf79ccfed2925c904d",
 "laundry.jpg": "5f749cacf01585a2e5cb950a1b664facfce0d19e5211bdb368feda2da367d23f",
 "manifest.json": "707f1049815b88cedc71b34e256eb2e3de8d7ae7dc3879c0c937b52aba49f6d5",
 "offline.js": "f83104b364aceea736e71bf7d15853e27f0ae5ebb0f3110e06bf6f4e88cf097c",
 "robot/alii.glb": "58c2645841fc3899f988d36b1bbc7b8fcd8502b93dbcbe924f76d91303837369",
 "robot/clean.js": "fa1876b1e2a2d123ad795cefeb778b2d78a8ab36cc226939e45533eb1308189c",
 "robot/fun.js": "51d5c591d1c2fab1bceca5623556ce25c98a2600aa9ba35f4b46ee00492eddda",
 "robot/game.js": "e46ebc64ec2464c6057c28f7fd10139019216f244a8f4e0fe00cf87f12732779",
 "robot/": "020f44cd5ccc7ccb5090d5a91fc21530e745f8cb9f7aff7d62acbff829570d76",
 "robot/khaan.glb": "129a0d6eae5793edfbdca7b6d4f8d515c20d46c9fdcdb17dc72345c3ad70afeb",
 "robot/pisa.glb": "83883d68bd9a3af6d3bee99bd6fe88dea66a2ea1c332087bd8354ef161d08aca",
 "robot/room.glb": "29a4a843b1381c58b339df56a35330712b55c365f2b414de046a89160c1dc87f",
 "robot/sound.js": "203e0a1fd170a401715f5b92d97b3ba7c6fbc6307dfb6c1461cf99f064d29f9c",
 "robot/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "robot.jpg": "274fcf15e480df539412049c1dd0470585ac88293de6e0bf0a56d26a0d5fcf11",
 "school/clicks.js": "92d103f18df81df6c87817a572d8ed1cde87da346aaf7502d8ef089b947a0d12",
 "school/game.js": "53759f06b17e7176c2a3351db622118eed5ef26cae2dc1dcb1eaba831fce84d7",
 "school/": "9227f077ca1838401c110dd1e00717941c557ee97d29745e0d3f546aa40e0b7d",
 "school/lessons.js": "68db3863bfeef01782fda5ab4b3229caad225a6dcdd1420f9e9a61bc4b3cbfd6",
 "school/moves.js": "c03d933b11fff738e2b1bd67e51b7a01d3816727f319eae3de5a549e54d36f92",
 "school/school.glb": "4cb6539b71e2ec0d79a6ed4b47d7b4d5cadd63abeccc48aa7a46640d63fbd745",
 "school/sound.js": "1f9bf869f10d4e7174fc1e42f8a4920eee3b7bd88aa8b79a7904769db3f80476",
 "school/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "school.jpg": "eb1c56fba311c195c042484d887010bc998ba6f78b671a3a11e9f9a2e60cb0f8",
 "vendor/loaders/GLTFLoader.js": "717f702725ebd3b22b5af22f89695b6389b4e0d9c8b5c30ac2a1031f1ed4a671",
 "vendor/three.core.js": "d1b39908842386771ba74ea324af1e0e9778f9c3667a95fb2e4bef07038519a7",
 "vendor/three.module.js": "39285d39d35cc2200d6f702a4ecdd72289ee905fdc47efee823b3b254221e25d",
 "vendor/utils/BufferGeometryUtils.js": "fd5a27dce7880979e264b79395d35f123a86835a9ef5b90dc5b4db697abc40c6",
 "vendor/utils/SkeletonUtils.js": "b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f"
} // path: sha256 of its contents
const CACHE = 'games-a54f2f89ab59'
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
