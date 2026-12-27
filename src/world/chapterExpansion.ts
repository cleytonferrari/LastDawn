import {
  buildCampsite,
  buildFuelStation,
  buildWorkshop,
  buildWreck,
} from '../entities/chapterSites.ts'
import { pine } from '../entities/vegetation.ts'
import type { Shapes } from '../graphics/shapes.ts'
import { paintStencil } from '../graphics/stencil.ts'
import { chip, pick, seededRandom, weathered } from '../graphics/weathering.ts'
import { edge, mapBounds, roadZ } from './layout.ts'
import type { Obstacle } from './movement.ts'
import { groundHeight } from './terrain.ts'
import type { Overhead } from './traversal.ts'
import { fieldNotes, shelter } from './fieldNotes.ts'

function destinationSign(shapes: Shapes, obstacles: Obstacle[], overhead: Overhead[]) {
  const { box, group } = shapes
  const x = 20.15,
    z = -1.06
  group('road-destination-sign')
  for (const dx of [-0.72, 0.72]) {
    obstacles.push({ x: x + dx, z, width: 0.12, depth: 0.13 })
    box('#695b48', x + dx, 1, z, 0.12, 2, 0.13)
  }
  const panel = { x, z: z - 0.087, width: 1.93, depth: 0.065, bottom: 1.3 }
  overhead.push(panel)
  box('#77735d', panel.x, panel.bottom + 0.38, panel.z, panel.width, 0.76, panel.depth)
  box('#56664d', x, 1.68, z - 0.125, 1.85, 0.69, 0.026)
  paintStencil(shapes, 'VILA NOVA', { x, y: 1.94, z: z - 0.142 }, 0.05, '#cfbf98', -1)
  paintStencil(shapes, '24 KM', { x: x - 0.23, y: 1.61, z: z - 0.142 }, 0.044, '#cfbf98', -1)
  box('#cfbf98', x + 0.46, 1.52, z - 0.142, 0.38, 0.044, 0.009)
  for (const sign of [-1, 1])
    box('#cfbf98', x + 0.59, 1.52 + sign * 0.048, z - 0.142, 0.15, 0.039, 0.009).rotation.z =
      -sign * 0.72
  chip(shapes, '#81765b', x - 0.83, 1.49, z - 0.14, 0.21, 0.2, 'xy', -0.35)
}

