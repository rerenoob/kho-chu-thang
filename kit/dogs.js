// The three corgis. Moves, muzzle and table come from moves.js, blinking and barking from face.js; the models, each with its own moves, are in dogs/ (made by ../dogs/).
import { calm, V } from './stage.js'
import { makeMoves, makeMuzzle } from './moves.js'
export { clearTable } from './moves.js'
export const DOGS = ['Alii', 'Khaan', 'Pisa'], VOICE = { Alii: 1.25, Khaan: 1, Pisa: .72 }, SPEED = { Alii: 5.4, Khaan: 6.4, Pisa: 4.3 }       // Alii is small and quick, Pisa is the grandpa
/** What to load, in the order makeDogs wants it */
export const DOG_FILES = DOGS.map(n => `../kit/dogs/${n.toLowerCase()}.glb`)
/** sizes: { Alii, Khaan, Pisa }. places: where each starts. Returns them in the order of DOGS */
export function makeDogs(stage, files, sizes, places) {
  return DOGS.map((name, i) => { const root = files[i].scene, size = sizes[name], moves = makeMoves(root, files[i].animations, calm); moves.face.warm(stage.renderer); root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); stage.scene.add(root); root.scale.setScalar(size); root.position.copy(places[i] || V(0, 0, 0)); return { name, root, size, voice: VOICE[name], lean: 0, lift: 0, eat: false, head: root.getObjectByName('Head'), mouth: root.getObjectByName('Mouth'), moves, muzzle: makeMuzzle(root) } })
}
