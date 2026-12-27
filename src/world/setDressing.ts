import type { Shapes } from '../graphics/shapes.ts'
import { chip, pick, seededRandom, weathered } from '../graphics/weathering.ts'
import { clearing, container, edge, house, pathDistance, roadZ, truckPosition } from './layout.ts'
import type { Obstacle } from './movement.ts'
import { groundHeight } from './terrain.ts'

export function asphaltDetails(shapes: Shapes) {
  const random = seededRandom(739)
  const { box, facet } = shapes
  shapes.group('road-weathering', false)
  for (let i = 0; i < 43; i++) {
    const x = (random() * 2 - 1) * (edge - 0.7)
    const z = roadZ + (random() * 2 - 1) * 1.18
    chip(
      shapes,
      pick(['#635c54', '#686058', '#57514b', '#756c5f'], random()),
      x,
      0.0778,
      z,
      0.16 + random() * 1.24,
      0.15 + random() * 0.42,
      'xz',
      random() - 0.5,
    )
  }
  for (const [x, z, direction] of [
    [-8.6, -4.7, 1],
    [-5.3, -1.9, -1],
    [1.16, -2.04, -1],
    [4.6, -4.68, 1],
    [7.55, -2.07, -1],
    [9.5, -4.65, 1],
  ]) {
    let px = x
    let pz = z
    for (let i = 0; i < 6; i++) {
      const nextX = px + (random() - 0.5) * 0.6
      const nextZ = pz + direction * (0.12 + random() * 0.17)
      const y = 0.079
      const w = 0.024 - i * 0.0022
      facet(
        '#47413b',
        [px - w, y, pz, px + w, y, pz, nextX - w * 0.7, y, nextZ, nextX + w * 0.7, y, nextZ],
        direction > 0 ? [0, 1, 2, 2, 1, 3] : [2, 1, 0, 3, 1, 2],
      )
      if (i % 2 === 1) {
        const side = i === 3 ? -1 : 1
        box('#49433b', px + side * 0.14, y, pz + direction * 0.09, 0.32, 0.003, w).rotation.y =
          -side * direction * 0.57
      }
      px = nextX
      pz = nextZ
    }
  }

  for (let i = -7; i <= 7; i++) {
    const center = i * 1.48
    for (let j = -2; j <= 2; j++) {
      if (random() < 0.18) continue
      box(
        pick(['#b7a17b', '#a88e64', '#c2ac83', '#81735d'], random()),
        center + j * 0.167,
        0.081,
        roadZ + (random() - 0.5) * 0.022,
        0.11 + random() * 0.07,
        0.006,
        0.07 + random() * 0.022,
      )
    }
  }
  for (const sign of [-1, 1]) {
    for (let i = -13; i <= 13; i++) {
      if (random() < 0.13) continue
      box(
        pick(['#b6aa91', '#a99b81', '#8d806f'], random()),
        i * 0.81,
        0.081,
        roadZ + sign * 1.36,
        0.68 + random() * 0.135,
        0.005,
        0.05 + random() * 0.014,
      )
    }
  }
  const { x, z } = truckPosition
  for (const lane of [-0.59, 0.65])
    for (const [offset, length, angle] of [
      [-3.69, 1.22, -0.04],
      [-2.79, 0.49, -0.09],
      [-2.3, 0.29, -0.13],
    ])
      chip(shapes, '#4b4640', x + offset, 0.079, z + lane, length, 0.09, 'xz', angle)
  for (const [dx, dz, width] of [
    [1.38, 0.04, 0.7],
    [1.75, 0.24, 0.35],
    [1.94, 0.37, 0.16],
  ])
    chip(shapes, '#45433b', x + dx, 0.0795, z + dz, width, width * 0.68, 'xz', -0.21)
}

// As bordas da via, a fachada e as paredes acumulam detritos; as rotas ficam abertas.
const pockets = [
  [-8.25, -1.46, 0.66],
  [-7.4, -5.06, 0.9],
  [-2.24, -2.36, 0.52],
  [2.7, -4.93, 0.68],
  [4.15, -2.05, 0.55],
  [8.1, -4.91, 0.75],
  [9.18, -1.58, 0.6],
  [-7.0, 1.57, 0.55],
  [-9.62, -1.17, 0.7],
  [-5.65, -7.15, 0.52],
  [-5.98, -9.65, 0.48],
  [-3.8, -0.3, 0.58],
]

