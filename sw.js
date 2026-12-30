// Written by game-kit/publish.py; don't edit in the site repo. Keeps the games on the device so they play offline.
const FILES = {
 "dumplings/game.js": "cec5ffbfe26a3add4a6380f010c6bcc28f31ffa9a25eff698f65217a6eb76e88",
 "dumplings/herd.js": "4c46c55e01a4aaf29847f1ac61d71a91369d997cffa4bb435e0f7cb5ae181997",
 "dumplings/": "bfc89e62e069d575c9e5672e7bdd6e7822aa6742fe7f9dbcd221bdd5da5fec2b",
 "dumplings.jpg": "30d501b024c2750639a055b36154384dab6922d2352a43240128db2cea448291",
 "icon.png": "6e71694baecf8990fbea8181808ba5c66a26290997f662183cd30e7d7d82e8c0",
 "": "312fea2db44c16a3a55acba5c605dc4638823b2308102dd936a9f9bd0ae47c77",
 "kit/audio.js": "62bdfa4709fcbd95823d4cd8932fb4098826073aef027cc5f9b7af747d51fdcf",
 "kit/bark.js": "0bff8bc000f128ab2035e68fce57171169784aab13af3db8e9e949ff9a15f89c",
 "kit/base.js": "2253b745fed39bb2c37a36f2df70a937394e32829c964fb30595ccbb3485ac2a",
 "kit/dogs/alii.glb": "58c2645841fc3899f988d36b1bbc7b8fcd8502b93dbcbe924f76d91303837369",
 "kit/dogs/khaan.glb": "129a0d6eae5793edfbdca7b6d4f8d515c20d46c9fdcdb17dc72345c3ad70afeb",
 "kit/dogs/pisa.glb": "83883d68bd9a3af6d3bee99bd6fe88dea66a2ea1c332087bd8354ef161d08aca",
 "kit/dogs.js": "d8eb63717120ab95559ce770289cfe29f2d7d9c4a2be6ab97f87935a00645ee5",
 "kit/kit.css": "8ed7a229463dd8a2f2dbd3f81c0100150a60bc66c0086a4f4ce2430179c4d42e",
 "kit/motion.js": "21ce96a33555c016c852f52ed693bb05df67a3b7e0e2dd9dc619ca6d8d44f0c9",
 "kit/moves.js": "6c8064eb8a8bb01e1e8dc80aed4055422e433e51f0dcb3a1f0cbcc9d3e808ac2",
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
 "kitchen/game.js": "ccc16540dc800ca96dbd98f529d251bbcc56ea4cf1cc28a9ef8355f5894b2452",
 "kitchen/": "4ccb040c8dc069108e338f12b5d3a35f7f21aad40e2fb80edaec80211682dc0c",
 "kitchen/kitchen.glb": "ada4eacfc081ca2f1e43bebcd6cf7afc04a27318e8c1e84f69164f06849dd591",
 "kitchen/sound.js": "88855c75668cbc88fedb57975f43f576585e71d4d671c3a3a243079da35dbc40",
 "kitchen.jpg": "239951bb4fb0a0d7c93a85ee01bc156c661171f46b00ff0503ca0c4be4ca4dcd",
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
 "robot/fun.js": "51d5c591d1c2fab1bceca5623556ce25c98a2600aa9ba35f4b46ee00492eddda",
 "robot/game.js": "f5d013193b53987a099d7fd1586acaaf424d348acd3b54ad59c5a0404ffdb10d",
 "robot/": "04bf94f0d1d0f062799d4ddfaeabb3ff84810e3ab133599304cb0407bc0b95e9",
 "robot/room.glb": "29a4a843b1381c58b339df56a35330712b55c365f2b414de046a89160c1dc87f",
 "robot/sound.js": "20c07688774f87c8f9d7f73a3519d4d9d620c921c7e3d0921609692265bce4b7",
 "robot-house/game.bin": "d9d00828e0cea9aa8bf6086e5b508151d17abe68becba46c18a4c6cf16e7372f",
 "robot-house/": "a2c25968e121245ff1a0fb3b04997a8315c42a822abc762bfc9e8ff03d19fa0e",
 "robot-house.jpg": "b0b941cdf047204a0a75e4ac01fd87d1f660776995021c98f2f495f9d5ac8895",
 "robot-workshop/game.js": "7170ee3adf0adb89ecf5a7e1ae05fa17efd1a0e3199e48864619aa3700421d52",
 "robot-workshop/": "2f2f6f4330b69b0687c8794a9ebbff436dd6eef4fc8deec1fda1988a20e79703",
 "robot-workshop/room.js": "b753b1942e1d7f92eeccc4f1763ecbb812ad84d829080a2c60328ece9964bbf5",
 "robot-workshop/sound.js": "14a782ceab13f7c995497812c17eddf17013e56e87bcfaa10a1fc37d9a62b9a6",
 "robot-workshop.jpg": "5c3ed694a68312d989f2f481dd8b4d9a40e4ab340215ae8b146b3ceaf00817d4",
 "robot.jpg": "274fcf15e480df539412049c1dd0470585ac88293de6e0bf0a56d26a0d5fcf11",
 "school/game.js": "955e9b8b11134efbecb2545d9a37e55a8c34f6d53cb7fa2d7aa605b49993fc9c",
 "school/": "3345271e90aa635f155ab3b291e5a85cb31e57bc5778351b8ffee5a42b4763df",
 "school/lessons.js": "68db3863bfeef01782fda5ab4b3229caad225a6dcdd1420f9e9a61bc4b3cbfd6",
 "school/school.glb": "4cb6539b71e2ec0d79a6ed4b47d7b4d5cadd63abeccc48aa7a46640d63fbd745",
 "school/sound.js": "8b05379469162eef4f81d480cea4eb3d364409fbc1d4b637b085c1669ce6d080",
 "school.jpg": "eb1c56fba311c195c042484d887010bc998ba6f78b671a3a11e9f9a2e60cb0f8",
 "vet/game.js": "b94905dfa6bbdf31add5d2b31880095831e4c61a40d65858c1b058fdd5f18abe",
 "vet/": "64746da8c95e722fabdc6ab629caea42e07c87ad2b62f6f5ad429f685022c983",
 "vet/sound.js": "c8d32b13acdc3368af9d602bea099443e82470be05d2f8f88cc75de743268bea",
 "vet/vet.glb": "c0afabe8c6030cd5ca3c973d649478353cf8054141467bb010922cb14e449a60",
 "vet/visit.js": "f6b4d286aecfff5edf5a766b4d60507a132120735c4c1f02ca0a1ff9f5683687",
 "vet.jpg": "953966775ea8e87c663283d484e329173b74dafd5993b9296c913fa03e6e3f7f"
} // path: sha256 of its contents
const CACHE = 'games-3ee71cfa68e3'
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
