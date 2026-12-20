import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'

const textures = new WeakMap<T.Texture, T.Texture>()
function compactMap(map: T.Texture | null) {
  if (!map) return null
  if (textures.has(map)) return textures.get(map)!
  const img = map.image as ImageBitmap,
    scale = 512 / Math.max(img.width, img.height)
  if (scale >= 1) return map
  const surface = document.createElement('canvas')
  surface.width = Math.max(1, Math.round(img.width * scale))
  surface.height = Math.max(1, Math.round(img.height * scale))
  surface.getContext('2d')!.drawImage(img, 0, 0, surface.width, surface.height)
  const texture = new T.CanvasTexture(surface)
  texture.flipY = map.flipY
  texture.colorSpace = map.colorSpace
  texture.wrapS = map.wrapS
  texture.wrapT = map.wrapT
  textures.set(map, texture)
  return texture
}
function optimize(mesh: T.Mesh) {
  const g = mesh.geometry,
    index = g.index,
    position = g.attributes.position
  if (
    index &&
    index.count > 40000 &&
    MeshoptSimplifier.supported &&
    position.array instanceof Float32Array
  ) {
    const [indices] = MeshoptSimplifier.simplify(
      new Uint32Array(index.array),
      position.array,
      3,
      9000,
      0.012,
      ['Permissive'],
    )
    if (indices.length) g.setIndex(new T.BufferAttribute(indices, 1))
  }
  const mat = mesh.material
  if (mat instanceof T.MeshStandardMaterial)
    mesh.material = new T.MeshLambertMaterial({
      color: mat.color,
      map: compactMap(mat.map),
      side: mat.side,
      transparent: mat.transparent,
      opacity: mat.opacity,
      alphaTest: mat.alphaTest,
    })
  mesh.castShadow = true
}
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

const base = 'https://raw.githubusercontent.com/ahmedrty90231-ops/snow/main/'
const loader = new GLTFLoader().setCrossOrigin('anonymous')
// The bat uses the retired specular/glossiness extension. Preserve its albedo.
loader.register((parser) => ({
  name: 'KHR_materials_pbrSpecularGlossiness',
  extendMaterialParams(index, params) {
    const legacy = parser.json.materials[index].extensions?.KHR_materials_pbrSpecularGlossiness
    if (!legacy) return null
    if (legacy.diffuseFactor) params.color.fromArray(legacy.diffuseFactor)
    if (!legacy.diffuseTexture) return null
    return parser.assignTexture(params, 'map', legacy.diffuseTexture, T.SRGBColorSpace)
  },
}))
const models = new Map<string, T.Group>(),
  clips = new Map<string, string>()