export function dressWorld(shapes: Shapes, obstacles: readonly Obstacle[]) {
  const { box, cylinder, facet, group, bend } = shapes
  const random = seededRandom(371)
  group('salvage', false)
  for (const [x, z, radius] of pockets) {
    for (let i = 0; i < 17; i++) {
      const angle = random() * Math.PI * 2
      const r = Math.sqrt(random()) * radius
      const px = x + Math.cos(angle) * r
      const pz = z + Math.sin(angle) * r
      const y = groundHeight(px, pz)
      const roll = random()
      if (i === 0 || (i === 3 && x < 0)) {
        cylinder('#4f554a', px, y + 0.09, pz, 0.28, 0.2, 0.1, 5).rotation.z = 0.28
        cylinder('#716d59', px + 0.03, y + 0.206, pz, 0.055, 0.05, 0.03, 4)
      } else if (i < 5) {
        box(
          pick(weathered.timber, roll),
          px,
          y + 0.042,
          pz,
          0.22 + random() * 0.49,
          0.065,
          0.09 + random() * 0.13,
        ).rotation.y = angle
      } else if (i < 10) {
        box(
          pick(weathered.rust, roll),
          px,
          y + 0.033,
          pz,
          0.1 + random() * 0.13,
          0.05,
          0.08 + random() * 0.06,
        ).rotation.y = angle
      } else if (i < 13) {
        chip(shapes, '#b9ac90', px, y + 0.027, pz, 0.14, 0.11, 'xz', roll - 0.5)
      } else {
        cylinder(
          pick(weathered.stone, roll),
          px,
          y + 0.025,
          pz,
          0.07 + random() * 0.1,
          0.065,
          0.05,
          5,
        ).rotation.z = 0.36
      }
    }
  }

  group('roadside-growth', false)
  for (const [x, z, spread] of [
    ...pockets,
    [-10.15, -1.85, 0.62],
    [-6.27, -2.01, 0.75],
    [4.85, -4.89, 0.86],
    [6.44, -5.09, 0.75],
    [10.44, -4.72, 0.48],
    [7.1, -1.91, 0.75],
    [1.25, -2.21, 0.32],
    [7.01, 5.88, 0.64],
    [9.88, 5.39, 0.65],
    [-9.42, 2.11, 0.72],
    [-6.06, -8.01, 0.37],
    [-4.99, -7.12, 0.45],
    [-3.76, -1.58, 0.71],
    [0.86, -4.94, 0.63],
    [-1.46, -4.93, 0.73],
    [6.85, 3.83, 0.33],
    [8.05, 6.45, 0.67],
    [10.26, 1.65, 0.51],
    [4.53, 3.15, 0.5],
    [-5.27, 2.65, 0.73],
    [4.51, -8.69, 0.62],
  ]) {
    for (let i = 0; i < 31; i++) {
      const angle = random() * Math.PI * 2
      const r = Math.sqrt(random()) * spread
      const px = x + Math.cos(angle) * r
      const pz = z + Math.sin(angle) * r
      // Folhas e movimento pelo vento podem avançar além do centro da moita.
      if (
        [container, house].some(
          ({ x, z, width, depth }) =>
            Math.abs(px - x) < width / 2 + 0.45 && Math.abs(pz - z) < depth / 2 + 0.45,
        )
      )
        continue
      if (
        Math.abs(px - clearing.x) < clearing.width / 2 &&
        Math.abs(pz - clearing.z) < clearing.depth / 2
      )
        continue
      if (
        pathDistance(px, pz) < 0.35 ||
        obstacles.some((o) =>
          'radius' in o
            ? Math.hypot(px - o.x, pz - o.z) < o.radius
            : Math.abs(px - o.x) < o.width / 2 && Math.abs(pz - o.z) < o.depth / 2,
        )
      )
        continue
      const y = groundHeight(px, pz)
      const height = (0.17 + random() * 0.49) * (Math.abs(pz - roadZ) < 1.4 ? 0.45 : 1)
      const colors = random() < 0.48 ? weathered.straw : weathered.olive
      bend(y)
      const vertices: number[] = []
      const indices: number[] = []
      for (let blade = 0; blade < 7; blade++) {
        const a = random() * Math.PI * 2
        const dx = Math.cos(a),
          dz = Math.sin(a)
        const spread = 0.025 + random() * 0.12
        const width = 0.009 + random() * 0.012
        const h = height * (0.47 + random() * 0.53)
        const bx = px + dx * spread * 0.42,
          bz = pz + dz * spread * 0.42
        const k = vertices.length / 3
        const triangle = [
          bx - dz * width,
          y,
          bz + dx * width,
          bx + dz * width,
          y,
          bz - dx * width,
          bx + dx * spread,
          y + h,
          bz + dz * spread,
        ]
        vertices.push(...triangle, ...triangle)
        indices.push(k, k + 1, k + 2, k + 5, k + 4, k + 3)
      }
      facet(pick(colors, random()), vertices, indices)
      if (i % 5 === 0 && height > 0.28) {
        cylinder('#75724e', px, y + height * 0.53, pz, 0.018, height * 1.06, 0.011, 4)
        cylinder(
          pick(['#b5a482', '#a57463', '#c8bca1'], random()),
          px,
          y + height * 1.07,
          pz,
          0.045,
          0.029,
          0.07,
          5,
        )
      }
      if ((i === 8 || i === 24) && Math.abs(pz - roadZ) > 1.75) {
        for (let leaf = 0; leaf < 3; leaf++) {
          cylinder(
            pick(weathered.olive, random()),
            px + (leaf - 1) * 0.12,
            y + 0.16 + random() * 0.1,
            pz + (random() - 0.5) * 0.24,
            0.32,
            0.27,
            0.13,
            5,
          ).rotation.z = (leaf - 1) * 0.26
        }
      }
    }
  }
}