export function buildChapterExpansion(shapes: Shapes, obstacles: Obstacle[], overhead: Overhead[]) {
  buildWorkshop(shapes, obstacles)
  buildFuelStation(shapes, obstacles)
  buildCampsite(shapes, obstacles)
  buildWreck(shapes, obstacles)
  destinationSign(shapes, obstacles, overhead)

  const { box, group, cylinder, bend } = shapes
  const { x: sx, z: sz, width: sw, depth: sd } = shelter
  const bottom = groundHeight(sx, sz) + 1.46
  group('field-shelter-roof')
  overhead.push({ ...shelter, bottom, manualCrouch: true })
  box('#6f6854', sx, bottom + 0.085, sz, sw, 0.17, sd)
  for (let i = -3; i <= 3; i++) box('#82735a', sx + i * 0.23, bottom + 0.178, sz, 0.034, 0.026, sd)
  for (const sign of [-1, 1]) {
    const wall = { x: sx + sign * (sw / 2 - 0.06), z: sz, width: 0.12, depth: sd }
    group(sign < 0 ? 'field-shelter-left' : 'field-shelter-right')
    obstacles.push(wall)
    box('#726350', wall.x, bottom / 2, sz, wall.width, bottom, sd)
  }
  const back = { x: sx, z: sz + sd / 2 - 0.055, width: sw, depth: 0.11 }
  group('field-shelter-back')
  obstacles.push(back)
  box('#6d5e4b', back.x, bottom / 2, back.z, back.width, bottom, back.depth)
  group('shelter-supplies-box')
  box('#635542', sx - 0.32, 0.18, sz + 0.61, 0.59, 0.34, 0.24)
  box('#947c57', sx - 0.32, 0.36, sz + 0.61, 0.62, 0.047, 0.27)
  box('#a6997e', sx - 0.32, 0.271, sz + 0.475, 0.17, 0.077, 0.014)
  box('#635542', sx + 0.2, 0.18, sz + 0.61, 0.33, 0.34, 0.24)
  for (const {
    id,
    point: { x, y, z },
  } of fieldNotes) {
    if (id === 'house-photo') continue
    group(id, false)
    if (id === 'workshop-log') {
      box('#cdc0a2', x, y, z - 0.018, 0.22, 0.27, 0.032).rotation.z = -0.11
      for (const dy of [-0.056, 0, 0.056])
        box('#7d725a', x, y + dy, z - 0.037, 0.142, 0.015, 0.008).rotation.z = -0.11
    } else {
      box('#c9b99b', x, y, z, 0.21, 0.023, 0.16).rotation.y = -0.22
      box('#8e8063', x + 0.01, y + 0.013, z, 0.13, 0.004, 0.039).rotation.y = -0.22
    }
  }
  const random = seededRandom(229)
  group('east-road-weathering', false)
  for (let x = 11.84; x < mapBounds.maxX - 0.3; x += 1.48) {
    for (let i = -2; i <= 2; i++) {
      if (random() > 0.23)
        box('#aa936c', x + i * 0.18, 0.081, roadZ, 0.13 + random() * 0.05, 0.006, 0.085)
    }
    const z = roadZ + (random() - 0.5) * 2.68
    chip(shapes, '#554e46', x - 0.19, 0.078, z, 0.35 + random() * 0.73, 0.19, 'xz', random() - 0.5)
  }
  for (const sign of [-1, 1]) {
    for (let x = 11.34; x < mapBounds.maxX - 0.34; x += 0.81) {
      if (random() > 0.13)
        box('#a79b81', x, 0.081, roadZ + sign * 1.36, 0.66 + random() * 0.12, 0.005, 0.045)
    }
  }
  for (const [x, z, height] of [
    [11.9, -8.9, 2.65],
    [14.75, -9.45, 2.12],
    [17.04, -9.78, 3.07],
    [21.4, -9.46, 2.32],
    [11.77, 6.25, 2.41],
    [13.05, 8.32, 3.16],
    [15.93, 7.52, 2.63],
    [16.93, 9.52, 3.9],
    [18.95, 6.56, 3.4],
    [21.33, 7.92, 2.84],
    [20.34, 3.47, 2.7],
    [18.59, 2.2, 1.82],
  ])
    obstacles.push(pine(shapes, x, z, height))

  group('east-verges', false)
  for (const [x, z, radius] of [
    [11.8, -5.27, 0.53],
    [13.8, -7.98, 0.74],
    [15.85, -5.48, 0.62],
    [16.18, -9.03, 0.93],
    [20.22, -9.56, 0.78],
    [21.81, -6.54, 0.54],
    [12.25, -1.16, 0.44],
    [16.92, -1.02, 0.44],
    [18.13, -1.32, 0.54],
    [21.3, -0.67, 0.66],
    [17.48, 2.61, 0.79],
    [11.6, 3.33, 0.47],
    [12.83, 6.15, 0.62],
    [16.36, 4.95, 0.54],
    [18.75, 7.3, 0.97],
    [13.81, 9.68, 0.9],
    [19.7, 9.9, 1.1],
    [21.2, 5.15, 0.87],
  ]) {
    for (let i = 0; i < 17; i++) {
      const a = random() * 2 * Math.PI
      const r = Math.sqrt(random()) * radius
      const px = Math.max(edge + 0.05, x + Math.cos(a) * r)
      const pz = z + Math.sin(a) * r
      const y = groundHeight(px, pz)
      const height = 0.09 + random() * 0.28
      bend(y)
      cylinder(
        pick(weathered.olive, random()),
        px,
        y + height * 0.4,
        pz,
        0.05 + height * 0.2,
        height,
        0,
        4,
      ).rotation.z = (random() - 0.5) * 1.1
      if (i % 4 === 0) {
        bend()
        const size = 0.08 + random() * 0.21
        cylinder(
          pick(weathered.stone, random()),
          px,
          y + 0.026,
          pz,
          size,
          0.06,
          size * 0.72,
          5,
        ).rotation.y = a
      }
    }
  }
}
