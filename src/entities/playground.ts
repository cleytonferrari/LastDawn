import type { Shapes } from '../graphics/shapes.ts'
import { paintStencil } from '../graphics/stencil.ts'
import { chip } from '../graphics/weathering.ts'
import { playgroundNote } from '../world/fieldNotes.ts'
import { playgroundSlide, playgroundSwing, swingSeatOffsets } from '../world/layout.ts'
import { rungs } from '../world/contacts.ts'
import type { Obstacle } from '../world/movement.ts'
import { groundHeight } from '../world/terrain.ts'

export function buildPlayground(shapes: Shapes, obstacles: Obstacle[]) {
  const { box, cylinder, group } = shapes
  const { x, z } = playgroundSwing
  const floor = groundHeight(x, z)
  const timber = '#80674d'
  const wornWood = '#a28964'
  group('playground-swing-frame')
  box(timber, x, floor + 2.03, z, 2.42, 0.17, 0.17)
  for (const dx of [-1.06, 1.06]) {
    for (const sign of [-1, 1]) {
      const post = { x: x + dx, z: z + sign * 0.51, width: 0.17, depth: 0.17 }
      const base = groundHeight(post.x, post.z)
      const rise = floor + 2.03 - base
      obstacles.push(post)
      box('#797769', post.x, base + 0.05, post.z, 0.25, 0.16, 0.24)
      box(
        timber,
        post.x,
        base + rise / 2,
        z + sign * 0.255,
        0.15,
        Math.hypot(rise, 0.51),
        0.15,
      ).rotation.x = -sign * Math.atan2(0.51, rise)
    }
    box(wornWood, x + dx, floor + 0.74, z, 0.102, 0.105, 0.82)
  }

  group(playgroundNote.id)
  const plaque = playgroundNote.point
  box('#9b815b', plaque.x, floor + plaque.y, plaque.z, 0.47, 0.122, 0.042)
  paintStencil(
    shapes,
    'LIA 7',
    { x: plaque.x, y: floor + 2.048, z: plaque.z - 0.023 },
    0.025,
    '#4b3d32',
    -1,
  )

  group('playground-swing-seat')
  const rope = '#88765c'
  const seatHeight = 0.52
  for (const dx of [-0.76, -0.26])
    box(rope, x + dx, floor + (seatHeight + 1.99) / 2, z, 0.032, 1.99 - seatHeight, 0.032)
  box(wornWood, x + swingSeatOffsets[0], floor + seatHeight, z, 0.59, 0.071, 0.32)
  obstacles.push({ x: x + swingSeatOffsets[0], z, width: 0.59, depth: 0.32 })

  group('playground-swing-loose')
  box(rope, x + 0.25, floor + 1.28, z, 0.03, 1.43, 0.03)
  box('#887155', x + swingSeatOffsets[1], floor + 0.42, z, 0.59, 0.066, 0.31).rotation.z = -0.58
  box('#9a896d', x + 0.78, floor + 1.79, z, 0.028, 0.4, 0.026).rotation.z = 0.14
  obstacles.push({ x: x + swingSeatOffsets[1], z, width: 0.56, depth: 0.33 })

  group('playground-slide')
  const { x: slideX, deckZ, height, run: slideRun, drop } = playgroundSlide
  obstacles.push({ x: slideX, z: deckZ - 0.6, width: 0.66, depth: 2.32 })
  const slideFloor = groundHeight(slideX, deckZ)
  const deckY = slideFloor + height
  const tilt = -Math.atan2(drop, slideRun)
  const rampLength = Math.hypot(drop, slideRun)
  box('#a68a50', slideX, deckY, deckZ + 0.13, 0.68, 0.086, 0.48)
  box(
    '#b49a5b',
    slideX,
    deckY - drop / 2,
    deckZ - slideRun / 2,
    0.59,
    0.074,
    rampLength,
  ).rotation.x = tilt
  box('#8b784e', slideX, slideFloor + 0.133, deckZ - slideRun - 0.1, 0.59, 0.049, 0.29)
  for (const dx of [-0.317, 0.317]) {
    box(
      '#927943',
      slideX + dx,
      deckY - drop / 2 + 0.065,
      deckZ - slideRun / 2,
      0.045,
      0.1,
      rampLength,
    ).rotation.x = tilt
    box('#666657', slideX + dx, slideFloor + 0.57, deckZ + 0.41, 0.073, 1.27, 0.073)
    box('#776652', slideX + dx, slideFloor + 0.54, deckZ - 0.065, 0.084, 1.09, 0.081)
  }
  const ladder = rungs.slide
  for (let step = 0; step < ladder.count - 1; step++)
    box(
      '#8f764a',
      slideX,
      slideFloor + ladder.first + step * ladder.spacing,
      deckZ + 0.41,
      0.65,
      ladder.thickness,
      0.09,
    )
  chip(shapes, '#7a6b51', slideX - 0.09, deckY + 0.045, deckZ + 0.16, 0.16, 0.11, 'xz', 0.24)

  group('playground-bench')
  const bench = { x: x + 0.82, z: z + 1.04, width: 1.09, depth: 0.39 }
  obstacles.push(bench)
  box('#978163', bench.x, floor + 0.36, bench.z, bench.width, 0.085, bench.depth)
  for (const dx of [-0.38, 0.38]) box(timber, bench.x + dx, floor + 0.17, bench.z, 0.13, 0.34, 0.33)
  box('#c5af86', bench.x - 0.27, floor + 0.419, bench.z, 0.24, 0.024, 0.18).rotation.y = -0.23
  for (const dx of [-0.31, -0.27, -0.22])
    cylinder('#9d805a', bench.x + dx, floor + 0.445, bench.z - 0.015, 0.028, 0.024, 0.019, 5)
  box('#a06d56', bench.x + 0.44, floor + 0.365, bench.z - 0.189, 0.09, 0.052, 0.032)
  box('#a06d56', bench.x + 0.46, floor + 0.306, bench.z - 0.204, 0.043, 0.147, 0.014).rotation.z =
    0.24
}
