import { pick, seededRandom, weathered, chip } from '../graphics/weathering.ts'
import type { Shapes } from '../graphics/shapes.ts'
import { paintStencil } from '../graphics/stencil.ts'
import {
  campsite,
  campFire,
  chapterSites,
  fuelPump,
  fuelStation,
  fuelTank,
  wreck,
  workbench,
  workshop,
  workshopDoor,
  workshopFloor,
} from '../world/layout.ts'
import type { Obstacle } from '../world/movement.ts'
import { roomWalls } from '../world/roomLayout.ts'
import { buildRoomBase, roomBaseHeight } from './roomBase.ts'

const steel = '#575a50'
const timber = '#665244'

export function buildWorkshop(shapes: Shapes, obstacles: Obstacle[]) {
  const { box, group } = shapes
  const { x, z, width, depth } = workshop
  const wallHeight = 2.2
  const opening = 1.52
  const walls = roomWalls(workshop, opening)
  group('workshop-floor', false)
  box('#8d8170', x, workshopFloor - 0.03, z, width, 0.06, depth)
  for (const sign of [-1, 1])
    for (const dz of [-0.95, -0.63, -0.33, 0.04])
      box('#a78a50', x + sign * 0.67, workshopFloor + 0.003, z + dz, 0.055, 0.004, 0.24)
  buildRoomBase(
    shapes,
    'workshop',
    walls,
    { ...workshopDoor, width: opening },
    workshopFloor,
    '#6e6558',
    '#a8967b',
  )
  const base = workshopFloor + roomBaseHeight
  for (const [name, parts] of [
    ['left', [walls.left]],
    ['right', [walls.right]],
    ['back', [walls.back]],
    ['front', walls.front],
  ] as const) {
    group(`workshop-wall-${name}`)
    for (const part of parts) {
      obstacles.push(part)
      box(
        '#827665',
        part.x,
        (wallHeight + base) / 2,
        part.z,
        part.width,
        wallHeight - base,
        part.depth,
      )
      for (const y of [0.2, 0.61, 1.02, 1.43, 1.84])
        box('#726653', part.x, y, part.z, part.width + 0.022, 0.023, part.depth + 0.022)
    }
    if (name === 'front') {
      const front = walls.front[0].z
      box(timber, x, 2.09, front, opening + 0.2, 0.24, 0.19)
      for (const sign of [-1, 1] as const) {
        box(steel, x, 2.09, front + sign * 0.11, 1.42, 0.25, 0.035)
        paintStencil(
          shapes,
          'OFICINA',
          { x, y: 2.184, z: front + sign * 0.132 },
          0.047,
          '#d6c099',
          sign,
        )
      }
      for (const y of [1.88, 1.93, 1.98])
        box('#696858', x, y, front + 0.054, opening + 0.06, 0.047, 0.064)
      for (const sign of [-1, 1])
        box(steel, x + sign * (opening / 2 + 0.035), 1.01, front + 0.02, 0.065, 1.98, 0.105)
    }
  }
  group('workshop-roof')
  for (const sign of [-1, 1]) {
    const roofZ = z + sign * 0.88
    box('#635b4f', x, 2.4, roofZ, width + 0.34, 0.1, 1.89).rotation.x = sign * 0.24
    for (let i = -7; i <= 7; i++) {
      const tone = i % 3 === 0 ? '#876a56' : '#746452'
      box(tone, x + i * 0.3, 2.458, roofZ, 0.032, 0.034, 1.87).rotation.x = sign * 0.24
    }
    const end = z + (sign * depth) / 2
    box('#524e43', x, 2.179, z + sign * 1.785, width + 0.32, 0.12, 0.07)
    box(timber, x, 2.23, end, width, 0.12, 0.14)
  }
  box(steel, x, 2.65, z, width + 0.34, 0.066, 0.16)
  box('#554a3e', x - 1.39, 2.73, z + 0.41, 0.24, 0.52, 0.24)

  group('workshop-bench')
  obstacles.push(workbench)
  const { x: bx, z: bz, width: bw, depth: bd } = workbench
  box('#9a805e', bx, workbench.y - 0.07, bz, bw, 0.14, bd)
  box('#75634e', bx, 0.35, bz, bw - 0.12, 0.065, bd - 0.11)
  for (const dx of [-0.68, 0.68])
    for (const dz of [-0.22, 0.22]) box(timber, bx + dx, 0.49, bz + dz, 0.105, 0.91, 0.1)
  box(steel, bx - 0.63, 1.09, bz - 0.19, 0.27, 0.14, 0.24)
  box('#79705d', bx - 0.63, 1.19, bz - 0.19, 0.31, 0.075, 0.16)
  box('#5b5545', bx + 0.2, 1.025, bz, 0.66, 0.015, 0.32)
  box('#a18452', bx, 0.98, bz - bd / 2 - 0.006, 0.92, 0.055, 0.018)
  box('#555449', bx, 1.42, z + depth / 2 - 0.13, 1.2, 0.45, 0.08)
  for (const [dx, angle, length] of [
    [-0.33, -0.23, 0.24],
    [0.11, 0.1, 0.32],
    [0.36, 0.28, 0.19],
  ]) {
    const boardZ = z + depth / 2 - 0.19
    box('#a09b85', bx + dx, 1.43, boardZ, 0.033, length, 0.03).rotation.z = angle
    box('#9b7855', bx + dx, 1.43 - length * 0.39, boardZ - 0.012, 0.066, 0.079, 0.034)
  }
  const cabinet = { x: x - 1.66, z: z + 0.93, width: 0.64, depth: 0.68 }
  group('workshop-cabinet')
  obstacles.push(cabinet)
  box('#625f4f', cabinet.x, 0.76, cabinet.z, cabinet.width, 1.47, cabinet.depth)
  for (const y of [0.27, 0.57, 0.87, 1.17]) {
    box('#797662', cabinet.x, y, cabinet.z - 0.35, 0.56, 0.26, 0.04)
    box(steel, cabinet.x, y + 0.07, cabinet.z - 0.38, 0.14, 0.029, 0.045)
  }
  group('workshop-lamp')
  box(steel, workbench.x, 2.15, workbench.z - 0.44, 1.15, 0.09, 0.2)
  box('#888375', workbench.x, 2.098, workbench.z - 0.44, 0.95, 0.035, 0.13)
  group('workshop-lamp-lit', false)
  box('#f9d99c', workbench.x, 2.074, workbench.z - 0.44, 0.95, 0.025, 0.13)
}

