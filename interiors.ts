import * as T from 'three'
import { box } from './assets'
import type { State } from './world'

const styles = [
  ['OCEAN 305', '#d12e65', '#342045', '#452944'],
  ['MIRAGE', '#8d37ed', '#201444', '#211650'],
  ['ROYAL CLUB', '#eda741', '#411537', '#123d40'],
  ['METRO PD', '#299cff', '#172b4e', '#2f3862'],
  ['PENTHOUSE', '#ff6050', '#412146', '#37203b'],
]
// Bake floor inlays and signs into a single draw call per floor.
export function decorate(scene: T.Scene, state: State) {
  const { level, floor } = state,
    [name, accent, base, secondary] = styles[level]
  const canvas = document.createElement('canvas')
  canvas.width = 1728
  canvas.height = 1344
  const c = canvas.getContext('2d')!
  c.scale(48, 48)
  c.translate(18, 14)
  c.fillStyle = base
  c.fillRect(-18, -14, 36, 28)
  c.fillStyle = secondary
  c.fillRect(-18, -14, 36, 16)
  c.lineWidth = 0.024
  c.strokeStyle = '#ffffff14'
  for (let z = -14; z < 14; z++)
    for (let x = -18; x < 18; x++) {
      if ((x + z) % 2 === 0) {
        c.fillStyle = '#08042020'
        c.fillRect(x, z, 1, 1)
      }
      c.strokeRect(x, z, 1, 1)
      if (level === 0 && z > 2)
        for (let j = 1; j < 4; j++) {
          c.strokeStyle = '#00000025'
          c.strokeRect(x, z + j / 4, 1, 0.22)
          c.strokeStyle = '#ffffff14'
        }
    }
  function rug(x: number, z: number, w: number, d: number) {
    c.save()
    c.translate(x, z)
    c.fillStyle = accent + '35'
    c.fillRect(-w / 2, -d / 2, w, d)
    c.strokeStyle = accent + '9e'
    c.lineWidth = 0.055
    for (const pad of [0.08, 0.24])
      c.strokeRect(-w / 2 + pad, -d / 2 + pad, w - 2 * pad, d - 2 * pad)
    c.beginPath()
    c.arc(0, 0, 1.43, 0, Math.PI * 2)
    c.stroke()
    c.rotate(Math.PI / 4)
    c.strokeRect(-1, -1, 2, 2)
    c.strokeRect(-0.65, -0.65, 1.3, 1.3)
    c.restore()
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const k of [-1, 1]) {
    rug(k * 12, -7, 7, 9)
    rug(k * 12, 7, 7, 6)
    c.font = 'bold 1px monospace'
    c.fillStyle = '#ffdee492'
    c.fillText('0' + (1 + floor * 2 + (k === 1 ? 1 : 0)), k * 15, 11.7)
    for (let n = 0; n < 2; n++) {
      const x = k * (6 + n * 10)
      c.fillStyle = accent
      c.fillRect(x, 12.9, 0.84, 0.08)
    }
  }
  c.fillStyle = '#120d29'
  c.fillRect(-3.65, 9.4, 7.3, 4.2)
  c.strokeStyle = '#69f3eb'
  c.lineWidth = 0.06
  c.strokeRect(-3.6, 9.45, 7.2, 4)
  c.font = 'bold 1px monospace'
  c.fillStyle = '#66fdfa'
  c.fillText('▼   EXIT   ▼', 0, 8.8)
  c.font = 'bold .84px monospace'
  c.fillStyle = '#fff3fb'
  c.fillText(name, 0, 3.38, 7.6)
  c.fillStyle = accent
  c.fillRect(-3, 3.99, 6, 0.055)
  for (const w of state.walls) {
    if (!w.door) continue
    c.save()
    c.translate(w.x, w.z)
    if (w.w < w.d) c.rotate(Math.PI / 2)
    c.fillStyle = '#ffa13b'
    for (let i = -2; i <= 2; i++) {
      c.fillRect(i * 0.44, 0.35, 0.24, 0.16)
      c.fillRect(i * 0.44, -0.5, 0.24, 0.16)
    }
    c.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const ground = new T.Mesh(
    new T.PlaneGeometry(36, 28),
    new T.MeshLambertMaterial({ map: texture }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const material = new T.MeshBasicMaterial({ color: accent })
  const sign = new T.Mesh(new T.TorusGeometry(1.25, 0.045, 6, 36), material)
  sign.rotation.x = Math.PI / 2
  sign.position.set(0, 0.05, -7)
  scene.add(sign)
  for (const w of state.walls.filter((w) => w.prop)) {
    const { x, z } = w
    if (level === 0 || level === 4) {
      box(scene, x, 1.42, z - 0.68, w.w, 0.68, 0.4, '#a43868')
      for (const k of [-1, 1]) {
        box(scene, x + k * w.w * 0.44, 1.35, z, 0.36, 0.45, w.d, '#812764')
        box(
          scene,
          x + k * w.w * 0.18,
          1.23,
          z,
          w.w * 0.33,
          0.18,
          w.d * 0.72,
          '#b25288',
        )
      }
    }
    if (level === 1) {
      for (const k of [-1, 1]) {
        box(scene, x + k * w.w * 0.28, 1.25, z, 0.74, 0.25, 0.74, '#742681')
        box(scene, x + k * w.w * 0.28, 1.4, z, 0.5, 0.06, 0.5, '#1afbf9', true)
      }
    }
    if (level === 2) {
      box(scene, x, 1.16, z, w.w - 0.24, 0.07, w.d - 0.24, '#09644e')
    }
    if (level === 3) {
      box(scene, x, 1.45, z, 0.94, 0.62, 0.16, '#111832')
      box(scene, x, 1.45, z + 0.1, 0.82, 0.48, 0.06, '#3bbde8', true)
      box(scene, x, 1.18, z + 0.44, 0.66, 0.09, 0.28, '#8a90ac')
    }
  }
  return texture
}
