// A dog's face. The eyes are painted, so blinking and sleeping are a second coat of paint; the mouth opens with every bark.
import * as THREE from 'three'
const VOICE = { alii: 1.25, khaan: 1, pisa: .72 }, faces = [], paint = new THREE.TextureLoader()
/** A bark was played: the dog on stage whose voice comes closest opens its mouth. voice: as given to the bark */
export function barked(voice = 1) { let best = null, far = .3; for (const f of faces) { const d = Math.abs(Math.log(voice / f.voice)); if (d < far) { far = d; best = f } } best?.say() }
/** root: a dog's model. Each frame: before(), then the moves, then after(dt, move) */
export function makeFace(root) {
  const name = Object.keys(VOICE).find(n => root.getObjectByName(n + '_rig') || root.name === n + '_rig'), jaw = root.getObjectByName('Jaw'), coats = new Set(); root.traverse(o => { if (o.material?.map) coats.add(o.material) })
  const open = [...coats][0]?.map, rest = new THREE.Quaternion(), wide = new THREE.Quaternion(), hinge = new THREE.Vector3(1, 0, 0); root.updateMatrixWorld(true); hinge.applyQuaternion(root.getWorldQuaternion(rest)).applyQuaternion(jaw.getWorldQuaternion(rest).invert())
  let shut = null, asleep = false, blink = 2 + Math.random() * 3, dozing = 0, speak = 1, held = false, warm = null
  paint.load(`../kit/dogs/${name}-asleep.jpg`, t => { t.flipY = false; t.colorSpace = open.colorSpace; t.wrapS = open.wrapS; t.wrapT = open.wrapT; t.anisotropy = open.anisotropy; shut = t; warm?.initTexture(t) })
  const face = { name, voice: VOICE[name], say() { speak = 0 }, get asleep() { return asleep },
    /** Send the second coat to the graphics card early, so the first blink doesn't stutter */
    warm(renderer) { warm = renderer; if (shut) renderer.initTexture(shut) },
    before() { if (held) jaw.quaternion.copy(rest); held = false },
    after(dt, move) {
      if (speak < .32) { speak += dt; if (move !== 'Bark') { rest.copy(jaw.quaternion); held = true; jaw.quaternion.multiply(wide.setFromAxisAngle(hinge, .34 * Math.sin(Math.min(1, speak / .32) * Math.PI))) } }
      if ((blink -= dt) < -.13) blink = 2.5 + Math.random() * 4; dozing = move === 'Sleep' ? dozing + dt : 0; const now = !!shut && (dozing > .5 || blink < 0); if (now !== asleep) { asleep = now; for (const c of coats) c.map = now ? shut : open } } }
  faces.push(face); return face
}
