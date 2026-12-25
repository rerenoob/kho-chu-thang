// What is behind the glass besides the clothes: water, suds, the filling jet, and bubbles that drift out into the room.
import * as THREE from 'three'
import { R } from './wash.js'

const disc = (z, back) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1.23, 72), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { level: { value: -2 }, t: { value: 0 }, rough: { value: 0 }, tilt: { value: 0 }, dirt: { value: 0 }, back: { value: back } },
    vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float level, t, rough, tilt, dirt, back; varying vec2 p;
      void main() {
        float wave = level + p.x * tilt + sin(p.x * 5. + t * 3.1 + back * 2.) * (.012 + .035 * rough) + sin(p.x * 9. - t * 4.3) * (.006 + .02 * rough);
        float under = wave - p.y; if (under < 0.) discard;
        vec3 c = mix(mix(vec3(.45, .78, .95), vec3(.16, .5, .8), smoothstep(0., 1.8, under)), mix(vec3(.62, .55, .42), vec3(.42, .36, .27), smoothstep(0., 1.8, under)), dirt * .75);
        float line = smoothstep(.05, .0, under);
        gl_FragColor = vec4(mix(c, vec3(1.), line * .7), mix(mix(.46, .9, back), .9, line * .6));
        #include <colorspace_fragment>
      }` }))
  m.position.z = z; m.renderOrder = back ? 1 : 5; return m
}
export function makeSuds(drumSpace, room) {
  const front = disc(.02, 0), rear = disc(-1.35, 1); drumSpace.add(front, rear)
  const N = 230, foam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9fb8cc, emissiveIntensity: .35 }), N), o = new THREE.Object3D(); foam.frustumCulled = false; drumSpace.add(foam)
  const blobs = Array.from({ length: N }, (_, i) => ({ u: (i * .618) % 1 * 2 - 1, h: ((i * .377) % 1) ** 1.35, z: -.55 + ((i * .271) % 1) * .72, r: .07 + ((i * .733) % 1) * .09, p: i * 1.7, k: 0, cling: i % 6 === 0, a: i * 2.4, d: Math.sqrt((i * .531) % 1) * 1.05 }))
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(.05, .085, 1, 14), new THREE.MeshBasicMaterial({ color: 0x9fdcf7, transparent: true, opacity: .8 })); jet.position.z = -.5; drumSpace.add(jet)
  let jetK = 0, tilt = 0
  const film = new THREE.MeshPhongMaterial({ color: 0xcfeeff, transparent: true, opacity: .38, shininess: 160, specular: 0xffffff, depthWrite: false }), dot = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), ballGeo = new THREE.SphereGeometry(1, 20, 14), dotGeo = new THREE.SphereGeometry(.16, 8, 6), free = []
  return {
    free,
    blow(n, at) { for (let i = 0; i < n && free.length < 36; i++) { const g = new THREE.Group(), s = new THREE.Mesh(ballGeo, film), d = new THREE.Mesh(dotGeo, dot); d.position.set(-.4, .45, .75); s.renderOrder = 8; d.renderOrder = 9; g.add(s, d)
      g.userData = { t: -i * .09, r: .1 + Math.random() * .17, x: at.x + (Math.random() - .5) * 1.2, y: at.y, z: at.z + Math.random() * .8, p: Math.random() * 6, life: 5 + Math.random() * 4, up: .5 + Math.random() * .4 }; g.scale.setScalar(.001); room.add(g); free.push(g) } },
    pop(b) { room.remove(b); free.splice(free.indexOf(b), 1) },
    draw(dt, clock, { water, suds, turn, flow, dirt }) {
      const level = -1.23 + water * R * .98, rough = Math.min(1, Math.abs(turn) / 3) * (water > .02 ? 1 : 0); tilt += (THREE.MathUtils.clamp(turn * .045, -.16, .16) - tilt) * Math.min(1, dt * 2)
      for (const d of [front, rear]) { const u = d.material.uniforms; u.level.value = water > .01 ? level : -2; u.t.value = clock; u.rough.value = rough; u.tilt.value = tilt; u.dirt.value = dirt }
      blobs.forEach((b, i) => {
        let x, y, on
        if (b.cling) { x = Math.cos(b.a) * b.d; y = Math.sin(b.a) * b.d - ((clock * .05 + b.p) % 1) * .3; on = suds > .35 + (i % 5) * .14 }
        else { const h = b.h * suds * .95; y = level + h + Math.sin(clock * 2.2 + b.p) * .02 * (1 + rough); on = suds > .03 && b.h < .35 + suds; const half = Math.sqrt(Math.max(0, 1.14 ** 2 - y * y)); x = b.u * half + Math.sin(clock * 1.3 + b.p) * .04 * rough; y += x * tilt; if (water < .05) on = on && suds > .1 }
        if (Math.hypot(x, y) > 1.17) on = false
        b.k += ((on ? 1 : 0) - b.k) * Math.min(1, dt * 4)
        o.position.set(x, y, b.cling ? .12 : b.z); o.scale.setScalar(Math.max(.0001, b.r * b.k * (b.cling ? .55 : 1) * (.8 + .35 * Math.min(1, suds)))); o.updateMatrix(); foam.setMatrixAt(i, o.matrix)
      }); foam.instanceMatrix.needsUpdate = true
      jetK += ((flow > 0 ? 1 : 0) - jetK) * Math.min(1, dt * 6); jet.visible = jetK > .03; const len = Math.max(.05, 1.16 - Math.max(level, -1.15)); jet.scale.set(jetK * (1 + .15 * Math.sin(clock * 31)), len, jetK); jet.position.set(.35 + Math.sin(clock * 9) * .012, 1.16 - len / 2, -.5)
      for (const b of [...free]) { const u = b.userData; u.t += dt; if (u.t > u.life) { this.pop(b); continue } const t = Math.max(0, u.t); b.position.set(u.x + Math.sin(t * .9 + u.p) * .45, u.y + t * u.up, u.z + Math.min(1, t) * .6); b.scale.setScalar(Math.max(.001, u.r * Math.min(1, t * 2.5) * (1 + .05 * Math.sin(t * 5 + u.p)))) }
    },
  }
}
