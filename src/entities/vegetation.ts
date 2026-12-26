import type { Shapes } from '../graphics/shapes'
import { pick, seededRandom, weathered } from '../graphics/weathering.ts'
import { groundHeight } from '../world/terrain.ts'

function limb(
  shapes: Shapes,
  color: string,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  diameter: number,
) {
  const branch = shapes.cylinder(
    color,
    x + dx / 2,
    y + dy / 2,
    z + dz / 2,
    diameter,
    Math.hypot(dx, dy, dz),
    diameter * 0.53,
    5,
  )
  branch.rotation.z = -Math.atan2(Math.hypot(dx, dz), dy)
  branch.rotation.y = -Math.atan2(dz, dx)
}

function crown(
  shapes: Shapes,
  random: () => number,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
) {
  const ring: number[][] = []
  const turn = random() * Math.PI * 2
  const top = [x + width * 0.13, y + height * 0.6, z - width * 0.12]
  const underside: number[][] = []
  for (let i = 0; i < 6; i++) {
    const angle = turn + (i * Math.PI) / 3
    const radius = width * (0.37 + random() * 0.2)
    ring.push([
      x + Math.cos(angle) * radius,
      y + (random() - 0.5) * height * 0.42,
      z + Math.sin(angle) * radius,
    ])
    underside.push([
      x - width * 0.09 + Math.cos(angle - 0.21) * radius * 0.59,
      y - height * (0.32 + random() * 0.12),
      z + Math.sin(angle - 0.21) * radius * 0.61,
    ])
  }
  const bottom = [x - width * 0.09, y - height * 0.46, z]
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6
    const a = ring[i],
      b = ring[next]
    const c = underside[i],
      d = underside[next]
    const color = pick(weathered.olive, random())
    shapes.facet(
      color,
      [...a, ...b, ...top, ...a, ...c, ...b, ...c, ...d, ...b, ...c, ...bottom, ...d],
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    )
  }
}

function tree(shapes: Shapes, x: number, z: number, h: number, trunk: number, broad: boolean) {
  shapes.group(broad ? 'broadleaf' : 'pine')
  const y = groundHeight(x, z)
  const random = seededRandom(Math.round((x + 12) * 131 + (z + 12) * 1151))
  const dx = (random() - 0.5) * h * 0.16
  const dz = (random() - 0.5) * h * 0.2
  const bare = random() < 0.3
  const bark = pick(weathered.timber, random())
  limb(shapes, bark, x, y - 0.035, z, dx, h * 0.65, dz, trunk)
  limb(shapes, bark, x + dx, y + h * 0.61, z + dz, -dx * 0.54, h * 0.33, -dz * 0.52, trunk * 0.53)
  const start = random() * Math.PI * 2
  for (let i = 0; i < 6; i++) {
    const angle = start + i * 2.4 + random() * 0.55
    const level = broad ? 0.48 + i * 0.045 : 0.37 + i * 0.085
    const span = h * (broad ? 0.21 : 0.21 - i * 0.016) * (0.7 + random() * 0.4)
    const bx = Math.cos(angle) * span,
      bz = Math.sin(angle) * span
    const rise = h * (0.07 + random() * 0.11)
    const sx = x + dx * Math.min(1, level / 0.65)
    const sz = z + dz * Math.min(1, level / 0.65)
    const sy = y + h * level
    shapes.bend()
    limb(shapes, bark, sx, sy, sz, bx, rise, bz, trunk * (0.41 - i * 0.033))
    if ((bare && i % 2 === 0) || (!broad && i === 0)) {
      limb(
        shapes,
        '#8b775d',
        sx + bx * 0.6,
        sy + rise * 0.6,
        sz + bz * 0.6,
        bx * 0.43 - bz * 0.2,
        rise * 0.84,
        bz * 0.43 + bx * 0.2,
        trunk * 0.17,
      )
      continue
    }
    shapes.bend(sy - h * 0.09)
    crown(
      shapes,
      random,
      sx + bx,
      sy + rise,
      sz + bz,
      span * (broad ? 2.1 : 1.95),
      h * (broad ? 0.27 : 0.23),
    )
  }
  shapes.bend(y + h * 0.61)
  crown(
    shapes,
    random,
    x + dx * 0.56,
    y + h * 0.88,
    z + dz * 0.56,
    h * (broad ? 0.46 : 0.28),
    h * 0.23,
  )
  return { x, z, radius: trunk / 2 }
}

export function pine(shapes: Shapes, x: number, z: number, h: number) {
  return tree(shapes, x, z, h, h * 0.093, false)
}

export function broadleaf(shapes: Shapes, x: number, z: number) {
  return tree(shapes, x, z, 2.86, 0.29, true)
}

export function boulder({ cylinder, group }: Shapes, x: number, z: number, size: number) {
  group('rock')
  cylinder(
    pick(weathered.stone, Math.abs(Math.sin(x * 7 + z * 9)) * 0.999),
    x,
    groundHeight(x, z) + size * 0.13,
    z,
    size,
    size * 0.64,
    size * 0.61,
    6,
  ).rotation.z = 0.18
  return { x, z, radius: size / 2 }
}
