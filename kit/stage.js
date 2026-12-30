// The stage of a game: picture, light, camera, finger, and the small things every game shows. Everything a game needs from three.js comes through here.
import * as THREE from 'three'
import { GLTFLoader } from './three/loaders/GLTFLoader.js'
export { THREE }
export const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)]
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
export const lam = (color, more = {}) => new THREE.MeshLambertMaterial({ color, ...more }), paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })       // paint: Blender models carry their colors on their points

/** sky, ground: colors. bright, sunny: light. reach: how far shadows go around the camera. sunFrom: where the sun stands. tops: free space above, for phones held up and for the rest */
export function makeStage({ sky = 0xbfe6fa, ground = 0xf0dccb, bright = 2.5, sunny = 1.8, reach = 8, sunFrom = [-5, 13, 7], tops = [164, 124] } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const canvas = renderer.domElement; document.body.prepend(canvas)
  const scene = new THREE.Scene(); scene.background = new THREE.Color(sky)
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 260), hemi = new THREE.HemisphereLight(0xffffff, ground, bright), sun = new THREE.DirectionalLight(0xfff3e0, sunny); sun.castShadow = true; sun.position.set(...sunFrom)
  sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 44 }); scene.add(hemi, sun, sun.target)

  // ----- Finger -----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), level = new THREE.Plane(V(0, 1, 0), 0), upright = new THREE.Plane(V(0, 0, 1), 0), spot = V(0, 0, 0)
  const onScreen = p => { const q = p.clone().project(camera); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight } }
  /** Is the finger within r (world units) of a point? Never less than a fingertip on screen */
  const near = (e, p, r) => { const a = onScreen(p), b = onScreen(p.clone().add(V(r, 0, 0))); return Math.hypot(e.clientX - a.x, e.clientY - a.y) < Math.max(32, Math.abs(b.x - a.x)) }
  /** The angle of the finger around a point, 0 at the top, clockwise */
  const angleAt = (e, p) => { const c = onScreen(p); return Math.atan2(e.clientX - c.x, c.y - e.clientY) }
  /** Where the finger points on a level surface at height y */
  const planeAt = (e, y) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); level.constant = -y; return ray.ray.intersectPlane(level, spot) ? spot.clone() : null }
  /** Where the finger points on an upright surface at depth z */
  const wallAt = (e, z) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); upright.constant = -z; return ray.ray.intersectPlane(upright, spot) ? spot.clone() : null }
  /** One finger at a time. down(e), move(e), up(e); smooth(): true when every small movement counts, as for drawing */
  function touch({ down, move, up, smooth }) {
    let id = null, last = null
    canvas.addEventListener('pointerdown', e => { if (id !== null && e.pointerType !== 'mouse') return; id = e.pointerId; last = e; try { canvas.setPointerCapture(e.pointerId) } catch {} down(e) })
    canvas.addEventListener('pointermove', e => { if (e.pointerId !== id) return; last = e; for (const p of smooth?.() && e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) move(p) })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; up(e) })
    // The page goes away with a finger on it, and the end of that touch may never come
    const lost = () => { if (id === null) return; const e = new PointerEvent('pointercancel', { pointerId: id, pointerType: last.pointerType, clientX: last.clientX, clientY: last.clientY }); id = null; up(e) }; document.addEventListener('visibilitychange', () => document.hidden && lost()); addEventListener('pagehide', lost)
    for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault())
  }

  // ----- Camera: slides between views; each view fills the space the words and buttons leave free -----
  const inset = side => parseFloat(getComputedStyle($('safe'))[`padding${side}`]) || 0; let views = {}, cam = null
  /** A view that shows all these points inside free = [left, right, top, bottom] on screen, looking down by tilt */
  function fit(points, free, tilt) {
    const back = V(0, Math.sin(tilt), Math.cos(tilt)), mid = points.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(points.length); camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); let view
    for (let d = 5; d < 200; d += .25) {
      camera.position.copy(mid).addScaledVector(back, d); camera.rotation.set(-tilt, 0, 0); camera.updateMatrixWorld(); const p = points.map(onScreen), xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
      view = { p: camera.position.clone(), x: (x0 + x1 - free[0] - free[1]) / 2, y: (y0 + y1 - free[2] - free[3]) / 2, tilt, free }; if (!points.some(q => q.clone().sub(camera.position).dot(back) > -1.5) && x1 - x0 <= free[1] - free[0] && y1 - y0 <= free[3] - free[2]) break
    }
    return view
  }
  /** plan({ W, H, short, slim, wide, l, r, t, b, free }) returns the views by name; it runs again whenever the screen changes. short: a phone on its side. slim: a phone held up */
  function plan(make) {
    const size = () => { const W = innerWidth, H = innerHeight, short = H <= 500, slim = W <= 700 && !short; renderer.setSize(W, H, false); const l = inset('Left') + 8, r = W - inset('Right') - 8, t = short ? 8 : tops[slim ? 0 : 1] + inset('Top'), b = H - inset('Bottom') - (short ? 8 : 100); views = make({ W, H, short, slim, wide: W > H, l, r, t, b, free: short ? [l + W * .27, r - 112, t, b] : [l, r, t, b] }); cam = null }
    addEventListener('resize', size); size()
  }
  /** Move toward a view. slide: follow something along x. shake: how much it trembles */
  function look(name, dt, { slide = 0, shake = 0, clock = 0, speed = 3.3 } = {}) {
    const want = views[name]; if (!want) return; const to = want.p.clone(); to.x += slide; if (!cam || !dt) cam = { ...want, p: to.clone() }
    cam.p.lerp(to, 1 - Math.exp(-dt * (slide ? 5 : speed))); const f = 1 - Math.exp(-dt * speed); for (const k of ['x', 'y', 'tilt']) cam[k] += (want[k] - cam[k]) * f; if (calm) shake = 0
    camera.position.copy(cam.p); camera.position.x += Math.sin(clock * 61) * shake; camera.position.y += Math.sin(clock * 53) * shake; camera.rotation.set(-cam.tilt, 0, 0); camera.setViewOffset(innerWidth, innerHeight, cam.x, cam.y, innerWidth, innerHeight); camera.updateMatrixWorld(); sun.position.set(cam.p.x + sunFrom[0], sunFrom[1], sunFrom[2]); sun.target.position.x = cam.p.x
  }

  // ----- A ring that breathes around the thing to touch next -----
  const halo = new THREE.Mesh(new THREE.RingGeometry(.88, 1.06, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthTest: false })); halo.renderOrder = 20; halo.visible = false; scene.add(halo)
  /** todo: [place, size], or nothing */
  function hint(todo, clock) { halo.visible = !!todo; if (!todo) return; halo.position.copy(todo[0]); halo.rotation.x = -(cam?.tilt || .4); halo.scale.setScalar(todo[1] * (1 + (calm ? 0 : .05 * Math.sin(clock * 4)))); halo.material.opacity = .6 + (calm ? 0 : .35 * Math.sin(clock * 4)) }

  // ----- Paper confetti -----
  const N = 70, paper = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .24), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), o = new THREE.Object3D(); paper.frustumCulled = false; paper.visible = false; scene.add(paper)
  const bits = Array.from({ length: N }, (_, i) => (paper.setColorAt(i, new THREE.Color([0xf2b441, 0xff7a59, 0x2fb39f, 0xffffff, 0x8a78e0][i % 5])), {})); let floor = 0
  function party(x, ground = 0) { floor = ground; paper.visible = !calm; for (const b of bits) Object.assign(b, { x: x + rnd(-6, 6), y: rnd(6, 11), z: rnd(-2, 4), s: rnd(.9, 1.7), r: rnd(0, 6) }) }
  function fall(dt) { if (!paper.visible) return; bits.forEach((b, i) => { b.y = Math.max(floor + .05, b.y - b.s * dt * 2); b.r += dt * 2.4; o.position.set(b.x + Math.sin(b.r) * .3, b.y, b.z); o.rotation.set(b.y > floor + .06 ? b.r : Math.PI / 2, b.r * .7, 0); o.updateMatrix(); paper.setMatrixAt(i, o.matrix) }); paper.instanceMatrix.needsUpdate = true }

  /** A square photo of what is on screen now, with a flash. Call it right after render */
  function photo(name, part = .82) {
    const c = document.createElement('canvas'), W = canvas.width, H = canvas.height, k = Math.min(W, H) * part, dpr = renderer.getPixelRatio(), free = views[name].free, x = clamp((free[0] + free[1]) / 2 * dpr - k / 2, 0, W - k), y = clamp((free[2] + free[3]) / 2 * dpr - k / 2, 0, H - k)
    c.width = c.height = 300; c.getContext('2d').drawImage(canvas, x, y, k, k, 0, 0, 300, 300); $('flash')?.animate([{ opacity: .45 }, { opacity: 0 }], 260); return c
  }
  /** Load models by path, all together */
  const load = (...paths) => Promise.all(paths.map(p => new Promise((ok, no) => new GLTFLoader().load(p, ok, undefined, no))))
  /** Put every model of a file on the stage; returns them by name */
  function unpack(gltf) { const T = {}; gltf.scene.traverse(m => { if (m.isMesh) { m.material = paint; m.castShadow = m.receiveShadow = true } }); for (const m of [...gltf.scene.children]) { T[m.name] = m; scene.add(m) } return T }
  /** Begin: tick(dt) moves things, draw(dt) shows them */
  function run(tick, draw) { let last = 0; document.body.classList.remove('loading'); renderer.setAnimationLoop(t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick(dt); fall(dt); draw(dt || .001) }) }
  const failed = e => { console.error(e); $('line').textContent = 'Could not load. Please reload the page.' }
  return { renderer, canvas, scene, camera, hemi, sun, onScreen, near, angleAt, planeAt, wallAt, touch, fit, plan, look, cut() { cam = null }, get views() { return views }, hint, party, tidy() { paper.visible = false }, photo, load, unpack, run, failed, render() { renderer.render(scene, camera) } }
}
/** Words and buttons, rebuilt only when they change, so a button never moves under a finger */
export function show(id, html) { const o = $(id); if (o && o.dataset.html !== html) { o.innerHTML = html; o.dataset.html = html } }
export function say(t) { if ($('say').textContent !== t) $('say').textContent = t }
/** The photos of the day, for telling the story back: [{ canvas, when, text }] */
export function story(list) { $('story').replaceChildren(...list.map(p => { const f = document.createElement('figure'), c = document.createElement('figcaption'), b = document.createElement('b'); b.textContent = p.when; c.append(b, p.text); f.append(p.canvas, c); return f })); $('story').hidden = !list.length }
