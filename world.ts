export const chapters = [
  'Квартира мафии',
  'Ночной клуб',
  'Подпольное казино',
  'Полицейский участок',
  'Пентхаус босса',
]
export const masks = [
  ['Петух', 'Сбалансированные навыки'],
  ['Тигр', 'Смертельный ближний бой'],
  ['Пантера', 'Скорость +35%'],
  ['Сова', 'Обзор +35% и тепловизор'],
  ['Волк', 'Катана на старте'],
  ['Слон', 'Защита от одной пули'],
]
export type Mode = 'solo' | 'coop' | 'pvp'
export type Point = { x: number; z: number }
export type Input = {
  x: number
  z: number
  a: number
  fire: boolean
  run: boolean
  action: string
}
export const controls = (): Input => ({
  x: 0,
  z: 0,
  a: Math.PI,
  fire: false,
  run: false,
  action: '',
})
export type Wall = Point & {
  w: number
  d: number
  door: boolean
  open: boolean
  prop: boolean
}
const mags: Record<string, number> = { pistol: 12, shotgun: 5, uzi: 28 }
function actor(
  x: number,
  z: number,
  gun: string,
  enemy = false,
  armor = false,
) {
  return {
    x,
    z,
    gun,
    enemy,
    armor,
    hp: armor ? 2 : 1,
    a: enemy ? 0 : Math.PI,
    ammo: mags[gun] || 0,
    cool: 0,
    down: 0,
    alert: 0,
    tx: x,
    tz: z,
    spawnX: x,
    spawnZ: z,
    frags: 0,
    shield: 1,
    walk: false,
    alarm: 0,
    reload: 0,
  }
}
export type Actor = ReturnType<typeof actor>
export type Item = Point & {
  gun: string
  vx: number
  vz: number
  y: number
  vy: number
  ammo: number
  thrown: boolean
}
export type FX = Point & { kind: string; a: number; len: number }
export type State = {
  actors: Actor[]
  walls: Wall[]
  items: Item[]
  time: number
  level: number
  floor: number
  mode: Mode
  mask: number
  score: number
  combo: number
  best: number
  last: number
  status: string
  fx: FX[]
}
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
export function map(
  level: number,
  floor: number,
  mode: Mode,
  mask: number,
): State {
  const walls: Wall[] = [],
    actors: Actor[] = [],
    items: Item[] = []
  function wall(
    x: number,
    z: number,
    w: number,
    d: number,
    door = false,
    prop = false,
  ) {
    walls.push({ x, z, w, d, door, open: false, prop })
  }
  for (const i of [-1, 1]) {
    wall(0, i * 14, 36, 0.45)
    wall(i * 18, 0, 0.45, 28)
  }
  const offset = ((level * 3 + floor * 2) % 7) - 3
  for (const i of [-1, 1]) {
    const x = 9 * i,
      gate = i * Math.max(9 + offset, 7 + ((level + floor) % 4))
    wall((gate - 1.25 + x - 9) / 2, 2, gate - 1.25 - x + 9, 0.4)
    wall((gate + 1.25 + x + 9) / 2, 2, x + 9 - gate - 1.25, 0.4)
    wall(gate, 2, 2.5, 0.4, true)
    const cut = i * (5 + ((level + floor) % 4))
    wall(cut, -11, 0.4, 6)
    wall(cut, -1.8, 0.4, 7.6)
    wall(cut, -6.8, 0.4, 2.4, true)
    wall(i * 13, 8, 4, 1.6, false, true)
    wall(i * 12, -10, 4, 2, false, true)
    wall(i * 13, -2, 2, 2, false, true)
    wall(i * 4, 7, 0.45, 4)
    wall(i * 5, 5, 2.4, 0.4)
  }
  wall(0, -4, 5, 1.5, false, true)
  if (level > 1) wall(0, -10, 1.6, 3, false, true)
  actors.push(actor(0, 6.4, mask === 4 ? 'katana' : 'pistol'))
  if (mode !== 'solo')
    actors.push(
      actor(mode === 'coop' ? 2 : 4, mode === 'coop' ? 6.4 : -11, 'pistol'),
    )
  if (mask === 5) actors.forEach((p) => (p.hp = 2))
  if (mode !== 'pvp') {
    const spots = [
      [-9, 6],
      [10, 5],
      [-14, -6],
      [14, -5],
      [3, -9],
      [-3, -2],
      [15, 11],
      [-15, 11],
      [10, -12],
      [-10, -12],
      [-3, -12],
      [3, -2],
      [16, -1],
      [-16, -1],
      [1, -7],
    ]
    spots.slice(0, 5 + level * 2 + floor).forEach(([x, z], i) => {
      const e = actor(
        x,
        z,
        ['bat', 'bat', 'pistol', 'bat', 'pistol', 'uzi', 'bat', 'shotgun'][
          i % 8
        ],
        true,
        level > 1 && i % 4 === 2,
      )
      e.a = Math.random() * 6.28
      actors.push(e)
    })
  }
  ;['shotgun', 'uzi', 'katana', 'bat'].forEach((gun, i) =>
    items.push({
      x: [-2, 2, -11, 11][i],
      z: [7, -8, 11, -7][i],
      gun,
      ammo: mags[gun] || 0,
      y: 0.1,
      vy: 0,
      vx: 0,
      vz: 0,
      thrown: false,
    }),
  )
  return {
    actors,
    walls,
    items,
    level,
    floor,
    mode,
    mask,
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    last: -10,
    status: 'fight',
    fx: [],
  }
}
function blocked(s: State, x: number, z: number, r = 0.39) {
  return s.walls.find(
    (w) =>
      !w.open &&
      Math.abs(x - w.x) < w.w / 2 + r &&
      Math.abs(z - w.z) < w.d / 2 + r,
  )
}
function sight(s: State, a: Point, b: Point) {
  const n = Math.ceil(dist(a, b) * 4)
  for (let i = 1; i < n; i++)
    if (blocked(s, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0))
      return false
  return true
}
// A half-unit navigation grid treats closed doors as traversable by alerted guards.
const routes = new WeakMap<Actor, { until: number; steps: Point[] }>()
function follow(s: State, p: Actor, goal: Point) {
  let path = routes.get(p)
  if (!path || path.until < s.time) {
    const width = 73,
      cell = (x: number, z: number) =>
        Math.round((z + 14) * 2) * width + Math.round((x + 18) * 2)
    const point = (id: number) => ({
      x: (id % width) / 2 - 18,
      z: Math.floor(id / width) / 2 - 14,
    })
    const start = cell(p.x, p.z),
      finish = cell(goal.x, goal.z),
      prev = new Int16Array(width * 57).fill(-1),
      queue = [start]
    prev[start] = start
    let nearest = start,
      delta = Infinity
    for (const id of queue) {
      const d = dist(point(id), goal)
      if (d < delta) {
        nearest = id
        delta = d
      }
      if (id === finish) break
      for (const step of [1, -1, width, -width]) {
        const next = id + step
        if (prev[next] !== -1) continue
        const pos = point(next)
        if (
          s.walls.some(
            (w) =>
              !w.door &&
              Math.abs(pos.x - w.x) < w.w / 2 + 0.42 &&
              Math.abs(pos.z - w.z) < w.d / 2 + 0.42,
          )
        )
          continue
        prev[next] = id
        queue.push(next)
      }
    }
    const steps: Point[] = []
    for (let id = nearest; id !== start; id = prev[id]) steps.push(point(id))
    path = { steps, until: s.time + 1 }
    routes.set(p, path)
  }
  while (path.steps.length && dist(p, path.steps[path.steps.length - 1]) < 0.28)
    path.steps.pop()
  return path.steps[path.steps.length - 1] || goal
}
function move(s: State, p: Actor, x: number, z: number) {
  p.walk = !!(x || z)
  for (const axis of ['x', 'z'] as const) {
    const d = axis === 'x' ? x : z
    p[axis] += d
    const w = blocked(s, p.x, p.z)
    if (w) {
      p[axis] -= d
      if (w.door) {
        w.open = true
        effect(s, w, 'door_slam')
        noise(s, p, 7)
        for (const e of s.actors)
          if (!p.enemy && e.enemy && e.hp && dist(w, e) < 2.6)
            hit(s, p, e, true)
      }
    }
  }
}
function effect(s: State, p: Point, kind: string, a = 0, len = 0) {
  s.fx.push({ x: p.x, z: p.z, kind, a, len })
}
function noise(s: State, p: Point, r: number) {
  for (const e of s.actors)
    if (e.enemy && dist(e, p) < r) {
      e.alert = 5
      e.tx = p.x
      e.tz = p.z
    }
}
function drop(s: State, p: Actor, a: number, thrown = false) {
  if (p.gun === 'fist') return
  const v = thrown ? 18 : 5
  s.items.push({
    gun: p.gun,
    x: p.x,
    z: p.z,
    vx: Math.sin(a) * v,
    vz: Math.cos(a) * v,
    y: 1,
    vy: 3,
    ammo: p.ammo,
    thrown,
  })
  p.gun = 'fist'
  p.ammo = 0
  p.reload = 0
}
function hit(s: State, p: Actor, v: Actor, stun = false) {
  if (!v.hp || (!v.enemy && v.shield > 0)) return
  const a = angle(p, v)
  effect(s, v, 'impact', a)
  if (v.enemy) {
    drop(s, v, a)
    if ((stun || v.hp > 1) && !v.down) {
      v.down = 5.5
      v.hp = 1
      v.alarm = 0
      return
    }
  }

  if (--v.hp > 0) {
    v.shield = 0.8
    return
  }
  effect(s, v, 'death', a)
  v.down = 0
  v.cool = 2.5
  if (!p.enemy) {
    p.frags++
    s.combo = s.time - s.last < 3 ? s.combo + 1 : 1
    s.last = s.time
    s.best = Math.max(s.best, s.combo)
    s.score += 100 * s.combo + (!mags[p.gun] ? 150 : 0)
  }
}
function shoot(s: State, p: Actor, targets: Actor[]) {
  if (p.cool > 0 || p.reload > 0) return
  const g = p.gun,
    gun = !!mags[g],
    shot = g === 'shotgun'
  if (gun && !p.ammo) {
    p.reload = 1
    return
  }
  if (gun) p.ammo--
  p.cool = p.enemy
    ? g === 'uzi'
      ? 0.38
      : 1.12
    : shot
      ? 0.8
      : g === 'uzi'
        ? 0.092
        : 0.3
  effect(s, p, gun ? g : 'melee_hit', p.a)
  noise(s, p, gun ? 15 : 3)
  for (let k = 0; k < (shot ? 6 : 1); k++) {
    const a =
        p.a +
        (shot ? (k - 2.5) * 0.075 : 0) +
        (p.enemy ? (Math.random() - 0.5) * 0.18 : 0),
      dx = Math.sin(a),
      dz = Math.cos(a)
    let max = gun ? 23 : g === 'katana' ? 2.6 : 2
    let len = 0.12
    for (; len < max; len += 0.12)
      if (blocked(s, p.x + dx * len, p.z + dz * len, 0)) break
    for (const v of targets
      .filter((v) => v !== p && v.hp > 0)
      .sort((a, b) => dist(a, p) - dist(b, p))) {
      const d = dist(v, p),
        err = Math.abs((v.x - p.x) * dz - (v.z - p.z) * dx)
      if (
        d > len + 0.12 ||
        Math.cos(angle(p, v) - a) < (gun ? 0 : 0.25) ||
        (gun && err > 0.68)
      )
        continue
      hit(
        s,
        p,
        v,
        v.enemy && (gun ? err > 0.48 : g !== 'katana' && s.mask !== 1),
      )
      len = d
      break
    }
    if (gun) effect(s, p, 'line', a, len)
  }
}
export function tick(s: State, inputs: Input[], dt: number) {
  if (s.status === 'lost' || s.status === 'won') return
  s.time += dt
  const players = s.actors.filter((p) => !p.enemy),
    alive = players.filter((p) => p.hp),
    enemies = s.actors.filter((p) => p.enemy && p.hp),
    pvp = s.mode === 'pvp'
  if (!alive.length && !pvp) {
    s.status = 'lost'
    return
  }
  if (!enemies.length && !pvp) {
    s.status = 'clear'
    if (alive.some((p) => dist(p, { x: 0, z: 11 }) < 2.5)) {
      if (s.floor === 0 && s.level > 0) {
        Object.assign(s, map(s.level, 1, s.mode, s.mask), {
          time: s.time,
          score: s.score,
          best: s.best,
        })
      } else s.status = 'won'
      return
    }
  }
  for (const p of s.actors) {
    p.cool -= dt
    p.shield -= dt
    if (!p.hp) {
      if (pvp && p.cool <= 0)
        Object.assign(p, actor(p.spawnX, p.spawnZ, 'pistol'), {
          frags: p.frags,
        })
      continue
    }
    if (p.reload > 0) {
      p.reload -= dt
      if (p.reload <= 0) p.ammo = mags[p.gun] || 0
    }
    if (!p.enemy) {
      const i = inputs[players.indexOf(p)]
      if (!i) continue
      p.a = i.a
      const speed =
        ((s.mask === 2 ? 7.5 : 5.6) * (i.run ? 1.5 : 1) * dt) /
        Math.max(1, Math.hypot(i.x, i.z))
      move(s, p, i.x * speed, i.z * speed)
      if (s.status === 'clear') continue
      if (i.action === 'throw') {
        effect(s, p, 'throw')
        drop(s, p, p.a, true)
      }
      if (i.action === 'reload' && mags[p.gun] && p.reload <= 0) p.reload = 0.82
      if (i.action === 'use') {
        const friend = players.find((v) => !v.hp && dist(v, p) < 2.4),
          item = s.items.find((v) => dist(p, v) < 2.3 && v.y < 0.5)
        if (friend && !pvp) {
          friend.hp = 1
          friend.shield = 2
          effect(s, p, 'pickup')
        } else if (item) {
          drop(s, p, p.a)
          p.gun = item.gun
          p.ammo = item.ammo
          s.items.splice(s.items.indexOf(item), 1)
          effect(s, p, 'pickup')
        }
      }
      if (i.action === 'finish') {
        const v = enemies.find((e) => e.down && dist(e, p) < 2.5)
        if (v) {
          hit(s, p, v)
          s.score += 300
        }
      }
      if (i.fire) shoot(s, p, pvp ? players : enemies)
    } else {
      const t = alive.slice().sort((a, b) => dist(p, a) - dist(p, b))[0]
      if (!t) continue
      const d = dist(t, p),
        a = angle(p, t)
      if (p.down) {
        p.down = Math.max(0, p.down - dt)
        p.alarm -= dt
        if (p.alarm <= 0) {
          effect(s, p, 'scream')
          noise(s, p, 16)
          p.alarm = 2.5
        }
        move(s, p, -Math.sin(a) * dt * 0.48, -Math.cos(a) * dt * 0.48)
        continue
      }
      p.alert -= dt
      const seen =
        d < 12 &&
        (p.alert > 0 || d < 3 || Math.cos(p.a - a) > 0.54) &&
        sight(s, p, t)
      if (seen) {
        if (p.alert <= 0) p.cool = 0.64
        p.tx = t.x
        p.tz = t.z
        p.alert = 4
      }
      const goal =
        p.alert > 0
          ? { x: p.tx, z: p.tz }
          : {
              x: p.spawnX + 2 * Math.sin(s.time * 0.65 + p.spawnZ),
              z: p.spawnZ + Math.cos(s.time),
            }
      p.a = angle(p, goal)
      const speed = (p.alert > 0 ? 3 + s.level * 0.32 : 1.25) * dt
      if (seen && d < (mags[p.gun] ? 9 : 1.65)) {
        p.walk = false
        shoot(s, p, alive)
      } else if (dist(p, goal) > 0.2) {
        if (p.alert > 0 && !seen && !sight(s, p, goal))
          p.a = angle(p, follow(s, p, goal))
        move(s, p, Math.sin(p.a) * speed, Math.cos(p.a) * speed)
      }
    }
  }
  for (const b of s.items) {
    if (b.y <= 0.1 && !b.vy) continue
    b.vy -= dt * 14
    b.y += b.vy * dt
    for (const axis of ['x', 'z'] as const) {
      const v = axis === 'x' ? 'vx' : 'vz'
      b[axis] += b[v] * dt
      if (blocked(s, b.x, b.z, 0.12)) {
        b[axis] -= b[v] * dt
        b[v] *= -0.45
        b.thrown = false
      }
    }
    if (b.thrown) {
      const e = enemies.find((e) => e.hp && dist(b, e) < 0.94)
      if (e) {
        hit(s, { ...players[0], x: b.x, z: b.z }, e, true)
        b.thrown = false
        b.vx *= -0.2
        b.vz *= -0.2
      }
    }
    if (b.y < 0.1) {
      b.y = 0.1
      b.vy = b.vy < -2 ? -b.vy * 0.33 : 0
      b.vx *= 0.42
      b.vz *= 0.42
      b.thrown = false
    }
  }
  inputs.forEach((i) => (i.action = ''))
}
