import { boulder, pine } from './vegetation.ts'
import { buildBackpack } from './backpack.ts'
import type { Shapes } from '../graphics/shapes.ts'
import { paintStencil } from '../graphics/stencil.ts'
import { chip, pick, seededRandom, weathered } from '../graphics/weathering.ts'
import {
  bunker,
  bunkerBackpack,
  bunkerCrate,
  bunkerDoor,
  bunkerFloor,
  bunkerKeypad,
  cave,
  caveEntrance,
  house,
} from '../world/layout.ts'
import { bunkerCode, bunkerFamilyPhoto, fieldNotes } from '../world/fieldNotes.ts'
import type { Obstacle } from '../world/movement.ts'
import { roomWalls } from '../world/roomLayout.ts'
import { groundHeight } from '../world/terrain.ts'
import type { Overhead } from '../world/traversal.ts'
import { buildRoomBase, roomBaseHeight } from './roomBase.ts'

export function buildCave(shapes: Shapes, obstacles: Obstacle[], overhead: Overhead[]) {
  const { box, cylinder, facet, group } = shapes
  const { x, z, width, depth } = cave
  const front = caveEntrance.z
  const back = z + depth / 2
  const random = seededRandom(485)
  const stone = ['#686a5d', '#757567', '#858173', '#636558', '#8e896f']
  const doorLeft = bunkerDoor.x - bunkerDoor.width / 2
  const doorRight = bunkerDoor.x + bunkerDoor.width / 2
  const room = roomWalls(bunker, bunkerDoor.width)
  const backWall = { ...room.back, z: back - room.back.depth / 2 }
  const bulkhead = [
    [bunker.x - bunker.width / 2, doorLeft],
    [doorRight, bunker.x + bunker.width / 2],
  ].map(([start, end]) => ({
    x: (start + end) / 2,
    z: bunkerDoor.z,
    width: end - start,
    depth: 0.18,
  }))
  const wallBase = bunkerFloor + roomBaseHeight

  // Os anéis facetados formam um volume rochoso aberto na entrada, com teto separado
  // para o mesmo recorte de câmera usado nos outros interiores.
  const rings = [
    { z: front - 0.03, spread: 0.97, height: 0.79, shift: 0.07 },
    { z: front + 0.72, spread: 1.13, height: 0.96, shift: -0.19 },
    { z: front + 1.97, spread: 1.19, height: 1.08, shift: -0.12 },
    { z: front + 3.43, spread: 1.23, height: 1.17, shift: 0.12 },
    { z: back, spread: 1.08, height: 0.98, shift: 0.02 },
  ].map((ring) =>
    [
      [-2.43, -0.035],
      [-2.31, 0.93],
      [-1.81, 2.18],
      [-0.66, 2.96],
      [0.42, 3.12],
      [1.56, 2.62],
      [2.29, 1.66],
      [2.55, -0.035],
    ].map(([px, py]) => [x + px * ring.spread + ring.shift, py * ring.height, ring.z]),
  )
  function rockBands(from: number, to: number) {
    for (let band = from; band < to; band++) {
      for (let ring = 1; ring < rings.length; ring++) {
        const a = rings[ring - 1][band]
        const b = rings[ring][band]
        const c = rings[ring - 1][band + 1]
        const d = rings[ring][band + 1]
        facet(pick(stone, random()), [...a, ...b, ...c], [0, 2, 1])
        facet(pick(stone, random()), [...b, ...d, ...c], [0, 2, 1])
      }
    }
  }
  for (const sign of [-1, 1]) {
    group(sign < 0 ? 'cave-wall-left' : 'cave-wall-right')
    if (sign < 0) rockBands(0, 2)
    else rockBands(5, 7)
    const wall = { x: x + sign * (width / 2 + 0.01), z, width: 1.2, depth }
    obstacles.push(wall)
    const panel = sign < 0 ? room.left : room.right
    const rockFace = panel.x - sign * 0.045
    facet(
      '#55584e',
      [
        rockFace,
        0,
        front,
        rockFace,
        0,
        bunkerDoor.z,
        rockFace,
        2.2,
        front + 0.12,
        rockFace,
        2.2,
        bunkerDoor.z,
      ],
      sign < 0 ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3],
    )
    box(
      '#77766a',
      panel.x,
      (wallBase + 1.94) / 2,
      panel.z,
      panel.width,
      1.94 - wallBase,
      panel.depth,
    )
    for (const offset of [0.5, 1.58, 3.9]) {
      const rock = cylinder(
        pick(stone, random()),
        wall.x + sign * (0.35 + random() * 0.2),
        0.37,
        front + offset,
        0.6 + random() * 0.59,
        0.79,
        0.42,
        5,
      )
      rock.rotation.z = sign * (0.15 + random() * 0.2)
    }
  }
  group('cave-wall-back')
  obstacles.push(backWall)
  const end = rings[rings.length - 1]
  const seam = [x - 0.46, 0.83, back - 0.16]
  for (let i = 1; i < end.length; i++) {
    facet(stone[i % stone.length], [...seam, ...end[i - 1], ...end[i]], [0, 1, 2])
  }
  facet('#66685c', [...end[0], ...seam, ...end[end.length - 1]], [0, 1, 2])
  box(
    '#817e6e',
    backWall.x,
    (wallBase + 1.94) / 2,
    backWall.z,
    backWall.width,
    1.94 - wallBase,
    backWall.depth,
  )
  group('cave-wall-front')
  for (const sign of [-1, 1]) {
    const jamb = { x: x + sign * 1.45, z: front, width: 1.25, depth: 0.48 }
    obstacles.push(jamb)
    cylinder('#777767', jamb.x + sign * 0.11, 0.93, front + 0.08, 1.55, 1.94, 1.07, 5).rotation.z =
      -sign * 0.145
    cylinder('#8a876d', jamb.x - sign * 0.19, 0.41, front - 0.28, 0.66, 0.83, 0.4, 5).rotation.z =
      sign * 0.21
  }
  const squeeze = { x, z: front + 0.23, width: 1.65, depth: 1.12, bottom: 1.45, manualCrouch: true }
  overhead.push(squeeze)
  group('cave-roof')
  rockBands(2, 5)
  box('#55584d', x, 1.52, squeeze.z, 1.8, 0.14, squeeze.depth)
  cylinder('#807f6a', x - 0.13, 1.92, squeeze.z - 0.21, 2.21, 0.86, 1.61, 6).rotation.z = 0.11
  for (let i = 2; i < 5; i++) {
    const a = rings[0][i]
    const b = rings[0][i + 1]
    facet(
      pick(stone, random()),
      [...a, ...b, a[0], 1.63, front, b[0], 1.63, front],
      [0, 2, 1, 1, 2, 3],
    )
  }

  group('cave-floor', false)
  for (let i = 0; i < 15; i++) {
    const px = x + (random() - 0.5) * 3.08
    const pz = front + random() * 2.55
    chip(shapes, pick(stone, random()), px, 0.017, pz, 0.22 + random() * 0.48, 0.22, 'xz', random())
  }
  box('#7c7769', bunker.x, bunkerFloor - 0.01, bunker.z, bunker.width, 0.02, bunker.depth)
  buildRoomBase(
    shapes,
    'bunker',
    { ...room, back: backWall, front: bulkhead },
    bunkerDoor,
    bunkerFloor,
    '#837b64',
    '#b6a581',
  )

  group('cave-bulkhead')
  for (const wall of bulkhead) {
    obstacles.push(wall)
    box('#777569', wall.x, (wallBase + 2.19) / 2, wall.z, wall.width, 2.19 - wallBase, wall.depth)
    box('#5e5c50', wall.x, 0.28, wall.z - 0.1, wall.width, 0.19, 0.035)
  }
  box('#938a70', bunkerDoor.x, 2.08, bunkerDoor.z, 1.26, 0.23, 0.23)
  paintStencil(
    shapes,
    'RESERVA',
    { x: bulkhead[0].x, y: 1.75, z: bunkerDoor.z - 0.096 },
    0.03,
    '#c0b596',
    -1,
  )
  group('cave-bunker-keypad')
  const keypad = bunkerKeypad
  box('#524e43', keypad.x, keypad.y, keypad.z, 0.215, 0.31, 0.075)
  box('#8b7c62', keypad.x, keypad.y, keypad.z - 0.04, 0.175, 0.254, 0.026)
  box('#575b49', keypad.x, keypad.y + 0.085, keypad.z - 0.058, 0.118, 0.043, 0.026)
  for (const dx of [-0.045, 0, 0.045])
    for (const dy of [-0.083, -0.035, 0.013])
      box('#bcad90', keypad.x + dx, keypad.y + dy, keypad.z - 0.059, 0.028, 0.027, 0.014)
  group('cave-bunker-door')
  box('#666b5b', bunkerDoor.x, 1, bunkerDoor.z, bunkerDoor.width - 0.03, 1.97, 0.12)
  for (const y of [0.25, 1.55])
    box('#5c5a4c', bunkerDoor.x, y, bunkerDoor.z - 0.07, bunkerDoor.width - 0.11, 0.115, 0.04)
  const wheel = bunkerDoor.x + 0.22
  cylinder('#95745a', wheel, 1.08, bunkerDoor.z - 0.124, 0.27, 0.07, 0.27, 8).rotation.x =
    Math.PI / 2
  cylinder('#4f4e43', wheel, 1.08, bunkerDoor.z - 0.166, 0.086, 0.075, 0.086, 6).rotation.x =
    Math.PI / 2

  group('cave-bunker-crate')
  obstacles.push(bunkerCrate)
  box('#71634e', bunkerCrate.x, 0.27, bunkerCrate.z, bunkerCrate.width, 0.5, bunkerCrate.depth)
  box(
    '#948064',
    bunkerCrate.x,
    0.52,
    bunkerCrate.z,
    bunkerCrate.width + 0.06,
    0.085,
    bunkerCrate.depth + 0.04,
  )
  box('#4b5148', bunkerCrate.x, 0.43, bunkerCrate.z - 0.28, 0.23, 0.075, 0.035)
  for (const dx of [-0.27, 0.27])
    box('#625b4a', bunkerCrate.x + dx, 0.27, bunkerCrate.z - 0.27, 0.08, 0.47, 0.037)
  buildFamilyPhoto(shapes)
  group('cave-bunker-backpack')
  buildBackpack(shapes, { x: bunkerBackpack.x, y: bunkerFloor - 0.08, z: bunkerBackpack.z + 0.2 })

  for (const [px, pz, height] of [
    [-10.45, 15.18, 3],
    [-10.65, 9.61, 1.25],
    [-9.39, 8.84, 1.03],
    [-9.29, 9.63, 0.95],
    [-5.2, 13.85, 3.6],
    [-2.9, 12.1, 2.55],
    [6.5, 14.6, 3.57],
    [8.12, 12.21, 2.68],
    [11.7, 13.8, 3.1],
    [16.9, 14.65, 2.65],
    [21.62, 14.98, 2.34],
  ])
    obstacles.push(pine(shapes, px, pz, height))
  for (const [px, pz, size] of [
    [-10.35, 11.1, 0.68],
    [-5.65, 14.58, 1.04],
    [-4.3, 11.8, 0.85],
    [-0.48, 10.92, 0.82],
    [0.12, 14.05, 1.34],
    [5.63, 11.82, 0.78],
    [7.58, 13.56, 1.2],
    [10.12, 12.24, 0.83],
    [14.45, 14.24, 1.03],
    [21.48, 12.9, 0.66],
  ])
    obstacles.push(boulder(shapes, px, pz, size))
  group('north-yard-details', false)
  for (let i = 0; i < 12; i++) {
    const px = house.x - 1.53 + (random() - 0.5) * 0.58
    const pz = house.z - house.depth / 2 - 0.96 + (random() - 0.5) * 0.48
    const y = groundHeight(px, pz)
    const stem = 0.12 + random() * 0.12
    cylinder('#6a7150', px, y + stem / 2, pz, 0.026, stem, 0.013, 4)
    cylinder(i % 3 ? '#bba269' : '#a77569', px, y + stem, pz, 0.083, 0.037, 0.11, 5)
  }
  for (const dx of [-1.5, -0.95, 1.35, 1.82]) {
    const px = house.x + dx
    const pz = house.z - house.depth / 2 - 0.77
    box('#77644d', px, groundHeight(px, pz) + 0.23, pz, 0.1, 0.46, 0.11).rotation.z = dx * 0.04
  }
  for (let i = 0; i < 90; i++) {
    const px = -10.6 + random() * 32.2
    const pz = 11.45 + random() * 4.55
    const height = 0.12 + random() * 0.25
    if (Math.abs(px - x) < 2.95 || Math.hypot(px - house.x, pz - house.z) < 2.65) continue
    const y = groundHeight(px, pz)
    shapes.bend(y)
    for (const side of [-1, 1])
      cylinder(
        pick(weathered.olive, random()),
        px + side * 0.08,
        y + height * 0.44,
        pz,
        0.055,
        height,
        0,
        4,
      ).rotation.z = side * 0.28
  }

  for (const note of fieldNotes) {
    if (!('headstone' in note)) continue
    const { x, z } = note.point
    const y = groundHeight(x, z)
    group(note.id)
    obstacles.push({ x, z, width: 0.63, depth: 0.23 })
    box('#75746a', x, y + 0.105, z, 0.64, 0.21, 0.23)
    box('#8d8a7c', x, y + 0.39, z, 0.51, 0.62, 0.19)
    box('#77766b', x, y + 0.708, z, 0.52, 0.065, 0.2)
    paintStencil(shapes, note.headstone, { x, y: y + 0.52, z: z - 0.1 }, 0.033, '#4b4a40', -1)
    if (note.id === 'grave-marta')
      paintStencil(shapes, bunkerCode, { x, y: y + 0.265, z: z - 0.101 }, 0.028, '#5b5546', -1)
    box('#5b5548', x, y + 0.34, z - 0.1, 0.23, 0.023, 0.008)
    group('memorial-mound', false)
    cylinder('#75624e', x, y + 0.023, z - 0.56, 0.69, 0.11, 0.53, 7).scaling.z = 1.65
    const bloomX = x - 0.19
    const bloomZ = z - 0.3
    box('#77764e', bloomX, y + 0.074, bloomZ, 0.033, 0.039, 0.19).rotation.y = -0.4
    cylinder('#b49261', bloomX + 0.03, y + 0.095, bloomZ - 0.095, 0.12, 0.035, 0.1, 5)
  }
}