export function buildCampsite(shapes: Shapes, obstacles: Obstacle[]) {
  const { box, cylinder, group } = shapes
  const { x, z } = campsite
  group('camp-tent')
  obstacles.push({ x, z: z + 0.47, width: 1.87, depth: 1.7 })
  for (const sign of [-1, 1]) {
    box(
      sign < 0 ? '#887f57' : '#777653',
      x + sign * 0.47,
      0.71,
      z + 0.47,
      1.43,
      0.045,
      1.8,
    ).rotation.z = -sign * 0.79
  }
  box(timber, x, 0.63, z - 0.45, 0.075, 1.25, 0.075)
  box(timber, x, 0.63, z + 1.39, 0.075, 1.25, 0.075)
  box('#4e483e', x, 1.2, z + 0.47, 0.07, 0.065, 2)
  box('#696b51', x - 0.26, 0.09, z + 0.2, 0.51, 0.17, 1.22)
  cylinder('#a49570', x - 0.26, 0.15, z + 0.68, 0.26, 0.49, 0.25, 8).rotation.z = Math.PI / 2
  for (const dz of [-0.13, 0.01, 0.24]) box('#5b5948', x - 0.26, 0.176, z + dz, 0.44, 0.012, 0.023)
  // Uma emenda e a ripa apoiada deixam à vista o reparo interrompido.
  box('#a5976c', x + 0.62, 0.55, z - 0.08, 0.26, 0.023, 0.39).rotation.z = -0.79
  box('#7c6449', x + 0.96, 0.32, z + 0.22, 0.067, 0.66, 0.091).rotation.z = 0.39
  shapes.bend(0.44)
  box('#8f835c', x - 0.27, 0.71, z - 0.456, 0.22, 0.34, 0.033).rotation.z = -0.64
  box('#817755', x - 0.21, 0.91, z - 0.445, 0.11, 0.25, 0.038).rotation.z = -0.64
  const hammer = chapterSites['camp-hammer']
  const crateZ = hammer.z + 0.71
  group('camp-supply-crate')
  obstacles.push({ x: hammer.x, z: crateZ, width: 0.64, depth: 0.56 })
  box(timber, hammer.x, 0.24, crateZ, 0.64, 0.46, 0.56)
  box('#9a805e', hammer.x, 0.475, crateZ, 0.68, 0.04, 0.58)
  for (const dx of [-0.23, 0.23]) box('#6c5a43', hammer.x + dx, 0.51, crateZ, 0.07, 0.05, 0.6)
  group('camp-fire-ring', false)
  const { x: fireX, z: fireZ } = campFire
  cylinder('#574a3d', fireX, 0.014, fireZ, 0.71, 0.018, 0.69, 9)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    cylinder(
      weathered.stone[i % 4],
      fireX + 0.35 * Math.cos(a),
      0.057,
      fireZ + 0.35 * Math.sin(a),
      0.19,
      0.1,
      0.13,
      5,
    ).rotation.y = a
  }
  for (const angle of [-0.6, 0.8])
    box('#3e3830', fireX, 0.054, fireZ, 0.44, 0.065, 0.073).rotation.y = angle
  cylinder('#48483e', fireX + 0.24, 0.12, fireZ + 0.22, 0.3, 0.15, 0.24, 8)
  cylinder('#6b6752', fireX + 0.24, 0.199, fireZ + 0.22, 0.31, 0.025, 0.31, 8)
  box('#4a4538', fireX + 0.24, 0.223, fireZ + 0.22, 0.065, 0.029, 0.043)
  group('camp-fire-lit', false)
  cylinder('#ac5e38', fireX, 0.168, fireZ, 0.245, 0.23, 0.024, 5).rotation.z = 0.18
  cylinder('#d4984d', fireX - 0.09, 0.215, fireZ - 0.035, 0.155, 0.32, 0, 5).rotation.z = -0.2
  cylinder('#dbaf68', fireX + 0.038, 0.104, fireZ + 0.035, 0.16, 0.121, 0.03, 4)
}

