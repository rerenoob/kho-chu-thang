// Written by game-kit/publish.py; don't edit in the site repo. Keeps the games on the device so they play offline.
const FILES = {
 "dumplings/game.js": "cec5ffbfe26a3add4a6380f010c6bcc28f31ffa9a25eff698f65217a6eb76e88",
 "dumplings/herd.js": "4c46c55e01a4aaf29847f1ac61d71a91369d997cffa4bb435e0f7cb5ae181997",
 "dumplings/": "bfc89e62e069d575c9e5672e7bdd6e7822aa6742fe7f9dbcd221bdd5da5fec2b",
 "dumplings.jpg": "93ff202a71fc15ca2cbb739a4693db926bea4fb05b7343944dfc6419affbda22",
 "icon.png": "6e71694baecf8990fbea8181808ba5c66a26290997f662183cd30e7d7d82e8c0",
 "": "312fea2db44c16a3a55acba5c605dc4638823b2308102dd936a9f9bd0ae47c77",
 "kit/audio.js": "acd1654ea523e04ec614eafeb60a3d0e501923b94a69794fb1d9dfbc5599ad80",
 "kit/bark.js": "0bff8bc000f128ab2035e68fce57171169784aab13af3db8e9e949ff9a15f89c",
 "kit/base.js": "2253b745fed39bb2c37a36f2df70a937394e32829c964fb30595ccbb3485ac2a",
 "kit/dogs/alii-asleep.jpg": "55343594c6c2fae89e7ea5510b104ce2347e97e38d16140fb544c3b6b42222b8",
 "kit/dogs/alii.glb": "b3477a01be97a9ad326928e14eee14628daa75786770fd84e94bcb092e05107c",
 "kit/dogs/khaan-asleep.jpg": "c0af747568e20b9da5a086cf2ce4d7fe651724a1a1f6c7e908945c8cbe684580",
 "kit/dogs/khaan.glb": "7199f77bef897ba370210fae21cf3e4f26a6abeede26faa3b5c6009e24234a72",
 "kit/dogs/pisa-asleep.jpg": "fec39979ae5a766a727aece46998f25754424dfe914ff42f9939c71c9887bda0",
 "kit/dogs/pisa.glb": "56dd9a5f571816b3d64498d15b20c78750b36dcce7094b2b2a60beb61eef8288",
 "kit/dogs.js": "200e754224e8114cde1d4169e4dc10c4c22313df1dde989a638de0b432560faf",
 "kit/face.js": "e7a1276b9693c880a0959e32f96a4598f39a1a6be3d6dca9bc5616ed898f3202",
 "kit/kit.css": "8ed7a229463dd8a2f2dbd3f81c0100150a60bc66c0086a4f4ce2430179c4d42e",
 "kit/motion.js": "21ce96a33555c016c852f52ed693bb05df67a3b7e0e2dd9dc619ca6d8d44f0c9",
 "kit/moves.js": "663327966a3856928a178b75eb1a8cf68e091f9bcdd4a849643e39c8e01e2534",
 "kit/progress.js": "839d0222229bffc5a15b315d3888242cf2479c24f79f8462bb95ce3270f08b75",
 "kit/robot.js": "f30dbbfc2960c5fc655ef20a8d24f5e48b336c75d4d4843b968a4ab7445ba2bd",
 "kit/sheet.js": "f0abfcdd2a0733b84246841c0c728855c41cfc06fd9621cae35e2a40f5fbee27",
 "kit/speak.js": "145e55d796863ad9eace6ac1ba11e91f6935f2b4948e3a797750c61763e0c27e",
 "kit/stage.js": "277fd1a9f44fe58da7c91cf8e14397ddb3723a4a033d061ba248edb98f1c7a5e",
 "kit/three/loaders/GLTFLoader.js": "717f702725ebd3b22b5af22f89695b6389b4e0d9c8b5c30ac2a1031f1ed4a671",
 "kit/three/three.core.js": "d1b39908842386771ba74ea324af1e0e9778f9c3667a95fb2e4bef07038519a7",
 "kit/three/three.module.js": "39285d39d35cc2200d6f702a4ecdd72289ee905fdc47efee823b3b254221e25d",
 "kit/three/utils/BufferGeometryUtils.js": "fd5a27dce7880979e264b79395d35f123a86835a9ef5b90dc5b4db697abc40c6",
 "kit/three/utils/SkeletonUtils.js": "b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f",
 "kit/timer.glb": "8e2da0f1f6682e16cfdecceed17984183d03537368f60f25353323fdf97691fb",
 "kit/timer.js": "0a8176e8eb64dff9b2977c3193e4538f6dc8108534c18e511508d024f5c3ead1",
 "kit/tones.js": "8e2bf10d2ff2e66749300367a284a543ec849d9c9a0905e56187d943fb59fa4d",
 "kit/turns.js": "212b3aac09ea2c56af49faa3c10eafd1b159991b0d8cb7916664561368608a94",
 "kit/unlock.js": "0b7f9ee98ff578a87faa183ef919ebf51a5fcc58ab3e23cfb0ea819dfb8b6bef",
 "kit/voices.js": "13c32759635b523e5948784fc2204a78361f0359218b17f581518ae5c6d70b69",
 "kit/workshop.js": "ad6c26d74de9fda05c20f82258542ee4287301c11a8cb620b708d72160548958",
 "kitchen/cook.js": "4afb8b815dca69532c85a6847e5961f79a5467114db9d1d5a5eb6c4c643a6378",
 "kitchen/food.js": "91e011a74dfd7213c08157c9d1d20840d3f81b8fd62e15ebd2b62a0658acab19",
 "kitchen/game.js": "c8fd5a324deea1add358e0ba0ed8a3ec19d120e84aceae9ed89c981cef76af6a",
 "kitchen/": "4ccb040c8dc069108e338f12b5d3a35f7f21aad40e2fb80edaec80211682dc0c",
 "kitchen/kitchen.glb": "ada4eacfc081ca2f1e43bebcd6cf7afc04a27318e8c1e84f69164f06849dd591",
 "kitchen/sound.js": "88855c75668cbc88fedb57975f43f576585e71d4d671c3a3a243079da35dbc40",
 "kitchen.jpg": "d7b17df7871b67ef12e755839a1c09201bf939676c9f6556b6a1f32b4dd5464d",
 "laundry/cloth.js": "9316274e8e88e47151daa3a7b15ad79705c684edf0f09249370d283466468a66",
 "laundry/fluff.js": "f28f8f7fe79393cac4c66a4bcb5eb7f6b8211219dbf6e5938e9e7816cdf6b178",
 "laundry/game.js": "13ab6dcad46aabdd4892833109441444453820256306bff4afae87700c1af27a",
 "laundry/": "059f05f7a2cc1731010a1fe1ceb96ddc67095cea28011977866d693ff4c6abb1",
 "laundry/laundry.glb": "fedb8355d2125b10ea854481e1a6ea0fabb816f8422ab467426964f3bba5a82e",
 "laundry/sound.js": "602dd796990837f5171c996ea084f1699752c646173b64b67ad2d6030057118b",
 "laundry/suds.js": "5966e4043dab605c56452dec991394a5822b7143a32b87cf5a2c3057e6c15805",
 "laundry/wash.js": "047a94acddfa56e6124cff80d817e42e2349145d836c9ccf79ccfed2925c904d",
 "laundry.jpg": "5f749cacf01585a2e5cb950a1b664facfce0d19e5211bdb368feda2da367d23f",
 "manifest.json": "707f1049815b88cedc71b34e256eb2e3de8d7ae7dc3879c0c937b52aba49f6d5",
 "offline.js": "bed25ca44d43d1448195b40ba6cb64c5ab737be701f3d4c448b9eb5d371ecb6c",
 "robot/clean.js": "fa1876b1e2a2d123ad795cefeb778b2d78a8ab36cc226939e45533eb1308189c",
 "robot/fun.js": "bf1cc8a80f1de8ba69ce93ebce0a528dc4f0c04652ae2017da161e4ee7d74caf",
 "robot/game.js": "0f5d113dadfa7d68cf1f05a964f1ce2d935715a00955a8e7464e8ad60023e2fd",
 "robot/": "04bf94f0d1d0f062799d4ddfaeabb3ff84810e3ab133599304cb0407bc0b95e9",
 "robot/room.glb": "29a4a843b1381c58b339df56a35330712b55c365f2b414de046a89160c1dc87f",
 "robot/sound.js": "20c07688774f87c8f9d7f73a3519d4d9d620c921c7e3d0921609692265bce4b7",
 "robot-house/game.bin": "14c6bfc75ab26314c7179afbcbe11162dfd536dff4af7113b7c3ed58636f9e4f",
 "robot-house/": "a2c25968e121245ff1a0fb3b04997a8315c42a822abc762bfc9e8ff03d19fa0e",
 "robot-house.jpg": "1e4cad31ae95d2e8bfb5a216c3c626d4ea8458919139cfa0437c92c64b29912a",
 "robot-workshop/game.js": "7170ee3adf0adb89ecf5a7e1ae05fa17efd1a0e3199e48864619aa3700421d52",
 "robot-workshop/": "2f2f6f4330b69b0687c8794a9ebbff436dd6eef4fc8deec1fda1988a20e79703",
 "robot-workshop/room.js": "b66c7f59f8562ba93bf108b5d26a8c8c92a4c9ad18d29f39d574f9b403c780b5",
 "robot-workshop/sound.js": "14a782ceab13f7c995497812c17eddf17013e56e87bcfaa10a1fc37d9a62b9a6",
 "robot-workshop.jpg": "1a4beaa7a4aff43d556d93d38870f1cbe0bb2453e732f54e0008eb11fa3909a2",
 "robot.jpg": "274fcf15e480df539412049c1dd0470585ac88293de6e0bf0a56d26a0d5fcf11",
 "school/game.js": "4e236595b0419139dcdf1ef6a6e7d566484398d13c2c8dccdc52c78b64b1a4dc",
 "school/": "3345271e90aa635f155ab3b291e5a85cb31e57bc5778351b8ffee5a42b4763df",
 "school/lessons.js": "68db3863bfeef01782fda5ab4b3229caad225a6dcdd1420f9e9a61bc4b3cbfd6",
 "school/school.glb": "4cb6539b71e2ec0d79a6ed4b47d7b4d5cadd63abeccc48aa7a46640d63fbd745",
 "school/sound.js": "8b05379469162eef4f81d480cea4eb3d364409fbc1d4b637b085c1669ce6d080",
 "school.jpg": "ebe3edf966ffad28ab4c6ad66c9a0a0572d6014082ad5c3448909d5c8b27f5e2",
 "vet/game.js": "784a034631a3f67cea8ab58ca3282fa0ecf931f1a35d4b665381a026e17203c0",
 "vet/": "64746da8c95e722fabdc6ab629caea42e07c87ad2b62f6f5ad429f685022c983",
 "vet/sound.js": "c8d32b13acdc3368af9d602bea099443e82470be05d2f8f88cc75de743268bea",
 "vet/vet.glb": "c0afabe8c6030cd5ca3c973d649478353cf8054141467bb010922cb14e449a60",
 "vet/visit.js": "f6b4d286aecfff5edf5a766b4d60507a132120735c4c1f02ca0a1ff9f5683687",
 "vet.jpg": "8b503e974b29eccc6f3051e7fd359e60f4a900d523874da2f03c7419273332a8"
} // path: sha256 of its contents
const CACHE = 'games-9a7b02f6f97e'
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
