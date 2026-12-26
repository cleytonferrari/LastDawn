import { shippingContainer } from '../entities/container.ts'
import { abandonedHouse } from '../entities/house.ts'
import { pine, broadleaf, boulder } from '../entities/vegetation.ts'
import type { Shapes } from '../graphics/shapes'
import { buildLake } from './lake.ts'
import { container, clearing, edge, pathDistance, shoreDistance, roadZ } from './layout.ts'
import { groundHeight } from './terrain.ts'
import type { Obstacle } from './movement'
import type { Rock } from './surfaces.ts'

function markClearing({ box }: Shapes) {
  const { x, z, width, depth } = clearing
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const px = x + a * (width / 2 + 0.28),
        pz = z + b * (depth / 2 + 0.28)
      box('#845133', px, 0.18, pz, 0.085, 0.36, 0.085)
      box('#b9ad90', px, 0.32, pz, 0.09, 0.07, 0.09)
      box('#a56f53', px, 0.39, pz, 0.09, 0.075, 0.09)
    }
  }
}

export function buildExpansion(shapes: Shapes, obstacles: Obstacle[], rocks: Rock[]) {
  shapes.group('house')
  obstacles.push(abandonedHouse(shapes))
  shapes.group('container')
  obstacles.push(...shippingContainer(shapes))
  buildLake(shapes, obstacles, rocks)
  shapes.group()
  markClearing(shapes)

  for (const [x, z, height] of [
    [-9.78, 3.5, 3.48],
    [-9.47, 5.05, 2.16],
    [-6.25, 5.15, 1.64],
    [-9.76, 8.22, 3.42],
    [-8.1, 9.95, 2.36],
    [-6.43, 9.93, 2.7],
    [-3.31, 9.92, 1.62],
    [-0.52, 10.18, 2.24],
    [1.1, 10.09, 1.55],
    [3.96, 9.53, 3.16],
    [5.95, 9.33, 2.18],
    [8.32, 8.12, 3.64],
    [9.57, 7.61, 2.28],
    [9.71, 9.76, 3.45],
    [9.82, -0.28, 2.28],
    [-10.12, -6.31, 2.34],
    [-7.63, -6.84, 2.8],
    [-7.78, -10.23, 1.53],
    [-5.83, -10.31, 1.34],
    [4.7, -9.93, 1.72],
    [5.55, -8.36, 1.39],
    [9.82, -6.45, 2.35],
    [10.2, -9.87, 1.74],
  ])
    obstacles.push(pine(shapes, x, z, height))
  for (const [x, z] of [
    [-6.26, 3.71],
    [-4.59, 10.13],
    [6.75, 9.17],
    [8.14, -0.95],
    [-9.93, -10.21],
  ]) {
    obstacles.push(broadleaf(shapes, x, z))
  }
  for (const [x, z, size] of [
    [-6.42, 6.8, 0.91],
    [-6.93, 6.23, 0.42],
    [-10.31, 6.47, 0.74],
    [-1.63, 9.48, 0.8],
    [3.54, 7.36, 0.94],
    [4.08, 7.09, 0.41],
    [9.46, 6.04, 0.77],
    [-9.58, -6.76, 0.66],
    [7.83, -6.57, 0.75],
    [8.22, -6.16, 0.42],
    [6.13, -10.24, 0.82],
  ]) {
    rocks.push(boulder(shapes, x, z, size))
  }
  // Distribuição independente da semente original do posto.
  let seed = 137
  const occupied = obstacles.concat(rocks, container)
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  shapes.group('grass', false)
  for (let i = 0; i < 450; i++) {
    const x = (random() * 2 - 1) * (edge - 0.23),
      z = (random() * 2 - 1) * (edge - 0.23)
    if (Math.max(Math.abs(x), Math.abs(z)) < 6.52 || Math.abs(z - roadZ) < 2) continue
    if (
      Math.abs(x - clearing.x) < clearing.width / 2 + 0.28 &&
      Math.abs(z - clearing.z) < clearing.depth / 2 + 0.28
    )
      continue
    if (shoreDistance(x, z) < 0.32 || pathDistance(x, z) < 0.52) continue
    if (
      occupied.some((o) =>
        'radius' in o
          ? Math.hypot(x - o.x, z - o.z) < o.radius * 0.7
          : Math.abs(x - o.x) < o.width / 2 + 0.1 && Math.abs(z - o.z) < o.depth / 2 + 0.1,
      )
    )
      continue
    const y = groundHeight(x, z)
    const color = i % 4 ? '#75784d' : '#a99565'
    shapes.bend(y)
    for (const sign of [-1, 0, 1]) {
      shapes.cylinder(
        color,
        x + sign * 0.068,
        y + 0.082,
        z,
        0.107,
        0.2 + random() * 0.23,
        0,
        4,
      ).rotation.z = -sign * 0.47
    }
    if (i % 7 === 0) shapes.cylinder('#b6a687', x, y + 0.31, z, 0.045, 0.052, 0.083, 5)
  }
}
