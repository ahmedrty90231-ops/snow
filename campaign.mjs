// Node 22.12+ with --experimental-strip-types
import { map, tick, controls } from '../src/world.ts'
import assert from 'node:assert/strict'
for (let l = 0; l < 5; l++)
  for (let f = 0; f <= Number(l > 0); f++) {
    const s = map(l, f, 'solo', 0)
    const block = (x, z) =>
      s.walls.find(
        (w) =>
          !w.door &&
          Math.abs(x - w.x) < w.w / 2 + 0.39 &&
          Math.abs(z - w.z) < w.d / 2 + 0.39,
      )
    const q = [[0, 6]],
      known = new Set(['0,6'])
    for (const [x, z] of q)
      for (const [u, v] of [
        [x + 0.5, z],
        [x - 0.5, z],
        [x, z + 0.5],
        [x, z - 0.5],
      ])
        if (!known.has(`${u},${v}`) && !block(u, v)) {
          known.add(`${u},${v}`)
          q.push([u, v])
        }
    for (const a of s.actors)
      assert.ok(
        !block(a.x, a.z) && known.has(`${a.x},${Math.round(a.z * 2) / 2}`),
        `Blocked spawn: ${l}:${f} ${a.x},${a.z}`,
      )
    s.actors.filter((a) => a.enemy).forEach((a) => (a.hp = 0))
    for (let i = 0; i < 50; i++) tick(s, [{ ...controls(), z: 1 }], 0.02)
    assert.equal(s.status, f === 0 && l > 0 ? 'fight' : 'won')
    console.log(`Chapter ${l + 1}, floor ${f + 1}: OK`)
  }