export const weapons = ['bat', 'katana', 'pistol', 'shotgun', 'uzi']
export const names: Record<string, string> = {
  bat: 'Бита',
  katana: 'Катана',
  pistol: 'Пистолет',
  shotgun: 'Дробовик',
  uzi: 'Узи',
  fist: 'Кулаки',
}
const audio = [
  'synthwave',
  'pistol',
  'shotgun',
  'uzi',
  'melee_hit',
  'door_slam',
  'throw',
  'pickup',
  'death',
  'scream',
]
async function load(id: string, model: boolean) {
  const path = model ? id + '.glb' : 'sounds/' + id + '.mp3'
  const real = path.replace('melee_hit', 'melee')
  for (const url of [
    base + (model ? '' : 'public/') + real,
    './' + path,
    './' + real,
  ])
    try {
      const response = await fetch(url, {
        cache: 'force-cache',
        mode: 'cors',
        credentials: 'omit',
        signal: AbortSignal.timeout(12000),
      })
      if (
        !response.ok ||
        response.headers.get('content-type')?.includes('html')
      )
        continue
      if (!model) {
        clips.set(id, URL.createObjectURL(await response.blob()))
        return
      }
      const obj = (await loader.parseAsync(await response.arrayBuffer(), ''))
        .scene
      const box = new T.Box3().setFromObject(obj),
        s = box.getSize(new T.Vector3()),
        center = box.getCenter(new T.Vector3())
      const human = id === 'enemy' || id === 'player',
        size = Math.max(s.x, s.y, s.z)
      if (!size || !Number.isFinite(size)) continue
      const pivot = new T.Group()
      pivot.add(obj)
      obj.position.sub(center)
      pivot.scale.setScalar(
        (human ? 1.85 : id === 'pistol' ? 0.65 : 1.42) / size,
      )
      if (human) pivot.position.y = 0.92
      else if (s.x === size) pivot.rotation.y = Math.PI / 2
      else if (s.y === size) pivot.rotation.x = Math.PI / 2
      if (id === 'katana') await MeshoptSimplifier.ready
      obj.traverse((o) => {
        if (o instanceof T.Mesh) optimize(o)
      })
      models.set(id, pivot)
      return
    } catch {
      /* next source */
    }
}
let started = false
export function preload(update: (n: number) => void) {
  if (started) return
  started = true
  let done = 0
  const jobs = [
    ...['player', 'enemy', ...weapons].map((id) => ({ id, model: true })),
    ...audio.map((id) => ({ id, model: false })),
  ]
  const total = jobs.length
  async function worker() {
    while (jobs.length) {
      const { id, model } = jobs.shift()!
      await load(id, model)
      update(++done / total)
    }
  }
  // Keep requests bounded on mobile connections.
  for (let i = 0; i < 4; i++) void worker()
}
export function box(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  lit = false,
) {
  const m = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    lit
      ? new T.MeshBasicMaterial({ color })
      : new T.MeshStandardMaterial({ color }),
  )
  m.position.set(x, y, z)
  m.castShadow = !lit
  m.receiveShadow = true
  parent.add(m)
  return m
}
export function model(id: string) {
  const root = new T.Group(),
    asset = models.get(id)
  if (asset) root.add(clone(asset))
  else if (id === 'player' || id === 'enemy') {
    box(
      root,
      0,
      0.9,
      0,
      0.8,
      0.94,
      0.5,
      id === 'player' ? '#54fff4' : '#ed2461',
    )
    box(root, 0, 1.6, 0, 0.54, 0.52, 0.52, '#ffce9c')
    for (const x of [-0.22, 0.22])
      box(root, x, 0.27, 0, 0.32, 0.54, 0.35, '#282347')
  } else
    box(
      root,
      0,
      0,
      0,
      0.15,
      0.17,
      id === 'pistol' ? 0.65 : 1.32,
      id === 'bat' ? '#fea553' : '#c8ddff',
    )
  return root
}
const song = new Audio()
song.loop = true
song.crossOrigin = 'anonymous'
let ctx: AudioContext | undefined,
  volume = 0.48,
  muted = false,
  playing = true,
  analyser: AnalyserNode | undefined
const bins = new Uint8Array(64)
export function beat() {
  if (!analyser || song.paused || muted) return 0
  analyser.getByteFrequencyData(bins)
  return bins[2] / 255
}
export function music(on = playing, v = volume, m = muted) {
  playing = on
  volume = v
  muted = m
  if (!ctx) {
    ctx = new AudioContext()
    analyser = ctx.createAnalyser()
    analyser.fftSize = 128
    ctx.createMediaElementSource(song).connect(analyser)
    analyser.connect(ctx.destination)
  }
  void ctx.resume()
  song.volume = m ? 0 : v * 0.62
  if (!song.src) song.src = clips.get('synthwave') || './sounds/synthwave.mp3'
  if (on) void song.play().catch(() => {})
  else song.pause()
}
export function sound(id: string) {
  if (muted || !ctx) return
  const url = clips.get(id)
  if (url) {
    const a = new Audio()
    a.crossOrigin = 'anonymous'
    a.src = url
    a.volume = volume
    void a.play().catch(() => tone(id))
    return
  }
  tone(id)
}
function tone(id: string) {
  if (!ctx) return
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime,
    alarm = id === 'scream'
  o.type = alarm ? 'sawtooth' : 'square'
  o.frequency.value = alarm ? 420 : 280
  o.frequency.exponentialRampToValueAtTime(
    alarm ? 980 : 72,
    t + (alarm ? 0.42 : 0.09),
  )
  g.gain.value = volume * 0.14
  g.gain.exponentialRampToValueAtTime(0.0001, t + (alarm ? 0.94 : 0.13))
  o.connect(g).connect(ctx.destination)
  o.start()
  o.stop(t + 1)
}