function buildFamilyPhoto({ box, cylinder, group }: Shapes) {
  const {
    id,
    point: { x, y, z },
  } = bunkerFamilyPhoto
  group(id)
  box('#695343', x, y, z, 0.073, 0.51, 0.62)
  box('#c0a984', x - 0.04, y, z, 0.016, 0.443, 0.547)
  box('#b39c74', x - 0.05, y + 0.016, z, 0.009, 0.351, 0.46)

  // Retrato em sépia: Marta e Elias atrás, Lia à frente, entre os dois.
  for (const { offset, head, skin, clothes } of [
    { offset: -0.122, head: 0.092, skin: '#c8a17a', clothes: '#826350' },
    { offset: 0.115, head: 0.109, skin: '#bc9370', clothes: '#6d6350' },
    { offset: 0.002, head: 0.012, skin: '#d4af85', clothes: '#9e7853' },
  ]) {
    const child = head < 0.02
    const faceX = x - (child ? 0.081 : 0.071)
    const faceY = y + head
    const faceZ = z + offset
    const faceWidth = child ? 0.076 : 0.094
    box(clothes, faceX + 0.005, faceY - 0.097, faceZ, 0.016, 0.111, child ? 0.121 : 0.16)
    cylinder(
      '#614b3a',
      faceX + 0.003,
      faceY + 0.012,
      faceZ,
      faceWidth + 0.022,
      0.013,
      faceWidth + 0.022,
      9,
    ).rotation.z = Math.PI / 2
    const face = cylinder(skin, faceX - 0.008, faceY, faceZ, faceWidth, 0.012, faceWidth, 9)
    face.rotation.z = Math.PI / 2
    face.scaling.x = 1.18
    for (const side of [-1, 1])
      box('#634d3d', faceX - 0.015, faceY + 0.005, faceZ + side * 0.014, 0.005, 0.009, 0.008)
    box('#9a684e', faceX - 0.015, faceY - 0.016, faceZ, 0.005, 0.006, 0.02)
  }
}