export function buildWreck(shapes: Shapes, obstacles: Obstacle[]) {
  const { box, cylinder, group } = shapes
  const { x, z, width, depth } = wreck
  obstacles.push(wreck)
  group('salvage-wreck')
  box('#535744', x, 0.47, z, width, 0.39, depth)
  box('#666950', x - 0.22, 0.98, z, 1.6, 0.11, 1.25).rotation.z = -0.08
  for (const sign of [-1, 1]) {
    const sideZ = z + sign * 0.62
    box('#777757', x - 0.88, 0.8, sideZ, 0.09, 0.43, 0.1).rotation.z = -0.16
    box('#676953', x + 0.58, 0.79, sideZ, 0.095, 0.42, 0.09).rotation.z = 0.22
    for (const dx of [-1.05, 1.03]) {
      const tireZ = z + sign * 0.73
      obstacles.push({ x: x + dx, z: tireZ, width: 0.62, depth: 0.24 })
      cylinder('#3b3931', x + dx, 0.31, tireZ, 0.62, 0.24, 0.59, 9).rotation.x = Math.PI / 2
      cylinder('#785b46', x + dx, 0.31, z + sign * 0.858, 0.31, 0.026).rotation.x = Math.PI / 2
    }
    box('#8d634e', x - 1.58, 0.51, z + sign * 0.52, 0.09, 0.13, 0.28)
  }
  box('#444038', x + 1.15, 0.693, z, 0.68, 0.09, 1.18)
  box('#79604e', x + 1.24, 0.84, z - 0.39, 0.71, 0.09, 0.43).rotation.z = 0.38
  box('#4a473a', x + 1.61, 0.34, z, 0.13, 0.13, 1.38)
  const random = seededRandom(501)
  for (let i = 0; i < 18; i++) {
    const dz = i % 2 ? -1 : 1
    chip(
      shapes,
      pick(weathered.rust, random()),
      x + (random() - 0.5) * 2.85,
      0.39 + random() * 0.2,
      z + dz * (depth / 2 + 0.003),
      0.12 + random() * 0.25,
      0.09,
      'xy',
      0.3,
    )
  }
}

