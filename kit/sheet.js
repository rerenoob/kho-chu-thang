// Pictures drawn with text: signs, cards, labels, speech bubbles.
import { THREE } from './stage.js'
/** sheet = sheets(scene). sheet(w, h, W, H, float): a picture of w by h pixels, W by H in the world, on a flat card or always facing the player. Then .draw(key, (x, w, h) => ...); it draws only when the key changes */
export const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif'
export const sheets = scene => (w, h, W, H, float) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = float ? new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false })) : new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, transparent: true })); if (float) { mesh.scale.set(W, H, 1); mesh.renderOrder = 15 }
  let was = ''; scene.add(mesh); return { mesh, draw(key, fn) { if (key === was) return; was = key; const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; fn(x, w, h); map.needsUpdate = true } }
}
export const fitText = (x, t, size, wide, weight = 800) => { do x.font = `${weight} ${size}px ${FONT}`; while (x.measureText(t).width > wide && (size -= 3) > 12) }
export const round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill() }
