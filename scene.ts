import { decorate } from './interiors'
import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { model, box, beat, sound } from './assets'
import type { State, FX } from './world'
const pink = '#ff137b',
  blue = '#18fff5'
function car(scene: T.Scene) {
  const g = new T.Group()
  scene.add(g)
  box(g, 0, 0.65, 0, 2.6, 0.68, 4.7, '#d3caee')
  box(g, 0, 1.16, 0.2, 2.2, 0.52, 2.55, '#211333')
  box(g, 0, 1.45, 0.3, 2.16, 0.1, 1.28, '#cdbee5')
  for (const i of [-1, 1]) {
    box(g, i * 0.72, 0.75, 2.36, 1, 0.2, 0.08, '#ff1255', true)
    box(g, i * 0.72, 0.75, -2.36, 0.85, 0.23, 0.08, blue, true)
    for (const j of [-1, 1])
      box(g, i * 1.24, 0.42, j * 1.45, 0.3, 0.8, 0.85, '#090516')
  }
  return g
}
export function sceneView(canvas: HTMLCanvasElement, s: State, intro = false) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-12, 12, 9, -9, 0.1, 100),
    renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.shadowMap.enabled = true
  scene.background = new T.Color('#09061b')
  const composer = new EffectComposer(renderer),
    bloom = new UnrealBloomPass(new T.Vector2(640, 360), 0.75, 0.46, 0.7)
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const resize = () => {
    const w = innerWidth,
      h = innerHeight,
      scale = Math.min(1, 1450 / w),
      v = (intro ? 6 : s.mask === 3 ? 13 : 9) * Math.max(1, (0.8 * h) / w)
    renderer.setSize(w * scale, h * scale, false)
    composer.setSize(w * scale, h * scale)
    camera.left = -(camera.right = (v * w) / h)
    camera.top = -(camera.bottom = -v)
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  scene.add(new T.HemisphereLight(0xffedff, 0x9861ff, 1.65))
  const sun = new T.DirectionalLight(0xffd9e9, 1.68)
  sun.position.set(7, 20, 5)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
  })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.001
  scene.add(sun)
  const light = new T.PointLight(pink, 48, 14),
    fill = new T.PointLight(blue, 65, 16)
  scene.add(light, fill)
  fill.position.set(-6, 4, -3)
  const color = [pink, '#b050ff', '#ffd531', '#249cff', '#fe523c'][s.level],
    ride = car(scene)
  ride.position.set(0, 0, 11.45)
  ride.rotation.y = Math.PI / 2
  const partitions: T.Group[] = []
  let floorMap: T.Texture | undefined
  if (intro) {
    box(scene, 0, -0.15, 0, 15, 0.3, 12, '#40275d')
    box(scene, 0, 1.75, -6, 15, 3.5, 0.3, '#201b44')
    box(scene, -7.4, 1.75, 0, 0.3, 3.5, 12, '#36244f')
    for (let x = -6; x < 7; x += 2) {
      box(scene, x, 2, -5.8, 1.88, 2.3, 0.1, '#722276')
      box(scene, x, 1, -5.69, 1.8, 0.09, 0.1, pink, true)
    }
    box(scene, -3, 0.48, -2, 5, 0.96, 2, '#973169')
    box(scene, -3, 1, -3, 5, 1, 0.45, '#53144c')
    box(scene, 2, 0.54, -1, 2, 1, 1.5, '#632556')
    box(scene, 2, 1.18, -1, 1, 0.28, 0.65, '#111224')
    box(scene, 2, 1.35, -1, 0.7, 0.09, 0.2, blue, true)
    box(scene, 0, 0.02, 1, 7, 0.04, 4, '#77254d')
    scene.add(model('player'))
    light.position.set(2, 2, -1)
  } else {
    floorMap = decorate(scene, s)
    for (const w of s.walls) {
      const g = new T.Group()
      g.position.set(w.x, 0, w.z)
      scene.add(g)
      partitions.push(g)
      const h = w.prop ? 0.91 : w.door ? 1.52 : 2.1
      box(
        g,
        0,
        h / 2,
        0,
        w.w,
        h,
        w.d,
        w.prop
          ? ['#964268', '#52338b', '#107459', '#436184', '#875061'][s.level]
          : w.door
            ? '#8f471d'
            : '#191434',
      )
      box(
        g,
        0,
        h,
        0,
        w.w,
        0.09,
        w.d,
        w.door ? '#ffbd45' : w.prop ? '#bd8baf' : color,
        true,
      )
      if (w.prop) {
        box(g, 0, h + 0.07, 0, w.w - 0.15, 0.12, w.d - 0.15, '#32214c')
        if (s.level === 2)
          for (let i = 0; i < 5; i++)
            box(
              g,
              Math.random() - 0.5,
              h + 0.2,
              Math.random() - 0.5,
              0.18,
              0.05,
              0.24,
              '#fff7c2',
              true,
            )
      }
    }
    for (let i = -16; i <= 16; i += 4) {
      box(scene, i, 0.015, -13.4, 2.8, 0.04, 0.13, blue, true)
      box(scene, i, 0.015, 13.4, 2.8, 0.04, 0.13, color, true)
    }
    if (s.level === 1)
      for (let x = -3; x <= 3; x++)
        for (let z = 3; z < 7; z++)
          box(
            scene,
            x,
            0.01,
            z,
            0.94,
            0.03,
            0.94,
            [pink, '#6255ff', '#0b9cee'][(x + z) % 3],
          )
  }
  const atlas = new T.TextureLoader()
    .setCrossOrigin('anonymous')
    .load('./masks.png')
  atlas.colorSpace = T.SRGBColorSpace
  atlas.repeat.set(1 / 3, 0.5)
  atlas.offset.set((s.mask % 3) / 3, s.mask < 3 ? 0.5 : 0)
  atlas.magFilter = T.NearestFilter
  const bodies = s.actors.map((p) => {
    const root = new T.Group(),
      body = model(p.enemy ? 'enemy' : 'player')
    root.add(body)
    scene.add(root)
    const tint = p.enemy ? (p.armor ? '#ff9618' : '#ff2357') : blue
    const ring = new T.Mesh(
      new T.RingGeometry(0.62, 0.7, 24),
      new T.MeshBasicMaterial({
        color: tint,
        depthTest: !(p.enemy && s.mask === 3),
        side: T.DoubleSide,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.05
    ring.renderOrder = 3
    root.add(ring)
    const waves = [ring.clone(), ring.clone()]
    root.add(...waves)
    const aim = box(root, 0, 0.07, 0.89, 0.15, 0.06, 0.4, tint, true)
    const cap = box(
      body,
      0,
      1.82,
      0,
      0.58,
      0.24,
      0.57,
      p.enemy
        ? p.armor
          ? '#ffae22'
          : '#fa2954'
        : ['#fffad6', '#ffaa21', '#792885', '#72faff', '#aeaac2', '#779bd2'][
            s.mask
          ],
      true,
    )
    if (!p.enemy) {
      const portrait = new T.Sprite(new T.SpriteMaterial({ map: atlas }))
      portrait.scale.set(1.3, 1.3, 1)
      portrait.position.set(0, 0.22, 0)
      cap.add(portrait)
    }
    const hand = new T.Group()
    root.add(hand)
    hand.position.set(0.36, 1.04, 0.69)
    return { root, body, ring, waves, hand, aim, cap, gun: '' }
  })
  if (intro) bodies.forEach((b) => (b.root.visible = false))
  const items: T.Group[] = []
  const decals = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: '#d30946' }),
    800,
  )
  decals.count = 0
  decals.frustumCulled = false
  scene.add(decals)
  let count = 0,
    shake = 0,
    freeze = 0
  const dummy = new T.Object3D()
  const pool = Array.from({ length: 120 }, () => {
    const m = box(scene, 0, 0, 0, 1, 1, 1, pink, true)
    m.visible = false
    return { m, t: 0, v: new T.Vector3(), mark: false }
  })
  let next = 0
  function mark(x: number, y: number, z: number, size: number) {
    dummy.position.set(x, y, z)
    dummy.scale.set(size, y > 0.1 ? size : 0.02, size)
    dummy.rotation.y = Math.random() * 6
    dummy.updateMatrix()
    decals.setMatrixAt(count++ % 800, dummy.matrix)
    decals.count = Math.min(count, 800)
    decals.instanceMatrix.needsUpdate = true
  }
  function fx(f: FX) {
    const { x, z, kind: k, a, len } = f,
      dx = Math.sin(a),
      dz = Math.cos(a)
    if (k !== 'line' && k !== 'impact') sound(k)
    if (k === 'impact' || k === 'shotgun') {
      shake = 0.22
      freeze = performance.now() + 40
    }
    if (!['impact', 'line', 'shotgun', 'pistol', 'uzi'].includes(k)) return
    const hit = k === 'impact',
      line = k === 'line'
    for (let i = 0; i < (hit ? 14 : line ? 1 : 2); i++) {
      const b = pool[next++ % pool.length],
        m = b.m
      m.visible = true
      m.material.color.set(hit ? (i ? '#ff194d' : '#888eb9') : '#ffeb7b')
      b.mark = hit && i > 0
      b.t = line ? 0.055 : hit ? 0.55 : i ? 0.4 : 0.065
      m.position.set(x, 1, z)
      m.rotation.set(0, a, 0)
      b.v.set(0, 0, 0)
      if (line) {
        m.position.x += (dx * len) / 2
        m.position.z += (dz * len) / 2
        m.scale.set(0.028, 0.025, len)
        if (len < 22.9) mark(x + dx * len, 1, z + dz * len, 0.22)
      } else if (hit || i) {
        m.scale.setScalar(hit ? (i ? 0.1 : 0.33) : 0.07)
        b.v.set(
          dx * 4 + Math.random() * 6 - 3,
          Math.random() * 4,
          dz * 4 + Math.random() * 6 - 3,
        )
      } else {
        m.scale.set(0.46, 0.42, 0.73)
        m.position.x += dx
        m.position.z += dz
      }
    }
  }
  function render(state: State, id: number, dt: number, drive = 0) {
    const t = performance.now() / 1000
    light.intensity = 47 + beat() * 52 + 8 * Math.sin(t * 7)
    if (intro) {
      const k = Math.min(1, drive * 2)
      camera.position.set(8 + 2 * Math.sin(t * 0.4), 9, 12 + 11 * k)
      camera.lookAt(0, 0, k * 11)
      ride.position.x = -14 * Math.max(0, drive - 0.55) ** 2
      composer.render()
      return
    }
    const p = state.actors[id],
      target = !p.hp && state.mode === 'coop' ? state.actors[1 - id] : p
    light.position.set(target.x + 2, 3, target.z - 2)
    shake = Math.max(0, shake - dt)
    const x = target.x + (Math.random() - 0.5) * shake,
      z = target.z + 1.25
    camera.position.set(x, 26, z + 12)
    camera.lookAt(x, 0, z)
    partitions.forEach((g, i) => {
      const w = state.walls[i]
      g.visible = !w.open
      const fade =
        w.z > target.z &&
        w.z - target.z < w.d / 2 + 1.4 &&
        Math.abs(w.x - x) < w.w / 2 + 1
      for (const m of g.children as T.Mesh<
        T.BoxGeometry,
        T.MeshBasicMaterial
      >[]) {
        if (m.material.transparent !== fade) {
          m.material.transparent = fade
          m.material.needsUpdate = true
        }
        m.material.opacity = fade ? 0.22 : 1
      }
    })
    bodies.forEach((b, i) => {
      const v = state.actors[i]
      b.root.position.set(v.x, 0, v.z)
      b.root.rotation.y = v.a
      const prone = !v.hp || v.down > 0
      b.body.rotation.x = prone
        ? Math.PI / 2
        : v.walk
          ? Math.sin(t * 17) * 0.09
          : 0
      b.body.position.y = prone ? 0.34 : 0
      b.body.position.z = prone ? -0.64 : 0
      b.cap.visible = !prone
      b.ring.visible = !!v.hp
      b.aim.visible = !prone
      b.hand.visible = !prone
      b.waves.forEach((wave, j) => {
        wave.visible = !!v.down
        wave.position.y = 0.64
        wave.scale.setScalar(1.2 + ((t * 2 + j) % 2))
      })
      if (v.gun !== b.gun) {
        b.hand.clear()
        if (v.gun !== 'fist') b.hand.add(model(v.gun))
        b.gun = v.gun
      }
      b.hand.rotation.y =
        v.cool > 0 && !['uzi', 'pistol', 'shotgun'].includes(v.gun)
          ? Math.sin(v.cool * 16)
          : 0
    })
    items.forEach((o) => (o.visible = false))
    state.items.forEach((v, i) => {
      if (items[i]?.name !== v.gun) {
        if (items[i]) scene.remove(items[i])
        const g = model(v.gun)
        items[i] = g
        scene.add(g)
        g.name = v.gun
        box(g, 0, -0.04, 0, 0.22, 0.05, 1.5, '#fff454', true)
      }
      const g = items[i]
      g.visible = true
      g.position.set(v.x, v.y, v.z)
      g.rotation.y = v.y > 0.1 ? t * 13 : 0.8
    })
    state.fx.splice(0).forEach(fx)
    for (const b of pool)
      if (b.m.visible) {
        b.t -= dt
        b.v.y -= dt * 18
        b.m.position.addScaledVector(b.v, dt)
        if (b.t <= 0 || b.m.position.y < 0.04) {
          b.m.visible = false
          if (b.mark)
            mark(
              b.m.position.x,
              0.026,
              b.m.position.z,
              0.12 + Math.random() * 0.29,
            )
        }
      }
    composer.render()
  }
  return {
    render,
    frozen: () => performance.now() < freeze,
    dispose() {
      window.removeEventListener('resize', resize)
      scene.traverse((o) => {
        if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) {
          o.geometry.dispose()
          if (!Array.isArray(o.material)) o.material.dispose()
        }
      })
      atlas.dispose()
      floorMap?.dispose()
      decals.dispose()
      bloom.dispose()
      composer.dispose()
      renderer.dispose()
    },
  }
}