export function buildFuelStation(shapes: Shapes, obstacles: Obstacle[]) {
  const { box, cylinder, group } = shapes
  const { x, z, width, depth } = fuelStation
  group('fuel-forecourt', false)
  box('#a29982', x, 0.007, z, width, 0.018, depth)
  for (const dx of [-1.46, 0, 1.46]) box('#807867', x + dx, 0.018, z, 0.024, 0.009, depth)
  for (const dz of [-0.26, 0.12, 0.41])
    chip(shapes, '#696154', x - 0.62 + dz * 0.8, 0.021, z + dz, 0.48 - dz * 0.3, 0.26, 'xz', 0.4)
  for (const dx of [-1.87, 1.87]) {
    for (const dz of [-1.31, 1.31]) {
      group('fuel-column')
      const post = { x: x + dx, z: z + dz, width: 0.18, depth: 0.18 }
      obstacles.push(post)
      box(steel, post.x, 1.24, post.z, 0.18, 2.45, 0.18)
      box('#a18455', post.x, 0.22, post.z, 0.204, 0.16, 0.204)
    }
  }
  group('fuel-canopy')
  box('#6b6655', x, 2.5, z, width + 0.33, 0.18, depth + 0.25)
  for (const dz of [-1, 1] as const) {
    box('#93614d', x, 2.54, z + dz * (depth / 2 + 0.13), width + 0.33, 0.25, 0.09)
    box('#b5a078', x, 2.51, z + dz * (depth / 2 + 0.185), width + 0.33, 0.048, 0.026)
    const fascia = z + dz * (depth / 2 + 0.189)
    box('#605747', x, 2.56, fascia, 1.43, 0.29, 0.027)
    paintStencil(shapes, 'POSTO', { x, y: 2.65, z: fascia + dz * 0.019 }, 0.049, '#dbc28b', dz)
  }
  for (const dx of [-1, 0.1, 1.46])
    box(dx > 1 ? '#817361' : '#79705e', x + dx, 2.616, z, 0.79, 0.062, depth + 0.04).rotation.y =
      dx * 0.025

  group('fuel-pump')
  const pump = fuelPump
  obstacles.push(pump)
  box('#87604c', pump.x, 0.61, pump.z, pump.width, 1.21, pump.depth)
  box('#ada18b', pump.x, 0.91, pump.z + 0.212, 0.42, 0.43, 0.037)
  box('#4d514c', pump.x, 1.015, pump.z + 0.237, 0.29, 0.105, 0.02)
  box('#504737', pump.x + 0.29, 0.54, pump.z + 0.09, 0.027, 0.59, 0.035).rotation.z = 0.09
  box('#39382e', pump.x + 0.31, 0.235, pump.z + 0.22, 0.031, 0.34, 0.037).rotation.x = -0.55
  box('#4f4a3b', pump.x + 0.33, 0.075, pump.z + 0.37, 0.037, 0.038, 0.24).rotation.y = -0.35
  box('#615347', pump.x, 0.16, pump.z, 0.6, 0.062, 0.46)
  group('fuel-pump-lit', false)
  box('#c2e2a3', pump.x, 1.015, pump.z + 0.249, 0.24, 0.067, 0.01)

  group('fuel-reservoir')
  obstacles.push(fuelTank)
  const { x: tx, z: tz } = fuelTank
  cylinder('#aa884e', tx, 0.64, tz, 0.82, 1.86, 0.82, 10).rotation.z = Math.PI / 2
  for (const dx of [-0.59, 0.61]) {
    box(steel, tx + dx, 0.17, tz, 0.2, 0.31, 0.76)
    cylinder('#6e5946', tx + dx, 0.64, tz, 0.85, 0.087, 0.85, 10).rotation.z = Math.PI / 2
  }
  box('#564c3e', tx + 0.42, 0.55, tz + 0.44, 0.08, 0.09, 0.19)
  box('#aa6548', tx + 0.42, 0.62, tz + 0.5, 0.27, 0.058, 0.07)
  cylinder(steel, tx - 0.3, 1.08, tz, 0.18, 0.16)
}
